import { useCallback, useEffect, useState } from 'react';
import { Button, PageHeader, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';
import { useConfirm } from '../../components/ui/useConfirm';

const METHOD_LABELS = { bank_transfer: 'Bank transfer', card: 'Card', other: 'Other' };
const STATUS_LABELS = { pending: 'Waiting', successful: 'Confirmed', failed: 'Rejected', refunded: 'Refunded' };

function isThisMonth(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

function stamp(date) {
  return new Date(date).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function AdminPaymentsPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadPayments = useCallback(async () => {
    const full = await supabase
      .from('payments')
      .select('id, amount, refunded_amount, status, payment_method, reference, created_at, paid_at, verified_at, invoices(invoice_number), profiles!payments_client_id_fkey(full_name, company_name)')
      .order('created_at', { ascending: false });
    if (!full.error) {
      setPayments(full.data || []);
      return;
    }
    const basic = await supabase
      .from('payments')
      .select('id, amount, refunded_amount, status, created_at, paid_at, verified_at, invoices(invoice_number), profiles!payments_client_id_fkey(full_name)')
      .order('created_at', { ascending: false });
    setPayments(basic.data || []);
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const run = async (id, change) => {
    setBusyId(id);
    setErrorMsg('');
    const { error } = await supabase.from('payments').update(change).eq('id', id);
    setBusyId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadPayments();
  };

  const handleConfirm = async (p) => {
    const ok = await confirm({
      title: `Confirm ${formatNaira(p.amount)} received?`,
      body: 'Only confirm after you see this money in the bank account. The invoice will update for the client.',
      confirmLabel: 'Yes, received',
    });
    if (!ok) return;
    const now = new Date().toISOString();
    run(p.id, { status: 'successful', paid_at: now, verified_at: now, verified_by: user?.id || null });
  };
  const handleReject = async (p) => {
    const ok = await confirm({
      title: 'Reject this payment?',
      body: `Use this when ${formatNaira(p.amount)} did not arrive. The client will see it as rejected.`,
      confirmLabel: 'Reject payment',
      tone: 'danger',
    });
    if (ok) run(p.id, { status: 'failed' });
  };
  const handleRefund = async (p) => {
    const ok = await confirm({
      title: `Refund ${formatNaira(p.amount)}?`,
      body: `Record this only after the money has been sent back to ${who(p)}. This cannot be undone here.`,
      confirmLabel: 'Record refund',
      tone: 'danger',
    });
    if (ok) await run(p.id, { status: 'refunded', refunded_amount: p.amount });
  };

  const pending = payments.filter((p) => p.status === 'pending');
  const history = payments.filter((p) => p.status !== 'pending');
  const confirmedMonth = payments
    .filter((p) => p.status === 'successful' && isThisMonth(p.verified_at || p.paid_at || p.created_at))
    .reduce((s, p) => s + Number(p.amount || 0), 0);
  const refunded = payments.reduce((s, p) => s + Number(p.refunded_amount || 0), 0);
  const who = (p) => p.profiles?.company_name || p.profiles?.full_name || 'Client';

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
      <PageHeader title="Payments" description="Check transfers against your bank before confirming." />

      <div className="nx-grid-3">
        <StatCard tone={pending.length > 0 ? 'alert' : undefined} label="Waiting for you" value={pending.length} />
        <StatCard money label="Confirmed this month" value={formatNaira(confirmedMonth)} />
        <StatCard money label="Refunded" value={formatNaira(refunded)} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}

      {pending.length > 0 && (
        <div className="ad-pay-grid">
          {pending.map((p) => (
            <article key={p.id} className="nx-card ad-pay">
              <div className="nx-row-between">
                <span className="nx-pill nx-pill-pending">Waiting for you</span>
                <span className="nx-small">{stamp(p.created_at)}</span>
              </div>
              <div className="ad-pay-amount nx-money">{formatNaira(p.amount)}</div>
              <div className="nx-small">
                <span className="nx-ref">{p.invoices?.invoice_number || 'No invoice'}</span> · {who(p)}
              </div>
              <div className="ad-facts">
                <div><span>Method</span><strong>{METHOD_LABELS[p.payment_method] || 'Not given'}</strong></div>
                <div><span>Reference</span><strong className="nx-ref">{p.reference || 'None'}</strong></div>
              </div>
              <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                <Button variant="primary" disabled={busyId === p.id} onClick={() => handleConfirm(p)}>Confirm received</Button>
                <Button variant="ghost" className="ad-danger-text" disabled={busyId === p.id} onClick={() => handleReject(p)}>Reject</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="nx-stack-sm">
        <h2 className="nx-card-title" style={{ margin: 0 }}>History</h2>
        {history.length === 0 ? (
          <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No payments yet</strong></div>
        ) : (
          <div className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="nx-ref">{p.invoices?.invoice_number || '—'}</td>
                    <td>{who(p)}</td>
                    <td className="nx-money">{formatNaira(p.amount)}</td>
                    <td>{METHOD_LABELS[p.payment_method] || '—'}</td>
                    <td>{formatDate(p.verified_at || p.paid_at || p.created_at)}</td>
                    <td><StatusPill status={p.status} label={STATUS_LABELS[p.status]} /></td>
                    <td>
                      {p.status === 'successful' && (
                        <button type="button" className="nx-link-action" disabled={busyId === p.id} onClick={() => handleRefund(p)}>
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
