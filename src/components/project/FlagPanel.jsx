import { useState } from 'react';
import { Button } from '../ui/Primitives';
import { FLAG_REASONS, raiseFlag } from '../../lib/flags';

/** Developer form to raise a flag with the admins on a project. */
export function FlagPanel({ projectId, user, onClose, onRaised }) {
  const [reason, setReason] = useState('blocked');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!details.trim()) {
      setError('Add a short note so the admin knows what to do.');
      return;
    }
    setSending(true);
    setError('');
    const { error: flagError } = await raiseFlag({ projectId, userId: user.id, reason, details: details.trim() });
    setSending(false);
    if (flagError) {
      setError(
        flagError.code === '42P01' || /project_flags/.test(flagError.message || '')
          ? 'Flags turn on once the December database update is run.'
          : flagError.message
      );
      return;
    }
    onRaised?.();
  };

  return (
    <form className="fl-panel" onSubmit={handleSubmit}>
      <div className="nx-row-between" style={{ alignItems: 'flex-start' }}>
        <div>
          <h2 className="fl-title">Flag to admin</h2>
          <p className="nx-small" style={{ margin: '4px 0 0' }}>Only admins see this. The client is not notified.</p>
        </div>
        <button type="button" className="pt-close" aria-label="Close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>

      <div className="fl-reasons" role="radiogroup" aria-label="Reason">
        {FLAG_REASONS.map((r) => (
          <label key={r.value} className={`fl-reason ${reason === r.value ? 'is-active' : ''}`}>
            <input
              type="radio"
              name="flag-reason"
              value={r.value}
              checked={reason === r.value}
              onChange={() => setReason(r.value)}
              className="sr-only"
            />
            <strong>{r.label}</strong>
            <span>{r.hint}</span>
          </label>
        ))}
      </div>

      <div className="nx-field">
        <label className="nx-label" htmlFor="flag-details">What should the admin know?</label>
        <textarea
          id="flag-details"
          className="nx-textarea"
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="For example: client wants a booking system added, not in the original scope."
        />
      </div>

      {error && <div className="nx-alert nx-alert-error">{error}</div>}

      <div className="tk-actions">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="accent" disabled={sending}>{sending ? 'Sending' : 'Send flag'}</Button>
      </div>
    </form>
  );
}
