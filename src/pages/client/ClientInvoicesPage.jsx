import { useEffect, useRef, useState } from 'react';
import { Button, Card, DataTable, StatCard, StatusPill } from '../../components/ui/Primitives';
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
      `Payment submitted for ${targetInvoice.invoice_number}. Admin will verify shortly.`
    );
    await loadInvoices();
  };

  const totalBilled = invoices.reduce((s, i) => s + Number(i.amount_due), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.amount_paid), 0);
  const totalBalance = Math.max(totalBilled - totalPaid, 0);

  const columns = [
    { key: 'invoice', label: 'Invoice', render: (i) => i.invoice_number },
    { key: 'project', label: 'Project', render: (i) => i.projects?.title || '—' },
    { key: 'amount', label: 'Amount', render: (i) => formatNaira(i.amount_due) },
    {
      key: 'balance',
      label: 'Balance',
      render: (i) => formatNaira(Math.max(Number(i.amount_due) - Number(i.amount_paid), 0)),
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
          <Button
            size="sm"
            variant="primary"
            disabled={isPending || submitting}
            onClick={() => openPaymentForm(i)}
          >
            {isPending ? 'Pending Verification' : 'Submit Payment'}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Invoices &amp; payments</h1>
      <div className="nx-grid-3">
        <StatCard label="Total billed" value={formatNaira(totalBilled)} />
        <StatCard label="Paid" value={formatNaira(totalPaid)} />
        <StatCard label="Balance" value={formatNaira(totalBalance)} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}

      <DataTable columns={columns} rows={invoices} emptyTitle="No invoices found" />

      {activeInvoice && (
        <Card className="nx-stack-md" style={{ maxWidth: 520 }}>
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Submit payment — {activeInvoice.invoice_number}
            </h2>
            <Button
              size="sm"
              variant="ghost"
              disabled={submitting}
              onClick={() => setActiveInvoice(null)}
            >
              Close
            </Button>
          </div>

          <form onSubmit={handlePaymentSubmit} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="pay-amount">
                Amount paid (NGN)
              </label>
              <input
                id="pay-amount"
                type="number"
                min="1"
                step="0.01"
                className="nx-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="pay-method">
                Payment method
              </label>
              <select
                id="pay-method"
                className="nx-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={submitting}
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="pay-ref">
                Transfer / transaction reference
              </label>
              <input
                id="pay-ref"
                type="text"
                className="nx-input"
                placeholder="e.g. NIP-983746251"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <Button type="submit" disabled={submitting || pendingInvoiceIds.has(activeInvoice.id)}>
              {submitting ? 'Submitting...' : 'Confirm Payment Submission'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}