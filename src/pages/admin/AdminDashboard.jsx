import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DataTable, StatCard } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

export function AdminDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [activeProjectsCount, setActiveProjectsCount] = useState(0);
  const [openTicketsCount, setOpenTicketsCount] = useState(0);
  const [pendingRequests, setPendingRequests] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('invoices_with_current_status').select('amount_due, amount_paid'),
      supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .eq('is_archived', false),
      supabase
        .from('support_tickets')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'open'),
      supabase
        .from('project_requests')
        .select(
          'id, title, estimated_budget, profiles!project_requests_client_id_fkey(full_name), services(title)'
        )
        .in('status', ['request_submitted', 'under_review'])
        .order('created_at', { ascending: false }),
    ]).then(([invRes, prjRes, tktRes, reqRes]) => {
      if (!active) return;
      setInvoices(invRes.data || []);
      setActiveProjectsCount(prjRes.count || 0);
      setOpenTicketsCount(tktRes.count || 0);
      setPendingRequests(reqRes.data || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const collected = invoices.reduce((s, i) => s + Number(i.amount_paid), 0);
  const outstanding = invoices.reduce(
    (s, i) => s + Math.max(Number(i.amount_due) - Number(i.amount_paid), 0),
    0
  );

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Control center</h1>
      <div className="nx-grid-4">
        <StatCard label="Revenue collected" value={formatNaira(collected)} />
        <StatCard label="Outstanding" value={formatNaira(outstanding)} />
        <StatCard label="Active projects" value={activeProjectsCount} />
        <StatCard label="Open tickets" value={openTicketsCount} />
      </div>

      <Card className="nx-stack-md">
        <h2 className="nx-card-title">Pending requests</h2>
        <DataTable
          columns={[
            { key: 'title', label: 'Request', render: (r) => <strong>{r.title}</strong> },
            { key: 'client', label: 'Client', render: (r) => r.profiles?.full_name || '—' },
            { key: 'service', label: 'Service', render: (r) => r.services?.title || '—' },
            {
              key: 'budget',
              label: 'Budget',
              render: (r) => (r.estimated_budget != null ? formatNaira(r.estimated_budget) : '—'),
            },
            {
              key: 'action',
              label: '',
              render: (r) => (
                <Link to={`/admin/requests?focus=${r.id}`}>
                  <Button size="sm" variant="primary">
                    Review
                  </Button>
                </Link>
              ),
            },
          ]}
          rows={pendingRequests}
          emptyTitle="No pending requests"
        />
      </Card>
    </div>
  );
}