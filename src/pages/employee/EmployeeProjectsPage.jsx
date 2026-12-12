import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DataTable, FileDrop, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import {
  encodeHandoverNote,
  getHandoverLabels,
  getServiceHandoverKind,
} from '../../lib/deliverables';

export function EmployeeProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [deliverableFile, setDeliverableFile] = useState(null);
  const [handoverLink, setHandoverLink] = useState('');
  const [handoverNote, setHandoverNote] = useState('');
  const [sending, setSending] = useState(false);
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

  const serviceTitle = selectedProject?.services?.title || '';
  const handoverKind = getServiceHandoverKind(serviceTitle);
  const labels = getHandoverLabels(handoverKind);

  const handleSendDeliverable = async (e) => {
    e.preventDefault();
    if (!selectedProject || (!deliverableFile && !handoverLink.trim() && !handoverNote.trim())) {
      return;
    }
    setSending(true);
    setMsg('');
    setErrMsg('');

    if (deliverableFile) {
      const uploaderId = user?.id || selectedProject.client_id;
      const storagePath = `${uploaderId}/deliverables/${selectedProject.id}/${Date.now()}-${deliverableFile.name}`;
      const { error: upErr } = await supabase.storage
        .from('project-files')
        .upload(storagePath, deliverableFile);

      if (upErr) {
        setSending(false);
        setErrMsg(upErr.message);
        return;
      }

      const { error: dbErr } = await supabase.from('project_files').insert({
        project_id: selectedProject.id,
        uploaded_by: user?.id || null,
        file_name: deliverableFile.name,
        file_size: deliverableFile.size,
        mime_type: deliverableFile.type || 'application/octet-stream',
        storage_path: storagePath,
        category: 'deliverable',
      });

      if (dbErr) {
        setSending(false);
        setErrMsg(dbErr.message);
        return;
      }
    }

    await supabase.from('project_updates').insert({
      project_id: selectedProject.id,
      author_id: user?.id || null,
      previous_status: selectedProject.status,
      new_status: selectedProject.status,
      progress_percent: selectedProject.progress_percent || 0,
      note: encodeHandoverNote({
        kind: handoverKind,
        serviceTitle,
        link: handoverLink,
        note: handoverNote,
        fileName: deliverableFile?.name || '',
      }),
    });

    setSending(false);
    setDeliverableFile(null);
    setHandoverLink('');
    setHandoverNote('');
    setMsg(`Handover sent for ${selectedProject.title}.`);
    setSelectedProject(null);
    await loadProjects();
  };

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
                {serviceTitle && <div className="nx-small">{serviceTitle}</div>}
              </div>
              <button type="button" className="pt-close" aria-label="Close" onClick={() => setSelectedProject(null)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSendDeliverable} className="nx-stack-md pt-dark-form">
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-deliv-link">{labels.linkLabel}</label>
                <input
                  id="emp-deliv-link"
                  type="text"
                  className="nx-input nx-ref"
                  placeholder={labels.linkPlaceholder}
                  value={handoverLink}
                  onChange={(e) => setHandoverLink(e.target.value)}
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-deliv-note">{labels.noteLabel}</label>
                <textarea
                  id="emp-deliv-note"
                  className="nx-textarea"
                  rows={3}
                  placeholder={labels.notePlaceholder}
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                />
              </div>
              <div className="nx-field">
                <span className="nx-label">{labels.fileLabel}</span>
                <FileDrop id="emp-deliv-file" file={deliverableFile} onChange={setDeliverableFile} hint="Optional" />
              </div>
              <Button type="submit" variant="accent" disabled={sending}>
                {sending ? 'Sending...' : labels.submitLabel}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
