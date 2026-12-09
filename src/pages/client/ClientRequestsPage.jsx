import { useEffect, useState } from 'react';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export function ClientRequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [services, setServices] = useState([]);
  const [title, setTitle] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // Post-creation file upload state for an existing request
  const [attachRequestId, setAttachRequestId] = useState('');
  const [extraFile, setExtraFile] = useState(null);
  const [uploadingExtra, setUploadingExtra] = useState(false);

  const loadData = async () => {
    if (!user?.id) return;
    const [reqRes, srvRes] = await Promise.all([
      supabase
        .from('project_requests')
        .select('id, title, status, reviewer_notes, services(title)')
        .eq('client_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('services').select('id, title').eq('is_active', true),
    ]);
    setRequests(reqRes.data || []);
    setServices(srvRes.data || []);
    if (!serviceId && srvRes.data?.[0]?.id) {
      setServiceId(srvRes.data[0].id);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id]);

  const uploadRequestFile = async (requestId, targetFile) => {
    if (!user?.id || !requestId || !targetFile) return { error: 'Missing file or request.' };
    const storagePath = `${user.id}/requests/${requestId}/${Date.now()}-${targetFile.name}`;
    const { error: upErr } = await supabase.storage
      .from('project-files')
      .upload(storagePath, targetFile);

    if (upErr) return { error: upErr.message };

    const { error: dbErr } = await supabase.from('project_files').insert({
      request_id: requestId,
      uploaded_by: user.id,
      file_name: targetFile.name,
      file_size: targetFile.size,
      mime_type: targetFile.type || 'application/octet-stream',
      storage_path: storagePath,
      category: 'client_supporting_doc',
    });

    if (dbErr) return { error: dbErr.message };
    return { error: null };
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user?.id || !serviceId) return;
    setMsg('');
    setErrMsg('');
    setSubmitting(true);

    const { data: createdReq, error: reqErr } = await supabase
      .from('project_requests')
      .insert({
        client_id: user.id,
        service_id: serviceId,
        title: title.trim(),
        description: description.trim(),
        estimated_budget: budget ? Number(budget) : null,
        preferred_deadline: deadline || null,
        status: 'request_submitted',
      })
      .select('id')
      .single();

    if (reqErr) {
      setSubmitting(false);
      setErrMsg(reqErr.message);
      return;
    }

    let uploadWarning = '';
    if (file && createdReq?.id) {
      const { error: upErr } = await uploadRequestFile(createdReq.id, file);
      if (upErr) uploadWarning = ` (File upload failed: ${upErr})`;
    }

    setSubmitting(false);
    setTitle('');
    setDescription('');
    setBudget('');
    setDeadline('');
    setFile(null);
    setMsg(`Project request submitted.${uploadWarning}`);
    await loadData();
  };

  const handleAttachExisting = async (e) => {
    e.preventDefault();
    if (!attachRequestId || !extraFile) return;
    setMsg('');
    setErrMsg('');
    setUploadingExtra(true);

    const { error } = await uploadRequestFile(attachRequestId, extraFile);
    setUploadingExtra(false);

    if (error) {
      setErrMsg(error);
      return;
    }

    setExtraFile(null);
    setMsg('Supporting file uploaded to your request.');
    await loadData();
  };

  const columns = [
    { key: 'title', label: 'Request', render: (r) => <strong>{r.title}</strong> },
    { key: 'service', label: 'Service', render: (r) => r.services?.title || '—' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusPill status={r.status} label={formatRequestStatus(r.status)} />,
    },
    {
      key: 'notes',
      label: 'Team Note',
      render: (r) => <span className="nx-small">{r.reviewer_notes || '—'}</span>,
    },
    {
      key: 'upload',
      label: 'Files',
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setAttachRequestId(r.id);
            setExtraFile(null);
            setMsg('');
            setErrMsg('');
          }}
        >
          + Upload File
        </Button>
      ),
    },
  ];

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>My requests</h1>

      {errMsg && <div className="nx-alert nx-alert-error">{errMsg}</div>}
      {msg && <div className="nx-alert nx-alert-success">{msg}</div>}

      <DataTable columns={columns} rows={requests} emptyTitle="No requests submitted yet" />

      {requests.length > 0 && (
        <Card className="nx-stack-md" style={{ maxWidth: 640 }}>
          <div className="nx-row-between">
            <h2 className="nx-card-title" style={{ margin: 0 }}>
              Add proposal or roadmap to an existing request
            </h2>
            {attachRequestId && (
              <Button size="sm" variant="ghost" onClick={() => setAttachRequestId('')}>
                Clear
              </Button>
            )}
          </div>
          <form onSubmit={handleAttachExisting} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="attach-req-select">
                Select request
              </label>
              <select
                id="attach-req-select"
                className="nx-select"
                value={attachRequestId}
                onChange={(e) => setAttachRequestId(e.target.value)}
                required
              >
                <option value="">Choose a request</option>
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="attach-req-file">
                Proposal / roadmap file
              </label>
              <input
                id="attach-req-file"
                type="file"
                onChange={(e) => setExtraFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <Button type="submit" size="sm" disabled={uploadingExtra || !extraFile}>
              {uploadingExtra ? 'Uploading...' : 'Upload File'}
            </Button>
          </form>
        </Card>
      )}

      <Card className="nx-stack-md" style={{ maxWidth: 640 }}>
        <h2 className="nx-card-title">New project request</h2>

        <form onSubmit={handleCreate} className="nx-stack-md">
          <div className="nx-field">
            <label className="nx-label" htmlFor="req-title">
              Project title
            </label>
            <input
              id="req-title"
              type="text"
              className="nx-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="req-service">
              Service category
            </label>
            <select
              id="req-service"
              className="nx-select"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              required
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="req-desc">
              Description
            </label>
            <textarea
              id="req-desc"
              className="nx-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="nx-grid-2">
            <div className="nx-field">
              <label className="nx-label" htmlFor="req-budget">
                Estimated budget (NGN)
              </label>
              <input
                id="req-budget"
                type="number"
                min="0"
                step="0.01"
                className="nx-input"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="req-deadline">
                Preferred deadline
              </label>
              <input
                id="req-deadline"
                type="date"
                className="nx-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="req-file">
              Supporting files (optional — can also be uploaded later)
            </label>
            <input
              id="req-file"
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Request'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export function formatRequestStatus(status) {
  const map = {
    request_submitted: 'Submitted',
    submitted: 'Submitted',
    pending_for_approval: 'Pending for Approval',
    pending_approval: 'Pending for Approval',
    in_review: 'Pending for Approval',
    seen: 'Seen',
    approved: 'Approved',
    rejected: 'Rejected',
  };
  return map[status] || status || 'Submitted';
}