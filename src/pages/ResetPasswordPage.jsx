import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../components/ui/PasswordInput';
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

    setSuccessMsg('sent');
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

    setSuccessMsg('Password updated. Taking you to sign in...');
    setTimeout(() => {
      navigate('/login', { replace: true });
    }, 1500);
  };

  const linkSent = !isRecoveryMode && successMsg === 'sent';

  return (
    <div className="au-stack">
      {linkSent ? (
        <div className="au-card">
          <span className="au-done">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 4h16v16H4zM4 6l8 7 8-7" />
            </svg>
          </span>
          <h1 className="au-title">Check your inbox</h1>
          <p className="au-sub" style={{ marginTop: 0 }}>
            If that email has an account, a reset link is on its way. Check spam too.
          </p>
          <button type="button" className="au-link-btn" onClick={() => setSuccessMsg('')}>
            Use a different email
          </button>
        </div>
      ) : isRecoveryMode ? (
        <form className="au-card" onSubmit={handleUpdatePassword}>
          <div>
            <h1 className="au-title">Set a new password</h1>
            <p className="au-sub">At least 6 characters.</p>
          </div>
          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}
          <div className="au-field">
            <label htmlFor="reset-new">New password</label>
            <PasswordInput id="reset-new" autoComplete="new-password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="au-field">
            <label htmlFor="reset-confirm">Confirm new password</label>
            <PasswordInput id="reset-confirm" autoComplete="new-password" minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
          <button type="submit" className="au-submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save new password'}
          </button>
        </form>
      ) : (
        <form className="au-card" onSubmit={handleRequestReset}>
          <div>
            <h1 className="au-title">Reset your password</h1>
            <p className="au-sub">Enter your account email and we will send a reset link.</p>
          </div>
          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          <label className="au-field" htmlFor="reset-email">
            Email address
            <input id="reset-email" type="email" className="au-input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button type="submit" className="au-submit" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send reset link'}
          </button>
        </form>
      )}

      <p className="au-foot">
        Remembered it? <Link to="/login">Back to sign in</Link>
      </p>
    </div>
  );
}
