import { useEffect, useState } from 'react';
import { Button, DataTable, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

function isInCurrentMonth(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function AdminPaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);

  const loadPayments = async () => {
    const { data } = await supabase
      .from('payments')
      .select(
        'id, amount, refunded_amount, status, created_at, paid_at, verified_at, invoices(invoice_number), profiles!payments_client_id_fkey(full_name)'
      )
      .order('created_at', { ascending: false });
    setPayments(data || []);
  };

  useEffect(() => {
    void loadPayments();
  }, []);

  const handleVerify = async (paymentId) => {
    if (!user?.id) return;
    const nowIso = new Date().toISOString();
    await supabase
      .from('payments')
      .update({
        status: 'successful',
        paid_at: nowIso,
        verified_at: nowIso,
        verified_by: user.id,
      })
      .eq('id', paymentId);
    await loadPayments();
  };

  const handleMarkFailed = async (paymentId) => {
    await supabase.from('payments').update({ status: 'failed' }).eq('id', paymentId);
    await loadPayments();
  };

  const handleRefund = async (payment) => {
    await supabase
      .from('payments')
      .update({ status: 'refunded', refunded_amount: payment.amount })
      .eq('id', payment.id);
    await loadPayments();
  };

  const pendingCount = payments.filter((p) => p.status === 'pending').length;

  const verifiedThisMonthTotal = payments
    .filter((p) => {
      if (p.status !== 'successful') return false;
      const effectiveDate = p.verified_at || p.paid_at || p.created_at;
      return isInCurrentMonth(effectiveDate);
    })
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const refundedTotal = payments.reduce((sum, p) => sum + Number(p.refunded_amount || 0), 0);

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Payments</h1>
      <div className="nx-grid-3">
        <StatCard label="Pending verification" value={pendingCount} />
        <StatCard label="Verified this month" value={formatNaira(verifiedThisMonthTotal)} />
        <StatCard label="Refunded" value={formatNaira(refundedTotal)} />
      </div>

      <DataTable
        columns={[
          { key: 'inv', label: 'Invoice', render: (p) => p.invoices?.invoice_number || '—' },
          { key: 'client', label: 'Client', render: (p) => p.profiles?.full_name || '—' },
          { key: 'amount', label: 'Amount', render: (p) => formatNaira(p.amount) },
          { key: 'status', label: 'Status', render: (p) => <StatusPill status={p.status} /> },
          {
            key: 'actions',
            label: 'Actions',
            render: (p) => (
              <div className="nx-row">
                {p.status === 'pending' && (
                  <>
                    <Button size="sm" variant="primary" onClick={() => handleVerify(p.id)}>
                      Verify
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleMarkFailed(p.id)}>
                      Mark failed
                    </Button>
                  </>
                )}
                {p.status === 'successful' && (
                  <Button size="sm" variant="secondary" onClick={() => handleRefund(p)}>
                    Refund
                  </Button>
                )}
              </div>
            ),
          },
        ]}
        rows={payments}
        emptyTitle="No payment records"
      />
    </div>
  );
}