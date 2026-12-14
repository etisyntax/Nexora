import { useState } from 'react';

/** Password field with a show/hide button, used on the auth screens. */
export function PasswordInput({ id, value, onChange, autoComplete, minLength, required = true, ...rest }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="au-pass">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className="au-input"
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
        {...rest}
      />
      <button
        type="button"
        className="au-eye"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {visible ? (
            <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.6 9.6 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a9.4 9.4 0 0 0 5.4-1.6" />
          ) : (
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
          )}
        </svg>
      </button>
    </div>
  );
}
