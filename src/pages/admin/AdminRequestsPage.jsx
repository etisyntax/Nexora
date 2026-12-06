import { useEffect, useState } from 'react';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function AdminRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [agreedBudget, setAgreedBudget] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [reqRes, empRes] = await Promise.all([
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
        .eq('is_active', true),
    ]);

    setRequests(reqRes.data || []);
    setEmployees(empRes.data || []);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openTriage = (req) => {
    setSelectedRequest(req);
    setAssignedEmployeeId(employees[0]?.id || '');
    setAgreedBudget(req.estimated_budget != null ? String(req.estimated_budget) : '');
    setReviewerNotes(req.reviewer_notes || '');
    setErrorMsg('');
    setStatusMsg('');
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

    setStatusMsg('Request approved and project created.');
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
          { key: 'status', label: 'Status', render: (r) => <StatusPill status={r.status} /> },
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
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Review: {selectedRequest.title}
            </h2>
            <Button size="sm" variant="ghost" onClick={() => setSelectedRequest(null)}>
              Close
            </Button>
          </div>

          <p className="nx-muted" style={{ margin: 0 }}>
            {selectedRequest.description}
          </p>

          <div className="nx-field">
            <label className="nx-label" htmlFor="assign-emp">
              Assign employee
            </label>
            <select
              id="assign-emp"
              className="nx-select"
              value={assignedEmployeeId}
              onChange={(e) => setAssignedEmployeeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          </div>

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

          <div className="nx-row">
            <Button
              variant="primary"
              disabled={busy || Boolean(selectedRequest.converted_project_id)}
              onClick={handleApproveAndCreateProject}
            >
              Approve &amp; Create Project
            </Button>
            <Button variant="danger" disabled={busy} onClick={handleReject}>
              Reject
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}