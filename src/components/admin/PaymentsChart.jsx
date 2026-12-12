import { formatNaira } from '../../lib/formatters';

/**
 * Six-month bar chart of confirmed payments. One series, so one colour and
 * no legend. Each bar shows its exact amount on hover or focus, and a
 * visually hidden table carries the same numbers for screen readers.
 */

function shortMoney(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(Math.round(value));
}

export function PaymentsChart({ data }) {
  const max = Math.max(...data.map((d) => d.total), 0);
  const empty = max === 0;

  return (
    <figure className="pc6">
      <div className="pc6-plot" aria-hidden="true">
        {data.map((d, i) => {
          const height = empty ? 0 : Math.max(2, (d.total / max) * 100);
          const current = i === data.length - 1;
          return (
            <div key={d.key} className="pc6-col" tabIndex={-1}>
              <span className="pc6-tip">
                {d.long}
                <strong>{formatNaira(d.total)}</strong>
              </span>
              <span className="pc6-value">{d.total > 0 ? shortMoney(d.total) : ''}</span>
              <span className="pc6-track">
                <span className={`pc6-bar ${current ? 'is-current' : ''}`} style={{ height: `${height}%` }} />
              </span>
              <span className="pc6-label">{d.label}</span>
            </div>
          );
        })}
      </div>
      {empty && <p className="pc6-empty">No confirmed payments in the last six months.</p>}
      <table className="sr-only">
        <caption>Confirmed payments by month</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.long}</th>
              <td>{formatNaira(d.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
