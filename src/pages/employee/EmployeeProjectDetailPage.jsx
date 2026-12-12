import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, FileDrop, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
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
        .select('id, body, sender_id, created_at, profiles(full_name)')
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
    setFeedback('Update posted.');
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
    setFeedback('Handover sent to the client.');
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
      <PageHeader
        crumb={<><Link to="/employee/projects">Assigned projects</Link> / {project.title}</>}
        title={
          <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            {project.title}
            <StatusPill status={project.status} />
          </span>
        }
        description={[serviceTitle, project.deadline ? `Due ${formatDate(project.deadline)}` : null].filter(Boolean).join(' · ')}
      />

      <div style={{ maxWidth: 420 }}>
        <Progress value={project.progress_percent} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Post an update</h2>
            <form onSubmit={handlePostUpdate} className="nx-stack-md">
              <div className="pt-pair">
                <div className="nx-field">
                  <label className="nx-label" htmlFor="emp-progress">
                    Progress <span className="nx-money" style={{ color: 'var(--nx-accent-dark)' }}>{progress}%</span>
                  </label>
                  <input
                    id="emp-progress"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    className="pt-range"
                    value={progress}
                    onChange={(e) => setProgress(e.target.value)}
                  />
                </div>
                <div className="nx-field">
                  <label className="nx-label" htmlFor="emp-status">Status</label>
                  <select id="emp-status" className="nx-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="approved">Approved</option>
                    <option value="in_progress">In progress</option>
                    <option value="under_review_by_client">Under review by client</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-note">What changed?</label>
                <textarea
                  id="emp-note"
                  className="nx-textarea"
                  rows={3}
                  placeholder="The client sees this on their timeline"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div>
                <Button type="submit">Post update</Button>
              </div>
            </form>
          </Card>

          <Card className="pt-card-dark nx-stack-md">
            <div className="nx-row-between" style={{ flexWrap: 'wrap' }}>
              <h2 className="nx-card-title" style={{ margin: 0 }}>Send handover</h2>
              {serviceTitle && <span className="pt-tag-dark">{serviceTitle}</span>}
            </div>
            <form onSubmit={handleUploadDeliverable} className="nx-stack-md pt-dark-form">
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-detail-link">{labels.linkLabel}</label>
                <input
                  id="emp-detail-link"
                  type="text"
                  className="nx-input nx-ref"
                  placeholder={labels.linkPlaceholder}
                  value={handoverLink}
                  onChange={(e) => setHandoverLink(e.target.value)}
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="emp-detail-note">{labels.noteLabel}</label>
                <textarea
                  id="emp-detail-note"
                  className="nx-textarea"
                  rows={3}
                  placeholder={labels.notePlaceholder}
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                />
              </div>
              <div className="nx-field">
                <span className="nx-label">{labels.fileLabel}</span>
                <FileDrop id="emp-detail-file" file={deliverableFile} onChange={setDeliverableFile} hint="Optional" />
              </div>
              <div>
                <Button type="submit" variant="accent" disabled={delivering}>
                  {delivering ? 'Sending...' : labels.submitLabel}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="pt-side nx-stack-md">
          <Card className="nx-stack-sm" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '20px 22px 4px' }}>
              <h2 className="nx-card-title" style={{ margin: 0 }}>Messages</h2>
            </div>
            <div className="pt-chat">
              {messages.length === 0 ? (
                <p className="nx-small" style={{ margin: 0 }}>No messages yet.</p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={`pt-bubble ${m.sender_id === user?.id ? 'is-mine' : ''}`}>
                    {m.body}
                    <small>
                      {m.sender_id === user?.id ? 'You' : m.profiles?.full_name || 'Client'} · {formatDate(m.created_at)}
                    </small>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendMessage} className="pt-chat-form">
              <input
                type="text"
                className="nx-input"
                aria-label="Write a message"
                placeholder="Write a message"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <Button type="submit">Send</Button>
            </form>
          </Card>

          <Card className="nx-stack-sm">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Client documents</h2>
            {clientDocs.length === 0 ? (
              <p className="nx-small" style={{ margin: 0 }}>No documents from the client yet.</p>
            ) : (
              <div className="pt-list">
                {clientDocs.map((f) => (
                  <div key={f.id} className="pt-list-item">
                    <span className="pt-file-badge" aria-hidden="true">{(f.file_name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="pt-list-title" style={{ display: 'block', wordBreak: 'break-all', fontSize: '0.88rem' }}>{f.file_name}</span>
                      <span className="pt-list-meta">{formatDate(f.created_at)}</span>
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => handleOpenFile(f.storage_path)}>Open</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {deliverables.length > 0 && (
            <Card className="nx-stack-sm">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Delivered files</h2>
              <div className="pt-list">
                {deliverables.map((f) => (
                  <div key={f.id} className="pt-list-item">
                    <span className="pt-file-badge" aria-hidden="true">{(f.file_name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                    <span className="pt-list-title" style={{ flex: 1, minWidth: 0, wordBreak: 'break-all', fontSize: '0.88rem' }}>{f.file_name}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleOpenFile(f.storage_path)}>Open</Button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
