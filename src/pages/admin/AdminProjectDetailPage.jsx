import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, PageHeader, Progress, StatusPill } from '../../components/ui/Primitives';
import { HandoverCard } from '../../components/project/HandoverCard';
import { HandoverForm } from '../../components/project/HandoverForm';
import { ProjectSidePanel } from '../../components/project/ProjectSidePanel';
import { ProjectTimeline } from '../../components/project/ProjectTimeline';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { futureDateProblem, latestISO, todayISO } from '../../lib/dates';
import { formatDate, formatNaira } from '../../lib/formatters';
import { describeUpdate } from '../../lib/deliverables';
import { fetchFlags, flagReasonLabel, flagsAsNoteItems, handleFlag } from '../../lib/flags';
import { useConfirm } from '../../components/ui/useConfirm';

const STATUS_OPTIONS = [
  { value: 'approved', label: 'Approved, not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'under_review_by_client', label: 'Client reviewing' },
  { value: 'completed', label: 'Completed' },
];

const EVENT_TONES = { handover: 'review', changes: 'danger', completed: 'success' };

function daysLeft(deadline) {
  if (!deadline) return '';
  const days = Math.ceil((new Date(deadline) - new Date()) / 864e5);
  if (days < 0) return `${Math.abs(days)} day${days === -1 ? '' : 's'} late`;
  if (days === 0) return 'due today';
  return `${days} day${days === 1 ? '' : 's'} left`;
}

export function AdminProjectDetailPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { id } = useParams();
  const { user, profile } = useAuth();
  const [project, setProject] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [client, setClient] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [files, setFiles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [flags, setFlags] = useState([]);

  const [devId, setDevId] = useState('');
  const [status, setStatus] = useState('');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);
  const [showHandover, setShowHandover] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadProject = useCallback(async () => {
    if (!id) return;
    const [pRes, uRes, iRes, eRes, flagRows] = await Promise.all([
      supabase
        .from('projects')
        .select('*, services(title), employee:profiles!projects_assigned_employee_id_fkey(full_name)')
        .eq('id', id)
        .maybeSingle(),
      supabase
        .from('project_updates')
        .select('id, note, new_status, progress_percent, created_at, author_id, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, amount_paid, due_date, effective_status')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('role', 'employee').eq('is_active', true).order('full_name'),
      fetchFlags({ projectId: id }),
    ]);

    const proj = pRes.data;
    if (!proj) {
      setNotFound(true);
      return;
    }
    setProject(proj);
    setUpdates(uRes.data || []);
    setInvoices(iRes.data || []);
    setEmployees(eRes.data || []);
    setFlags(flagRows);
    setDevId(proj.assigned_employee_id || '');
    setStatus(proj.status || '');
    setDeadline(proj.deadline ? String(proj.deadline).slice(0, 10) : '');

    let fileQuery = supabase
      .from('project_files')
      .select('id, file_name, storage_path, category, created_at, uploaded_by')
      .order('created_at', { ascending: false });
    fileQuery = proj.request_id ? fileQuery.or(`project_id.eq.${id},request_id.eq.${proj.request_id}`) : fileQuery.eq('project_id', id);

    const [{ data: fileRows }, { data: clientRow }] = await Promise.all([
      fileQuery,
      proj.client_id
        ? supabase.from('profiles').select('id, full_name, company_name, email').eq('id', proj.client_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    setFiles(fileRows || []);
    setClient(clientRow || null);
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const openFile = async (path) => {
    setErrorMsg('');
    const { data, error } = await supabase.storage.from('project-files').createSignedUrl(path, 600);
    if (error || !data?.signedUrl) {
      setErrorMsg(error?.message || 'Could not open that file.');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSave = async () => {
    if (!project || !user?.id || saving) return;
    setErrorMsg('');
    setFeedback('');
    // An old deadline can stay as it is; a new one must be a real future date.
    const originalDeadline = project.deadline ? String(project.deadline).slice(0, 10) : '';
    const dateIssue = deadline !== originalDeadline ? futureDateProblem(deadline, 'Deadline') : '';
    if (dateIssue) {
      setErrorMsg(dateIssue);
      return;
    }
    setSaving(true);

    const changes = {
      assigned_employee_id: devId || null,
      deadline: deadline || null,
      status,
    };
    if (status === 'completed') changes.progress_percent = 100;

    const { error } = await supabase.from('projects').update(changes).eq('id', project.id);
    if (error) {
      setSaving(false);
      setErrorMsg(error.message);
      return;
    }

    if (status !== project.status) {
      const label = STATUS_OPTIONS.find((o) => o.value === status)?.label || status;
      await supabase.from('project_updates').insert({
        project_id: project.id,
        author_id: user.id,
        previous_status: project.status,
        new_status: status,
        progress_percent: changes.progress_percent ?? project.progress_percent ?? 0,
        note: `Admin set status: ${label}`,
      });
    }

    setSaving(false);
    setFeedback('Saved.');
    await loadProject();
  };

  const handleArchive = async () => {
    const next = !project.is_archived;
    if (next) {
      const ok = await confirm({
        title: `Archive "${project.title}"?`,
        body: 'It leaves the active lists. You can restore it any time.',
        confirmLabel: 'Archive',
      });
      if (!ok) return;
    }
    const { error } = await supabase
      .from('projects')
      .update({ is_archived: next, archived_at: next ? new Date().toISOString() : null })
      .eq('id', project.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setFeedback(next ? 'Project archived.' : 'Project restored.');
    await loadProject();
  };

  const markFlagHandled = async (flagId) => {
    const { error } = await handleFlag(flagId, user.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setFlags(await fetchFlags({ projectId: id }));
  };

  if (notFound) {
    return (
      <div className="nx-empty">
        <strong style={{ color: 'var(--nx-text)' }}>Project not found</strong>
        <Link to="/admin/projects">Back to all projects</Link>
      </div>
    );
  }
  if (!project) return <p className="nx-muted">Loading project...</p>;

  const events = updates.map((u) => ({
    ...describeUpdate(u),
    id: u.id,
    at: u.created_at,
    author: u.profiles?.full_name || '',
  }));
  const latestHandover = events.find((ev) => ev.type === 'handover');
  const isDone = project.status === 'completed';
  const developerName = project.employee?.full_name || '';
  const clientName = client?.full_name || 'Client';

  const billable = invoices.filter((i) => i.effective_status !== 'cancelled');
  const invoiced = billable.reduce((s, i) => s + Number(i.amount_due || 0), 0);
  const collected = billable.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
  const agreed = Number(project.agreed_budget || 0);
  const leftToBill = Math.max(agreed - invoiced, 0);

  const deliverables = files.filter((f) => f.category === 'deliverable');
  const otherFiles = files.filter((f) => f.category !== 'deliverable');
  const openFlags = flags.filter((f) => f.status === 'open');
  const dirty =
    (devId || '') !== (project.assigned_employee_id || '') ||
    status !== project.status ||
    (deadline || '') !== (project.deadline ? String(project.deadline).slice(0, 10) : '');

  const chatEvents = events
    .filter((ev) => EVENT_TONES[ev.type])
    .map((ev) => ({
      id: ev.id,
      at: ev.at,
      tone: EVENT_TONES[ev.type],
      label:
        ev.type === 'handover'
          ? `${(ev.author || developerName || 'Developer').split(' ')[0]} sent the handover`
          : ev.type === 'changes'
            ? `${clientName.split(' ')[0]} requested changes`
            : `${clientName.split(' ')[0]} approved the work`,
    }));

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
      <PageHeader
        crumb={<><Link to="/admin/projects">All projects</Link> / {project.title}</>}
        title={
          <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            {project.title}
            <StatusPill status={project.status} />
            {project.is_archived && <StatusPill status="neutral" label="Archived" />}
          </span>
        }
        description={[
          client ? `${clientName}${client.company_name ? `, ${client.company_name}` : ''}` : null,
          project.services?.title,
          project.deadline ? `Due ${formatDate(project.deadline)}${isDone ? '' : `, ${daysLeft(project.deadline)}`}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <>
            <Button variant="secondary" onClick={handleArchive}>{project.is_archived ? 'Restore' : 'Archive'}</Button>
            <Link className="nx-btn nx-btn-accent" to={`/admin/invoices?project=${project.id}`}>Create invoice</Link>
          </>
        }
      />

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {feedback && <div className="nx-alert nx-alert-success">{feedback}</div>}

      {openFlags.map((f) => (
        <div key={f.id} className="fl-open" role="status">
          <strong>{developerName ? `${developerName.split(' ')[0]} flagged` : 'Flagged'}: {flagReasonLabel(f.reason)}</strong>
          {f.details && <span style={{ flex: '1 1 240px' }}>"{f.details}"</span>}
          <Button size="sm" variant="secondary" onClick={() => markFlagHandled(f.id)}>Mark handled</Button>
        </div>
      ))}

      <div className="ad-money">
        <div className="ad-money-progress">
          <span>Progress</span>
          <Progress value={project.progress_percent} />
        </div>
        <div><span>Agreed</span><strong className="nx-money">{agreed ? formatNaira(agreed) : '—'}</strong></div>
        <div><span>Invoiced</span><strong className="nx-money">{formatNaira(invoiced)}</strong></div>
        <div><span>Collected</span><strong className="nx-money">{formatNaira(collected)}</strong></div>
        <div><span>Left to bill</span><strong className="nx-money">{agreed ? formatNaira(leftToBill) : '—'}</strong></div>
      </div>

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          {latestHandover ? (
            <HandoverCard
              handover={latestHandover.handover}
              createdAt={latestHandover.at}
              senderName={latestHandover.author || developerName || 'the developer'}
              files={deliverables}
              onOpenFile={openFile}
              isDone={isDone}
            />
          ) : (
            <Card className="nx-stack-sm">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Handover</h2>
              <p className="nx-small" style={{ margin: 0 }}>
                Not sent yet. It shows here once {developerName ? developerName.split(' ')[0] : 'the developer'} sends it.
              </p>
            </Card>
          )}

          {!isDone && (
            showHandover ? (
              <Card className="pt-card-dark nx-stack-md">
                <div className="nx-row-between">
                  <h2 className="nx-card-title" style={{ margin: 0 }}>Send handover as admin</h2>
                  <button type="button" className="pt-close" aria-label="Close" onClick={() => setShowHandover(false)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                </div>
                <HandoverForm
                  project={project}
                  user={user}
                  onSent={async () => {
                    setShowHandover(false);
                    setFeedback('Handover sent to the client.');
                    await loadProject();
                  }}
                />
              </Card>
            ) : (
              <div>
                <Button size="sm" variant="ghost" onClick={() => setShowHandover(true)}>Send a handover yourself</Button>
              </div>
            )
          )}

          <Card className="nx-stack-sm">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Timeline</h2>
            <ProjectTimeline events={events} emptyText="No updates yet." />
          </Card>

          <Card className="nx-stack-sm">
            <div className="pt-card-head">
              <h2 className="nx-card-title" style={{ margin: 0 }}>Invoices</h2>
              <Link to={`/admin/invoices?project=${project.id}`}>New invoice</Link>
            </div>
            {invoices.length === 0 ? (
              <p className="nx-small" style={{ margin: 0 }}>Nothing billed yet.</p>
            ) : (
              <div className="pt-list">
                {invoices.map((inv) => (
                  <div key={inv.id} className="pt-list-item">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title nx-ref">{inv.invoice_number}</div>
                      <div className="pt-list-meta">
                        <span className="nx-money">{formatNaira(inv.amount_due)}</span>
                        {inv.due_date ? ` · Due ${formatDate(inv.due_date)}` : ''}
                      </div>
                    </div>
                    <StatusPill status={inv.effective_status} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="nx-stack-sm">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Files</h2>
            {otherFiles.length === 0 ? (
              <p className="nx-small" style={{ margin: 0 }}>No client files.</p>
            ) : (
              <div className="pt-list">
                {otherFiles.map((f) => (
                  <div key={f.id} className="pt-list-item">
                    <span className="pt-file-badge" aria-hidden="true">{(f.file_name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="pt-list-title" style={{ display: 'block', wordBreak: 'break-all', fontSize: '0.88rem' }}>{f.file_name}</span>
                      <span className="pt-list-meta">{f.category === 'request_brief' ? 'Request brief' : formatDate(f.created_at)}</span>
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => openFile(f.storage_path)}>Open</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="pt-side nx-stack-md">
          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Manage</h2>
            <div className="nx-field">
              <label className="nx-label" htmlFor="adm-dev">Developer</label>
              <select id="adm-dev" className="nx-select" value={devId} onChange={(e) => setDevId(e.target.value)}>
                <option value="">Unassigned</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                ))}
              </select>
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="adm-status">Status</label>
              <select id="adm-status" className="nx-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                {!STATUS_OPTIONS.some((o) => o.value === status) && <option value={status}>{status.replace(/_/g, ' ')}</option>}
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <span className="nx-small">Usually moves by itself. Change it only to fix something.</span>
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="adm-deadline">Deadline</label>
              <input id="adm-deadline" type="date" className="nx-input" min={todayISO()} max={latestISO()} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <Button disabled={!dirty || saving} onClick={handleSave}>{saving ? 'Saving...' : 'Save changes'}</Button>
          </Card>

          <div className="pt-sticky">
            <ProjectSidePanel
              chatLabel="Client chat"
              openFlags={openFlags.length}
              defaultTab={openFlags.length > 0 ? 'team' : 'chat'}
              chat={{
                projectId: project.id,
                user,
                myName: profile?.full_name || 'Admin',
                readOnly: true,
                rightSideId: project.assigned_employee_id,
                title: `${clientName} and ${developerName || 'developer'}`,
                counterpart: { name: clientName, role: 'View only' },
                events: chatEvents,
              }}
              team={{ projectId: project.id, user, extraItems: flagsAsNoteItems(flags) }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
