import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { Wordmark } from '../../components/brand/Wordmark';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { futureDateProblem, latestISO, todayISO } from '../../lib/dates';
import { formatDate, formatNaira } from '../../lib/formatters';
import { useConfirm } from '../../components/ui/useConfirm';

const TABS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'due', label: 'Due', test: (i) => !['paid', 'overdue', 'cancelled'].includes(i.effective_status) },
  { key: 'overdue', label: 'Overdue', test: (i) => i.effective_status === 'overdue' },
  { key: 'paid', label: 'Paid', test: (i) => i.effective_status === 'paid' },
];

const emptyLine = () => ({ description: '', qty: '1', price: '' });

export function AdminInvoicesPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const presetProject = searchParams.get('project') || '';

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tab, setTab] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [lines, setLines] = useState([emptyLine()]);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [prefilled, setPrefilled] = useState(false);

  const loadData = useCallback(async () => {
    const [invRes, cliRes, prjRes] = await Promise.all([
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, project_id, amount_due, amount_paid, due_date, is_archived, effective_status, created_at, profiles!invoices_client_id_fkey(full_name, company_name), projects(title)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name, company_name').eq('role', 'client').order('full_name'),
      supabase.from('projects').select('id, title, client_id').eq('is_archived', false),
    ]);
    let invRows = invRes.data;
    if (invRes.error) {
      const retry = await supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, project_id, amount_due, is_archived, effective_status, profiles!invoices_client_id_fkey(full_name)')
        .order('created_at', { ascending: false });
      invRows = retry.data;
    }
    setInvoices(invRows || []);
    setClients(cliRes.data || []);
    setProjects(prjRes.data || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Coming from a project's "Create invoice": fill client and project once.
  if (!prefilled && presetProject && projects.length > 0) {
    const proj = projects.find((p) => p.id === presetProject);
    setPrefilled(true);
    if (proj) {
      setClientId(proj.client_id || '');
      setProjectId(proj.id);
    }
  }

  const paidProjectIds = useMemo(
    () => new Set(invoices.filter((i) => i.effective_status === 'paid' && i.project_id).map((i) => i.project_id)),
    [invoices]
  );
  const clientProjects = projects.filter(
    (p) => (!clientId || p.client_id === clientId) && (!paidProjectIds.has(p.id) || p.id === presetProject)
  );

  const parsedLines = lines
    .map((l) => {
      const qty = Math.max(1, Number(l.qty) || 1);
      const price = Number(l.price) || 0;
      return { description: l.description.trim(), qty, unit_price: price, line_total: qty * price };
    })
    .filter((l) => l.description && l.unit_price > 0);
  const total = parsedLines.reduce((s, l) => s + l.line_total, 0);

  const updateLine = (index, key, value) => setLines((prev) => prev.map((l, i) => (i === index ? { ...l, [key]: value } : l)));
  const removeLine = (index) => setLines((prev) => (prev.length === 1 ? [emptyLine()] : prev.filter((_, i) => i !== index)));

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user?.id || !clientId || !projectId || !dueDate || creating) return;
    setErrorMsg('');
    setStatusMsg('');
    const dateIssue = futureDateProblem(dueDate, 'Due date');
    if (dateIssue) {
      setErrorMsg(dateIssue);
      return;
    }
    if (total <= 0) {
      setErrorMsg('Add at least one line with a description and a price.');
      return;
    }
    setCreating(true);
    const { error } = await supabase.from('invoices').insert({
      client_id: clientId,
      project_id: projectId,
      issued_by: user.id,
      amount_due: total,
      amount_paid: 0,
      due_date: dueDate,
      line_items: parsedLines,
    });
    setCreating(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setLines([emptyLine()]);
    setDueDate('');
    setProjectId('');
    setStatusMsg('Invoice created. The client can pay it from their portal.');
    await loadData();
  };

  const handleArchive = async (inv) => {
    const next = !inv.is_archived;
    if (next) {
      const ok = await confirm({
        title: `Archive ${inv.invoice_number}?`,
        body: 'It is hidden from the client and the main list. You can restore it from Archived.',
        confirmLabel: 'Archive',
      });
      if (!ok) return;
    }
    await supabase.from('invoices').update({ is_archived: next, archived_at: next ? new Date().toISOString() : null }).eq('id', inv.id);
    await loadData();
  };

  const visible = invoices.filter((i) => Boolean(i.is_archived) === showArchived);
  const shown = visible.filter(TABS.find((t) => t.key === tab).test);
  const clientRow = clients.find((c) => c.id === clientId);
  const projectRow = projects.find((p) => p.id === projectId);

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
      <PageHeader
        title="Invoices"
        description="Bill milestones in Naira and track what is still owed."
        actions={
          <Button size="sm" variant="ghost" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? 'Back to current' : 'Archived'}
          </Button>
        }
      />

      <div className="pt-tabs" role="group" aria-label="Filter invoices" style={{ alignSelf: 'flex-start' }}>
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`pt-tab ${tab === t.key ? 'is-active' : ''}`} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
            <span className="pt-count">{visible.filter(t.test).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="nx-empty">
          <strong style={{ color: 'var(--nx-text)' }}>{showArchived ? 'No archived invoices' : 'No invoices here'}</strong>
        </div>
      ) : (
        <div className="nx-table-wrap">
          <table className="nx-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Client</th>
                <th>Total</th>
                <th>Due</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <strong className="nx-ref">{inv.invoice_number}</strong>
                    {inv.projects?.title && (
                      <div className="pt-list-meta">
                        <Link to={`/admin/projects/${inv.project_id}`}>{inv.projects.title}</Link>
                      </div>
                    )}
                  </td>
                  <td>{inv.profiles?.company_name || inv.profiles?.full_name || '—'}</td>
                  <td className="nx-money">{formatNaira(inv.amount_due)}</td>
                  <td>{inv.due_date ? formatDate(inv.due_date) : '—'}</td>
                  <td><StatusPill status={inv.effective_status} /></td>
                  <td>
                    <Button size="sm" variant="ghost" onClick={() => handleArchive(inv)}>
                      {inv.is_archived ? 'Restore' : 'Archive'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pt-split">
        <form className="nx-card pt-main nx-stack-md" onSubmit={handleCreate} id="new-invoice">
          <h2 className="nx-card-title" style={{ margin: 0 }}>Create invoice</h2>

          {(clients.length === 0 || projects.length === 0) && (
            <div className="nx-alert nx-alert-error">
              You need a client with an active project first. Approve one in <Link to="/admin/requests">Project requests</Link>.
            </div>
          )}

          <div className="nx-grid-2">
            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-client">Client</label>
              <select
                id="inv-client"
                className="nx-select"
                value={clientId}
                onChange={(e) => {
                  const next = e.target.value;
                  setClientId(next);
                  const matches = projects.filter((p) => p.client_id === next && !paidProjectIds.has(p.id));
                  setProjectId(matches.length === 1 ? matches[0].id : '');
                }}
                required
              >
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name ? `${c.full_name}, ${c.company_name}` : c.full_name}</option>
                ))}
              </select>
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="inv-project">Project</label>
              <select id="inv-project" className="nx-select" value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
                <option value="">{clientProjects.length === 0 ? 'No unpaid projects' : 'Select project'}</option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="nx-field" style={{ maxWidth: 240 }}>
            <label className="nx-label" htmlFor="inv-due">Due date</label>
            <input id="inv-due" type="date" className="nx-input" min={todayISO()} max={latestISO()} value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
          </div>

          <div className="ad-lines">
            <div className="ad-line ad-line-head" aria-hidden="true">
              <span>Line item</span>
              <span>Qty</span>
              <span>Price (₦)</span>
              <span />
            </div>
            {lines.map((l, i) => (
              <div key={i} className="ad-line">
                <input className="nx-input" aria-label={`Line ${i + 1} description`} placeholder="Milestone 1: design and setup" value={l.description} onChange={(e) => updateLine(i, 'description', e.target.value)} />
                <input className="nx-input" aria-label={`Line ${i + 1} quantity`} type="number" min="1" value={l.qty} onChange={(e) => updateLine(i, 'qty', e.target.value)} />
                <input className="nx-input" aria-label={`Line ${i + 1} price`} type="number" min="0" step="0.01" placeholder="0" value={l.price} onChange={(e) => updateLine(i, 'price', e.target.value)} />
                <button type="button" className="ad-line-remove" aria-label={`Remove line ${i + 1}`} onClick={() => removeLine(i)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              </div>
            ))}
            <div className="nx-row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
              <Button size="sm" variant="secondary" onClick={() => setLines((prev) => [...prev, emptyLine()])}>Add line</Button>
              <span className="ad-total">Total <strong className="nx-money">{formatNaira(total)}</strong></span>
            </div>
          </div>

          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          {statusMsg && <div className="nx-alert nx-alert-success">{statusMsg}</div>}

          <div>
            <Button type="submit" variant="accent" disabled={creating}>{creating ? 'Creating...' : 'Create invoice'}</Button>
          </div>
        </form>

        <div className="pt-side pt-sticky">
          <div className="ad-invoice" aria-label="Invoice preview">
            <div className="nx-row-between" style={{ alignItems: 'flex-start' }}>
              <Wordmark tone="dark" size={22} />
              <div style={{ textAlign: 'right' }}>
                <div className="ad-invoice-label">Invoice</div>
                <div className="nx-small">{dueDate ? `Due ${formatDate(dueDate)}` : 'Due date not set'}</div>
              </div>
            </div>
            <div>
              <div className="ad-invoice-label">Billed to</div>
              <strong>{clientRow ? clientRow.company_name || clientRow.full_name : 'Choose a client'}</strong>
              <div className="nx-small">{projectRow?.title || 'Choose a project'}</div>
            </div>
            <div className="ad-invoice-lines">
              {parsedLines.length === 0 ? (
                <p className="nx-small" style={{ margin: 0 }}>Lines you add show here.</p>
              ) : (
                parsedLines.map((l, i) => (
                  <div key={i} className="nx-row-between">
                    <span>{l.description}{l.qty > 1 ? ` × ${l.qty}` : ''}</span>
                    <span className="nx-money">{formatNaira(l.line_total)}</span>
                  </div>
                ))
              )}
            </div>
            <div className="nx-row-between ad-invoice-total">
              <span>Total</span>
              <strong className="nx-money">{formatNaira(total)}</strong>
            </div>
            <p className="nx-small" style={{ margin: 0 }}>Clients pay from their portal.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
