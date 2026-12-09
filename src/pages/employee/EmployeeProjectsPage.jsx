import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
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
    await loadProjects();
  };

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Assigned projects</h1>

      {errMsg && <div className="nx-alert nx-alert-error">{errMsg}</div>}
      {msg && <div className="nx-alert nx-alert-success">{msg}</div>}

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
              <div className="nx-row" style={{ gap: 8 }}>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setSelectedProject(p);
                    setMsg('');
                    setErrMsg('');
                  }}
                >
                  Deliver
                </Button>
                <Link to={`/employee/projects/${p.id}`}>
                  <Button size="sm" variant="secondary">
                    Open
                  </Button>
                </Link>
              </div>
            ),
          },
        ]}
        rows={projects}
        emptyTitle="No assigned projects"
      />

      {selectedProject && (
        <Card className="nx-stack-md" style={{ maxWidth: 640 }}>
          <div className="nx-row-between">
            <div>
              <h2 className="nx-card-title" style={{ margin: 0 }}>
                Deliver work — {selectedProject.title}
              </h2>
              {serviceTitle && <div className="nx-small">Service: {serviceTitle}</div>}
            </div>
            <Button size="sm" variant="ghost" onClick={() => setSelectedProject(null)}>
              Close
            </Button>
          </div>

          <form onSubmit={handleSendDeliverable} className="nx-stack-md">
            <div className="nx-grid-2">
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-deliv-link">
                  {labels.linkLabel}
                </label>
                <input
                  id="emp-deliv-link"
                  type="text"
                  className="nx-input"
                  placeholder={labels.linkPlaceholder}
                  value={handoverLink}
                  onChange={(e) => setHandoverLink(e.target.value)}
                />
              </div>

              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-deliv-file">
                  {labels.fileLabel}
                </label>
                <input
                  id="emp-deliv-file"
                  type="file"
                  onChange={(e) => setDeliverableFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-deliv-note">
                {labels.noteLabel}
              </label>
              <input
                id="emp-deliv-note"
                type="text"
                className="nx-input"
                placeholder={labels.notePlaceholder}
                value={handoverNote}
                onChange={(e) => setHandoverNote(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={sending}>
              {sending ? 'Sending...' : labels.submitLabel}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}