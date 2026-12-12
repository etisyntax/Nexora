import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Progress, StatCard, StatusPill } from '../../components/ui/Primitives';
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
      // Completed builds live under My projects; the overview tracks work in flight.
      setProjects((projRes.data || []).filter((proj) => proj.status !== 'completed'));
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
      title: `Invoice ${inv.invoice_number}: ${String(inv.effective_status || '').replace(/_/g, ' ')}`,
      message: `${formatNaira(inv.amount_due)}${inv.due_date ? ` · Due ${formatDate(inv.due_date)}` : ''}`,
    })),
    ...projects.slice(0, 2).map((proj) => ({
      id: `proj-${proj.id}`,
      title: proj.title,
      message: `${proj.progress_percent || 0}% complete`,
    })),
  ].slice(0, 4);

  const recentUpdates = notifications.length > 0 ? notifications : fallbackUpdates;

  const firstName = (profile?.full_name || 'there').split(' ')[0];
  const nextDue = invoices
    .filter(
      (inv) =>
        !['paid', 'cancelled'].includes(inv.effective_status) &&
        inv.due_date &&
        Number(inv.amount_due || 0) - Number(inv.amount_paid || 0) > 0
    )
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))[0];
  const today = new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="nx-stack-lg">
      <div className="pt-head">
        <div>
          <div className="nx-small">{today}</div>
          <h1 style={{ marginTop: 4 }}>Welcome back, {firstName}</h1>
        </div>
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Link to="/client/invoices">
            <Button variant="secondary">Billing</Button>
          </Link>
          <Link to="/client/requests">
            <Button variant="accent">New project request</Button>
          </Link>
        </div>
      </div>

      {nextDue && (
        <div className={`pt-banner ${nextDue.effective_status === 'overdue' ? 'is-danger' : ''}`}>
          <span>
            <strong className="nx-ref">{nextDue.invoice_number}</strong> for{' '}
            <span className="nx-money">{formatNaira(Number(nextDue.amount_due || 0) - Number(nextDue.amount_paid || 0))}</span>{' '}
            {nextDue.effective_status === 'overdue' ? 'is overdue.' : `is due ${formatDate(nextDue.due_date)}.`}
          </span>
          <Link to="/client/invoices">
            <Button variant="primary" size="sm">Pay now</Button>
          </Link>
        </div>
      )}

      <div className="pt-stats">
        <StatCard
          tone="dark"
          money
          label="Outstanding balance"
          value={formatNaira(outstandingBalance)}
          helper={overdueCount > 0 ? `${overdueCount} overdue` : 'Nothing overdue'}
        />
        <StatCard label="Active projects" value={projects.length} />
        <StatCard label="Pending requests" value={requestsCount} />
        <StatCard label="Unread updates" value={unreadCount} />
      </div>

      <div className="pt-split">
        <Card className="pt-main nx-stack-sm">
          <div className="pt-card-head">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Your builds</h2>
            {projects.length > 0 && <Link to="/client/projects">All projects</Link>}
          </div>

          {projects.length === 0 ? (
            <div className="nx-empty">
              <strong style={{ color: 'var(--nx-text)' }}>No active projects yet</strong>
              <span className="nx-small">Send a brief to get a scoped Naira quote.</span>
              <Link to="/client/requests">
                <Button variant="primary" size="sm">Start your first project</Button>
              </Link>
            </div>
          ) : (
            <div className="pt-list">
              {projects.slice(0, 4).map((proj) => (
                <Link key={proj.id} to={`/client/projects/${proj.id}`} className="pt-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                  <div className="nx-row-between">
                    <span className="pt-list-title" style={{ fontFamily: 'var(--nx-font-display)', fontSize: '1.1rem' }}>{proj.title}</span>
                    <StatusPill status={proj.status} />
                  </div>
                  <Progress value={proj.progress_percent} />
                  <span className="pt-list-meta">
                    {proj.deadline ? `Target ${formatDate(proj.deadline)}` : 'Timeline agreed in scope'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <div className="pt-side nx-stack-md">
          <Card className="nx-stack-sm">
            <div className="pt-card-head">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Invoices</h2>
              <Link to="/client/invoices">View all</Link>
            </div>
            {invoices.length === 0 ? (
              <div className="nx-empty" style={{ padding: '20px 16px' }}>
                <span className="nx-small">Invoices appear here once work begins.</span>
              </div>
            ) : (
              <div className="pt-list">
                {invoices.slice(0, 3).map((inv) => (
                  <div key={inv.id} className="pt-list-item">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title nx-ref">{inv.invoice_number}</div>
                      <div className="pt-list-meta">
                        <span className="nx-money">{formatNaira(inv.amount_due)}</span>
                        {inv.due_date ? ` · Due ${formatDate(inv.due_date)}` : ''}
                      </div>
                    </div>
                    <StatusPill status={inv.effective_status} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="nx-stack-sm">
            <div className="pt-card-head">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Activity</h2>
              {unreadCount > 0 && <span className="nx-pill nx-pill-new">{unreadCount} new</span>}
            </div>
            {recentUpdates.length === 0 ? (
              <div className="nx-empty" style={{ padding: '20px 16px' }}>
                <span className="nx-small">Updates on your projects and invoices show up here.</span>
              </div>
            ) : (
              <div className="pt-list">
                {recentUpdates.map((n) => (
                  <div key={n.id} className="pt-list-item" style={{ alignItems: 'flex-start' }}>
                    <span className="pt-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />
                      </svg>
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title" style={{ fontSize: '0.9rem' }}>{n.title}</div>
                      <div className="pt-list-meta">{n.message}</div>
                    </div>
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
