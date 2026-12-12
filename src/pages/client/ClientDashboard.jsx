import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function ClientDashboard() {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState([]);
  const [requestsCount, setRequestsCount] = useState(0);
  const [invoices, setInvoices] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    Promise.all([
      supabase
        .from('projects')
        .select('id, title, status, progress_percent, deadline')
        .eq('client_id', user.id)
        .eq('is_archived', false)
        .order('created_at', { ascending: false }),
      supabase
        .from('project_requests')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', user.id)
        .in('status', ['request_submitted', 'under_review']),
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, amount_paid, due_date, effective_status')
        .eq('client_id', user.id)
        .eq('is_archived', false)
        .order('created_at', { ascending: false }),
      supabase
        .from('notifications')
        .select('id, title, message, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(4),
    ]).then(([projRes, reqRes, invRes, notifRes]) => {
      if (!active) return;
      setProjects(projRes.data || []);
      setRequestsCount(reqRes.count || 0);
      setInvoices(invRes.data || []);
      setNotifications(notifRes.error ? [] : notifRes.data || []);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const outstandingBalance = invoices.reduce(
    (sum, inv) => sum + Math.max(Number(inv.amount_due || 0) - Number(inv.amount_paid || 0), 0),
    0
  );
  const overdueCount = invoices.filter((inv) => inv.effective_status === 'overdue').length;
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const fallbackUpdates = [
    ...invoices.slice(0, 2).map((inv) => ({
      id: `inv-${inv.id}`,
      title: `Invoice ${inv.invoice_number} — ${inv.effective_status}`,
      message: `${formatNaira(inv.amount_due)}${inv.due_date ? ` • Due ${formatDate(inv.due_date)}` : ''}`,
    })),
    ...projects.slice(0, 2).map((proj) => ({
      id: `proj-${proj.id}`,
      title: `${proj.title} (${proj.status})`,
      message: `${proj.progress_percent || 0}% complete`,
    })),
  ].slice(0, 4);

  const recentUpdates = notifications.length > 0 ? notifications : fallbackUpdates;

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>
            Welcome back, {(profile?.full_name || 'there').split(' ')[0]}
          </h1>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Track active builds, review deliverables, and manage your Naira invoices.
          </p>
        </div>
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Link to="/client/invoices">
            <Button variant="secondary" size="sm">
              Billing &amp; Invoices
            </Button>
          </Link>
          <Link to="/client/requests">
            <Button variant="primary" size="sm">
              New Project Request
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="nx-grid-4">
        <StatCard label="Active projects" value={projects.length} />
        <StatCard label="Pending requests" value={requestsCount} />
        <StatCard
          label="Outstanding balance"
          value={formatNaira(outstandingBalance)}
          helper={overdueCount > 0 ? `${overdueCount} overdue` : 'All current'}
        />
        <StatCard label="Unread updates" value={unreadCount} />
      </div>

      {/* Main Split: Active Build Tracker + Invoices & Recent Activity */}
      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Project delivery tracker
            </h2>
            {projects.length > 0 && (
              <Link to="/client/projects" className="nx-small">
                All projects
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="nx-empty nx-stack-sm" style={{ alignItems: 'center' }}>
              <div style={{ fontWeight: 600, color: 'var(--nx-text)' }}>
                No active projects yet
              </div>
              <p className="nx-small" style={{ margin: 0, maxWidth: 320 }}>
                Submit a brief to receive a scoped Naira quote, milestone schedule, and live build workspace.
              </p>
              <div style={{ marginTop: 6 }}>
                <Link to="/client/requests">
                  <Button variant="primary" size="sm">
                    Start your first project
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="nx-stack-md">
              {projects.slice(0, 4).map((proj) => (
                <div
                  key={proj.id}
                  className="nx-stack-sm"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--nx-bg)',
                    border: '1px solid var(--nx-border)',
                  }}
                >
                  <div className="nx-row-between">
                    <Link to={`/client/projects/${proj.id}`} style={{ fontWeight: 700 }}>
                      {proj.title}
                    </Link>
                    <StatusPill status={proj.status} />
                  </div>

                  <div
                    style={{
                      height: 7,
                      borderRadius: 999,
                      background: 'var(--nx-surface-tinted)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${proj.progress_percent || 0}%`,
                        height: '100%',
                        background: 'var(--nx-primary)',
                        borderRadius: 999,
                      }}
                    />
                  </div>

                  <div className="nx-row-between nx-small">
                    <span>{proj.progress_percent || 0}% complete</span>
                    <span>{proj.deadline ? `Target: ${formatDate(proj.deadline)}` : 'Timeline active'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="nx-stack-md">
          <Card className="nx-stack-md">
            <div className="nx-row-between">
              <h2 className="nx-card-title" style={{ margin: 0 }}>
                Recent invoices
              </h2>
              <Link to="/client/invoices" className="nx-small">
                View ledger
              </Link>
            </div>

            {invoices.length === 0 ? (
              <div className="nx-empty" style={{ padding: '20px 16px' }}>
                No invoices issued yet. Milestone invoices will appear here once work begins.
              </div>
            ) : (
              <div className="nx-stack-sm">
                {invoices.slice(0, 3).map((inv) => (
                  <div
                    key={inv.id}
                    className="nx-row-between"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--nx-border)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                        {inv.invoice_number}
                      </div>
                      <div className="nx-small">
                        {formatNaira(inv.amount_due)}
                        {inv.due_date ? ` • Due ${formatDate(inv.due_date)}` : ''}
                      </div>
                    </div>
                    <StatusPill status={inv.effective_status} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Recent updates
            </h2>

            {recentUpdates.length === 0 ? (
              <div className="nx-empty" style={{ padding: '20px 16px' }}>
                Milestone approvals, file uploads, and billing alerts appear here automatically.
              </div>
            ) : (
              <div className="nx-stack-sm">
                {recentUpdates.map((n) => (
                  <div key={n.id} style={{ fontSize: '0.88rem' }}>
                    <strong>{n.title}</strong>
                    <div className="nx-small">{n.message}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}