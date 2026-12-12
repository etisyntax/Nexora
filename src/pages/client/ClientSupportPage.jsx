import { useEffect, useState } from 'react';
import { Button, Card, DataTable, PageHeader, StatusPill } from '../../components/ui/Primitives';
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

  const columns = [
    { key: 'subject', label: 'Subject', render: (t) => <strong>{t.subject}</strong> },
    { key: 'status', label: 'Status', render: (t) => <StatusPill status={t.status} /> },
  ];

  return (
    <div className="nx-stack-lg">
      <PageHeader title="Support" description="Anything outside a project chat goes here." />

      <div className="pt-split">
        <div className="pt-main nx-stack-md">
          <DataTable columns={columns} rows={tickets} emptyTitle="No tickets yet" />

          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Open a ticket</h2>
            <form onSubmit={handleOpenTicket} className="nx-stack-md">
              <div className="nx-field">
                <label className="nx-label" htmlFor="ticket-subject">Subject</label>
                <input
                  id="ticket-subject"
                  type="text"
                  className="nx-input"
                  placeholder="Short summary"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>
              <div className="nx-field">
                <label className="nx-label" htmlFor="ticket-desc">Details</label>
                <textarea
                  id="ticket-desc"
                  className="nx-textarea"
                  rows={4}
                  placeholder="What happened, and what you expected"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>
              <div>
                <Button type="submit">Submit ticket</Button>
              </div>
            </form>
          </Card>
        </div>

        <Card className="pt-side pt-card-dark nx-stack-sm">
          <h2 className="nx-card-title" style={{ margin: 0 }}>Announcements</h2>
          {announcements.length === 0 ? (
            <p className="nx-small" style={{ margin: 0 }}>Nothing new from the team.</p>
          ) : (
            <div className="pt-list">
              {announcements.map((a) => (
                <article key={a.id} className="pt-announce">
                  <div className="pt-announce-date">{formatDate(a.created_at)}</div>
                  <h3>{a.title}</h3>
                  <p>{a.body}</p>
                </article>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
