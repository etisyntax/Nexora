import { useEffect, useState } from 'react';
import { Button, DataTable, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

export function AdminPaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);

  const loadPayments = async () => {
    const { data } = await supabase
      .from('payments')
      .select(
        'id, amount, refunded_amount, status, invoices(invoice_number), profiles!payments_client_id_fkey(full_name)'
      )
      .order('created_at', { ascending: false });
    setPayments(data || []);
  };

  useEffect(() => {
    void loadPayments();
  }, []);

  const handleVerify = async (paymentId) => {
    if (!user?.id) return;
    await supabase
      .from('payments')
      .update({
        status: 'successful',
        paid_at: new Date().toISOString(),
        verified_at: new Date().toISOString(),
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
  const refundedTotal = payments.reduce((s, p) => s + Number(p.refunded_amount || 0), 0);

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Payments</h1>
      <div className="nx-grid-3">
        <StatCard label="Pending verification" value={pendingCount} />
        <StatCard label="Verified this month" value={formatNaira(0)} />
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