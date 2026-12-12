import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Progress, StatCard, StatusPill } from '../../components/ui/Primitives';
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

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (profile?.full_name || 'there').split(' ')[0];
  const daysLeft = (deadline) => Math.ceil((new Date(deadline) - now) / (24 * 60 * 60 * 1000));

  return (
    <div className="nx-stack-lg">
      <div className="pt-head">
        <div>
          <div className="nx-small">{now.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 style={{ marginTop: 4 }}>
            {greeting}, {firstName}
          </h1>
        </div>
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Link to="/employee/inquiries">
            <Button variant="secondary">Inquiries</Button>
          </Link>
          <Link to="/employee/projects">
            <Button variant="primary">My projects</Button>
          </Link>
        </div>
      </div>

      <div className="pt-stats">
        <StatCard label="Assigned builds" value={projects.length} />
        <StatCard
          label="Due within 7 days"
          value={dueThisWeekCount}
          tone={dueThisWeekCount > 0 ? 'alert' : undefined}
        />
        <StatCard label="Average completion" value={`${avgProgress}%`} />
        <StatCard label="New inquiries" value={inquiriesCount} />
      </div>

      <div className="pt-split">
        <Card className="pt-main nx-stack-sm">
          <div className="pt-card-head">
            <h2 className="nx-card-title" style={{ margin: 0 }}>By deadline</h2>
            {projects.length > 0 && <Link to="/employee/projects">All projects</Link>}
          </div>

          {projects.length === 0 ? (
            <div className="nx-empty">
              <strong style={{ color: 'var(--nx-text)' }}>Nothing assigned yet</strong>
              <span className="nx-small">Builds an admin assigns to you show up here.</span>
            </div>
          ) : (
            <div className="pt-list">
              {projects.map((p) => {
                const isOverdue = p.deadline && new Date(p.deadline) < now && p.status !== 'completed';
                const left = p.deadline ? daysLeft(p.deadline) : null;
                const urgent = left !== null && left <= 7 && p.status !== 'completed';
                return (
                  <Link key={p.id} to={`/employee/projects/${p.id}`} className="pt-list-item">
                    <div className={`pt-days ${isOverdue ? 'is-late' : urgent ? 'is-soon' : ''}`}>
                      {left === null ? (
                        <span className="pt-days-label">No date</span>
                      ) : isOverdue ? (
                        <>
                          <span className="pt-days-num">{Math.abs(left)}</span>
                          <span className="pt-days-label">DAYS LATE</span>
                        </>
                      ) : (
                        <>
                          <span className="pt-days-num">{left}</span>
                          <span className="pt-days-label">{left === 1 ? 'DAY' : 'DAYS'}</span>
                        </>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div className="nx-row-between">
                        <span className="pt-list-title" style={{ fontFamily: 'var(--nx-font-display)', fontSize: '1.05rem' }}>{p.title}</span>
                        <StatusPill status={isOverdue ? 'overdue' : p.status} />
                      </div>
                      <Progress value={p.progress_percent} />
                      <span className="pt-list-meta">{p.deadline ? `Due ${formatDate(p.deadline)}` : 'No deadline set'}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="pt-side pt-card-dark nx-stack-sm">
          <h2 className="nx-card-title" style={{ margin: 0 }}>Announcements</h2>
          {announcements.length === 0 ? (
            <p className="nx-small" style={{ margin: 0 }}>Nothing new from the team.</p>
          ) : (
            <div className="pt-list">
              {announcements.map((a) => {
                const isOpen = expandedId === a.id;
                const fullText = a.body || a.content || a.message || a.description || '';
                return (
                  <button
                    key={a.id}
                    type="button"
                    className="pt-announce pt-announce-btn"
                    onClick={() => setExpandedId(isOpen ? null : a.id)}
                    aria-expanded={isOpen}
                  >
                    <div className="pt-announce-date">{formatDate(a.created_at)}</div>
                    <h3>{a.title}</h3>
                    {isOpen ? (
                      <p style={{ whiteSpace: 'pre-wrap' }}>{fullText || 'No further details.'}</p>
                    ) : (
                      <span className="nx-small" style={{ color: 'var(--nx-accent)' }}>Read more</span>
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
