import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

export function AdminInvoicesPage() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [lineItem, setLineItem] = useState('');
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');
  const [items, setItems] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadData = async () => {
    const [invRes, cliRes, prjRes] = await Promise.all([
      supabase
        .from('invoices_with_current_status')
        .select(
          'id, invoice_number, project_id, amount_due, is_archived, effective_status, profiles!invoices_client_id_fkey(full_name)'
        )
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('role', 'client'),
      supabase.from('projects').select('id, title, client_id').eq('is_archived', false),
    ]);
    setInvoices(invRes.data || []);
    setClients(cliRes.data || []);
    setProjects(prjRes.data || []);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const paidProjectIds = new Set(
    invoices
      .filter((inv) => inv.effective_status === 'paid' && inv.project_id)
      .map((inv) => inv.project_id)
  );

  const unpaidProjects = projects.filter((p) => !paidProjectIds.has(p.id));

  const handleAddLine = () => {
    if (!lineItem.trim() || !price || Number(price) <= 0) return;
    const qtyNum = Math.max(1, Number(qty) || 1);
    const priceNum = Number(price);
    setItems((prev) => [
      ...prev,
      {
        description: lineItem.trim(),
        qty: qtyNum,
        unit_price: priceNum,
        line_total: qtyNum * priceNum,
      },
    ]);
    setLineItem('');
    setQty('1');
    setPrice('');
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!user?.id || !clientId || !projectId || !dueDate) return;
    setErrorMsg('');
    setStatusMsg('');

    const finalItems = [...items];
    if (lineItem.trim() && Number(price) > 0) {
      const qtyNum = Math.max(1, Number(qty) || 1);
      const priceNum = Number(price);
      finalItems.push({
        description: lineItem.trim(),
        qty: qtyNum,
        unit_price: priceNum,
        line_total: qtyNum * priceNum,
      });
    }

    const totalAmount = finalItems.reduce((sum, item) => sum + Number(item.line_total), 0);
    if (totalAmount <= 0) {
      setErrorMsg('Add at least one line item with a positive price.');
      return;
    }

    const { error } = await supabase.from('invoices').insert({
      client_id: clientId,
      project_id: projectId,
      issued_by: user.id,
      amount_due: totalAmount,
      amount_paid: 0,
      due_date: dueDate,
      line_items: finalItems,
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setItems([]);
    setLineItem('');
    setQty('1');
    setPrice('');
    setDueDate('');
    setProjectId('');
    setStatusMsg('Invoice created.');
    await loadData();
  };

  const handleArchive = async (inv) => {
    const nextArch = !inv.is_archived;
    await supabase
      .from('invoices')
      .update({
        is_archived: nextArch,
        archived_at: nextArch ? new Date().toISOString() : null,
      })
      .eq('id', inv.id);
    await loadData();
  };

  const clientProjects = clientId
    ? unpaidProjects.filter((p) => p.client_id === clientId)
    : unpaidProjects;

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Invoices</h1>

      <DataTable
        columns={[
          { key: 'num', label: 'Invoice', render: (i) => i.invoice_number },
          { key: 'client', label: 'Client', render: (i) => i.profiles?.full_name || '—' },
          { key: 'total', label: 'Total', render: (i) => formatNaira(i.amount_due) },
          {
            key: 'status',
            label: 'Status',
            render: (i) => <StatusPill status={i.effective_status} />,
          },
          {
            key: 'actions',
            label: '',
            render: (i) => (
              <Button size="sm" variant="secondary" onClick={() => handleArchive(i)}>
                {i.is_archived ? 'Unarchive' : 'Archive'}
              </Button>
            ),
          },
        ]}
        rows={invoices}
        emptyTitle="No invoices yet"
      />

      <Card className="nx-stack-md" style={{ maxWidth: 680 }}>
        <h2 className="nx-card-title">Create invoice</h2>

        {clients.length === 0 || projects.length === 0 ? (
          <div className="nx-alert nx-alert-error">
            You need at least one registered client and an active project before issuing an
            invoice. Review incoming briefs in{' '}
            <Link to="/admin/requests" style={{ fontWeight: 700, textDecoration: 'underline' }}>
              Project Requests
            </Link>{' '}
            first.
          </div>
        ) : null}

        {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
        {statusMsg && <div className="nx-alert nx-alert-success">{statusMsg}</div>}

        <form onSubmit={handleCreateInvoice} className="nx-stack-md">
          <div className="nx-grid-2">
            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-client">
                Client
              </label>
              <select
                id="inv-client"
                className="nx-select"
                value={clientId}
                onChange={(e) => {
                  const nextClientId = e.target.value;
                  setClientId(nextClientId);
                  const matchingProjects = unpaidProjects.filter(
                    (p) => p.client_id === nextClientId
                  );
                  setProjectId(matchingProjects.length === 1 ? matchingProjects[0].id : '');
                }}
                required
              >
                <option value="">
                  {clients.length === 0 ? 'No clients available' : 'Select client'}
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-project">
                Project
              </label>
              <select
                id="inv-project"
                className="nx-select"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
              >
                <option value="">
                  {clientProjects.length === 0
                    ? 'No unpaid projects for client'
                    : 'Select project'}
                </option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="inv-due">
              Due date
            </label>
            <input
              id="inv-due"
              type="date"
              className="nx-input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>

          <div className="nx-grid-3">
            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-item">
                Line item
              </label>
              <input
                id="inv-item"
                type="text"
                className="nx-input"
                placeholder="e.g. Milestone 1 Deposit"
                value={lineItem}
                onChange={(e) => setLineItem(e.target.value)}
              />
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-qty">
                Qty
              </label>
              <input
                id="inv-qty"
                type="number"
                min="1"
                className="nx-input"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-price">
                Price (₦)
              </label>
              <input
                id="inv-price"
                type="number"
                min="0"
                step="0.01"
                className="nx-input"
                placeholder="450000"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Button type="button" variant="secondary" size="sm" onClick={handleAddLine}>
              + Add another line
            </Button>
          </div>

          {items.length > 0 && (
            <div className="nx-stack-sm">
              {items.map((item, idx) => (
                <div key={idx} className="nx-row-between nx-small">
                  <span>
                    {item.description} × {item.qty}
                  </span>
                  <strong>{formatNaira(item.line_total)}</strong>
                </div>
              ))}
            </div>
          )}

          <Button type="submit">Create Invoice</Button>
        </form>
      </Card>
    </div>
  );
}