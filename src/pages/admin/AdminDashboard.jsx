import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DataTable, StatCard, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function AdminDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [activeProjectsCount, setActiveProjectsCount] = useState(0);
  const [openTicketsCount, setOpenTicketsCount] = useState(0);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [recentProjects, setRecentProjects] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, amount_paid, effective_status, created_at')
        .order('created_at', { ascending: false }),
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
          'id, title, estimated_budget, status, profiles!project_requests_client_id_fkey(full_name), services(title)'
        )
        .in('status', ['request_submitted', 'under_review'])
        .order('created_at', { ascending: false }),
      supabase
        .from('projects')
        .select('id, title, status, progress_percent, deadline')
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(4),
    ]).then(([invRes, prjRes, tktRes, reqRes, recentPrjRes]) => {
      if (!active) return;
      setInvoices(invRes.data || []);
      setActiveProjectsCount(prjRes.count || 0);
      setOpenTicketsCount(tktRes.count || 0);
      setPendingRequests(reqRes.data || []);
      setRecentProjects(recentPrjRes.data || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const collected = invoices.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
  const outstanding = invoices.reduce(
    (s, i) => s + Math.max(Number(i.amount_due || 0) - Number(i.amount_paid || 0), 0),
    0
  );
  const totalBilled = collected + outstanding;
  const collectionRate = totalBilled > 0 ? Math.round((collected / totalBilled) * 100) : 0;

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>Control center</h1>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Live overview of client requests, active builds, and Naira collections.
          </p>
        </div>
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Link to="/admin/requests">
            <Button variant="secondary" size="sm">
              Review Requests
            </Button>
          </Link>
          <Link to="/admin/invoices">
            <Button variant="primary" size="sm">
              Manage Invoices
            </Button>
          </Link>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="nx-grid-4">
        <StatCard label="Revenue collected" value={formatNaira(collected)} />
        <StatCard label="Outstanding balance" value={formatNaira(outstanding)} />
        <StatCard label="Active projects" value={activeProjectsCount} />
        <StatCard label="Open tickets" value={openTicketsCount} />
      </div>

      {/* Revenue Collection Bar + Active Builds Snapshot */}
      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Billing &amp; collection health
            </h2>
            <span className="nx-small" style={{ fontWeight: 700, color: 'var(--nx-text)' }}>
              {collectionRate}% collected
            </span>
          </div>

          <div
            style={{
              height: 10,
              borderRadius: 999,
              background: 'var(--nx-surface-tinted)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${collectionRate}%`,
                height: '100%',
                background: 'var(--nx-accent)',
                borderRadius: 999,
                transition: 'width 0.3s ease',
              }}
            />
          </div>

          <div className="nx-row-between" style={{ fontSize: '0.88rem' }}>
            <span className="nx-muted">
              Total billed: <strong style={{ color: 'var(--nx-text)' }}>{formatNaira(totalBilled)}</strong>
            </span>
            <span className="nx-muted">
              Invoices issued: <strong style={{ color: 'var(--nx-text)' }}>{invoices.length}</strong>
            </span>
          </div>

          {invoices.length === 0 ? (
            <div className="nx-empty" style={{ padding: '16px' }}>
              No invoices issued yet. Approved projects can be billed from the Invoices tab.
            </div>
          ) : (
            <div className="nx-stack-sm">
              {invoices.slice(0, 3).map((inv) => (
                <div key={inv.id} className="nx-row-between" style={{ fontSize: '0.88rem' }}>
                  <span>
                    <strong>{inv.invoice_number}</strong> • {formatNaira(inv.amount_due)}
                  </span>
                  <StatusPill status={inv.effective_status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="nx-stack-md">
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Active builds
            </h2>
            <Link to="/admin/projects" className="nx-small">
              All projects
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="nx-empty" style={{ padding: '20px 16px' }}>
              No active builds yet. Approve a client request below to launch a project workspace.
            </div>
          ) : (
            <div className="nx-stack-md">
              {recentProjects.map((proj) => (
                <div key={proj.id} className="nx-stack-sm">
                  <div className="nx-row-between">
                    <Link to={`/admin/projects/${proj.id}`} style={{ fontWeight: 600 }}>
                      {proj.title}
                    </Link>
                    <StatusPill status={proj.status} />
                  </div>
                  <div className="nx-row-between">
                    <span className="nx-small">
                      Progress: {proj.progress_percent}%
                      {proj.deadline ? ` • Due ${formatDate(proj.deadline)}` : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Pending Requests Table */}
      <Card className="nx-stack-md">
        <div className="nx-row-between">
          <h2 className="nx-card-title" style={{ margin: 0 }}>
            Pending project requests
          </h2>
          <Link to="/admin/requests" className="nx-small">
            View queue
          </Link>
        </div>

        <DataTable
          columns={[
            { key: 'title', label: 'Request', render: (r) => <strong>{r.title}</strong> },
            { key: 'client', label: 'Client', render: (r) => r.profiles?.full_name || '—' },
            { key: 'service', label: 'Service', render: (r) => r.services?.title || '—' },
            {
              key: 'budget',
              label: 'Estimated budget',
              render: (r) => (r.estimated_budget != null ? formatNaira(r.estimated_budget) : '—'),
            },
            {
              key: 'status',
              label: 'Status',
              render: (r) => <StatusPill status={r.status} />,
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
          emptyTitle="No pending requests awaiting review"
        />
      </Card>
    </div>
  );
}