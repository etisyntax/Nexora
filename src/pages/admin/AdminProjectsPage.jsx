import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import { useConfirm } from '../../components/ui/useConfirm';

const TABS = [
  { key: 'active', label: 'Active', test: (p) => !p.is_archived && p.status !== 'completed' },
  { key: 'completed', label: 'Completed', test: (p) => !p.is_archived && p.status === 'completed' },
  { key: 'archived', label: 'Archived', test: (p) => p.is_archived },
];

export function AdminProjectsPage() {
  const [confirm, confirmDialog] = useConfirm();
  const [projects, setProjects] = useState([]);
  const [tab, setTab] = useState('active');
  const [developer, setDeveloper] = useState('');
  const [loaded, setLoaded] = useState(false);

  const loadProjects = useCallback(async () => {
    const { data } = await supabase
      .from('projects')
      .select(
        'id, title, agreed_budget, deadline, status, progress_percent, is_archived, assigned_employee_id, profiles!projects_client_id_fkey(full_name, company_name), employee:profiles!projects_assigned_employee_id_fkey(full_name)'
      )
      .order('created_at', { ascending: false });
    setProjects(data || []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleArchive = async (project) => {
    const next = !project.is_archived;
    if (next) {
      const ok = await confirm({
        title: `Archive "${project.title}"?`,
        body: 'It leaves the active lists. You can restore it from the Archived tab.',
        confirmLabel: 'Archive',
      });
      if (!ok) return;
    }
    await supabase
      .from('projects')
      .update({ is_archived: next, archived_at: next ? new Date().toISOString() : null })
      .eq('id', project.id);
    await loadProjects();
  };

  const developers = Object.values(
    projects.reduce((acc, p) => {
      if (p.assigned_employee_id) acc[p.assigned_employee_id] = { id: p.assigned_employee_id, name: p.employee?.full_name || 'Developer' };
      return acc;
    }, {})
  ).sort((a, b) => a.name.localeCompare(b.name));

  const byDeveloper = projects.filter((p) =>
    !developer ? true : developer === 'none' ? !p.assigned_employee_id : p.assigned_employee_id === developer
  );
  const current = TABS.find((t) => t.key === tab);
  const shown = byDeveloper.filter(current.test);

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
      <PageHeader title="All projects" description="Every build across clients and developers." />

      <div className="ad-filters">
        <div className="pt-tabs" role="group" aria-label="Filter by stage">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`pt-tab ${tab === t.key ? 'is-active' : ''}`}
              aria-pressed={tab === t.key}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <span className="pt-count">{byDeveloper.filter(t.test).length}</span>
            </button>
          ))}
        </div>
        <label className="ad-filter-select">
          <span>Developer</span>
          <select className="nx-select" value={developer} onChange={(e) => setDeveloper(e.target.value)}>
            <option value="">Everyone</option>
            {developers.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
            <option value="none">Unassigned</option>
          </select>
        </label>
      </div>

      {loaded && shown.length === 0 ? (
        <div className="nx-empty">
          <strong style={{ color: 'var(--nx-text)' }}>No {current.label.toLowerCase()} projects</strong>
        </div>
      ) : (
        <div className="nx-table-wrap">
          <table className="nx-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Developer</th>
                <th style={{ minWidth: 140 }}>Progress</th>
                <th>Deadline</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/admin/projects/${p.id}`} className="ad-link">{p.title}</Link></td>
                  <td>{p.profiles?.company_name || p.profiles?.full_name || '—'}</td>
                  <td>{p.employee?.full_name || <span className="nx-muted">Unassigned</span>}</td>
                  <td><Progress value={p.progress_percent} /></td>
                  <td>{p.deadline ? formatDate(p.deadline) : '—'}</td>
                  <td><StatusPill status={p.status} /></td>
                  <td>
                    <Button size="sm" variant="ghost" onClick={() => handleArchive(p)}>
                      {p.is_archived ? 'Restore' : 'Archive'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
