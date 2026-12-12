import { formatDate } from '../../lib/formatters';

const DOT_STYLES = {
  changes: { background: 'var(--nx-error-text)', boxShadow: '0 0 0 4px var(--nx-error-bg)' },
  handover: { background: 'var(--nx-review-text)', boxShadow: '0 0 0 4px var(--nx-review-bg)' },
};

/** Project events (from describeUpdate) as a vertical timeline. */
export function ProjectTimeline({ events, emptyText = 'Nothing yet.' }) {
  if (events.length === 0) return <p className="nx-small" style={{ margin: 0 }}>{emptyText}</p>;
  return (
    <div className="pt-timeline">
      {events.map((ev) => (
        <div key={ev.id} className="pt-tl-item">
          <span className={`pt-tl-dot ${ev.type === 'completed' ? 'is-done' : ''}`} style={DOT_STYLES[ev.type]} aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <div className="pt-list-title" style={{ fontSize: '0.92rem' }}>{ev.title}</div>
            {ev.detail && (
              <div className="pt-list-meta" style={{ color: 'var(--nx-text)' }}>
                {ev.type === 'changes' ? `"${ev.detail}"` : ev.detail}
              </div>
            )}
            <div className="pt-list-meta">
              {ev.author ? `${ev.author} · ` : ''}
              {formatDate(ev.at)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
