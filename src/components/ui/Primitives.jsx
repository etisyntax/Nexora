export function Card({ children, className = '', style = {} }) {
  return (
    <div className={`nx-card ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  onClick,
  className = '',
}) {
  const sizeClass = size === 'sm' ? 'nx-btn-sm' : '';
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`nx-btn nx-btn-${variant} ${sizeClass} ${className}`}
    >
      {children}
    </button>
  );
}

const STATUS_TEXT = {
  under_review_by_client: 'Client reviewing',
  in_progress: 'In progress',
  request_submitted: 'Submitted',
  pending_for_approval: 'Under review',
  partially_paid: 'Part paid',
  successful: 'Confirmed',
};

export function StatusPill({ status, label }) {
  const key = status || 'unknown';
  const raw = label || STATUS_TEXT[key] || key.replace(/_/g, ' ');
  const text = raw.charAt(0).toUpperCase() + raw.slice(1);
  return <span className={`nx-pill nx-pill-${key}`}>{text}</span>;
}

export function StatCard({ label, value, helper, money = false, tone }) {
  const toneClass = tone === 'dark' ? 'pt-card-dark' : tone === 'alert' ? 'is-alert' : '';
  return (
    <Card className={`pt-stat ${toneClass}`}>
      <div className="pt-stat-label">{label}</div>
      <div className={`pt-stat-value ${money ? 'is-money' : ''}`}>
        {money && typeof value === 'string' ? value.replace(/\.00$/, '') : value}
      </div>
      {helper && <div className="pt-stat-helper">{helper}</div>}
    </Card>
  );
}

/** Page title row: title, optional one-line description, actions on the right. */
export function PageHeader({ title, description, actions, crumb }) {
  return (
    <div>
      {crumb && <div className="pt-crumb">{crumb}</div>}
      <div className="pt-head">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="nx-row" style={{ flexWrap: 'wrap' }}>{actions}</div>}
      </div>
    </div>
  );
}

/** Thin saffron progress bar with the percentage beside it. */
export function Progress({ value = 0 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="pt-progress">
      <div className="pt-progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="pt-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="pt-progress-num">{pct}%</span>
    </div>
  );
}

export function DataTable({ columns, rows, emptyTitle = 'No records yet' }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="nx-empty">
        <strong style={{ color: 'var(--nx-text)' }}>{emptyTitle}</strong>
      </div>
    );
  }

  return (
    <div className="nx-table-wrap">
      <table className="nx-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.id || idx}>
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
/** File picker styled as a drop area. Shows the chosen file name. */
export function FileDrop({ id, file, onChange, hint = 'PDF, DOCX or images', required = false }) {
  return (
    <label className="pt-drop" htmlFor={id}>
      <input
        id={id}
        type="file"
        className="pt-drop-input"
        required={required}
        onChange={(e) => onChange(e.target.files?.[0] || null)}
      />
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
      </svg>
      {file ? (
        <span className="pt-drop-name">{file.name}</span>
      ) : (
        <span>
          <strong>Choose a file</strong> or drop it here
        </span>
      )}
      <small>{file ? 'Tap to change' : hint}</small>
    </label>
  );
}
