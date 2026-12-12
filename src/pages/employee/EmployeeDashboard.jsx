import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, StatCard, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';

export function EmployeeDashboard() {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState([]);
  const [inquiriesCount, setInquiriesCount] = useState(0);
  const [announcements, setAnnouncements] = useState([]);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    Promise.all([
      supabase
        .from('projects')
        .select('id, title, progress_percent, deadline, status')
        .eq('assigned_employee_id', user.id)
        .eq('is_archived', false)
        .order('deadline', { ascending: true }),
      supabase
        .from('public_inquiries')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new'),
      supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5),
    ]).then(([pRes, iRes, aRes]) => {
      if (!active) return;
      setProjects(pRes.data || []);
      setInquiriesCount(iRes.count || 0);
      setAnnouncements(aRes.data || []);
    });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dueThisWeekCount = projects.filter((p) => {
    if (!p.deadline || p.status === 'completed') return false;
    const d = new Date(p.deadline);
    return d >= now && d <= nextWeek;
  }).length;

  const avgProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce((sum, p) => sum + Number(p.progress_percent || 0), 0) / projects.length
        )
      : 0;

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>
            Good morning, {(profile?.full_name || 'Team').split(' ')[0]}
          </h1>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Assigned delivery queue, upcoming deadlines, and incoming client inquiries.
          </p>
        </div>
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Link to="/employee/projects">
            <Button variant="primary" size="sm">
              My Delivery Queue
            </Button>
          </Link>
          <Link to="/employee/inquiries">
            <Button variant="secondary" size="sm">
              Public Inquiries
            </Button>
          </Link>
        </div>
      </div>

      {/* Execution KPIs */}
      <div className="nx-grid-4">
        <StatCard label="Assigned builds" value={projects.length} />
        <StatCard label="Due within 7 days" value={dueThisWeekCount} />
        <StatCard label="Average completion" value={`${avgProgress}%`} />
        <StatCard label="New inquiries" value={inquiriesCount} />
      </div>

      {/* Deadline-Sorted Delivery Queue + Team Notices */}
      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Delivery queue &amp; deadlines
            </h2>
            {projects.length > 0 && (
              <Link to="/employee/projects" className="nx-small">
                Open workspace
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="nx-empty nx-stack-sm" style={{ alignItems: 'center' }}>
              <div style={{ fontWeight: 600, color: 'var(--nx-text)' }}>
                No active builds assigned
              </div>
              <p className="nx-small" style={{ margin: 0, maxWidth: 320 }}>
                Builds assigned to you by an admin will appear here sorted by upcoming deadline.
              </p>
            </div>
          ) : (
            <div className="nx-stack-md">
              {projects.map((p) => {
                const isOverdue =
                  p.deadline && new Date(p.deadline) < now && p.status !== 'completed';
                return (
                  <div
                    key={p.id}
                    className="nx-stack-sm"
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: 'var(--nx-bg)',
                      border: '1px solid var(--nx-border)',
                    }}
                  >
                    <div className="nx-row-between">
                      <Link to={`/employee/projects/${p.id}`} style={{ fontWeight: 700 }}>
                        {p.title}
                      </Link>
                      <StatusPill status={isOverdue ? 'overdue' : p.status} />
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
                          width: `${p.progress_percent || 0}%`,
                          height: '100%',
                          background: isOverdue ? 'var(--nx-error-text)' : 'var(--nx-accent)',
                          borderRadius: 999,
                        }}
                      />
                    </div>

                    <div className="nx-row-between nx-small">
                      <span>{p.progress_percent || 0}% complete</span>
                      <span>
                        {p.deadline ? `Deadline: ${formatDate(p.deadline)}` : 'No deadline set'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title" style={{ margin: 0 }}>
            Staff announcements
          </h2>

          {announcements.length === 0 ? (
            <div className="nx-empty nx-stack-sm" style={{ alignItems: 'center' }}>
              <div style={{ fontWeight: 600, color: 'var(--nx-text)' }}>
                No announcements posted
              </div>
              <p className="nx-small" style={{ margin: 0, maxWidth: 320 }}>
                Internal engineering notes, release schedules, and team updates appear here.
              </p>
            </div>
          ) : (
            <div className="nx-stack-sm">
              {announcements.map((a) => {
                const isOpen = expandedId === a.id;
                const fullText = a.body || a.content || a.message || a.description || '';

                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : a.id)}
                    aria-expanded={isOpen}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: 8,
                      border: isOpen
                        ? '1px solid var(--nx-primary)'
                        : '1px solid var(--nx-border)',
                      background: isOpen ? 'var(--nx-surface-subtle)' : 'var(--nx-surface)',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      transition: 'background 0.15s ease, border-color 0.15s ease',
                    }}
                  >
                    <div className="nx-row-between">
                      <strong style={{ fontSize: '0.94rem', color: 'var(--nx-text)' }}>
                        {a.title}
                      </strong>
                      <span
                        className="nx-small"
                        style={{ color: 'var(--nx-primary)', fontWeight: 600 }}
                      >
                        {isOpen ? 'Hide' : 'Read full'}
                      </span>
                    </div>
                    <div className="nx-small" style={{ marginTop: 2 }}>
                      {formatDate(a.created_at)}
                    </div>
                    {isOpen && (
                      <p
                        style={{
                          margin: '10px 0 0',
                          paddingTop: 10,
                          borderTop: '1px solid var(--nx-border)',
                          fontSize: '0.9rem',
                          lineHeight: 1.55,
                          color: 'var(--nx-text)',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {fullText || 'No additional details provided for this announcement.'}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}