import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, Card, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function AdminProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [files, setFiles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [messages, setMessages] = useState([]);

  // Deliverable / handover state
  const [deliverableFile, setDeliverableFile] = useState(null);
  const [handoverNote, setHandoverNote] = useState('');
  const [handoverLink, setHandoverLink] = useState('');
  const [delivering, setDelivering] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProject = async () => {
    if (!id) return;
    const [pRes, uRes, fRes, iRes, mRes] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('project_updates')
        .select('id, note, progress_percent, created_at, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('project_files')
        .select('id, file_name, category')
        .eq('project_id', id),
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, effective_status')
        .eq('project_id', id),
      supabase
        .from('messages')
        .select('id, body, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: true }),
    ]);
    setProject(pRes.data);
    setUpdates(uRes.data || []);
    setFiles(fRes.data || []);
    setInvoices(iRes.data || []);
    setMessages(mRes.data || []);
  };

  useEffect(() => {
    void loadProject();
  }, [id]);

  const handleDeliverWork = async (e) => {
    e.preventDefault();
    if (!id || (!deliverableFile && !handoverNote.trim() && !handoverLink.trim())) return;
    setDelivering(true);
    setErrorMsg('');
    setFeedback('');

    if (deliverableFile) {
      const uploaderId = user?.id || project?.client_id;
      const storagePath = `${uploaderId}/deliverables/${id}/${Date.now()}-${deliverableFile.name}`;
      const { error: upErr } = await supabase.storage
        .from('project-files')
        .upload(storagePath, deliverableFile);

      if (upErr) {
        setDelivering(false);
        setErrorMsg(upErr.message);
        return;
      }

      const { error: fErr } = await supabase.from('project_files').insert({
        project_id: id,
        uploaded_by: user?.id || null,
        file_name: deliverableFile.name,
        file_size: deliverableFile.size,
        mime_type: deliverableFile.type || 'application/octet-stream',
        storage_path: storagePath,
        category: 'deliverable',
      });

      if (fErr) {
        setDelivering(false);
        setErrorMsg(fErr.message);
        return;
      }
    }

    const parts = [];
    if (handoverNote.trim()) parts.push(handoverNote.trim());
    if (handoverLink.trim()) parts.push(`Link/Build: ${handoverLink.trim()}`);
    if (deliverableFile) parts.push(`Deliverable file: ${deliverableFile.name}`);

    if (parts.length > 0 && project) {
      await supabase.from('project_updates').insert({
        project_id: id,
        author_id: user?.id || null,
        previous_status: project.status,
        new_status: project.status,
        progress_percent: project.progress_percent || 0,
        note: `Handover — ${parts.join(' • ')}`,
      });
    }

    setDelivering(false);
    setDeliverableFile(null);
    setHandoverNote('');
    setHandoverLink('');
    setFeedback('Deliverable / handover shared with the client.');
    await loadProject();
  };

  if (!project) return <p className="nx-muted">Loading project...</p>;

  const deliverableFiles = files.filter((f) => f.category === 'deliverable');

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <h1 style={{ margin: 0 }}>{project.title}</h1>
        <StatusPill status={project.status} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      <Card className="nx-stack-md">
        <h2 className="nx-card-title">Deliverables &amp; handover</h2>
        <form onSubmit={handleDeliverWork} className="nx-stack-md">
          <div className="nx-grid-2">
            <div className="nx-field">
              <label className="nx-label" htmlFor="deliv-link">
                Build / repo / release link (optional)
              </label>
              <input
                id="deliv-link"
                type="text"
                className="nx-input"
                placeholder="e.g. TestFlight / APK / repo / staging URL"
                value={handoverLink}
                onChange={(e) => setHandoverLink(e.target.value)}
              />
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="deliv-file">
                Deliverable file / build bundle (optional)
              </label>
              <input
                id="deliv-file"
                type="file"
                onChange={(e) => setDeliverableFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="deliv-note">
              Handover notes
            </label>
            <input
              id="deliv-note"
              type="text"
              className="nx-input"
              placeholder="e.g. Release notes, credentials location, or setup instructions"
              value={handoverNote}
              onChange={(e) => setHandoverNote(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={delivering}>
            {delivering ? 'Sending...' : 'Send Deliverable / Handover'}
          </Button>
        </form>

        {deliverableFiles.length > 0 && (
          <div className="nx-stack-sm" style={{ paddingTop: 8 }}>
            <div className="nx-small" style={{ fontWeight: 700 }}>
              Uploaded deliverables
            </div>
            {deliverableFiles.map((f) => (
              <div key={f.id} className="nx-small">
                • {f.file_name}
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Updates</h2>
          {updates.length === 0 ? (
            <p className="nx-muted">No updates yet.</p>
          ) : (
            updates.map((u) => (
              <div key={u.id}>
                <strong>{u.note}</strong>
                <div className="nx-small">
                  {u.profiles?.full_name || 'Staff'} • {u.progress_percent}% •{' '}
                  {formatDate(u.created_at)}
                </div>
              </div>
            ))
          )}
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Files</h2>
          {files.length === 0 ? (
            <p className="nx-muted">No files uploaded.</p>
          ) : (
            files.map((f) => <div key={f.id}>{f.file_name}</div>)
          )}
        </Card>
      </div>

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Linked invoices</h2>
          {invoices.length === 0 ? (
            <p className="nx-muted">No linked invoices.</p>
          ) : (
            invoices.map((inv) => (
              <div key={inv.id} className="nx-row-between">
                <span>{inv.invoice_number}</span>
                <span>{formatNaira(inv.amount_due)}</span>
                <StatusPill status={inv.effective_status} />
              </div>
            ))
          )}
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Messages</h2>
          {messages.length === 0 ? (
            <p className="nx-muted">No messages yet.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id}>
                <strong>{m.profiles?.full_name || 'Member'}:</strong> {m.body}
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}