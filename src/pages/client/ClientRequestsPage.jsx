import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, DataTable, FileDrop, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { futureDateProblem, latestISO, todayISO } from '../../lib/dates';

export function ClientRequestsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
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
      // Coming from "Request this build" on the Services page preselects that service.
      const wanted = searchParams.get('service');
      const match = wanted && srvRes.data.find((srv) => String(srv.id) === wanted);
      setServiceId(match ? match.id : srvRes.data[0].id);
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
    if (!user?.id || !serviceId || submitting) return;
    setMsg('');
    setErrMsg('');
    const dateIssue = futureDateProblem(deadline, 'Deadline');
    if (dateIssue) {
      setErrMsg(dateIssue);
      return;
    }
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
    setMsg(`Request sent. The team will review it soon.${uploadWarning}`);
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
    setMsg('File added to your request.');
    await loadData();
  };

  const columns = [
    { key: 'title', label: 'Request', render: (r) => <strong>{r.title}</strong> },
    { key: 'service', label: 'Service', render: (r) => r.services?.title || <span className="nx-small">Not set</span> },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusPill status={r.status} label={formatRequestStatus(r.status)} />,
    },
    {
      key: 'notes',
      label: 'Team note',
      render: (r) => <span className="nx-small">{r.reviewer_notes || 'None yet'}</span>,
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
          Add file
        </Button>
      ),
    },
  ];

  return (
    <div className="nx-stack-lg">
      <PageHeader title="Project requests" description="Send a brief, then follow it from review to a live project." />

      {errMsg && <div className="nx-alert nx-alert-error">{errMsg}</div>}
      {msg && <div className="nx-alert nx-alert-success">{msg}</div>}

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          <DataTable columns={columns} rows={requests} emptyTitle="No requests yet. Send your first brief." />

          {requests.length > 0 && attachRequestId && (
            <Card className="nx-stack-md">
              <div className="nx-row-between">
                <h2 className="nx-card-title" style={{ margin: 0 }}>Add a file to a request</h2>
                <Button size="sm" variant="ghost" onClick={() => setAttachRequestId('')}>
                  Close
                </Button>
              </div>
              <form onSubmit={handleAttachExisting} className="nx-stack-md">
                <div className="nx-field">
                  <label className="nx-label" htmlFor="attach-req-select">Request</label>
                  <select
                    id="attach-req-select"
                    className="nx-select"
                    value={attachRequestId}
                    onChange={(e) => setAttachRequestId(e.target.value)}
                    required
                  >
                    <option value="">Choose a request</option>
                    {requests.map((r) => (
                      <option key={r.id} value={r.id}>{r.title}</option>
                    ))}
                  </select>
                </div>
                <div className="nx-field">
                  <span className="nx-label">Proposal or roadmap</span>
                  <FileDrop id="attach-req-file" file={extraFile} onChange={setExtraFile} required />
                </div>
                <Button type="submit" disabled={uploadingExtra || !extraFile}>
                  {uploadingExtra ? 'Uploading...' : 'Upload file'}
                </Button>
              </form>
            </Card>
          )}
        </div>

        <Card className="pt-side pt-sticky nx-stack-md">
          <div>
            <h2 className="nx-card-title" style={{ margin: 0 }}>New request</h2>
            <p className="nx-small" style={{ margin: '4px 0 0' }}>Takes about five minutes.</p>
          </div>

          <form onSubmit={handleCreate} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="req-title">Project title</label>
              <input
                id="req-title"
                type="text"
                className="nx-input"
                placeholder="e.g. Clinic booking portal"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="req-service">Service</label>
              <select
                id="req-service"
                className="nx-select"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                required
              >
                {services.map((srv) => (
                  <option key={srv.id} value={srv.id}>{srv.title}</option>
                ))}
              </select>
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="req-desc">What should it do?</label>
              <textarea
                id="req-desc"
                className="nx-textarea"
                rows={4}
                placeholder="Who uses it, the key screens, anything you already have"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="pt-pair">
              <div className="nx-field">
                <label className="nx-label" htmlFor="req-budget">Budget (₦)</label>
                <input
                  id="req-budget"
                  type="number"
                  min="0"
                  step="0.01"
                  className="nx-input nx-money"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="req-deadline">Ideal deadline</label>
                <input
                  id="req-deadline"
                  type="date"
                  className="nx-input"
                  min={todayISO()}
                  max={latestISO()}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
            </div>

            <div className="nx-field">
              <span className="nx-label">Brief or roadmap <span className="nx-small" style={{ fontWeight: 400 }}>optional</span></span>
              <FileDrop id="req-file" file={file} onChange={setFile} />
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Sending...' : 'Submit request'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

// Clients see plain progress words; admins see the detailed stage.
const CLIENT_REQUEST_WORDS = {
  request_submitted: 'Received',
  submitted: 'Received',
  pending_for_approval: 'In review',
  pending_approval: 'In review',
  in_review: 'In review',
  under_review: 'In review',
  seen: 'In review',
  approved: 'Approved',
  rejected: 'Declined',
};

const ADMIN_REQUEST_WORDS = {
  request_submitted: 'New',
  submitted: 'New',
  pending_for_approval: 'Opened',
  pending_approval: 'Opened',
  in_review: 'Opened',
  under_review: 'Opened',
  seen: 'Seen',
  approved: 'Approved',
  rejected: 'Declined',
};

export function formatRequestStatus(status, audience = 'client') {
  const words = audience === 'admin' ? ADMIN_REQUEST_WORDS : CLIENT_REQUEST_WORDS;
  return words[status] || 'Received';
}