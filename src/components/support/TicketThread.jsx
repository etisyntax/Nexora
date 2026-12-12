import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, StatusPill } from '../ui/Primitives';
import { supabase } from '../../lib/supabase';
import { setTicketStatus, ticketRef } from '../../lib/tickets';

/**
 * One support ticket as a conversation: the original message, then the
 * replies, live. Used by the client (viewer="client") and admin
 * (viewer="admin") support pages.
 */

function stamp(date) {
  return new Date(date).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function initialsOf(name = '') {
  return (
    name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
}

export function TicketThread({ ticket, user, viewer, clientName, projectTitle, projectHref, onChanged }) {
  const [replies, setReplies] = useState([]);
  const [names, setNames] = useState({});
  const [available, setAvailable] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);

  const isAdmin = viewer === 'admin';
  const resolved = ticket.status === 'resolved';

  const addReply = useCallback((reply) => {
    setReplies((prev) => (prev.some((r) => r.id === reply.id) ? prev : [...prev, reply]));
  }, []);

  useEffect(() => {
    let active = true;

    supabase
      .from('ticket_replies')
      .select('id, author_id, body, created_at, profiles(full_name, role)')
      .eq('ticket_id', ticket.id)
      .order('created_at', { ascending: true })
      .then(({ data, error: loadError }) => {
        if (!active) return;
        if (loadError) {
          setAvailable(false);
          setReplies([]);
          return;
        }
        setAvailable(true);
        const rows = data || [];
        setReplies(rows);
        const map = {};
        rows.forEach((r) => {
          if (r.profiles) map[r.author_id] = r.profiles;
        });
        setNames(map);
      });

    const channel = supabase
      .channel(`ticket-${ticket.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'ticket_replies', filter: `ticket_id=eq.${ticket.id}` },
        (payload) => addReply(payload.new)
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [ticket.id, addReply]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [replies.length]);

  const authorLabel = (authorId) => {
    if (authorId === user?.id) return 'You';
    const profile = names[authorId];
    if (authorId === ticket.client_id) return clientName || profile?.full_name || 'Client';
    return isAdmin ? profile?.full_name || 'Nexora' : 'Nexora support';
  };

  const changeStatus = async (status) => {
    setBusy(true);
    setError('');
    const { error: statusError } = await setTicketStatus(ticket.id, status);
    setBusy(false);
    if (statusError) {
      setError(statusError.message);
      return;
    }
    onChanged?.();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    const { data, error: insertError } = await supabase
      .from('ticket_replies')
      .insert({ ticket_id: ticket.id, author_id: user.id, body })
      .select('id, author_id, body, created_at')
      .single();
    if (insertError) {
      setSending(false);
      setError(insertError.message);
      return;
    }
    if (data) addReply(data);
    setText('');
    // A client writing on a resolved ticket opens it again.
    if (!isAdmin && resolved) await setTicketStatus(ticket.id, 'open');
    setSending(false);
    onChanged?.();
  };

  const firstAuthor = ticket.client_id === user?.id ? 'You' : clientName || 'Client';

  return (
    <article className="pt-inbox-detail tk-thread">
      <header className="tk-head">
        <div style={{ minWidth: 0 }}>
          <div className="tk-meta">
            <span className="nx-ref">{ticketRef(ticket.id)}</span>
            <span>Opened {stamp(ticket.created_at)}</span>
          </div>
          <h2 className="tk-subject">{ticket.subject}</h2>
          <div className="tk-tags">
            {isAdmin && clientName && <span className="tk-tag">{clientName}</span>}
            {projectTitle &&
              (projectHref ? (
                <Link className="tk-tag tk-tag-link" to={projectHref}>
                  {projectTitle}
                </Link>
              ) : (
                <span className="tk-tag">{projectTitle}</span>
              ))}
          </div>
        </div>
        <StatusPill status={ticket.status} label={resolved ? 'Resolved' : 'Open'} />
      </header>

      <div className="tk-list" ref={listRef}>
        <div className={`tk-msg ${ticket.client_id === user?.id ? 'is-mine' : ''}`}>
          <span className="pc-avatar" aria-hidden="true">{initialsOf(firstAuthor === 'You' ? 'You' : firstAuthor)}</span>
          <div className="tk-bubble">
            <div className="tk-by">
              <strong>{firstAuthor}</strong>
              <span>{stamp(ticket.created_at)}</span>
            </div>
            <p>{ticket.description}</p>
          </div>
        </div>

        {replies.map((r) => {
          const fromTeam = r.author_id !== ticket.client_id;
          const label = authorLabel(r.author_id);
          return (
            <div key={r.id} className={`tk-msg ${r.author_id === user?.id ? 'is-mine' : ''} ${fromTeam ? 'is-team' : ''}`}>
              <span className="pc-avatar" aria-hidden="true">{fromTeam && !isAdmin ? 'N' : initialsOf(label)}</span>
              <div className="tk-bubble">
                <div className="tk-by">
                  <strong>{label}</strong>
                  <span>{stamp(r.created_at)}</span>
                </div>
                <p>{r.body}</p>
              </div>
            </div>
          );
        })}

        {available && replies.length === 0 && (
          <p className="tk-waiting">{isAdmin ? 'No reply yet.' : 'We usually reply within one working day.'}</p>
        )}
      </div>

      {error && <div className="nx-alert nx-alert-error">{error}</div>}

      {available ? (
        <form className="tk-form" onSubmit={handleSend}>
          <textarea
            className="nx-textarea"
            rows={3}
            aria-label="Write a reply"
            placeholder={resolved && !isAdmin ? 'Write to reopen this ticket' : 'Write a reply'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="tk-actions">
            {resolved ? (
              <Button variant="secondary" disabled={busy} onClick={() => changeStatus('open')}>
                Reopen
              </Button>
            ) : (
              <Button variant="secondary" disabled={busy} onClick={() => changeStatus('resolved')}>
                {isAdmin ? 'Mark resolved' : 'This is solved'}
              </Button>
            )}
            <Button type="submit" disabled={sending || !text.trim()}>
              {sending ? 'Sending' : 'Send reply'}
            </Button>
          </div>
        </form>
      ) : (
        <div className="tk-actions">
          <p className="nx-small" style={{ margin: 0, flex: 1 }}>
            {isAdmin ? 'Replies turn on once the December database update is run.' : 'Replies are coming soon.'}
          </p>
          {isAdmin && (
            <Button variant="secondary" disabled={busy} onClick={() => changeStatus(resolved ? 'open' : 'resolved')}>
              {resolved ? 'Reopen' : 'Mark resolved'}
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
