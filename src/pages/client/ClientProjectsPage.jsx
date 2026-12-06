import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export function ClientProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from('projects')
      .select('id, title, status, progress_percent')
      .eq('client_id', user.id)
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
      .then(({ data }) => setProjects(data || []));
  }, [user?.id]);

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Projects</h1>
      <div className="nx-grid-3">
        {projects.map((proj) => (
          <Card key={proj.id} className="nx-stack-md">
            <div className="nx-row-between">
              <h2 className="nx-card-title" style={{ margin: 0 }}>
                {proj.title}
              </h2>
              <StatusPill status={proj.status} />
            </div>
            <div className="nx-small">{proj.progress_percent}% complete</div>
            <Link to={`/client/projects/${proj.id}`}>
              <Button variant="secondary" size="sm">
                Open
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}