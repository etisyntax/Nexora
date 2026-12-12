import { useEffect, useRef, useState } from 'react';
import { Button, Card, DataTable, PageHeader, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function ClientInvoicesPage() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [pendingInvoiceIds, setPendingInvoiceIds] = useState(() => new Set());
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const submittingRef = useRef(false);

  const loadInvoices = async () => {
    if (!user?.id) return;
    const [invRes, payRes] = await Promise.all([
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, amount_paid, due_date, effective_status, projects(title)')
        .eq('client_id', user.id)
        .eq('is_archived', false)
        .order('created_at', { ascending: false }),
      supabase
        .from('payments')
        .select('invoice_id')
        .eq('client_id', user.id)
        .eq('status', 'pending'),
    ]);

    setInvoices(invRes.data || []);
    setPendingInvoiceIds(
      new Set((payRes.data || []).map((p) => p.invoice_id).filter(Boolean))
    );
  };

  useEffect(() => {
    void loadInvoices();
  }, [user?.id]);

  const openPaymentForm = (inv) => {
    if (submittingRef.current || pendingInvoiceIds.has(inv.id)) return;
    const remaining = Math.max(Number(inv.amount_due) - Number(inv.amount_paid), 0);
    setActiveInvoice(inv);
    setAmount(String(remaining));
    setPaymentMethod('bank_transfer');
    setReference('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!user?.id || !activeInvoice || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    const targetInvoice = activeInvoice;

    const { error } = await supabase.from('payments').insert({
      invoice_id: targetInvoice.id,
      client_id: user.id,
      amount: Number(amount),
      payment_method: paymentMethod,
      reference: reference.trim() || null,
      status: 'pending',
    });

    if (error) {
      submittingRef.current = false;
      setSubmitting(false);
      setErrorMsg(error.message);
      return;
    }

    setPendingInvoiceIds((prev) => {
      const next = new Set(prev);
      next.add(targetInvoice.id);
      return next;
    });
    setActiveInvoice(null);
    setSubmitting(false);
    submittingRef.current = false;
    setSuccessMsg(
      `Payment for ${targetInvoice.invoice_number} sent for verification.`
    );
    await loadInvoices();
  };

  const totalBilled = invoices.reduce((s, i) => s + Number(i.amount_due), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.amount_paid), 0);
  const totalBalance = Math.max(totalBilled - totalPaid, 0);

  const columns = [
    { key: 'invoice', label: 'Invoice', render: (i) => <strong className="nx-ref">{i.invoice_number}</strong> },
    { key: 'project', label: 'Project', render: (i) => i.projects?.title || <span className="nx-small">Not linked</span> },
    { key: 'amount', label: 'Amount', render: (i) => <span className="nx-money">{formatNaira(i.amount_due)}</span> },
    {
      key: 'balance',
      label: 'Balance',
      render: (i) => <span className="nx-money">{formatNaira(Math.max(Number(i.amount_due) - Number(i.amount_paid), 0))}</span>,
    },
    { key: 'due', label: 'Due', render: (i) => formatDate(i.due_date) },
    { key: 'status', label: 'Status', render: (i) => <StatusPill status={i.effective_status} /> },
    {
      key: 'action',
      label: '',
      render: (i) => {
        if (i.effective_status === 'paid') {
          return <span className="nx-small">Settled</span>;
        }
        const isPending = pendingInvoiceIds.has(i.id);
        return (
          isPending ? (
            <span className="nx-pill nx-pill-pending">Verifying</span>
          ) : (
            <Button size="sm" variant="accent" disabled={submitting} onClick={() => openPaymentForm(i)}>
              Pay
            </Button>
          )
        );
      },
    },
  ];

  return (
    <div className="nx-stack-lg">
      <PageHeader title="Invoices and payments" description="Every milestone invoice, in Naira." />

      <div className="pt-stats">
        <StatCard money label="Total billed" value={formatNaira(totalBilled)} />
        <StatCard money label="Paid" value={formatNaira(totalPaid)} />
        <StatCard money tone="dark" label="Balance" value={formatNaira(totalBalance)} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}

      <div className="pt-split">
        <div className="pt-main">
          <DataTable columns={columns} rows={invoices} emptyTitle="No invoices yet" />
        </div>

        {activeInvoice && (
          <Card className="pt-side nx-stack-md" style={{ borderColor: 'var(--nx-text)' }}>
            <div className="nx-row-between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="nx-small">Paying</div>
                <h2 className="nx-card-title nx-ref" style={{ margin: 0 }}>{activeInvoice.invoice_number}</h2>
              </div>
              <Button size="sm" variant="ghost" disabled={submitting} onClick={() => setActiveInvoice(null)}>
                Close
              </Button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="pay-amount">Amount paid (₦)</label>
                <input
                  id="pay-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  className="nx-input nx-money"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="pay-method">Payment method</label>
                <select
                  id="pay-method"
                  className="nx-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={submitting}
                >
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="pay-ref">Transfer reference</label>
                <input
                  id="pay-ref"
                  type="text"
                  className="nx-input nx-ref"
                  placeholder="e.g. NIP-983746251"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <Button type="submit" disabled={submitting || pendingInvoiceIds.has(activeInvoice.id)}>
                {submitting ? 'Sending...' : 'Submit for verification'}
              </Button>
              <span className="nx-small">An admin confirms the transfer, then the invoice is marked paid.</span>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
