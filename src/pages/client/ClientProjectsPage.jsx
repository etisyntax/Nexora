import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';

export function ClientProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    supabase
      .from('projects')
      .select('id, title, status, progress_percent, deadline')
      .eq('client_id', user.id)
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        setProjects(data || []);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const [tab, setTab] = useState('active');
  const activeProjects = projects.filter((p) => p.status !== 'completed');
  const doneProjects = projects.filter((p) => p.status === 'completed');
  const shown = tab === 'active' ? activeProjects : doneProjects;

  return (
    <div className="nx-stack-lg">
      <PageHeader
        title="My projects"
        actions={
          <div className="pt-tabs" role="group" aria-label="Filter projects">
            <button type="button" className={`pt-tab ${tab === 'active' ? 'is-active' : ''}`} aria-pressed={tab === 'active'} onClick={() => setTab('active')}>
              Active<span className="pt-count">{activeProjects.length}</span>
            </button>
            <button type="button" className={`pt-tab ${tab === 'done' ? 'is-active' : ''}`} aria-pressed={tab === 'done'} onClick={() => setTab('done')}>
              Completed<span className="pt-count">{doneProjects.length}</span>
            </button>
          </div>
        }
      />

      {loading ? (
        <p className="nx-muted">Loading your projects...</p>
      ) : (
        <div className="pt-project-grid">
          {shown.map((proj) => (
            <Link key={proj.id} to={`/client/projects/${proj.id}`} className={`nx-card pt-project ${proj.status === 'under_review_by_client' ? 'is-review' : ''}`}>
              <div className="nx-row-between" style={{ alignItems: 'flex-start' }}>
                <h2 className="pt-project-title">{proj.title}</h2>
                <StatusPill status={proj.status} />
              </div>
              <Progress value={proj.progress_percent} />
              <div className="pt-project-meta">
                <span>{proj.deadline ? `Target ${formatDate(proj.deadline)}` : 'Timeline agreed in scope'}</span>
                <span className="pt-project-open">Open</span>
              </div>
            </Link>
          ))}

          <Link to="/client/requests" className="pt-project-new">
            <span className="pt-plus" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </span>
            <strong>Start another build</strong>
            <span className="nx-small">Send a brief, get a Naira quote.</span>
          </Link>
        </div>
      )}
    </div>
  );
}
