import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, StatusPill } from '../../components/ui/Primitives';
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

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>My Projects</h1>
          <p className="nx-muted" style={{ margin: '4px 0 0' }}>
            Approved builds, milestone progress, and project workspaces.
          </p>
        </div>
        <Link to="/client/requests">
          <Button variant="primary" size="sm">
            New Project Request
          </Button>
        </Link>
      </div>

      {loading ? (
        <p className="nx-muted">Loading your projects...</p>
      ) : projects.length === 0 ? (
        <div className="nx-empty nx-stack-md" style={{ alignItems: 'center', padding: '44px 20px' }}>
          <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--nx-text)' }}>
            No active projects yet
          </div>
          <p className="nx-small" style={{ margin: 0, maxWidth: 420 }}>
            Once you submit a project brief and our team approves it, your dedicated workspace
            and milestone tracker will appear here.
          </p>
          <Link to="/client/requests">
            <Button variant="primary" size="sm">
              Go to My Requests
            </Button>
          </Link>
        </div>
      ) : (
        <div className="nx-grid-3">
          {projects.map((proj) => (
            <Card key={proj.id} className="nx-stack-md">
              <div className="nx-row-between">
                <h2 className="nx-card-title" style={{ margin: 0 }}>
                  {proj.title}
                </h2>
                <StatusPill status={proj.status} />
              </div>

              <div className="nx-stack-sm">
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: 'var(--nx-surface-tinted)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${proj.progress_percent || 0}%`,
                      height: '100%',
                      background: 'var(--nx-accent)',
                      borderRadius: 999,
                    }}
                  />
                </div>
                <div className="nx-row-between nx-small">
                  <span>{proj.progress_percent || 0}% complete</span>
                  {proj.deadline && <span>Due {formatDate(proj.deadline)}</span>}
                </div>
              </div>

              <Link to={`/client/projects/${proj.id}`} style={{ marginTop: 'auto' }}>
                <Button variant="secondary" size="sm">
                  Open Workspace
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}