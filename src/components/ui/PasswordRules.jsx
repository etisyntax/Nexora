import { checkPassword } from '../../lib/password';

/** Live checklist under a new password field. */
export function PasswordRules({ value, id }) {
  const rules = checkPassword(value);
  return (
    <ul className="pw-rules" id={id} aria-live="polite">
      {rules.map((r) => (
        <li key={r.key} className={r.ok ? 'is-ok' : ''}>
          <span className="pw-tick" aria-hidden="true">
            {r.ok ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            ) : null}
          </span>
          {r.label}
          <span className="sr-only">{r.ok ? ', done' : ', not yet'}</span>
        </li>
      ))}
    </ul>
  );
}
