import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, DataTable, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function AdminProjectsPage() {
  const [projects, setProjects] = useState([]);

  const loadProjects = async () => {
    const { data } = await supabase
      .from('projects')
      .select(
        'id, title, agreed_budget, deadline, status, is_archived, profiles!projects_client_id_fkey(full_name), employee:profiles!projects_assigned_employee_id_fkey(full_name)'
      )
      .order('created_at', { ascending: false });
    setProjects(data || []);
  };

  useEffect(() => {
    void loadProjects();
  }, []);

  const handleArchive = async (project) => {
    const nextArchived = !project.is_archived;
    await supabase
      .from('projects')
      .update({
        is_archived: nextArchived,
        archived_at: nextArchived ? new Date().toISOString() : null,
      })
      .eq('id', project.id);
    await loadProjects();
  };

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Projects</h1>

      <DataTable
        columns={[
          { key: 'title', label: 'Project', render: (p) => <strong>{p.title}</strong> },
          { key: 'client', label: 'Client', render: (p) => p.profiles?.full_name || '—' },
          { key: 'employee', label: 'Employee', render: (p) => p.employee?.full_name || 'Unassigned' },
          {
            key: 'budget',
            label: 'Budget',
            render: (p) => (p.agreed_budget != null ? formatNaira(p.agreed_budget) : '—'),
          },
          { key: 'deadline', label: 'Deadline', render: (p) => formatDate(p.deadline) },
          { key: 'status', label: 'Status', render: (p) => <StatusPill status={p.status} /> },
          {
            key: 'actions',
            label: '',
            render: (p) => (
              <div className="nx-row">
                <Link to={`/admin/projects/${p.id}`}>
                  <Button size="sm" variant="secondary">
                    Open
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => handleArchive(p)}>
                  {p.is_archived ? 'Unarchive' : 'Archive'}
                </Button>
              </div>
            ),
          },
        ]}
        rows={projects}
        emptyTitle="No projects found"
      />
    </div>
  );
}