import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Progress, StatCard, StatusPill } from '../../components/ui/Primitives';
import { PaymentsChart } from '../../components/admin/PaymentsChart';
import { buildMonthlyTotals } from '../../lib/payments';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';
import { fetchFlags, flagReasonLabel } from '../../lib/flags';

const NEW_REQUEST_STATUSES = ['request_submitted', 'submitted', 'pending_for_approval', 'under_review'];

function ageLabel(date) {
  const hours = Math.max(0, (Date.now() - new Date(date).getTime()) / 36e5);
  if (hours < 1) return 'under an hour';
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function AdminDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [flags, setFlags] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, amount_paid, effective_status, due_date, created_at, profiles!invoices_client_id_fkey(full_name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('payments')
        .select('id, amount, refunded_amount, status, created_at, paid_at, verified_at, invoices(invoice_number)')
        .order('created_at', { ascending: false }),
      supabase
        .from('projects')
        .select('id, title, status, progress_percent, deadline, assigned_employee_id, employee:profiles!projects_assigned_employee_id_fkey(full_name)')
        .eq('is_archived', false)
        .order('created_at', { ascending: false }),
      supabase.from('support_tickets').select('id, subject, created_at').eq('status', 'open').order('created_at', { ascending: true }),
      supabase
        .from('project_requests')
        .select('id, title, status, created_at')
        .in('status', NEW_REQUEST_STATUSES)
        .order('created_at', { ascending: false }),
      fetchFlags({ openOnly: true }),
    ]).then(([invRes, payRes, prjRes, tktRes, reqRes, flagRows]) => {
      if (!active) return;
      setInvoices(invRes.data || []);
      setPayments(payRes.data || []);
      setProjects(prjRes.data || []);
      setTickets(tktRes.data || []);
      setRequests(reqRes.data || []);
      setFlags(flagRows);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const now = new Date();
  const thisYear = now.getFullYear();
  const confirmed = payments.filter((p) => p.status === 'successful');
  const paidAt = (p) => new Date(p.verified_at || p.paid_at || p.created_at);
  const net = (p) => Number(p.amount || 0) - Number(p.refunded_amount || 0);
  const collectedYear = confirmed.filter((p) => paidAt(p).getFullYear() === thisYear).reduce((s, p) => s + net(p), 0);
  const collectedMonth = confirmed
    .filter((p) => paidAt(p).getFullYear() === thisYear && paidAt(p).getMonth() === now.getMonth())
    .reduce((s, p) => s + net(p), 0);

  const outstanding = invoices
    .filter((i) => i.effective_status !== 'cancelled')
    .reduce((s, i) => s + Math.max(Number(i.amount_due || 0) - Number(i.amount_paid || 0), 0), 0);
  const overdue = invoices.filter((i) => i.effective_status === 'overdue');

  const activeProjects = projects.filter((p) => p.status !== 'completed');
  const developerCount = new Set(activeProjects.map((p) => p.assigned_employee_id).filter(Boolean)).size;
  const pendingPayments = payments.filter((p) => p.status === 'pending');
  const projectTitles = Object.fromEntries(projects.map((p) => [p.id, p.title]));

  const needs = [
    flags.length > 0 && {
      key: 'flags',
      count: flags.length,
      title: flags.length === 1 ? 'Developer flag' : 'Developer flags',
      detail: flags
        .slice(0, 2)
        .map((f) => `${flagReasonLabel(f.reason)} on ${projectTitles[f.project_id] || 'a project'}`)
        .join(', '),
      to: '/admin/inquiries?tab=flags',
      tone: 'danger',
    },
    requests.length > 0 && {
      key: 'requests',
      count: requests.length,
      title: requests.length === 1 ? 'New project request' : 'New project requests',
      detail: requests.slice(0, 2).map((r) => r.title).join(', '),
      to: '/admin/requests',
    },
    pendingPayments.length > 0 && {
      key: 'payments',
      count: pendingPayments.length,
      title: pendingPayments.length === 1 ? 'Payment to confirm' : 'Payments to confirm',
      detail: pendingPayments
        .slice(0, 2)
        .map((p) => `${p.invoices?.invoice_number || 'Invoice'} · ${formatNaira(p.amount)}`)
        .join(', '),
      to: '/admin/payments',
    },
    overdue.length > 0 && {
      key: 'overdue',
      count: overdue.length,
      title: overdue.length === 1 ? 'Overdue invoice' : 'Overdue invoices',
      detail: overdue
        .slice(0, 2)
        .map((i) => `${i.invoice_number}${i.profiles?.full_name ? ` · ${i.profiles.full_name}` : ''}`)
        .join(', '),
      to: '/admin/invoices',
      tone: 'danger',
    },
    tickets.length > 0 && {
      key: 'tickets',
      count: tickets.length,
      title: tickets.length === 1 ? 'Open ticket' : 'Open tickets',
      detail: `Oldest waiting ${ageLabel(tickets[0].created_at)}`,
      to: '/admin/inquiries',
    },
  ].filter(Boolean);

  const today = now.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="nx-stack-lg">
      <div className="pt-head">
        <div>
          <div className="nx-small">{today}</div>
          <h1 style={{ marginTop: 4 }}>Control center</h1>
        </div>
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Link to="/admin/invoices">
            <Button variant="secondary">New invoice</Button>
          </Link>
          <Link to="/admin/requests">
            <Button variant="accent">
              {requests.length > 0 ? `Review ${requests.length} request${requests.length === 1 ? '' : 's'}` : 'Requests'}
            </Button>
          </Link>
        </div>
      </div>

      <div className="pt-stats">
        <StatCard
          tone="dark"
          money
          label={`Collected in ${thisYear}`}
          value={formatNaira(collectedYear)}
          helper={`${formatNaira(collectedMonth)} so far this month`}
        />
        <StatCard
          money
          tone={overdue.length > 0 ? 'alert' : undefined}
          label="Outstanding"
          value={formatNaira(outstanding)}
          helper={overdue.length > 0 ? `${overdue.length} overdue` : 'Nothing overdue'}
        />
        <StatCard
          label="Active projects"
          value={activeProjects.length}
          helper={developerCount > 0 ? `Across ${developerCount} developer${developerCount === 1 ? '' : 's'}` : 'No developers assigned'}
        />
        <StatCard
          label="Open tickets"
          value={tickets.length}
          helper={tickets.length > 0 ? `Oldest ${ageLabel(tickets[0].created_at)}` : 'All answered'}
        />
      </div>

      <div className="pt-split">
        <Card className="pt-main nx-stack-sm">
          <div className="pt-card-head">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Payments received</h2>
            <span className="nx-small">Last 6 months</span>
          </div>
          <PaymentsChart data={buildMonthlyTotals(payments)} />
        </Card>

        <Card className="pt-side nx-stack-sm">
          <div className="pt-card-head">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Needs you</h2>
            {needs.length > 0 && <span className="nx-pill nx-pill-new">{needs.reduce((s, n) => s + n.count, 0)}</span>}
          </div>
          {loaded && needs.length === 0 ? (
            <div className="nx-empty" style={{ padding: '24px 16px' }}>
              <strong style={{ color: 'var(--nx-text)' }}>All clear</strong>
              <span className="nx-small">Nothing is waiting on you.</span>
            </div>
          ) : (
            <div className="ad-needs">
              {needs.map((n) => (
                <Link key={n.key} to={n.to} className={`ad-need ${n.tone === 'danger' ? 'is-danger' : ''}`}>
                  <span className="ad-need-count">{n.count}</span>
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <strong>{n.title}</strong>
                    <span className="ad-need-detail">{n.detail}</span>
                  </span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="nx-stack-sm">
        <div className="pt-card-head">
          <h2 className="nx-card-title" style={{ margin: 0 }}>Active projects</h2>
          <Link to="/admin/projects">All projects</Link>
        </div>
        {activeProjects.length === 0 ? (
          <div className="nx-empty" style={{ padding: '24px 16px' }}>
            <strong style={{ color: 'var(--nx-text)' }}>No active builds</strong>
            <span className="nx-small">Approve a request to start one.</span>
          </div>
        ) : (
          <div className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Developer</th>
                  <th style={{ minWidth: 140 }}>Progress</th>
                  <th>Deadline</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeProjects.slice(0, 6).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/admin/projects/${p.id}`} className="ad-link">{p.title}</Link>
                    </td>
                    <td>{p.employee?.full_name || <span className="nx-muted">Unassigned</span>}</td>
                    <td><Progress value={p.progress_percent} /></td>
                    <td>{p.deadline ? formatDate(p.deadline) : <span className="nx-muted">Not set</span>}</td>
                    <td><StatusPill status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
