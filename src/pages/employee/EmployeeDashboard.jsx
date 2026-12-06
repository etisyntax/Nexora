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

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    Promise.all([
      supabase
        .from('projects')
        .select('id, title, progress_percent, deadline, status')
        .eq('assigned_employee_id', user.id)
        .eq('is_archived', false),
      supabase
        .from('public_inquiries')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new'),
      supabase
        .from('announcements')
        .select('id, title, created_at')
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
    if (!p.deadline) return false;
    const d = new Date(p.deadline);
    return d >= now && d <= nextWeek && p.status !== 'completed';
  }).length;

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <h1 style={{ margin: 0 }}>
          Good morning, {(profile?.full_name || 'Team').split(' ')[0]}
        </h1>
        <Link to="/employee/inquiries">
          <Button variant="secondary" size="sm">
            View Public Inquiries
          </Button>
        </Link>
      </div>

      <div className="nx-grid-4">
        <StatCard label="Assigned projects" value={projects.length} />
        <StatCard label="Due this week" value={dueThisWeekCount} />
        <StatCard label="Unread messages" value={0} />
        <StatCard label="New inquiries" value={inquiriesCount} />
      </div>

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Assigned projects
            </h2>
            {projects.length > 0 && (
              <Link to="/employee/projects" className="nx-small">
                View all
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="nx-empty nx-stack-sm" style={{ alignItems: 'center' }}>
              <div style={{ fontWeight: 600, color: 'var(--nx-text)' }}>
                No projects assigned yet
              </div>
              <p className="nx-small" style={{ margin: 0, maxWidth: 320 }}>
                Projects assigned to you by an admin will appear here with deadlines and progress tracking.
              </p>
            </div>
          ) : (
            projects.map((p) => (
              <div key={p.id} className="nx-row-between">
                <div>
                  <Link to={`/employee/projects/${p.id}`} style={{ fontWeight: 600 }}>
                    {p.title}
                  </Link>
                  <div className="nx-small">
                    {p.progress_percent}% • Due {formatDate(p.deadline)}
                  </div>
                </div>
                <StatusPill status={p.status} />
              </div>
            ))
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
                Internal delivery updates, engineering notes, and team notices appear here.
              </p>
            </div>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="nx-stack-sm">
                <strong>{a.title}</strong>
                <div className="nx-small">{formatDate(a.created_at)}</div>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}