import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { ProjectSidePanel } from '../../components/project/ProjectSidePanel';
import { FlagPanel } from '../../components/project/FlagPanel';
import { HandoverCard } from '../../components/project/HandoverCard';
import { HandoverForm } from '../../components/project/HandoverForm';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import { describeUpdate } from '../../lib/deliverables';
import { fetchFlags, flagReasonLabel, flagsAsNoteItems } from '../../lib/flags';

const EVENT_TONES = { handover: 'review', changes: 'danger', completed: 'success' };

export function EmployeeProjectDetailPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const [project, setProject] = useState(null);
  const [client, setClient] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(0);
  const [savingProgress, setSavingProgress] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [flags, setFlags] = useState([]);
  const [flagging, setFlagging] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProject = useCallback(async () => {
    if (!id) return;
    const [pRes, uRes] = await Promise.all([
      supabase.from('projects').select('*, services(title)').eq('id', id).maybeSingle(),
      supabase
        .from('project_updates')
        .select('id, new_status, progress_percent, note, created_at, author_id')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
    ]);

    const proj = pRes.data;
    setUpdates(uRes.data || []);
    fetchFlags({ projectId: id }).then(setFlags);
    if (!proj) return;

    setProject(proj);
    setProgress(proj.progress_percent || 0);

    let fileQuery = supabase
      .from('project_files')
      .select('id, file_name, storage_path, category, created_at')
      .order('created_at', { ascending: false });
    fileQuery = proj.request_id
      ? fileQuery.or(`project_id.eq.${id},request_id.eq.${proj.request_id}`)
      : fileQuery.eq('project_id', id);

    const [{ data: fileRows }, { data: clientRow }] = await Promise.all([
      fileQuery,
      proj.client_id
        ? supabase.from('profiles').select('id, full_name, company_name').eq('id', proj.client_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    setFiles(fileRows || []);
    setClient(clientRow || null);
  }, [id]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const handleOpenFile = async (storagePath) => {
    setErrorMsg('');
    const { data, error } = await supabase.storage.from('project-files').createSignedUrl(storagePath, 3600);
    if (error || !data?.signedUrl) {
      setErrorMsg(error?.message || 'Could not open that file.');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  // Progress is one number the client and admin see at a glance. No status picking:
  // handover, change requests and approval move the status on their own.
  const handleSaveProgress = async () => {
    if (!user?.id || !project) return;
    const value = Number(progress);
    setSavingProgress(true);
    setErrorMsg('');
    setFeedback('');

    const nextStatus = project.status === 'approved' && value > 0 ? 'in_progress' : project.status;
    const { error: updErr } = await supabase
      .from('projects')
      .update({ progress_percent: value, status: nextStatus })
      .eq('id', project.id);
    if (updErr) {
      setSavingProgress(false);
      setErrorMsg(updErr.message);
      return;
    }

    await supabase.from('project_updates').insert({
      project_id: project.id,
      author_id: user.id,
      previous_status: project.status,
      new_status: nextStatus,
      progress_percent: value,
      note: 'Progress updated',
    });

    setSavingProgress(false);
    setFeedback(`Progress saved at ${value}%.`);
    await loadProject();
  };

  if (!project) return <p className="nx-muted">Loading project...</p>;

  const events = updates.map((u) => ({ ...describeUpdate(u), id: u.id, at: u.created_at }));
  const latestHandover = events.find((ev) => ev.type === 'handover');
  const latestChanges = events.find((ev) => ev.type === 'changes');
  const changesOpen =
    latestChanges && (!latestHandover || new Date(latestChanges.at) > new Date(latestHandover.at));
  const waitingOnClient = project.status === 'under_review_by_client' && !changesOpen;
  const isDone = project.status === 'completed';
  const clientName = client?.full_name || 'Client';
  const clientFirst = clientName.split(' ')[0];
  const progressDirty = Number(progress) !== Number(project.progress_percent || 0);

  const chatEvents = events
    .filter((ev) => EVENT_TONES[ev.type])
    .map((ev) => ({
      id: ev.id,
      at: ev.at,
      tone: EVENT_TONES[ev.type],
      label:
        ev.type === 'handover'
          ? 'You sent the handover'
          : ev.type === 'changes'
            ? `${clientFirst} requested changes`
            : `${clientFirst} approved the work`,
    }));

  const openFlag = flags.find((f) => f.status === 'open');

  const clientDocs = files.filter((f) => f.category !== 'deliverable');
  const deliverables = files.filter((f) => f.category === 'deliverable');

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
        description={[
          `Client: ${clientName}${client?.company_name ? `, ${client.company_name}` : ''}`,
          project.services?.title,
          project.deadline ? `Due ${formatDate(project.deadline)}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          !isDone &&
          !flagging && (
            <Button variant="secondary" onClick={() => setFlagging(true)}>
              Flag to admin
            </Button>
          )
        }
      />

      {flagging && (
        <FlagPanel
          projectId={project.id}
          user={user}
          onClose={() => setFlagging(false)}
          onRaised={async () => {
            setFlagging(false);
            setFeedback('Flag sent. An admin will pick it up in Team notes.');
            setFlags(await fetchFlags({ projectId: project.id }));
          }}
        />
      )}

      {openFlag && !flagging && (
        <div className="fl-open" role="status">
          <strong>Flagged: {flagReasonLabel(openFlag.reason)}</strong>
          <span>Waiting for an admin. Replies show in Team notes.</span>
        </div>
      )}

      {!isDone && (
        <div className="pg-control">
          <label htmlFor="emp-progress">Progress</label>
          <input
            id="emp-progress"
            type="range"
            min="0"
            max="100"
            step="5"
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
          />
          <span className="pg-value">{progress}%</span>
          <Button size="sm" variant={progressDirty ? 'primary' : 'secondary'} disabled={!progressDirty || savingProgress} onClick={handleSaveProgress}>
            {savingProgress ? 'Saving...' : 'Save'}
          </Button>
        </div>
      )}

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      {changesOpen && (
        <div className="ch-banner" role="status">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
            <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          </svg>
          <div>
            <strong>{clientFirst} requested changes</strong>
            <p>"{latestChanges.detail}"</p>
            <small>{formatDate(latestChanges.at)} · Send a new handover when it is ready.</small>
          </div>
        </div>
      )}

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          {waitingOnClient && !showForm && latestHandover && (
            <>
              <div className="pt-banner is-review">
                <span>Waiting for {clientFirst} to review your handover.</span>
                <Button size="sm" variant="secondary" onClick={() => setShowForm(true)}>Send an updated one</Button>
              </div>
              <HandoverCard
                handover={latestHandover.handover}
                createdAt={latestHandover.at}
                senderName="you"
                files={deliverables}
                onOpenFile={handleOpenFile}
                isDone={false}
              />
            </>
          )}

          {isDone && latestHandover && (
            <HandoverCard
              handover={latestHandover.handover}
              createdAt={latestHandover.at}
              files={deliverables}
              onOpenFile={handleOpenFile}
              isDone
            />
          )}

          {!isDone && (!waitingOnClient || showForm) && (
            <Card className="pt-card-dark nx-stack-md">
              <div className="nx-row-between" style={{ flexWrap: 'wrap' }}>
                <div>
                  <h2 className="nx-card-title" style={{ margin: 0 }}>{changesOpen ? 'Send the updated handover' : 'Send handover'}</h2>
                  <p className="nx-small" style={{ margin: '4px 0 0' }}>The form matches the service. Change the type if needed.</p>
                </div>
                {showForm && (
                  <button type="button" className="pt-close" aria-label="Close" onClick={() => setShowForm(false)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                )}
              </div>
              <HandoverForm
                project={project}
                user={user}
                onSent={async () => {
                  setShowForm(false);
                  setFeedback(`Handover sent. ${clientFirst} can now approve it or ask for changes.`);
                  await loadProject();
                }}
              />
            </Card>
          )}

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
        </div>

        <div className="pt-side pt-sticky">
          <ProjectSidePanel
            openFlags={flags.filter((f) => f.status === 'open').length}
            chat={{
              projectId: project.id,
              user,
              myName: profile?.full_name || 'Developer',
              counterpart: { name: clientName, role: client?.company_name ? `Client · ${client.company_name}` : 'Client' },
              events: chatEvents,
            }}
            team={{ projectId: project.id, user, extraItems: flagsAsNoteItems(flags) }}
          />
        </div>
      </div>
    </div>
  );
}
