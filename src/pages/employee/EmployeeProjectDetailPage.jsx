import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, Card, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import {
  encodeHandoverNote,
  getHandoverLabels,
  getServiceHandoverKind,
} from '../../lib/deliverables';

export function EmployeeProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState('in_progress');
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState('');
  const [deliverableFile, setDeliverableFile] = useState(null);
  const [handoverLink, setHandoverLink] = useState('');
  const [handoverNote, setHandoverNote] = useState('');
  const [delivering, setDelivering] = useState(false);
  const [files, setFiles] = useState([]);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProject = async () => {
    if (!id) return;
    const [pRes, mRes] = await Promise.all([
      supabase.from('projects').select('*, services(title)').eq('id', id).maybeSingle(),
      supabase
        .from('messages')
        .select('id, body, created_at, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: true }),
    ]);

    const proj = pRes.data;
    if (proj) {
      setProject(proj);
      setStatus(proj.status);
      setProgress(proj.progress_percent);

      let fileQuery = supabase
        .from('project_files')
        .select('id, file_name, storage_path, category, created_at')
        .order('created_at', { ascending: false });

      if (proj.request_id) {
        fileQuery = fileQuery.or(`project_id.eq.${id},request_id.eq.${proj.request_id}`);
      } else {
        fileQuery = fileQuery.eq('project_id', id);
      }

      const { data: fileRows } = await fileQuery;
      setFiles(fileRows || []);
    }

    setMessages(mRes.data || []);
  };

  useEffect(() => {
    void loadProject();
  }, [id]);

  if (!project) return <p className="nx-muted">Loading project...</p>;

  const serviceTitle = project.services?.title || '';
  const handoverKind = getServiceHandoverKind(serviceTitle);
  const labels = getHandoverLabels(handoverKind);

  const handleOpenFile = async (storagePath) => {
    setErrorMsg('');
    const { data, error } = await supabase.storage
      .from('project-files')
      .createSignedUrl(storagePath, 3600);

    if (error || !data?.signedUrl) {
      setErrorMsg(error?.message || 'Unable to generate download link for this file.');
      return;
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (!user?.id || !id) return;
    setFeedback('');
    setErrorMsg('');

    const { error: updErr } = await supabase
      .from('projects')
      .update({ status, progress_percent: Number(progress) })
      .eq('id', id);

    if (updErr) {
      setErrorMsg(updErr.message);
      return;
    }

    const { error: logErr } = await supabase.from('project_updates').insert({
      project_id: id,
      author_id: user.id,
      previous_status: project?.status || null,
      new_status: status,
      progress_percent: Number(progress),
      note: note.trim() || 'Progress update posted',
    });

    if (logErr) {
      setErrorMsg(logErr.message);
      return;
    }

    setNote('');
    setFeedback('Project progress updated.');
    await loadProject();
  };

  const handleUploadDeliverable = async (e) => {
    e.preventDefault();
    if (!user?.id || !id || (!deliverableFile && !handoverLink.trim() && !handoverNote.trim())) {
      return;
    }
    setDelivering(true);
    setFeedback('');
    setErrorMsg('');

    if (deliverableFile) {
      const storagePath = `${user.id}/projects/${id}/deliverables/${Date.now()}-${deliverableFile.name}`;
      const { error: upErr } = await supabase.storage
        .from('project-files')
        .upload(storagePath, deliverableFile);

      if (upErr) {
        setDelivering(false);
        setErrorMsg(upErr.message);
        return;
      }

      const { error: dbErr } = await supabase.from('project_files').insert({
        project_id: id,
        uploaded_by: user.id,
        file_name: deliverableFile.name,
        file_size: deliverableFile.size,
        mime_type: deliverableFile.type || 'application/octet-stream',
        storage_path: storagePath,
        category: 'deliverable',
      });

      if (dbErr) {
        setDelivering(false);
        setErrorMsg(dbErr.message);
        return;
      }
    }

    await supabase.from('project_updates').insert({
      project_id: id,
      author_id: user.id,
      previous_status: project.status,
      new_status: project.status,
      progress_percent: project.progress_percent || 0,
      note: encodeHandoverNote({
        kind: handoverKind,
        serviceTitle,
        link: handoverLink,
        note: handoverNote,
        fileName: deliverableFile?.name || '',
      }),
    });

    setDelivering(false);
    setDeliverableFile(null);
    setHandoverLink('');
    setHandoverNote('');
    setFeedback('Deliverable & handover details shared.');
    await loadProject();
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!user?.id || !id || !replyText.trim()) return;
    await supabase.from('messages').insert({
      project_id: id,
      sender_id: user.id,
      body: replyText.trim(),
    });
    setReplyText('');
    await loadProject();
  };

  const deliverables = files.filter((f) => f.category === 'deliverable');
  const clientDocs = files.filter((f) => f.category !== 'deliverable');

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>{project.title}</h1>
          <div className="nx-small">
            {serviceTitle ? `${serviceTitle} • ` : ''}Deadline: {formatDate(project.deadline)}
          </div>
        </div>
        <StatusPill status={status} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Update progress</h2>
          <form onSubmit={handlePostUpdate} className="nx-stack-md">
            <div className="nx-grid-2">
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-status">
                  Status
                </label>
                <select
                  id="emp-status"
                  className="nx-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="approved">approved</option>
                  <option value="in_progress">in progress</option>
                  <option value="under_review_by_client">under review by client</option>
                  <option value="completed">completed</option>
                </select>
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-progress">
                  Progress %
                </label>
                <input
                  id="emp-progress"
                  type="number"
                  min="0"
                  max="100"
                  className="nx-input"
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                />
              </div>
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-note">
                Update note
              </label>
              <textarea
                id="emp-note"
                className="nx-textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <Button type="submit">Post Update</Button>
          </form>
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Deliverables &amp; handover</h2>
          <form onSubmit={handleUploadDeliverable} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-detail-link">
                {labels.linkLabel}
              </label>
              <input
                id="emp-detail-link"
                type="text"
                className="nx-input"
                placeholder={labels.linkPlaceholder}
                value={handoverLink}
                onChange={(e) => setHandoverLink(e.target.value)}
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-detail-note">
                {labels.noteLabel}
              </label>
              <input
                id="emp-detail-note"
                type="text"
                className="nx-input"
                placeholder={labels.notePlaceholder}
                value={handoverNote}
                onChange={(e) => setHandoverNote(e.target.value)}
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-detail-file">
                {labels.fileLabel}
              </label>
              <input
                id="emp-detail-file"
                type="file"
                onChange={(e) => setDeliverableFile(e.target.files?.[0] || null)}
              />
            </div>

            <div>
              <Button type="submit" size="sm" variant="secondary" disabled={delivering}>
                {delivering ? 'Sending...' : labels.submitLabel}
              </Button>
            </div>
          </form>

          {deliverables.map((f) => (
            <div key={f.id} className="nx-row-between nx-small">
              <span>{f.file_name}</span>
              <Button type="button" size="sm" variant="ghost" onClick={() => handleOpenFile(f.storage_path)}>
                Download
              </Button>
            </div>
          ))}

          <h3 className="nx-card-title" style={{ marginTop: 8 }}>
            Client documents (Proposals &amp; Roadmaps)
          </h3>
          {clientDocs.length === 0 ? (
            <div className="nx-small">No client documents yet.</div>
          ) : (
            clientDocs.map((f) => (
              <div key={f.id} className="nx-row-between nx-small">
                <span>{f.file_name}</span>
                <Button type="button" size="sm" variant="secondary" onClick={() => handleOpenFile(f.storage_path)}>
                  View / Download
                </Button>
              </div>
            ))
          )}
        </Card>
      </div>

      <Card className="nx-stack-md">
        <h2 className="nx-card-title">Messages</h2>
        <div className="nx-stack-sm">
          {messages.map((m) => (
            <div key={m.id}>
              <strong>{m.profiles?.full_name || 'Member'}:</strong> {m.body}
            </div>
          ))}
        </div>
        <form onSubmit={handleSendMessage} className="nx-row">
          <input
            type="text"
            className="nx-input"
            placeholder="Write a message..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <Button type="submit">Send</Button>
        </form>
      </Card>
    </div>
  );
}