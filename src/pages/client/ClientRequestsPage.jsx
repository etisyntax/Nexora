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

    if (file && createdReq?.id) {
      const storagePath = `${user.id}/requests/${createdReq.id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage
        .from('project-files')
        .upload(storagePath, file);

      if (!upErr) {
        await supabase.from('project_files').insert({
          request_id: createdReq.id,
          uploaded_by: user.id,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type || 'application/octet-stream',
          storage_path: storagePath,
          category: 'client_supporting_doc',
        });
      }
    }

    setSubmitting(false);
    setTitle('');
    setDescription('');
    setBudget('');
    setDeadline('');
    setFile(null);
    setMsg('Project request submitted.');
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
  ];

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>My requests</h1>

      <DataTable columns={columns} rows={requests} emptyTitle="No requests submitted yet" />

      <Card className="nx-stack-md" style={{ maxWidth: 640 }}>
        <h2 className="nx-card-title">New project request</h2>
        {errMsg && <div className="nx-alert nx-alert-error">{errMsg}</div>}
        {msg && <div className="nx-alert nx-alert-success">{msg}</div>}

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
              Supporting files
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