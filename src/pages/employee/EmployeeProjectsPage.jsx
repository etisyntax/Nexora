import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DataTable, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { HandoverForm } from '../../components/project/HandoverForm';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';


export function EmployeeProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const loadProjects = async () => {
    if (!user?.id) return;
    const { data } = await supabase
      .from('projects')
      .select(
        'id, title, progress_percent, deadline, status, client_id, services(title), profiles!projects_client_id_fkey(full_name)'
      )
      .eq('assigned_employee_id', user.id)
      .eq('is_archived', false)
      .order('created_at', { ascending: false });
    setProjects(data || []);
  };

  useEffect(() => {
    void loadProjects();
  }, [user?.id]);

  return (
    <div className="nx-stack-lg">
      <PageHeader title="Assigned projects" description="Builds the admin team has given you." />

      {errMsg && <div className="nx-alert nx-alert-error">{errMsg}</div>}
      {msg && <div className="nx-alert nx-alert-success">{msg}</div>}

      <div className="pt-split">
        <div className="pt-main">
          <DataTable
            columns={[
              {
                key: 'title',
                label: 'Project',
                render: (p) => (
                  <div>
                    <Link to={`/employee/projects/${p.id}`} style={{ fontWeight: 600, color: 'var(--nx-text)' }}>{p.title}</Link>
                    {p.services?.title && <div className="nx-small">{p.services.title}</div>}
                  </div>
                ),
              },
              { key: 'client', label: 'Client', render: (p) => p.profiles?.full_name || <span className="nx-small">Unknown</span> },
              { key: 'progress', label: 'Progress', render: (p) => <div style={{ minWidth: 120 }}><Progress value={p.progress_percent} /></div> },
              { key: 'deadline', label: 'Deadline', render: (p) => (p.deadline ? formatDate(p.deadline) : <span className="nx-small">Not set</span>) },
              { key: 'status', label: 'Status', render: (p) => <StatusPill status={p.status} /> },
              {
                key: 'action',
                label: '',
                render: (p) => (
                  <Button
                    size="sm"
                    variant={selectedProject?.id === p.id ? 'primary' : 'secondary'}
                    onClick={() => {
                      setSelectedProject(p);
                      setMsg('');
                      setErrMsg('');
                    }}
                  >
                    Deliver
                  </Button>
                ),
              },
            ]}
            rows={projects}
            emptyTitle="Nothing assigned yet"
          />
        </div>

        {selectedProject && (
          <Card className="pt-side pt-card-dark pt-sticky nx-stack-md">
            <div className="nx-row-between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="nx-small">Send handover</div>
                <h2 className="nx-card-title" style={{ margin: 0 }}>{selectedProject.title}</h2>
                {selectedProject.services?.title && <div className="nx-small">{selectedProject.services.title}</div>}
              </div>
              <button type="button" className="pt-close" aria-label="Close" onClick={() => setSelectedProject(null)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            <HandoverForm
              key={selectedProject.id}
              project={selectedProject}
              user={user}
              compact
              onSent={async () => {
                setMsg(`Handover sent for ${selectedProject.title}.`);
                setSelectedProject(null);
                await loadProjects();
              }}
            />
          </Card>
        )}
      </div>
    </div>
  );
}
