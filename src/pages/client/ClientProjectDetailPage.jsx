import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, Card, StatusPill } from '../../components/ui/Primitives';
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
    setFeedback('Document uploaded to project.');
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
    setFeedback('Work approved and project marked as completed.');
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

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <div>
          <h1 style={{ margin: 0 }}>{project.title}</h1>
          <div className="nx-row" style={{ marginTop: 6, flexWrap: 'wrap' }}>
            <StatusPill status={project.status} />
            {project.services?.title && (
              <span className="nx-small">Service: {project.services.title}</span>
            )}
            <span className="nx-small">{project.progress_percent}% complete</span>
            <span className="nx-small">Deadline: {formatDate(project.deadline)}</span>
          </div>
        </div>
        {project.status !== 'completed' && (
          <Button variant="primary" disabled={approving} onClick={handleApproveWork}>
            {approving ? 'Approving...' : 'Approve Work'}
          </Button>
        )}
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      <Card className="nx-stack-md">
        <h2 className="nx-card-title">Deliverables &amp; handover</h2>

        {handoverItems.length === 0 && deliverableFiles.length === 0 ? (
          <p className="nx-muted" style={{ margin: 0 }}>
            Links, builds, work logs, and handover files will appear here as your team delivers them.
          </p>
        ) : (
          <div className="nx-stack-md">
            {handoverItems.map((item) => {
              const href = normalizeUrl(item.link);
              return (
                <div
                  key={item.id}
                  className="nx-stack-sm"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--nx-bg)',
                    border: '1px solid var(--nx-border)',
                  }}
                >
                  <div className="nx-row-between">
                    <strong>{item.serviceTitle || 'Project Handover'}</strong>
                    <span className="nx-small">{formatDate(item.createdAt)}</span>
                  </div>
                  {item.note && <div style={{ fontSize: '0.92rem' }}>{item.note}</div>}
                  {item.link && (
                    <div className="nx-row-between nx-small">
                      <span>{item.link}</span>
                      {href && (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          Open link →
                        </a>
                      )}
                    </div>
                  )}
                  {item.fileName && (
                    <div className="nx-small">Attached file: {item.fileName}</div>
                  )}
                </div>
              );
            })}

            {deliverableFiles.map((f) => (
              <div key={f.id} className="nx-row-between">
                <div>
                  <strong>{f.file_name}</strong>
                  <div className="nx-small">Deliverable file</div>
                </div>
                <Button size="sm" variant="primary" onClick={() => handleDownload(f.storage_path)}>
                  Download
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Milestones &amp; updates</h2>
          {updates.length === 0 ? (
            <p className="nx-muted">No updates posted yet.</p>
          ) : (
            updates.map((u) => {
              const parsed = parseHandoverNote(u.note);
              const displayText = parsed
                ? parsed.note || `Handover submitted (${parsed.link || parsed.fileName || 'update'})`
                : u.note;

              return (
                <div key={u.id}>
                  <strong>{displayText}</strong>
                  <div className="nx-small">
                    {u.new_status.replace(/_/g, ' ')} • {u.progress_percent}% •{' '}
                    {formatDate(u.created_at)}
                  </div>
                </div>
              );
            })
          )}
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Files</h2>
          {files.length === 0 ? (
            <p className="nx-muted">No files attached yet.</p>
          ) : (
            files.map((f) => (
              <div key={f.id} className="nx-row-between">
                <span>{f.file_name}</span>
                <Button size="sm" variant="secondary" onClick={() => handleDownload(f.storage_path)}>
                  Download
                </Button>
              </div>
            ))
          )}

          <form onSubmit={handleClientFileUpload} className="nx-stack-sm" style={{ paddingTop: 8 }}>
            <label className="nx-label" htmlFor="client-proj-file">
              Upload proposal, roadmap, or reference file
            </label>
            <div className="nx-row">
              <input
                id="client-proj-file"
                type="file"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                required
              />
              <Button type="submit" size="sm" variant="secondary" disabled={uploading || !uploadFile}>
                {uploading ? 'Uploading...' : 'Upload'}
              </Button>
            </div>
          </form>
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
            placeholder="Reply..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <Button type="submit">Send</Button>
        </form>
      </Card>
    </div>
  );
}