import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, StatCard } from '../../components/ui/Primitives';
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
      supabase.from('announcements').select('id, title, created_at').limit(5),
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

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>
        Good morning, {(profile?.full_name || 'Tunde').split(' ')[0]}
      </h1>

      <div className="nx-grid-4">
        <StatCard label="Assigned projects" value={projects.length} />
        <StatCard label="Due this week" value={projects.length} />
        <StatCard label="Unread messages" value={0} />
        <StatCard label="New inquiries" value={inquiriesCount} />
      </div>

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Assigned projects</h2>
          {projects.map((p) => (
            <div key={p.id} className="nx-row-between">
              <Link to={`/employee/projects/${p.id}`} style={{ fontWeight: 600 }}>
                {p.title}
              </Link>
              <span className="nx-small">{p.progress_percent}%</span>
              <span className="nx-small">{formatDate(p.deadline)}</span>
            </div>
          ))}
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Staff announcements</h2>
          {announcements.map((a) => (
            <div key={a.id}>
              <strong>{a.title}</strong>
              <div className="nx-small">{formatDate(a.created_at)}</div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}