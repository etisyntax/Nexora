import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, FileDrop, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { ProjectChat } from '../../components/project/ProjectChat';
import { HandoverCard } from '../../components/project/HandoverCard';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import { describeUpdate, encodeChangeRequest } from '../../lib/deliverables';
import { useConfirm } from '../../components/ui/useConfirm';

const EVENT_TONES = { handover: 'review', changes: 'danger', completed: 'success' };

export function ClientProjectDetailPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { id } = useParams();
  const { user, profile } = useAuth();
  const [project, setProject] = useState(null);
  const [developer, setDeveloper] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [files, setFiles] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProject = useCallback(async () => {
    if (!id) return;
    const [pRes, uRes, fRes] = await Promise.all([
      supabase.from('projects').select('*, services(title)').eq('id', id).maybeSingle(),
      supabase
        .from('project_updates')
        .select('id, new_status, progress_percent, note, created_at, author_id')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('project_files')
        .select('id, file_name, storage_path, category, created_at')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
    ]);
    setProject(pRes.data);
    setUpdates(uRes.data || []);
    setFiles(fRes.data || []);

    if (pRes.data?.assigned_employee_id) {
      const { data: dev } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('id', pRes.data.assigned_employee_id)
        .maybeSingle();
      setDeveloper(dev || null);
    }
  }, [id]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const handleClientFileUpload = async (e) => {
    e.preventDefault();
    if (!user?.id || !id || !uploadFile) return;
    setUploading(true);
    setErrorMsg('');
    setFeedback('');

    const storagePath = `${user.id}/projects/${id}/${Date.now()}-${uploadFile.name}`;
    const { error: upErr } = await supabase.storage.from('project-files').upload(storagePath, uploadFile);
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
    if (!user?.id || !project || project.status === 'completed' || approving) return;
    const ok = await confirm({
      title: 'Approve this work?',
      body: 'This marks the project as complete. Ask for changes instead if anything still needs fixing.',
      confirmLabel: 'Approve work',
    });
    if (!ok) return;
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

  const handleRequestChanges = async (note) => {
    if (!user?.id || !project) return false;
    setRequesting(true);
    setErrorMsg('');
    setFeedback('');

    const { error: updErr } = await supabase.from('projects').update({ status: 'in_progress' }).eq('id', project.id);
    if (updErr) {
      setRequesting(false);
      setErrorMsg(updErr.message);
      return false;
    }

    const { error: logErr } = await supabase.from('project_updates').insert({
      project_id: project.id,
      author_id: user.id,
      previous_status: project.status,
      new_status: 'in_progress',
      progress_percent: project.progress_percent || 0,
      note: encodeChangeRequest(note),
    });

    setRequesting(false);
    if (logErr) {
      setErrorMsg(logErr.message);
      return false;
    }
    setFeedback('Sent. Your developer will see your notes first thing.');
    await loadProject();
    return true;
  };

  const handleDownload = async (storagePath) => {
    const { data } = await supabase.storage.from('project-files').createSignedUrl(storagePath, 60);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  if (!project) {
    return <p className="nx-muted">Loading project...</p>;
  }

  const events = updates.map((u) => ({ ...describeUpdate(u), id: u.id, at: u.created_at }));
  const latestHandoverEvent = events.find((ev) => ev.type === 'handover');
  const isDone = project.status === 'completed';
  const latestChangesEvent = events.find((ev) => ev.type === 'changes');
  // The client can respond to a handover until they ask for changes; a new handover reopens it.
  const awaitingResponse =
    !isDone &&
    !!latestHandoverEvent &&
    (!latestChangesEvent || new Date(latestHandoverEvent.at) > new Date(latestChangesEvent.at));
  const developerName = developer?.full_name || 'Your developer';
  const firstName = developerName.split(' ')[0];

  const chatEvents = events
    .filter((ev) => EVENT_TONES[ev.type])
    .map((ev) => ({
      id: ev.id,
      at: ev.at,
      tone: EVENT_TONES[ev.type],
      label:
        ev.type === 'handover'
          ? `${firstName} sent the handover`
          : ev.type === 'changes'
            ? 'You requested changes'
            : 'You approved the work',
    }));

  const otherFiles = files.filter((f) => f.category !== 'deliverable');
  const deliverables = files.filter((f) => f.category === 'deliverable');

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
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
          developer ? `Developer: ${developer.full_name}` : null,
          project.deadline ? `Target ${formatDate(project.deadline)}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <Link className="nx-btn nx-btn-secondary" to={`/client/support?project=${project.id}`}>
            Contact Nexora
          </Link>
        }
      />

      <div style={{ maxWidth: 420 }}>
        <Progress value={project.progress_percent} />
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          {latestHandoverEvent ? (
            <HandoverCard
              handover={latestHandoverEvent.handover}
              createdAt={latestHandoverEvent.at}
              senderName={developerName}
              files={deliverables}
              onOpenFile={handleDownload}
              isDone={isDone}
              canRespond={awaitingResponse}
              onApprove={handleApproveWork}
              approving={approving}
              onRequestChanges={handleRequestChanges}
              requesting={requesting}
            />
          ) : (
            !isDone && (
              <Card className="nx-stack-sm">
                <h2 className="nx-card-title" style={{ margin: 0 }}>Handover</h2>
                <p className="nx-small" style={{ margin: 0 }}>
                  When {firstName} finishes, everything you are receiving shows up here for you to approve.
                </p>
              </Card>
            )
          )}

          <Card className="nx-stack-sm">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Timeline</h2>
            {events.length === 0 ? (
              <p className="nx-small" style={{ margin: 0 }}>Nothing yet. Milestones will appear here.</p>
            ) : (
              <div className="pt-timeline">
                {events.map((ev) => (
                  <div key={ev.id} className="pt-tl-item">
                    <span
                      className={`pt-tl-dot ${ev.type === 'completed' ? 'is-done' : ''}`}
                      style={
                        ev.type === 'changes'
                          ? { background: 'var(--nx-error-text)', boxShadow: '0 0 0 4px var(--nx-error-bg)' }
                          : ev.type === 'handover'
                            ? { background: 'var(--nx-review-text)', boxShadow: '0 0 0 4px var(--nx-review-bg)' }
                            : undefined
                      }
                      aria-hidden="true"
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="pt-list-title" style={{ fontSize: '0.92rem' }}>{ev.title}</div>
                      {ev.detail && <div className="pt-list-meta" style={{ color: 'var(--nx-text)' }}>{ev.type === 'changes' ? `"${ev.detail}"` : ev.detail}</div>}
                      <div className="pt-list-meta">{formatDate(ev.at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="nx-stack-sm">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Your files</h2>
            {otherFiles.length === 0 ? (
              <p className="nx-small" style={{ margin: 0 }}>Briefs, roadmaps and references you share show up here.</p>
            ) : (
              <div className="pt-list">
                {otherFiles.map((f) => (
                  <div key={f.id} className="pt-list-item">
                    <span className="pt-file-badge" aria-hidden="true">{(f.file_name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                    <span className="pt-list-title" style={{ flex: 1, minWidth: 0, wordBreak: 'break-all', fontSize: '0.88rem' }}>{f.file_name}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleDownload(f.storage_path)}>Download</Button>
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

        <div className="pt-side pt-sticky">
          <ProjectChat
            projectId={project.id}
            user={user}
            myName={profile?.full_name || 'Client'}
            counterpart={{ name: developerName, role: 'Your developer' }}
            events={chatEvents}
          />
        </div>
      </div>
    </div>
  );
}
