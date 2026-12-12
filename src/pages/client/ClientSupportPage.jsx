import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { TicketThread } from '../../components/support/TicketThread';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import { createTicket, fetchLatestReplies, fetchTickets, ticketRef } from '../../lib/tickets';

export function ClientSupportPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectFromLink = searchParams.get('project') || '';

  const [tickets, setTickets] = useState([]);
  const [latest, setLatest] = useState({});
  const [projects, setProjects] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [composing, setComposing] = useState(Boolean(projectFromLink));
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(projectFromLink);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const userId = user?.id;
  const loadSupport = useCallback(async () => {
    if (!userId) return;
    const [ticketRows, projectRes, announceRes] = await Promise.all([
      fetchTickets({ clientId: userId }),
      supabase.from('projects').select('id, title').eq('client_id', userId).order('created_at', { ascending: false }),
      supabase
        .from('announcements')
        .select('id, title, body, created_at')
        .in('audience', ['all', 'clients'])
        .order('created_at', { ascending: false })
        .limit(5),
    ]);
    setTickets(ticketRows);
    setLatest(await fetchLatestReplies(ticketRows.map((t) => t.id)));
    setProjects(projectRes.data || []);
    setAnnouncements(announceRes.data || []);
    setLoaded(true);
  }, [userId]);

  useEffect(() => {
    loadSupport();
  }, [loadSupport]);

  const projectTitles = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p.title])), [projects]);

  const openCount = tickets.filter((t) => t.status !== 'resolved').length;
  const selected = composing ? null : tickets.find((t) => t.id === selectedId) || tickets[0] || null;

  const startNew = () => {
    setComposing(true);
    setFormError('');
  };

  const cancelNew = () => {
    setComposing(false);
    setSubject('');
    setDescription('');
    setProjectId('');
    if (projectFromLink) setSearchParams({}, { replace: true });
  };

  const handleOpenTicket = async (e) => {
    e.preventDefault();
    if (!user?.id || !subject.trim() || !description.trim()) return;
    setSubmitting(true);
    setFormError('');
    const { id, error } = await createTicket({
      clientId: user.id,
      subject: subject.trim(),
      description: description.trim(),
      projectId: projectId || null,
    });
    setSubmitting(false);
    if (error) {
      setFormError(error.message);
      return;
    }
    cancelNew();
    await loadSupport();
    if (id) setSelectedId(id);
  };

  const statusLine = (t) => {
    if (t.status === 'resolved') return 'Resolved';
    const last = latest[t.id];
    if (last && last.author_id !== user?.id) return 'Nexora replied';
    return 'Waiting for Nexora';
  };

  return (
    <div className="nx-stack-lg">
      <PageHeader
        title="Support"
        description="Questions about billing, your account, or a project."
        actions={
          !composing && (
            <Button variant="accent" onClick={startNew}>
              New ticket
            </Button>
          )
        }
      />

      <div className="pt-split">
        <div className="pt-main">
          {loaded && tickets.length === 0 && !composing ? (
            <div className="nx-empty">
              <strong style={{ color: 'var(--nx-text)' }}>No tickets yet</strong>
              <span>When you open one, the conversation lives here.</span>
              <div style={{ marginTop: 12 }}>
                <Button onClick={startNew}>Open a ticket</Button>
              </div>
            </div>
          ) : (
            <div className="pt-inbox">
              <div className="pt-inbox-list" aria-label="Your tickets">
                <div className="tk-list-head">
                  <span>Your tickets</span>
                  <span className="pt-count">{openCount} open</span>
                </div>
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`pt-inbox-item ${selected?.id === t.id ? 'is-active' : ''}`}
                    onClick={() => {
                      setComposing(false);
                      setSelectedId(t.id);
                    }}
                  >
                    <div className="nx-row-between">
                      <strong className="tk-item-subject">{t.subject}</strong>
                      <StatusPill status={t.status} label={t.status === 'resolved' ? 'Resolved' : 'Open'} />
                    </div>
                    <span className="pt-list-meta">
                      {ticketRef(t.id)} · {formatDate(t.created_at)}
                      {t.project_id && projectTitles[t.project_id] ? ` · ${projectTitles[t.project_id]}` : ''}
                    </span>
                    <span className={`tk-item-state ${statusLine(t) === 'Nexora replied' ? 'is-new' : ''}`}>{statusLine(t)}</span>
                  </button>
                ))}
              </div>

              {composing ? (
                <form className="pt-inbox-detail" onSubmit={handleOpenTicket}>
                  <div>
                    <h2 className="tk-subject" style={{ marginTop: 0 }}>New ticket</h2>
                    <p className="nx-small" style={{ margin: 0 }}>
                      For quick questions about a build, the project chat is faster.
                    </p>
                  </div>

                  {projects.length > 0 && (
                    <div className="nx-field">
                      <label className="nx-label" htmlFor="ticket-project">About</label>
                      <select
                        id="ticket-project"
                        className="nx-select"
                        value={projectId}
                        onChange={(e) => setProjectId(e.target.value)}
                      >
                        <option value="">General, not a project</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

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
                      rows={5}
                      placeholder="What happened, and what you expected"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                    />
                  </div>

                  {formError && <div className="nx-alert nx-alert-error">{formError}</div>}

                  <div className="tk-actions">
                    <Button variant="secondary" onClick={cancelNew}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? 'Sending' : 'Send ticket'}
                    </Button>
                  </div>
                </form>
              ) : (
                selected && (
                  <TicketThread
                    key={selected.id}
                    ticket={selected}
                    user={user}
                    viewer="client"
                    projectTitle={selected.project_id ? projectTitles[selected.project_id] : ''}
                    projectHref={selected.project_id ? `/client/projects/${selected.project_id}` : ''}
                    onChanged={loadSupport}
                  />
                )
              )}
            </div>
          )}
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
