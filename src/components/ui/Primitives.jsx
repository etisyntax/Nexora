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

export function StatusPill({ status }) {
  const key = status || 'unknown';
  const label = key.replace(/_/g, ' ');
  return <span className={`nx-pill nx-pill-${key}`}>{label}</span>;
}

export function StatCard({ label, value, helper }) {
  return (
    <Card>
      <div className="nx-small">{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>{value}</div>
      {helper && (
        <div className="nx-small" style={{ marginTop: 4 }}>
          {helper}
        </div>
      )}
    </Card>
  );
}

export function DataTable({ columns, rows, emptyTitle = 'No records yet' }) {
  if (!rows || rows.length === 0) {
    return (
      <Card>
        <strong>{emptyTitle}</strong>
      </Card>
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