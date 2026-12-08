import { useEffect, useState } from 'react';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';
import { formatRequestStatus } from '../client/ClientRequestsPage';

export function AdminRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [activeCountsByEmp, setActiveCountsByEmp] = useState({});
  const [projectEmpById, setProjectEmpById] = useState({});
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [agreedBudget, setAgreedBudget] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [reqRes, empRes, prjRes] = await Promise.all([
      supabase
        .from('project_requests')
        .select(
          'id, reference_code, client_id, service_id, title, description, estimated_budget, preferred_deadline, status, reviewer_notes, converted_project_id, profiles!project_requests_client_id_fkey(full_name), services(title)'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'employee')
        .eq('is_active', true)
        .order('full_name', { ascending: true }),
      supabase
        .from('projects')
        .select('id, assigned_employee_id, status, is_archived')
        .eq('is_archived', false),
    ]);

    setRequests(reqRes.data || []);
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
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openTriage = async (req) => {
    setSelectedRequest(req);
    setAssignedEmployeeId(
      req.converted_project_id ? projectEmpById[req.converted_project_id] || '' : ''
    );
    setAgreedBudget(req.estimated_budget != null ? String(req.estimated_budget) : '');
    setReviewerNotes(req.reviewer_notes || '');
    setErrorMsg('');
    setStatusMsg('');

    if (req.status === 'request_submitted' || req.status === 'submitted') {
      const { error } = await supabase
        .from('project_requests')
        .update({
          status: 'pending_for_approval',
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', req.id);

      if (!error) {
        setSelectedRequest((prev) => (prev ? { ...prev, status: 'pending_for_approval' } : null));
        await loadData();
      }
    }
  };

  const handleMarkSeen = async () => {
    if (!selectedRequest || !user?.id) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');

    const { error } = await supabase
      .from('project_requests')
      .update({
        status: 'seen',
        reviewer_notes: reviewerNotes.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', selectedRequest.id);

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg('Request marked as Seen.');
    setSelectedRequest(null);
    await loadData();
  };

  const handleReassignEmployee = async () => {
    if (!selectedRequest?.converted_project_id || !user?.id) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');

    const { error: projErr } = await supabase
      .from('projects')
      .update({ assigned_employee_id: assignedEmployeeId || null })
      .eq('id', selectedRequest.converted_project_id);

    if (projErr) {
      setBusy(false);
      setErrorMsg(projErr.message);
      return;
    }

    await supabase
      .from('project_requests')
      .update({
        reviewer_notes: reviewerNotes.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', selectedRequest.id);

    setBusy(false);
    const chosenEmp = employees.find((e) => e.id === assignedEmployeeId);
    setStatusMsg(
      chosenEmp
        ? `Project reassigned to ${chosenEmp.full_name}.`
        : 'Project unassigned.'
    );
    setSelectedRequest(null);
    await loadData();
  };

  const handleApproveAndCreateProject = async () => {
    if (!selectedRequest || !user?.id) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');

    const budgetVal = agreedBudget !== '' ? Number(agreedBudget) : null;

    const { data: createdProject, error: projErr } = await supabase
      .from('projects')
      .insert({
        request_id: selectedRequest.id,
        client_id: selectedRequest.client_id,
        assigned_employee_id: assignedEmployeeId || null,
        service_id: selectedRequest.service_id,
        title: selectedRequest.title,
        description: selectedRequest.description,
        agreed_budget: budgetVal,
        deadline: selectedRequest.preferred_deadline || null,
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

    // Link any client documents uploaded during the request to the new project
    await supabase
      .from('project_files')
      .update({ project_id: createdProject.id })
      .eq('request_id', selectedRequest.id);

    const { error: reqErr } = await supabase
      .from('project_requests')
      .update({
        status: 'approved',
        converted_project_id: createdProject.id,
        reviewer_notes: reviewerNotes.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', selectedRequest.id);

    setBusy(false);
    if (reqErr) {
      setErrorMsg(reqErr.message);
      return;
    }

    const chosenEmp = employees.find((e) => e.id === assignedEmployeeId);
    setStatusMsg(
      chosenEmp
        ? `Request approved, project created, and assigned to ${chosenEmp.full_name}.`
        : 'Request approved and project created (unassigned).'
    );
    setSelectedRequest(null);
    await loadData();
  };

  const handleReject = async () => {
    if (!selectedRequest || !user?.id) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');

    const { error } = await supabase
      .from('project_requests')
      .update({
        status: 'rejected',
        reviewer_notes: reviewerNotes.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', selectedRequest.id);

    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg('Request rejected.');
    setSelectedRequest(null);
    await loadData();
  };

  const isAlreadyConverted = Boolean(selectedRequest?.converted_project_id);

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Project requests</h1>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {statusMsg && <div className="nx-alert nx-alert-success">{statusMsg}</div>}

      <DataTable
        columns={[
          { key: 'title', label: 'Request', render: (r) => <strong>{r.title}</strong> },
          { key: 'client', label: 'Client', render: (r) => r.profiles?.full_name || '—' },
          { key: 'service', label: 'Service', render: (r) => r.services?.title || '—' },
          {
            key: 'budget',
            label: 'Budget',
            render: (r) =>
              r.estimated_budget != null ? formatNaira(r.estimated_budget) : '—',
          },
          { key: 'deadline', label: 'Deadline', render: (r) => formatDate(r.preferred_deadline) },
          {
            key: 'status',
            label: 'Status',
            render: (r) => <StatusPill status={r.status} label={formatRequestStatus(r.status)} />,
          },
          {
            key: 'action',
            label: '',
            render: (r) => (
              <Button size="sm" variant="secondary" onClick={() => openTriage(r)}>
                Open
              </Button>
            ),
          },
        ]}
        rows={requests}
        emptyTitle="No project requests"
      />

      {selectedRequest && (
        <Card className="nx-stack-md" style={{ maxWidth: 640 }}>
          <div className="nx-row-between">
            <div>
              <h2 className="nx-card-title" style={{ margin: 0 }}>
                Review: {selectedRequest.title}
              </h2>
              <div className="nx-small" style={{ marginTop: 4 }}>
                Current status: <strong>{formatRequestStatus(selectedRequest.status)}</strong>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setSelectedRequest(null)}>
              Close
            </Button>
          </div>

          <p className="nx-muted" style={{ margin: 0 }}>
            {selectedRequest.description}
          </p>

          <div className="nx-field">
            <label className="nx-label" htmlFor="assign-emp">
              Assign employee (developer)
            </label>
            <select
              id="assign-emp"
              className="nx-select"
              value={assignedEmployeeId}
              onChange={(e) => setAssignedEmployeeId(e.target.value)}
            >
              <option value="">Select an employee (or leave unassigned)</option>
              {employees.map((emp) => {
                const activeCount = activeCountsByEmp[emp.id] || 0;
                return (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({activeCount} active {activeCount === 1 ? 'project' : 'projects'})
                  </option>
                );
              })}
            </select>
          </div>

          {!isAlreadyConverted && (
            <div className="nx-field">
              <label className="nx-label" htmlFor="agreed-budget">
                Agreed budget (NGN)
              </label>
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
            <label className="nx-label" htmlFor="reviewer-notes">
              Reviewer notes
            </label>
            <textarea
              id="reviewer-notes"
              className="nx-textarea"
              value={reviewerNotes}
              onChange={(e) => setReviewerNotes(e.target.value)}
            />
          </div>

          <div className="nx-row" style={{ flexWrap: 'wrap' }}>
            {isAlreadyConverted ? (
              <Button variant="primary" disabled={busy} onClick={handleReassignEmployee}>
                Save Employee Assignment
              </Button>
            ) : (
              <>
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={handleApproveAndCreateProject}
                >
                  Approve &amp; Create Project
                </Button>
                <Button variant="secondary" disabled={busy} onClick={handleMarkSeen}>
                  Mark as Seen
                </Button>
                <Button variant="danger" disabled={busy} onClick={handleReject}>
                  Reject
                </Button>
              </>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}