import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, FileDrop, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import { parseHandoverNote } from '../../lib/deliverables';

function normalizeUrl(url = '') {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ClientProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [files, setFiles] = useState([]);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProject = async () => {
    if (!id) return;
    const [pRes, uRes, fRes, mRes] = await Promise.all([
      supabase.from('projects').select('*, services(title)').eq('id', id).maybeSingle(),
      supabase
        .from('project_updates')
        .select('id, new_status, progress_percent, note, created_at')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('project_files')
        .select('id, file_name, storage_path, category')
        .eq('project_id', id),
      supabase
        .from('messages')
        .select('id, body, sender_id, created_at, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: true }),
    ]);
    setProject(pRes.data);
    setUpdates(uRes.data || []);
    setFiles(fRes.data || []);
    setMessages(mRes.data || []);
  };

  useEffect(() => {
    void loadProject();
  }, [id]);

  const handleClientFileUpload = async (e) => {
    e.preventDefault();
    if (!user?.id || !id || !uploadFile) return;
    setUploading(true);
    setErrorMsg('');
    setFeedback('');

    const storagePath = `${user.id}/projects/${id}/${Date.now()}-${uploadFile.name}`;
    const { error: upErr } = await supabase.storage
      .from('project-files')
      .upload(storagePath, uploadFile);

    if (upErr) {
      setUploading(false);
      setErrorMsg(upErr.message);
      return;
    }

    const { error: dbErr } = await supabase.from('project_files').insert({
      project_id: id,
      uploaded_by: user.id,
      file_name: uploadFile.name,
      file_size: uploadFile.size,
      mime_type: uploadFile.type || 'application/octet-stream',
      storage_path: storagePath,
      category: 'client_supporting_doc',
    });

    setUploading(false);
    if (dbErr) {
      setErrorMsg(dbErr.message);
      return;
    }

    setUploadFile(null);
    setFeedback('File uploaded.');
    await loadProject();
  };

  const handleApproveWork = async () => {
    if (!user?.id || !project || project.status === 'completed') return;
    setApproving(true);
    setErrorMsg('');
    setFeedback('');

    const { error: updErr } = await supabase
      .from('projects')
      .update({ status: 'completed', progress_percent: 100 })
      .eq('id', project.id);

    if (updErr) {
      setApproving(false);
      setErrorMsg(updErr.message);
      return;
    }

    await supabase.from('project_updates').insert({
      project_id: project.id,
      author_id: user.id,
      previous_status: project.status,
      new_status: 'completed',
      progress_percent: 100,
      note: 'Client approved project work and handover.',
    });

    setApproving(false);
    setFeedback('Approved. The project is now complete.');
    await loadProject();
  };

  const handleDownload = async (storagePath) => {
    const { data } = await supabase.storage
      .from('project-files')
      .createSignedUrl(storagePath, 60);
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    }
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

  if (!project) {
    return <p className="nx-muted">Loading project...</p>;
  }

  const deliverableFiles = files.filter((f) => f.category === 'deliverable');
  const handoverItems = updates
    .map((u) => {
      const parsed = parseHandoverNote(u.note);
      return parsed ? { id: u.id, createdAt: u.created_at, ...parsed } : null;
    })
    .filter(Boolean);

  const latestHandover = handoverItems[0];
  const otherHandovers = handoverItems.slice(1);
  const isDone = project.status === 'completed';

  return (
    <div className="nx-stack-lg">
      <PageHeader
        crumb={<><Link to="/client/projects">My projects</Link> / {project.title}</>}
        title={
          <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            {project.title}
            <StatusPill status={project.status} />
          </span>
        }
        description={[
          project.services?.title,
          project.deadline ? `Target ${formatDate(project.deadline)}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          !isDone && !latestHandover ? (
            <Button variant="secondary" disabled={approving} onClick={handleApproveWork}>
              {approving ? 'Approving...' : 'Approve work'}
            </Button>
          ) : null
        }
      />

      <div style={{ maxWidth: 420 }}>
        <Progress value={project.progress_percent} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          {latestHandover && (
            <Card className="pt-card-dark nx-stack-md">
              <div className="nx-row-between" style={{ flexWrap: 'wrap' }}>
                <h2 className="nx-card-title" style={{ margin: 0 }}>
                  {isDone ? 'Handover' : 'Handover is ready for you'}
                </h2>
                <span className="nx-small">{formatDate(latestHandover.createdAt)}</span>
              </div>
              {latestHandover.link && (
                <div className="pt-dark-field">
                  <span className="pt-dark-label">Link</span>
                  <a href={normalizeUrl(latestHandover.link)} target="_blank" rel="noopener noreferrer" className="nx-ref" style={{ color: 'var(--nx-accent)', wordBreak: 'break-all' }}>
                    {latestHandover.link}
                  </a>
                </div>
              )}
              {latestHandover.note && (
                <div className="pt-dark-field">
                  <span className="pt-dark-label">Notes</span>
                  <span style={{ whiteSpace: 'pre-line' }}>{latestHandover.note}</span>
                </div>
              )}
              {latestHandover.fileName && (
                <div className="pt-dark-field">
                  <span className="pt-dark-label">Attached file</span>
                  <span>{latestHandover.fileName}</span>
                </div>
              )}
              {!isDone && (
                <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                  <Button variant="accent" disabled={approving} onClick={handleApproveWork}>
                    {approving ? 'Approving...' : 'Approve work'}
                  </Button>
                  <span className="nx-small">Happy with it? Approving completes the project.</span>
                </div>
              )}
            </Card>
          )}

          {(otherHandovers.length > 0 || deliverableFiles.length > 0) && (
            <Card className="nx-stack-sm">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Deliverables</h2>
              <div className="pt-list">
                {otherHandovers.map((item) => (
                  <div key={item.id} className="pt-list-item" style={{ alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title">{item.serviceTitle || 'Earlier handover'}</div>
                      {item.note && <div className="pt-list-meta">{item.note}</div>}
                      {item.link && (
                        <a href={normalizeUrl(item.link)} target="_blank" rel="noopener noreferrer" className="nx-small" style={{ wordBreak: 'break-all' }}>
                          {item.link}
                        </a>
                      )}
                    </div>
                    <span className="nx-small">{formatDate(item.createdAt)}</span>
                  </div>
                ))}
                {deliverableFiles.map((f) => (
                  <div key={f.id} className="pt-list-item">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title">{f.file_name}</div>
                      <div className="pt-list-meta">Deliverable</div>
                    </div>
                    <Button size="sm" variant="primary" onClick={() => handleDownload(f.storage_path)}>
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="nx-stack-sm">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Updates</h2>
            {updates.length === 0 ? (
              <p className="nx-muted" style={{ margin: 0 }}>No updates yet.</p>
            ) : (
              <div className="pt-timeline">
                {updates.map((u) => {
                  const parsed = parseHandoverNote(u.note);
                  const text = parsed ? parsed.note || 'Handover sent' : u.note;
                  return (
                    <div key={u.id} className="pt-tl-item">
                      <span className={`pt-tl-dot ${u.new_status === 'completed' ? 'is-done' : ''}`} aria-hidden="true" />
                      <div style={{ minWidth: 0 }}>
                        <div className="pt-list-title" style={{ fontSize: '0.92rem' }}>{text || 'Progress update'}</div>
                        <div className="pt-list-meta">
                          {String(u.new_status || '').replace(/_/g, ' ')} · <span className="nx-money">{u.progress_percent}%</span> · {formatDate(u.created_at)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="pt-side nx-stack-md">
          <Card className="nx-stack-sm" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '20px 22px 4px' }}>
              <h2 className="nx-card-title" style={{ margin: 0 }}>Messages</h2>
            </div>
            <div className="pt-chat">
              {messages.length === 0 ? (
                <p className="nx-small" style={{ margin: 0 }}>No messages yet. Say hello to your developer.</p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={`pt-bubble ${m.sender_id === user?.id ? 'is-mine' : ''}`}>
                    {m.body}
                    <small>
                      {m.sender_id === user?.id ? 'You' : m.profiles?.full_name || 'Team'} · {formatDate(m.created_at)}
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
            <h2 className="nx-card-title" style={{ margin: 0 }}>Files</h2>
            {files.length === 0 ? (
              <p className="nx-small" style={{ margin: 0 }}>No files yet.</p>
            ) : (
              <div className="pt-list">
                {files.map((f) => (
                  <div key={f.id} className="pt-list-item">
                    <span className="pt-file-badge" aria-hidden="true">{(f.file_name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                    <span className="pt-list-title" style={{ flex: 1, minWidth: 0, wordBreak: 'break-all', fontSize: '0.88rem' }}>{f.file_name}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleDownload(f.storage_path)}>
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <form onSubmit={handleClientFileUpload} className="nx-stack-sm" style={{ paddingTop: 8 }}>
              <FileDrop id="client-proj-file" file={uploadFile} onChange={setUploadFile} required />
              <Button type="submit" variant="secondary" disabled={uploading || !uploadFile}>
                {uploading ? 'Uploading...' : 'Upload file'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
