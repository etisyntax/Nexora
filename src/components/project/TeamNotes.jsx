import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';

/**
 * Private notes between the assigned developer and the admins on one
 * project. The database only lets admins and the assigned developer read
 * or write these, so clients never see them.
 */

function stamp(date) {
  return new Date(date).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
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

export function TeamNotes({ projectId, user, extraItems = [], visible = true }) {
  const [notes, setNotes] = useState([]);
  const [names, setNames] = useState({});
  const [available, setAvailable] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);

  const addNote = useCallback((note) => {
    setNotes((prev) => (prev.some((n) => n.id === note.id) ? prev : [...prev, note]));
  }, []);

  useEffect(() => {
    if (!projectId) return undefined;
    let active = true;

    supabase
      .from('team_notes')
      .select('id, author_id, body, created_at, profiles(full_name, role)')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true })
      .then(({ data, error: loadError }) => {
        if (!active) return;
        if (loadError) {
          setAvailable(false);
          return;
        }
        const rows = data || [];
        setNotes(rows);
        const map = {};
        rows.forEach((n) => {
          if (n.profiles) map[n.author_id] = n.profiles;
        });
        setNames(map);
      });

    const channel = supabase
      .channel(`team-notes-${projectId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'team_notes', filter: `project_id=eq.${projectId}` },
        (payload) => addNote(payload.new)
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [projectId, addNote]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [notes.length, extraItems.length, visible]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending || !user?.id) return;
    setSending(true);
    setError('');
    const { data, error: insertError } = await supabase
      .from('team_notes')
      .insert({ project_id: projectId, author_id: user.id, body })
      .select('id, author_id, body, created_at')
      .single();
    setSending(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    if (data) addNote(data);
    setText('');
  };

  const items = [
    ...notes.map((n) => ({ kind: 'note', at: n.created_at, data: n })),
    ...extraItems.map((x) => ({ kind: 'flag', at: x.at, data: x })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at));

  return (
    <section className="nx-card tn-card">
      <header className="tn-head">
        <span className="tn-lock" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
        <div>
          <div className="tn-title">Team notes</div>
          <div className="tn-sub">Developer and admin only. The client never sees this.</div>
        </div>
      </header>

      <div className="tn-list" ref={listRef}>
        {!available && <p className="tn-empty">Team notes turn on once the December database update is run.</p>}
        {available && items.length === 0 && <p className="tn-empty">No notes yet.</p>}

        {items.map((item) => {
          if (item.kind === 'flag') {
            return (
              <div key={`flag-${item.data.id}`} className={`tn-flag ${item.data.handled ? 'is-handled' : ''}`}>
                <strong>{item.data.title}</strong>
                {item.data.detail && <span>{item.data.detail}</span>}
                <small>{stamp(item.at)}</small>
              </div>
            );
          }
          const n = item.data;
          const mine = n.author_id === user?.id;
          const profile = names[n.author_id];
          const label = mine ? 'You' : profile?.full_name || 'Team';
          const roleTag = profile?.role === 'admin' ? 'Admin' : profile?.role === 'employee' ? 'Developer' : '';
          return (
            <div key={n.id} className={`tn-note ${mine ? 'is-mine' : ''}`}>
              <span className="tn-avatar" aria-hidden="true">{initialsOf(mine ? 'You' : label)}</span>
              <div className="tn-bubble">
                <div className="tn-by">
                  <strong>{label}</strong>
                  {!mine && roleTag && <span className="tn-role">{roleTag}</span>}
                  <span className="tn-time">{stamp(n.created_at)}</span>
                </div>
                <p>{n.body}</p>
              </div>
            </div>
          );
        })}
      </div>

      {error && <div className="nx-alert nx-alert-error" style={{ margin: '0 14px 10px' }}>{error}</div>}

      {available && (
        <form className="tn-form" onSubmit={handleSend}>
          <textarea
            className="tn-input"
            rows={2}
            aria-label="Write a team note"
            placeholder="Write a note for the team"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button type="submit" className="tn-send" disabled={sending || !text.trim()}>
            {sending ? 'Saving' : 'Add note'}
          </button>
        </form>
      )}
    </section>
  );
}
