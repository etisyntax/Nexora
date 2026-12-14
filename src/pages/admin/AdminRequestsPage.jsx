import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';
import { formatRequestStatus } from '../client/ClientRequestsPage';
import { useConfirm } from '../../components/ui/useConfirm';

const GROUPS = [
  { key: 'new', label: 'New', statuses: ['request_submitted', 'submitted', 'pending_for_approval', 'under_review'] },
  { key: 'seen', label: 'Seen', statuses: ['seen'] },
  { key: 'approved', label: 'Approved', statuses: ['approved'] },
  { key: 'declined', label: 'Declined', statuses: ['rejected'] },
];

function sentAgo(date) {
  if (!date) return '';
  const hours = (Date.now() - new Date(date).getTime()) / 36e5;
  if (hours < 1) return 'just now';
  if (hours < 24) return `${Math.round(hours)} hours ago`;
  return formatDate(date);
}

export function AdminRequestsPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [activeCountsByEmp, setActiveCountsByEmp] = useState({});
  const [projectEmpById, setProjectEmpById] = useState({});
  const [tab, setTab] = useState('new');
  const [selectedId, setSelectedId] = useState(null);
  const [requestFiles, setRequestFiles] = useState([]);

  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [agreedBudget, setAgreedBudget] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    const [reqRes, empRes, prjRes] = await Promise.all([
      supabase
        .from('project_requests')
        .select(
          'id, reference_code, client_id, service_id, title, description, estimated_budget, preferred_deadline, status, reviewer_notes, converted_project_id, created_at, profiles!project_requests_client_id_fkey(full_name, company_name), services(title)'
        )
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('role', 'employee').eq('is_active', true).order('full_name', { ascending: true }),
      supabase.from('projects').select('id, assigned_employee_id, status, is_archived').eq('is_archived', false),
    ]);

    let rows = reqRes.data;
    if (reqRes.error) {
      // company_name or created_at may not exist on older schemas.
      const retry = await supabase
        .from('project_requests')
        .select(
          'id, reference_code, client_id, service_id, title, description, estimated_budget, preferred_deadline, status, reviewer_notes, converted_project_id, profiles!project_requests_client_id_fkey(full_name), services(title)'
        );
      rows = retry.data;
    }

    setRequests(rows || []);
    setEmployees(empRes.data || []);

    const counts = {};
    const empMap = {};
    for (const proj of prjRes.data || []) {
      empMap[proj.id] = proj.assigned_employee_id || '';
      if (proj.assigned_employee_id && proj.status !== 'completed') {
        counts[proj.assigned_employee_id] = (counts[proj.assigned_employee_id] || 0) + 1;
      }
    }
    setActiveCountsByEmp(counts);
    setProjectEmpById(empMap);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const groupOf = (status) => GROUPS.find((g) => g.statuses.includes(status))?.key || 'new';
  const shown = requests.filter((r) => groupOf(r.status) === tab);
  const selected = requests.find((r) => r.id === selectedId) || null;

  const openRequest = async (req) => {
    setSelectedId(req.id);
    setAssignedEmployeeId(req.converted_project_id ? projectEmpById[req.converted_project_id] || '' : '');
    setAgreedBudget(req.estimated_budget != null ? String(req.estimated_budget) : '');
    setReviewerNotes(req.reviewer_notes || '');
    setErrorMsg('');
    setStatusMsg('');

    supabase
      .from('project_files')
      .select('id, file_name, storage_path, created_at')
      .eq('request_id', req.id)
      .then(({ data }) => setRequestFiles(data || []));

    if (req.status === 'request_submitted' || req.status === 'submitted') {
      const { error } = await supabase
        .from('project_requests')
        .update({ status: 'pending_for_approval', reviewed_by: user?.id || null, reviewed_at: new Date().toISOString() })
        .eq('id', req.id);
      if (!error) await loadData();
    }
  };

  // Open the request named in ?focus= (from the overview) once loaded.
  const focusId = searchParams.get('focus');
  const focusHandled = useRef(false);
  useEffect(() => {
    if (focusHandled.current || !focusId || requests.length === 0) return;
    focusHandled.current = true;
    const req = requests.find((r) => r.id === focusId);
    if (!req) return;
    setTab(groupOf(req.status));
    openRequest(req);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requests, focusId]);

  const finish = async (message) => {
    setBusy(false);
    setStatusMsg(message);
    setSelectedId(null);
    await loadData();
  };

  const handleMarkSeen = async () => {
    if (!selected || !user?.id) return;
    setBusy(true);
    setErrorMsg('');
    const { error } = await supabase
      .from('project_requests')
      .update({ status: 'seen', reviewer_notes: reviewerNotes.trim() || null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq('id', selected.id);
    if (error) {
      setBusy(false);
      setErrorMsg(error.message);
      return;
    }
    await finish('Marked as seen. The client can see it is being looked at.');
  };

  const handleReassignEmployee = async () => {
    if (!selected?.converted_project_id || !user?.id) return;
    setBusy(true);
    setErrorMsg('');
    const { error: projErr } = await supabase
      .from('projects')
      .update({ assigned_employee_id: assignedEmployeeId || null })
      .eq('id', selected.converted_project_id);
    if (projErr) {
      setBusy(false);
      setErrorMsg(projErr.message);
      return;
    }
    await supabase
      .from('project_requests')
      .update({ reviewer_notes: reviewerNotes.trim() || null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq('id', selected.id);
    const chosen = employees.find((e) => e.id === assignedEmployeeId);
    await finish(chosen ? `Project assigned to ${chosen.full_name}.` : 'Project unassigned.');
  };

  const handleApprove = async () => {
    if (!selected || !user?.id || busy) return;
    const dev = employees.find((e) => e.id === assignedEmployeeId);
    const ok = await confirm({
      title: 'Approve and create this project?',
      body: dev
        ? `"${selected.title}" becomes a live project assigned to ${dev.full_name}.`
        : `"${selected.title}" becomes a live project with no developer yet. You can assign one later.`,
      confirmLabel: 'Approve',
    });
    if (!ok) return;
    setBusy(true);
    setErrorMsg('');
    const budgetVal = agreedBudget !== '' ? Number(agreedBudget) : null;

    const { data: createdProject, error: projErr } = await supabase
      .from('projects')
      .insert({
        request_id: selected.id,
        client_id: selected.client_id,
        assigned_employee_id: assignedEmployeeId || null,
        service_id: selected.service_id,
        title: selected.title,
        description: selected.description,
        agreed_budget: budgetVal,
        deadline: selected.preferred_deadline || null,
        status: 'approved',
        progress_percent: 0,
      })
      .select('id')
      .single();

    if (projErr) {
      setBusy(false);
      setErrorMsg(projErr.message);
      return;
    }

    // Client documents from the request move with it to the new project.
    await supabase.from('project_files').update({ project_id: createdProject.id }).eq('request_id', selected.id);

    const { error: reqErr } = await supabase
      .from('project_requests')
      .update({
        status: 'approved',
        converted_project_id: createdProject.id,
        reviewer_notes: reviewerNotes.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', selected.id);

    if (reqErr) {
      setBusy(false);
      setErrorMsg(reqErr.message);
      return;
    }
    const chosen = employees.find((e) => e.id === assignedEmployeeId);
    await finish(chosen ? `Approved. Project created and assigned to ${chosen.full_name}.` : 'Approved. Project created, no developer yet.');
  };

  const handleReject = async () => {
    if (!selected || !user?.id || busy) return;
    const ok = await confirm({
      title: 'Decline this request?',
      body: 'The client will see it as declined, with your note if you added one.',
      confirmLabel: 'Decline request',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    setErrorMsg('');
    const { error } = await supabase
      .from('project_requests')
      .update({ status: 'rejected', reviewer_notes: reviewerNotes.trim() || null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq('id', selected.id);
    if (error) {
      setBusy(false);
      setErrorMsg(error.message);
      return;
    }
    await finish('Request declined.');
  };

  const openFile = async (path) => {
    const { data, error } = await supabase.storage.from('project-files').createSignedUrl(path, 600);
    if (error || !data?.signedUrl) {
      setErrorMsg(error?.message || 'Could not open that file.');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const isConverted = Boolean(selected?.converted_project_id);
  const isClosed = selected?.status === 'rejected';

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
      <PageHeader
        title="Project requests"
        description="Review briefs, agree a budget and assign a developer."
        actions={
          <div className="pt-tabs" role="group" aria-label="Filter requests">
            {GROUPS.map((g) => {
              const count = requests.filter((r) => groupOf(r.status) === g.key).length;
              return (
                <button
                  key={g.key}
                  type="button"
                  className={`pt-tab ${tab === g.key ? 'is-active' : ''}`}
                  aria-pressed={tab === g.key}
                  onClick={() => {
                    setTab(g.key);
                    setSelectedId(null);
                  }}
                >
                  {g.label}
                  <span className="pt-count">{count}</span>
                </button>
              );
            })}
          </div>
        }
      />

      {statusMsg && <div className="nx-alert nx-alert-success">{statusMsg}</div>}

      <div className="pt-split">
        <div className="pt-main">
          {shown.length === 0 ? (
            <div className="nx-empty">
              <strong style={{ color: 'var(--nx-text)' }}>{tab === 'new' ? 'No new requests' : 'Nothing here'}</strong>
            </div>
          ) : (
            <div className="nx-table-wrap">
              <table className="nx-table ad-table-click">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Client</th>
                    <th>Budget</th>
                    <th>Deadline</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className={selected?.id === r.id ? 'is-active' : ''}>
                      <td>
                        <button type="button" className="ad-row-btn" onClick={() => openRequest(r)}>
                          <strong>{r.title}</strong>
                          <span className="pt-list-meta">
                            {[r.reference_code, r.services?.title].filter(Boolean).join(' · ')}
                          </span>
                        </button>
                      </td>
                      <td>{r.profiles?.company_name || r.profiles?.full_name || '—'}</td>
                      <td className="nx-money">{r.estimated_budget != null ? formatNaira(r.estimated_budget) : '—'}</td>
                      <td>{r.preferred_deadline ? formatDate(r.preferred_deadline) : '—'}</td>
                      <td><StatusPill status={r.status} label={formatRequestStatus(r.status, 'admin')} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
        <div className="pt-side pt-sticky">
            <section className="nx-card ad-review nx-stack-md">
              <div className="nx-row-between" style={{ alignItems: 'flex-start' }}>
                <div className="tk-meta">
                  {selected.reference_code && <span className="nx-ref">{selected.reference_code}</span>}
                  {selected.created_at && <span>sent {sentAgo(selected.created_at)}</span>}
                </div>
                <button type="button" className="pt-close" aria-label="Close" onClick={() => setSelectedId(null)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              </div>

              <div>
                <h2 className="tk-subject" style={{ marginTop: 0 }}>{selected.title}</h2>
                <div className="nx-small">
                  {[selected.profiles?.full_name, selected.profiles?.company_name].filter(Boolean).join(', ')}
                </div>
              </div>

              <div className="ad-facts">
                <div><span>Service</span><strong>{selected.services?.title || '—'}</strong></div>
                <div><span>Budget</span><strong className="nx-money">{selected.estimated_budget != null ? formatNaira(selected.estimated_budget) : '—'}</strong></div>
                <div><span>Wanted by</span><strong>{selected.preferred_deadline ? formatDate(selected.preferred_deadline) : 'Flexible'}</strong></div>
              </div>

              <p className="ad-brief">{selected.description}</p>

              {requestFiles.length > 0 && (
                <div className="pt-list">
                  {requestFiles.map((f) => (
                    <div key={f.id} className="pt-list-item">
                      <span className="pt-file-badge" aria-hidden="true">{(f.file_name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                      <span className="pt-list-title" style={{ flex: 1, minWidth: 0, wordBreak: 'break-all', fontSize: '0.88rem' }}>{f.file_name}</span>
                      <Button size="sm" variant="ghost" onClick={() => openFile(f.storage_path)}>Open</Button>
                    </div>
                  ))}
                </div>
              )}

              {!isClosed && (
                <>
                  {!isConverted && (
                    <div className="nx-field">
                      <label className="nx-label" htmlFor="agreed-budget">Agreed budget (₦)</label>
                      <input
                        id="agreed-budget"
                        type="number"
                        min="0"
                        step="0.01"
                        className="nx-input"
                        value={agreedBudget}
                        onChange={(e) => setAgreedBudget(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="nx-field">
                    <label className="nx-label" htmlFor="assign-emp">{isConverted ? 'Developer on this project' : 'Assign developer'}</label>
                    <select id="assign-emp" className="nx-select" value={assignedEmployeeId} onChange={(e) => setAssignedEmployeeId(e.target.value)}>
                      <option value="">Leave unassigned</option>
                      {employees.map((emp) => {
                        const n = activeCountsByEmp[emp.id] || 0;
                        return (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name} · {n} active build{n === 1 ? '' : 's'}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="nx-field">
                    <label className="nx-label" htmlFor="reviewer-notes">Note to client</label>
                    <textarea
                      id="reviewer-notes"
                      className="nx-textarea"
                      rows={3}
                      value={reviewerNotes}
                      onChange={(e) => setReviewerNotes(e.target.value)}
                      placeholder="Optional. Shown on their request."
                    />
                  </div>
                </>
              )}

              {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}

              {isConverted ? (
                <Button variant="primary" disabled={busy} onClick={handleReassignEmployee}>Save assignment</Button>
              ) : isClosed ? (
                <p className="nx-small" style={{ margin: 0 }}>Declined{selected.reviewer_notes ? `: "${selected.reviewer_notes}"` : '.'}</p>
              ) : (
                <div className="nx-stack-sm">
                  <Button variant="accent" disabled={busy} onClick={handleApprove}>Approve and create project</Button>
                  <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                    {selected.status !== 'seen' && (
                      <Button variant="secondary" disabled={busy} onClick={handleMarkSeen}>Mark as seen</Button>
                    )}
                    <Button variant="ghost" disabled={busy} onClick={handleReject} className="ad-danger-text">Decline request</Button>
                  </div>
                </div>
              )}
            </section>
        </div>
        )}
      </div>
    </div>
  );
}
