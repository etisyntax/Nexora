import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** The popup itself. Use it through useConfirm (see useConfirm.js). */
export function ConfirmDialog({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', onClose }) {
  const confirmRef = useRef(null);
  const cancelRef = useRef(null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const previous = document.activeElement;
    (tone === 'danger' ? cancelRef : confirmRef).current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose(false);
      if (e.key === 'Tab') {
        // Keep focus inside the popup.
        const nodes = [cancelRef.current, confirmRef.current].filter(Boolean);
        const index = nodes.indexOf(document.activeElement);
        e.preventDefault();
        nodes[(index + (e.shiftKey ? -1 : 1) + nodes.length) % nodes.length].focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose, tone]);

  return createPortal(
    <div className="cd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose(false)}>
      <div className="cd-box" role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby={body ? 'cd-body' : undefined}>
        <span className={`cd-mark cd-mark-${tone}`} aria-hidden="true">
          {tone === 'danger' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01" /></svg>
          )}
        </span>
        <h2 id="cd-title" className="cd-title">{title}</h2>
        {body && <p id="cd-body" className="cd-body">{body}</p>}
        <div className="cd-actions">
          <button ref={cancelRef} type="button" className="nx-btn nx-btn-secondary" onClick={() => onClose(false)}>
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            disabled={locked}
            className={`nx-btn ${tone === 'danger' ? 'nx-btn-danger' : 'nx-btn-primary'}`}
            onClick={() => {
              if (locked) return;
              setLocked(true);
              onClose(true);
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
