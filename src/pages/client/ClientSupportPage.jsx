import { useEffect, useState } from 'react';
import { Button, Card, DataTable, StatusPill } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';

export function ClientSupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const loadSupport = async () => {
    if (!user?.id) return;
    const [tRes, aRes] = await Promise.all([
      supabase
        .from('support_tickets')
        .select('id, subject, status')
        .eq('client_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('announcements')
        .select('id, title, body, created_at')
        .in('audience', ['all', 'clients'])
        .order('created_at', { ascending: false }),
    ]);
    setTickets(tRes.data || []);
    setAnnouncements(aRes.data || []);
  };

  useEffect(() => {
    void loadSupport();
  }, [user?.id]);

  const handleOpenTicket = async (e) => {
    e.preventDefault();
    if (!user?.id || !subject.trim() || !description.trim()) return;
    await supabase.from('support_tickets').insert({
      client_id: user.id,
      subject: subject.trim(),
      description: description.trim(),
      status: 'open',
    });
    setSubject('');
    setDescription('');
    await loadSupport();
  };

  return (
    <div className="nx-stack-lg">
      <h1 style={{ margin: 0 }}>Support &amp; updates</h1>

      <DataTable
        columns={[
          { key: 'id', label: 'Ticket', render: (t) => `#${t.id.slice(0, 4)}` },
          { key: 'subject', label: 'Subject', render: (t) => t.subject },
          { key: 'status', label: 'Status', render: (t) => <StatusPill status={t.status} /> },
        ]}
        rows={tickets}
        emptyTitle="No support tickets"
      />

      <div className="nx-grid-2">
        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Open a ticket</h2>
          <form onSubmit={handleOpenTicket} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="ticket-subject">
                Subject
              </label>
              <input
                id="ticket-subject"
                type="text"
                className="nx-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="ticket-details">
                Details
              </label>
              <textarea
                id="ticket-details"
                className="nx-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            <Button type="submit">Submit Ticket</Button>
          </form>
        </Card>

        <Card className="nx-stack-md">
          <h2 className="nx-card-title">Announcements</h2>
          {announcements.length === 0 ? (
            <div className="nx-small">No announcements at the moment.</div>
          ) : (
            announcements.map((a) => (
              <div key={a.id}>
                <strong>{a.title}</strong>
                {a.body && <p className="nx-small" style={{ margin: '4px 0' }}>{a.body}</p>}
                <div className="nx-small">{formatDate(a.created_at)}</div>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}