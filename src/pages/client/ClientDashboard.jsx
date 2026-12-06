import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatNaira } from '../../lib/formatters';

export function ClientDashboard() {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState([]);
  const [requestsCount, setRequestsCount] = useState(0);
  const [invoices, setInvoices] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    Promise.all([
      supabase
        .from('projects')
        .select('id, title, status, progress_percent')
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
        .select('id, invoice_number, amount_due, amount_paid, effective_status')
        .eq('client_id', user.id)
        .eq('is_archived', false),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false),
    ]).then(([projRes, reqRes, invRes, notifRes]) => {
      if (!active) return;
      setProjects(projRes.data || []);
      setRequestsCount(reqRes.count || 0);
      setInvoices(invRes.data || []);
      setUnreadCount(notifRes.count || 0);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const outstandingBalance = invoices.reduce(
    (sum, inv) => sum + Math.max(Number(inv.amount_due) - Number(inv.amount_paid), 0),
    0
  );
  const overdueCount = invoices.filter((inv) => inv.effective_status === 'overdue').length;

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>
            Welcome back, {(profile?.full_name || 'there').split(' ')[0]}
          </h1>
        </div>
        <Link to="/client/requests">
          <Button variant="primary">New Project Request</Button>
        </Link>
      </div>

      <div className="nx-grid-4">
        <StatCard label="Active projects" value={projects.length} />
        <StatCard label="Pending requests" value={requestsCount} />
        <StatCard
          label="Outstanding balance"
          value={formatNaira(outstandingBalance)}
          helper={overdueCount > 0 ? `${overdueCount} overdue` : 'All current'}
        />
        <StatCard label="Unread notifications" value={unreadCount} />
      </div>

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              My projects
            </h2>
            {projects.length > 0 && (
              <Link to="/client/projects" className="nx-small">
                View all
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="nx-empty nx-stack-sm" style={{ alignItems: 'center' }}>
              <div style={{ fontWeight: 600, color: 'var(--nx-text)' }}>
                No active projects yet
              </div>
              <p className="nx-small" style={{ margin: 0, maxWidth: 320 }}>
                Once your project request is approved, live milestones, deliverables, and progress appear here.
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
            projects.slice(0, 4).map((proj) => (
              <div key={proj.id} className="nx-row-between">
                <div>
                  <Link to={`/client/projects/${proj.id}`} style={{ fontWeight: 600 }}>
                    {proj.title}
                  </Link>
                  <div className="nx-small">{proj.progress_percent}% complete</div>
                </div>
                <StatusPill status={proj.status} />
              </div>
            ))
          )}
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title" style={{ margin: 0 }}>
            Recent updates
          </h2>
          <div className="nx-empty nx-stack-sm" style={{ alignItems: 'center' }}>
            <div style={{ fontWeight: 600, color: 'var(--nx-text)' }}>
              Nothing new to review
            </div>
            <p className="nx-small" style={{ margin: 0, maxWidth: 320 }}>
              Milestone updates, new invoices, and shared project files will show up here automatically.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}