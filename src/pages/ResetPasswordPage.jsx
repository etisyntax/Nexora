import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/ui/Primitives';
import { supabase } from '../lib/supabase';

export function ResetPasswordPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    // Detect recovery token in URL hash on initial load
    if (window.location.hash.includes('type=recovery') || window.location.hash.includes('access_token=')) {
      setIsRecoveryMode(true);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSuccessMsg('Password reset link sent. Check your inbox (and spam folder) to continue.');
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSuccessMsg('Password updated successfully. Redirecting to sign in...');
    setTimeout(() => {
      navigate('/login', { replace: true });
    }, 1500);
  };

  return (
    <div className="nx-container" style={{ maxWidth: 440, padding: '56px 20px' }}>
      <Card>
        <h1 className="nx-card-title" style={{ fontSize: '1.4rem' }}>
          {isRecoveryMode ? 'Set a new password' : 'Reset your password'}
        </h1>
        <p className="nx-muted" style={{ marginTop: 0 }}>
          {isRecoveryMode
            ? 'Enter your new NEXORA password below.'
            : 'Enter your account email and we will send you a password reset link.'}
        </p>

        {errorMsg && (
          <div className="nx-alert nx-alert-error" style={{ marginBottom: 14 }}>
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="nx-alert nx-alert-success" style={{ marginBottom: 14 }}>
            {successMsg}
          </div>
        )}

        {isRecoveryMode ? (
          <form onSubmit={handleUpdatePassword} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="new-password">
                New password
              </label>
              <input
                id="new-password"
                type="password"
                minLength={6}
                className="nx-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="confirm-password">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                minLength={6}
                className="nx-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRequestReset} className="nx-stack-md">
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
        )}

        <p className="nx-small" style={{ marginTop: 16, marginBottom: 0 }}>
          Remembered your password?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>
            Back to Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}