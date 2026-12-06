import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, StatusPill } from '../../components/ui/Primitives';
import { supabase } from '../../lib/supabase';
import { formatDate, formatNaira } from '../../lib/formatters';

export function AdminProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [files, setFiles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from('projects').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('project_updates')
        .select('id, note, progress_percent, created_at, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase.from('project_files').select('id, file_name').eq('project_id', id),
      supabase
        .from('invoices_with_current_status')
        .select('id, invoice_number, amount_due, effective_status')
        .eq('project_id', id),
      supabase
        .from('messages')
        .select('id, body, profiles(full_name)')
        .eq('project_id', id)
        .order('created_at', { ascending: true }),
    ]).then(([pRes, uRes, fRes, iRes, mRes]) => {
      setProject(pRes.data);
      setUpdates(uRes.data || []);
      setFiles(fRes.data || []);
      setInvoices(iRes.data || []);
      setMessages(mRes.data || []);
    });
  }, [id]);

  if (!project) return <p className="nx-muted">Loading project...</p>;

  return (
    <div className="nx-stack-lg">
      <div className="nx-row-between">
        <h1 style={{ margin: 0 }}>{project.title}</h1>
        <StatusPill status={project.status} />
      </div>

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