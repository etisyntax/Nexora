import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';

/**
 * Live project chat between the client and the assigned developer.
 *
 * - Loads the messages for the project, then listens for new ones with
 *   Supabase Realtime, so they appear without a refresh. (Realtime must be
 *   enabled for the messages table; without it the chat still works, it just
 *   shows new messages after a reload.)
 * - "Typing" uses a Realtime broadcast on the same channel: nothing is stored.
 * - Files are uploaded to the project-files bucket and sent as a message whose
 *   body is FILE_V1::{name,path,size}, rendered as a file bubble.
 * - `events` (handover sent, changes requested...) are shown inline as pills.
 */

const FILE_TAG = 'FILE_V1::';

function parseFileMessage(body) {
  if (typeof body !== 'string' || !body.startsWith(FILE_TAG)) return null;
  try {
    return JSON.parse(body.slice(FILE_TAG.length));
  } catch {
    return null;
  }
}

function dayLabel(date) {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
}

function timeLabel(date) {
  return new Date(date).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' });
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

function sizeLabel(bytes = 0) {
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ProjectChat({ projectId, user, myName, counterpart, events = [] }) {
  const [messages, setMessages] = useState([]);
  const [names, setNames] = useState({});
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [typingName, setTypingName] = useState('');
  const [live, setLive] = useState(false);

  const listRef = useRef(null);
  const channelRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);
  const fileInput = useRef(null);

  const addMessage = useCallback((msg) => {
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  // Load history, then subscribe to new messages and typing.
  useEffect(() => {
    if (!projectId) return undefined;
    let active = true;

    supabase
      .from('messages')
      .select('id, body, sender_id, created_at, profiles(full_name)')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (!active) return;
        const rows = data || [];
        setMessages(rows);
        const map = {};
        rows.forEach((m) => {
          if (m.profiles?.full_name) map[m.sender_id] = m.profiles.full_name;
        });
        setNames(map);
      });

    const channel = supabase
      .channel(`project-chat-${projectId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `project_id=eq.${projectId}` },
        (payload) => addMessage(payload.new)
      )
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (!payload || payload.userId === user?.id) return;
        setTypingName(payload.name || 'Someone');
        clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setTypingName(''), 3500);
      })
      .subscribe((status) => {
        if (active) setLive(status === 'SUBSCRIBED');
      });

    channelRef.current = channel;

    return () => {
      active = false;
      clearTimeout(typingTimer.current);
      supabase.removeChannel(channel);
    };
  }, [projectId, user?.id, addMessage]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, typingName]);

  const announceTyping = () => {
    const now = Date.now();
    if (!channelRef.current || now - lastTypingSent.current < 2000) return;
    lastTypingSent.current = now;
    channelRef.current.send({ type: 'broadcast', event: 'typing', payload: { userId: user?.id, name: myName } });
  };

  const sendBody = async (body) => {
    const { data, error: insertError } = await supabase
      .from('messages')
      .insert({ project_id: projectId, sender_id: user.id, body })
      .select('id, body, sender_id, created_at')
      .single();
    if (insertError) {
      setError(insertError.message);
      return false;
    }
    if (data) addMessage(data);
    return true;
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || !user?.id || sending) return;
    setSending(true);
    setError('');
    const ok = await sendBody(body);
    setSending(false);
    if (ok) setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleAttach = async (file) => {
    if (!file || !user?.id) return;
    setUploading(true);
    setError('');
    const path = `${user.id}/projects/${projectId}/chat/${Date.now()}-${file.name}`;
    const { error: upErr } = await supabase.storage.from('project-files').upload(path, file);
    if (upErr) {
      setUploading(false);
      setError(upErr.message);
      return;
    }
    await sendBody(`${FILE_TAG}${JSON.stringify({ name: file.name, path, size: file.size })}`);
    setUploading(false);
    if (fileInput.current) fileInput.current.value = '';
  };

  const openFile = async (path) => {
    const { data, error: urlErr } = await supabase.storage.from('project-files').createSignedUrl(path, 300);
    if (urlErr || !data?.signedUrl) {
      setError(urlErr?.message || 'Could not open that file.');
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  // Messages and events in one time-ordered list, with day separators.
  const rows = useMemo(() => {
    const items = [
      ...messages.map((m) => ({ kind: 'message', at: m.created_at, data: m })),
      ...events.map((ev) => ({ kind: 'event', at: ev.at, data: ev })),
    ].sort((a, b) => new Date(a.at) - new Date(b.at));

    const out = [];
    let lastDay = '';
    items.forEach((item, index) => {
      const day = new Date(item.at).toDateString();
      if (day !== lastDay) {
        out.push({ kind: 'day', key: `day-${day}`, label: dayLabel(item.at) });
        lastDay = day;
      }
      out.push({ ...item, key: `${item.kind}-${item.data.id || index}` });
    });
    return out;
  }, [messages, events]);

  const counterpartName = counterpart?.name || 'Your team';

  return (
    <section className="nx-card pc-chat">
      <header className="pc-head">
        <span className="pc-avatar pc-avatar-lg" aria-hidden="true">{initialsOf(counterpartName)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="pc-name">{counterpartName}</div>
          <div className="pc-sub">{counterpart?.role || 'Project chat'}</div>
        </div>
        {live && (
          <span className="pc-live" title="New messages arrive instantly">
            <span className="pc-live-dot" />
            LIVE
          </span>
        )}
      </header>

      <div className="pc-list" ref={listRef}>
        {rows.length === 0 && <p className="pc-empty">No messages yet. Say hello.</p>}

        {rows.map((row) => {
          if (row.kind === 'day') {
            return (
              <div key={row.key} className="pc-day">
                {row.label}
              </div>
            );
          }

          if (row.kind === 'event') {
            return (
              <div key={row.key} className={`pc-event pc-event-${row.data.tone || 'info'}`}>
                {row.data.label}
              </div>
            );
          }

          const m = row.data;
          const mine = m.sender_id === user?.id;
          const senderName = mine ? 'You' : names[m.sender_id] || m.profiles?.full_name || counterpartName;
          const file = parseFileMessage(m.body);

          return (
            <div key={row.key} className={`pc-row ${mine ? 'is-mine' : ''}`}>
              {!mine && <span className="pc-avatar" aria-hidden="true">{initialsOf(senderName)}</span>}
              <div className={`pc-bubble ${mine ? 'is-mine' : ''} ${file ? 'has-file' : ''}`}>
                {file ? (
                  <button type="button" className="pc-file" onClick={() => openFile(file.path)}>
                    <span className="pc-file-ext" aria-hidden="true">
                      {(file.name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="pc-file-name">{file.name}</span>
                      <span className="pc-file-size">{sizeLabel(file.size)} · Tap to open</span>
                    </span>
                  </button>
                ) : (
                  <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body}</span>
                )}
                <span className="pc-time">
                  {!mine && `${senderName} · `}
                  {timeLabel(m.created_at)}
                </span>
              </div>
            </div>
          );
        })}

        {typingName && (
          <div className="pc-typing">
            <span className="pc-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            {typingName.split(' ')[0]} is typing
          </div>
        )}
      </div>

      {error && <div className="nx-alert nx-alert-error" style={{ margin: '0 14px 10px' }}>{error}</div>}

      <form className="pc-form" onSubmit={handleSend}>
        <label className="pc-attach" aria-label="Attach a file" title="Attach a file">
          <input
            ref={fileInput}
            type="file"
            className="pc-attach-input"
            disabled={uploading}
            onChange={(e) => handleAttach(e.target.files?.[0])}
          />
          {uploading ? (
            <span className="pc-spinner" aria-hidden="true" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5" />
            </svg>
          )}
        </label>
        <textarea
          className="pc-input"
          rows={1}
          aria-label="Write a message"
          placeholder="Write a message"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            announceTyping();
          }}
          onKeyDown={handleKeyDown}
        />
        <button type="submit" className="pc-send" aria-label="Send" disabled={sending || !text.trim()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
          </svg>
        </button>
      </form>
      <div className="pc-hint">Enter to send · Shift and Enter for a new line</div>
    </section>
  );
}
