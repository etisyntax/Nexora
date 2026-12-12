import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, PageHeader, StatusPill } from '../../components/ui/Primitives';
import { TicketThread } from '../../components/support/TicketThread';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/formatters';
import { fetchLatestReplies, fetchTickets, ticketRef } from '../../lib/tickets';
import { fetchFlags, flagReasonLabel, handleFlag } from '../../lib/flags';

const TYPE_LABELS = { quotation: 'Quotation', general: 'General' };

function waitingFor(since) {
  const hours = (Date.now() - new Date(since).getTime()) / 36e5;
  if (hours < 1) return 'under an hour';
  if (hours < 24) return `${Math.round(hours)}h`;
  return `${Math.round(hours / 24)}d`;
}

export function AdminInquiriesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'tickets';
  const setTab = (next) => setSearchParams(next === 'tickets' ? {} : { tab: next }, { replace: true });

  const [tickets, setTickets] = useState([]);
  const [latest, setLatest] = useState({});
  const [flags, setFlags] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [people, setPeople] = useState({});
  const [projectTitles, setProjectTitles] = useState({});
  const [ticketFilter, setTicketFilter] = useState('open');
  const [showHandled, setShowHandled] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    const [ticketRows, flagRows, inqRes] = await Promise.all([
      fetchTickets(),
      fetchFlags(),
      supabase
        .from('public_inquiries')
        .select('id, full_name, email, phone, inquiry_type, message, status, created_at')
        .order('created_at', { ascending: false }),
    ]);
    setTickets(ticketRows);
    setFlags(flagRows);
    setInquiries(inqRes.data || []);
    setLatest(await fetchLatestReplies(ticketRows.map((t) => t.id)));

    const personIds = [...new Set([...ticketRows.map((t) => t.client_id), ...flagRows.map((f) => f.raised_by)].filter(Boolean))];
    const projectIds = [...new Set([...ticketRows.map((t) => t.project_id), ...flagRows.map((f) => f.project_id)].filter(Boolean))];
    const [peopleRes, projRes] = await Promise.all([
      personIds.length ? supabase.from('profiles').select('id, full_name, company_name').in('id', personIds) : Promise.resolve({ data: [] }),
      projectIds.length ? supabase.from('projects').select('id, title').in('id', projectIds) : Promise.resolve({ data: [] }),
    ]);
    setPeople(Object.fromEntries((peopleRes.data || []).map((p) => [p.id, p])));
    setProjectTitles(Object.fromEntries((projRes.data || []).map((p) => [p.id, p.title])));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // A ticket waits on the admin when the client wrote last.
  const ticketState = useCallback(
    (t) => {
      if (t.status === 'resolved') return { key: 'resolved', label: 'Resolved', since: t.created_at };
      const last = latest[t.id];
      if (!last || last.author_id === t.client_id) {
        return { key: 'you', label: 'Waiting on you', since: last ? last.created_at : t.created_at };
      }
      return { key: 'client', label: 'Waiting on client', since: last.created_at };
    },
    [latest]
  );

  const sortedTickets = useMemo(() => {
    const rank = { you: 0, client: 1, resolved: 2 };
    return [...tickets].sort((a, b) => {
      const sa = ticketState(a);
      const sb = ticketState(b);
      if (rank[sa.key] !== rank[sb.key]) return rank[sa.key] - rank[sb.key];
      return sa.key === 'you' ? new Date(sa.since) - new Date(sb.since) : new Date(sb.since) - new Date(sa.since);
    });
  }, [tickets, ticketState]);

  const needsReply = tickets.filter((t) => ticketState(t).key === 'you').length;
  const shownTickets = sortedTickets.filter((t) => (ticketFilter === 'open' ? t.status !== 'resolved' : t.status === 'resolved'));
  const activeTicket = shownTickets.find((t) => t.id === selectedTicket) || shownTickets[0] || null;

  const openFlags = flags.filter((f) => f.status === 'open');
  const shownFlags = showHandled ? flags : openFlags;
  const newInquiries = inquiries.filter((i) => i.status === 'new');
  const activeInquiry = inquiries.find((i) => i.id === selectedInquiry) || inquiries[0] || null;

  const nameOf = (id) => {
    const p = people[id];
    if (!p) return 'Client';
    return p.full_name || p.company_name || 'Client';
  };

  const markHandled = async (flagId) => {
    setErrorMsg('');
    const { error } = await handleFlag(flagId, user.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setFlags(await fetchFlags());
  };

  const markReviewed = async (id) => {
    setErrorMsg('');
    const { error } = await supabase.from('public_inquiries').update({ status: 'reviewed' }).eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadData();
  };

  const TABS = [
    { key: 'tickets', label: 'Tickets', count: needsReply },
    { key: 'flags', label: 'Flags', count: openFlags.length },
    { key: 'contact', label: 'Contact form', count: newInquiries.length },
  ];

  return (
    <div className="nx-stack-lg">
      <PageHeader
        title="Inbox"
        description="Client tickets, developer flags and contact form messages."
        actions={
          <div className="pt-tabs" role="tablist" aria-label="Inbox">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`pt-tab ${tab === t.key ? 'is-active' : ''}`} onClick={() => setTab(t.key)}>
                {t.label}
                <span className="pt-count">{t.count}</span>
              </button>
            ))}
          </div>
        }
      />

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}

      {tab === 'tickets' && (
        tickets.length === 0 ? (
          <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No tickets yet</strong></div>
        ) : (
          <div className="pt-inbox">
            <div className="pt-inbox-list" aria-label="Tickets">
              <div className="tk-list-head">
                <span>
                  <button type="button" className={`ad-mini-tab ${ticketFilter === 'open' ? 'is-active' : ''}`} onClick={() => setTicketFilter('open')}>Open</button>
                  <button type="button" className={`ad-mini-tab ${ticketFilter === 'resolved' ? 'is-active' : ''}`} onClick={() => setTicketFilter('resolved')}>Resolved</button>
                </span>
                <span className="pt-count">{shownTickets.length}</span>
              </div>
              {shownTickets.length === 0 && <p className="tk-waiting" style={{ padding: 20 }}>Nothing here.</p>}
              {shownTickets.map((t) => {
                const state = ticketState(t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`pt-inbox-item ${activeTicket?.id === t.id ? 'is-active' : ''}`}
                    onClick={() => setSelectedTicket(t.id)}
                  >
                    <div className="nx-row-between">
                      <strong className="tk-item-subject">{t.subject}</strong>
                      <span className="nx-ref nx-small">{ticketRef(t.id)}</span>
                    </div>
                    <span className="pt-list-meta">
                      {nameOf(t.client_id)}
                      {t.project_id && projectTitles[t.project_id] ? ` · ${projectTitles[t.project_id]}` : ' · General'}
                    </span>
                    <span className={`tk-item-state ${state.key === 'you' ? 'is-new' : ''}`}>
                      {state.label}
                      {state.key !== 'resolved' ? ` · ${waitingFor(state.since)}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            {activeTicket && (
              <TicketThread
                key={activeTicket.id}
                ticket={activeTicket}
                user={user}
                viewer="admin"
                clientName={nameOf(activeTicket.client_id)}
                projectTitle={activeTicket.project_id ? projectTitles[activeTicket.project_id] : ''}
                projectHref={activeTicket.project_id ? `/admin/projects/${activeTicket.project_id}` : ''}
                onChanged={loadData}
              />
            )}
          </div>
        )
      )}

      {tab === 'flags' && (
        <div className="nx-stack-md">
          <div className="nx-row-between" style={{ flexWrap: 'wrap' }}>
            <p className="nx-small" style={{ margin: 0 }}>Developers raise these from a project. Clients never see them.</p>
            <Button size="sm" variant="ghost" onClick={() => setShowHandled((v) => !v)}>{showHandled ? 'Open only' : 'Show handled'}</Button>
          </div>
          {shownFlags.length === 0 ? (
            <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No open flags</strong></div>
          ) : (
            shownFlags.map((f) => (
              <article key={f.id} className={`ad-flag ${f.status === 'handled' ? 'is-handled' : ''}`}>
                <div className="ad-flag-top">
                  <strong>
                    {nameOf(f.raised_by)} flagged {projectTitles[f.project_id] || 'a project'}: {flagReasonLabel(f.reason)}
                  </strong>
                  <span className="nx-small">{formatDate(f.created_at)}</span>
                </div>
                {f.details && <p>"{f.details}"</p>}
                <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                  <Link className="nx-btn nx-btn-secondary nx-btn-sm" to={`/admin/projects/${f.project_id}`}>Open team notes</Link>
                  {f.status === 'open' ? (
                    <Button size="sm" onClick={() => markHandled(f.id)}>Mark handled</Button>
                  ) : (
                    <StatusPill status="resolved" label="Handled" />
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'contact' && (
        inquiries.length === 0 ? (
          <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No messages yet</strong></div>
        ) : (
          <div className="pt-inbox">
            <div className="pt-inbox-list">
              {inquiries.map((r) => (
                <button key={r.id} type="button" className={`pt-inbox-item ${activeInquiry?.id === r.id ? 'is-active' : ''}`} onClick={() => setSelectedInquiry(r.id)}>
                  <div className="nx-row-between">
                    <strong>{r.full_name}</strong>
                    <StatusPill status={r.status} />
                  </div>
                  <span className="pt-list-meta">{TYPE_LABELS[r.inquiry_type] || r.inquiry_type} · {formatDate(r.created_at)}</span>
                  <span className="pt-inbox-preview">{r.message}</span>
                </button>
              ))}
            </div>
            {activeInquiry && (
              <article className="pt-inbox-detail">
                <div className="nx-row-between" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <h2 className="tk-subject" style={{ marginTop: 0 }}>{activeInquiry.full_name}</h2>
                    <div className="nx-small">
                      <a href={`mailto:${activeInquiry.email}`}>{activeInquiry.email}</a>
                      {activeInquiry.phone ? ` · ${activeInquiry.phone}` : ''}
                    </div>
                  </div>
                  <span className="nx-pill nx-pill-new">{TYPE_LABELS[activeInquiry.inquiry_type] || activeInquiry.inquiry_type}</span>
                </div>
                <p className="pt-inbox-message">{activeInquiry.message}</p>
                <div className="nx-row" style={{ flexWrap: 'wrap' }}>
                  <a className="nx-btn nx-btn-primary" href={`mailto:${activeInquiry.email}?subject=${encodeURIComponent('Re: your Nexora inquiry')}`}>Reply by email</a>
                  {activeInquiry.status === 'new' && (
                    <Button variant="secondary" onClick={() => markReviewed(activeInquiry.id)}>Mark reviewed</Button>
                  )}
                </div>
              </article>
            )}
          </div>
        )
      )}
    </div>
  );
}
