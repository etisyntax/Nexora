import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, DataTable, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';

export function EmployeeProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    supabase
      .from('projects')
      .select(
        'id, title, progress_percent, deadline, status, profiles!projects_client_id_fkey(full_name)'
      )
      .eq('assigned_employee_id', user.id)
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (active) setProjects(data || []);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Assigned projects</h1>
      <DataTable
        columns={[
          { key: 'title', label: 'Project', render: (p) => <strong>{p.title}</strong> },
          { key: 'client', label: 'Client', render: (p) => p.profiles?.full_name || '—' },
          { key: 'progress', label: 'Progress', render: (p) => `${p.progress_percent}%` },
          { key: 'deadline', label: 'Deadline', render: (p) => formatDate(p.deadline) },
          { key: 'status', label: 'Status', render: (p) => <StatusPill status={p.status} /> },
          {
            key: 'action',
            label: '',
            render: (p) => (
              <Link to={`/employee/projects/${p.id}`}>
                <Button size="sm" variant="secondary">
                  Open
                </Button>
              </Link>
            ),
          },
        ]}
        rows={projects}
        emptyTitle="No assigned projects"
      />
    </div>
  );
}