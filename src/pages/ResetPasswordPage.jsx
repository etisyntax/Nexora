import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card } from '../components/ui/Primitives';
import { supabase } from '../lib/supabase';

export function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSent(false);
    setSubmitting(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="nx-container" style={{ maxWidth: 440, padding: '56px 20px' }}>
      <Card>
        <h1 className="nx-card-title" style={{ fontSize: '1.35rem' }}>
          Reset your password
        </h1>
        <p className="nx-muted" style={{ marginTop: 0 }}>
          Enter your email and we will send a reset link.
        </p>

        {errorMsg && (
          <div className="nx-alert nx-alert-error" style={{ marginBottom: 14 }}>
            {errorMsg}
          </div>
        )}
        {sent && (
          <div className="nx-alert nx-alert-success" style={{ marginBottom: 14 }}>
            Reset link sent. Check your inbox.
          </div>
        )}

        <form onSubmit={handleSubmit} className="nx-stack-md">
          <div className="nx-field">
            <label className="nx-label" htmlFor="reset-email">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              className="nx-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </Button>
        </form>

        <p className="nx-small" style={{ marginTop: 16, marginBottom: 0 }}>
          Remembered your password? <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
        </p>
      </Card>
    </div>
  );
}