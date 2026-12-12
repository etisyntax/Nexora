import { useState } from 'react';
import { Button } from '../ui/Primitives';
import { getKindLabel, normalizeUrl } from '../../lib/deliverables';
import { formatDate } from '../../lib/formatters';

function ItemIcon({ type }) {
  const paths = {
    link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
    text: 'M4 6h16M4 12h16M4 18h10',
    choice: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  };
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[type] || paths.text} />
    </svg>
  );
}

/**
 * What the client (or admin) sees when a handover arrives: every item as its
 * own row, the files to download, the developer's checklist, and the
 * Approve / Request changes actions.
 */
export function HandoverCard({
  handover,
  createdAt,
  senderName,
  files = [],
  onOpenFile,
  isDone,
  canRespond = false,
  onApprove,
  approving,
  onRequestChanges,
  requesting,
}) {
  const [asking, setAsking] = useState(false);
  const [changeNote, setChangeNote] = useState('');

  const findFile = (name) => files.find((f) => f.file_name === name);

  const submitChanges = async (e) => {
    e.preventDefault();
    if (!changeNote.trim()) return;
    const ok = await onRequestChanges(changeNote.trim());
    if (ok) {
      setAsking(false);
      setChangeNote('');
    }
  };

  return (
    <section className="nx-card pt-card-dark nx-stack-md">
      <div className="nx-row-between" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <div className="ho-kicker">{getKindLabel(handover.kind)} handover</div>
          <h2 className="nx-card-title" style={{ margin: '6px 0 0', fontSize: '1.45rem' }}>
            {isDone ? 'What was delivered' : 'Here is everything you are receiving'}
          </h2>
        </div>
        <span className="nx-small">
          {senderName ? `Sent by ${senderName} · ` : ''}
          {formatDate(createdAt)}
        </span>
      </div>

      {(handover.items.length > 0 || handover.files.length > 0) && (
        <div className="ho-items">
          {handover.items.map((item) =>
            item.type === 'link' ? (
              <a key={item.label} className="ho-item" href={normalizeUrl(item.value)} target="_blank" rel="noopener noreferrer">
                <span className="ho-icon"><ItemIcon type="link" /></span>
                <span style={{ minWidth: 0 }}>
                  <span className="ho-label">{item.label}</span>
                  <span className="ho-value is-link">{item.value}</span>
                </span>
                <span className="ho-action">Open</span>
              </a>
            ) : (
              <div key={item.label} className="ho-item">
                <span className="ho-icon"><ItemIcon type={item.type} /></span>
                <span style={{ minWidth: 0 }}>
                  <span className="ho-label">{item.label}</span>
                  <span className="ho-value">{item.value}</span>
                </span>
              </div>
            )
          )}

          {handover.files.map((name) => {
            const file = findFile(name);
            return (
              <button
                key={name}
                type="button"
                className="ho-item"
                disabled={!file}
                onClick={() => file && onOpenFile?.(file.storage_path)}
              >
                <span className="ho-icon">{(name.split('.').pop() || 'file').slice(0, 4).toUpperCase()}</span>
                <span style={{ minWidth: 0 }}>
                  <span className="ho-label">File</span>
                  <span className="ho-value">{name}</span>
                </span>
                {file && <span className="ho-action">Download</span>}
              </button>
            );
          })}
        </div>
      )}

      {handover.note && (
        <div className="ho-item" style={{ alignItems: 'flex-start' }}>
          <span className="ho-icon"><ItemIcon type="text" /></span>
          <span style={{ minWidth: 0 }}>
            <span className="ho-label">Note from the developer</span>
            <span className="ho-value">{handover.note}</span>
          </span>
        </div>
      )}

      {handover.checklist.length > 0 && (
        <div className="ho-divider">
          <div className="ho-label" style={{ fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: '0.72rem' }}>
            Developer checklist
          </div>
          <div className="ho-checks">
            {handover.checklist.map((c) => (
              <span key={c.label} className={`ho-check ${c.done ? '' : 'is-off'}`}>
                {c.done ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5fb98a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : (
                  <span className="ho-check-off" aria-hidden="true" />
                )}
                {c.label}
                <span className="sr-only">{c.done ? '(done)' : '(not done yet)'}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {canRespond && !isDone && !asking && (
        <div className="nx-row" style={{ flexWrap: 'wrap' }}>
          <Button variant="accent" disabled={approving} onClick={onApprove}>
            {approving ? 'Approving...' : 'Approve work'}
          </Button>
          <button type="button" className="ho-btn-ghost" onClick={() => setAsking(true)}>
            Request changes
          </button>
        </div>
      )}

      {canRespond && !isDone && asking && (
        <form className="ho-request" onSubmit={submitChanges}>
          <label className="nx-label" htmlFor="change-note" style={{ color: 'var(--nx-text-on-dark)' }}>
            What should change before you approve?
          </label>
          <textarea
            id="change-note"
            rows={3}
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="Be as specific as you can"
            required
          />
          <div className="nx-row" style={{ flexWrap: 'wrap' }}>
            <Button type="submit" variant="accent" disabled={requesting || !changeNote.trim()}>
              {requesting ? 'Sending...' : 'Send to developer'}
            </Button>
            <button type="button" className="ho-btn-ghost" style={{ border: 0 }} onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
          <span className="nx-small">The project goes back to In progress and your developer sees this note first.</span>
        </form>
      )}
    </section>
  );
}
