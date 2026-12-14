import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PasswordRules } from '../components/ui/PasswordRules';
import { passwordProblem } from '../lib/password';
import { supabase } from '../lib/supabase';

/**
 * Password reset with a code.
 *
 * Step "email": the user enters their email and Supabase sends the
 *   reset email. The email template must include {{ .Token }} so it
 *   carries a short code.
 * Step "code": the user types that code plus a new password. We check
 *   the code with verifyOtp (type "recovery"), which signs them in for
 *   this one purpose, then save the new password with updateUser.
 *
 * Old-style reset links still work: if the page opens from a link
 * (recovery token in the URL), it goes straight to the new password form.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate();

  // Opened from an old-style reset link? Then skip straight to the new password form.
  const [step, setStep] = useState(() =>
    window.location.hash.includes('type=recovery') || window.location.hash.includes('access_token=')
      ? 'link'
      : 'email'
  ); // email | code | link
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setStep('link');
    });

    return () => subscription.unsubscribe();
  }, []);

  const newPasswordProblem = () => passwordProblem(newPassword, confirmPassword);

  const finish = () => {
    setSuccessMsg('Password updated. Taking you in...');
    setTimeout(() => navigate('/login', { replace: true }), 1200);
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setStep('code');
  };

  const handleCodeReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const problem = newPasswordProblem();
    if (problem) {
      setErrorMsg(problem);
      return;
    }

    setSubmitting(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'recovery',
    });

    if (verifyError) {
      setSubmitting(false);
      setErrorMsg('That code is wrong or has expired. Check the latest email, or send a new code.');
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setSubmitting(false);

    if (updateError) {
      setErrorMsg(updateError.message);
      return;
    }
    finish();
  };

  const handleLinkReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const problem = newPasswordProblem();
    if (problem) {
      setErrorMsg(problem);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    finish();
  };

  const passwordFields = (
    <>
      <div className="au-field">
        <label htmlFor="reset-new">New password</label>
        <PasswordInput id="reset-new" autoComplete="new-password" minLength={8} required aria-describedby="reset-new-rules" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <PasswordRules id="reset-new-rules" value={newPassword} />
      </div>
      <div className="au-field">
        <label htmlFor="reset-confirm">Confirm new password</label>
        <PasswordInput id="reset-confirm" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
      </div>
    </>
  );

  return (
    <div className="au-stack">
      {step === 'email' && (
        <form className="au-card" onSubmit={handleSendCode}>
          <div>
            <h1 className="au-title">Reset your password</h1>
            <p className="au-sub">Enter your account email and we will send you a reset email.</p>
          </div>
          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          <label className="au-field" htmlFor="reset-email">
            Email address
            <input id="reset-email" type="email" className="au-input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button type="submit" className="au-submit" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send reset email'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form className="au-card" onSubmit={handleCodeReset}>
          <div>
            <h1 className="au-title">Check your email</h1>
            <p className="au-sub">
              We sent a reset email to <strong style={{ color: 'var(--nx-text)' }}>{email}</strong>. Tap the link in it,
              or if it shows a code, enter it below. Check spam too.
            </p>
          </div>
          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}
          <label className="au-field" htmlFor="reset-code">
            Reset code
            <input
              id="reset-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              className="au-input"
              style={{ fontFamily: 'var(--nx-font-mono)', fontSize: '1.3rem', letterSpacing: '0.3em', textAlign: 'center' }}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))}
              required
            />
          </label>
          {passwordFields}
          <button type="submit" className="au-submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save new password'}
          </button>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 20px' }}>
            <button type="button" className="au-link-btn" disabled={submitting} onClick={handleSendCode}>
              Send again
            </button>
            <button
              type="button"
              className="au-link-btn"
              onClick={() => {
                setStep('email');
                setCode('');
                setErrorMsg('');
              }}
            >
              Use a different email
            </button>
          </div>
        </form>
      )}

      {step === 'link' && (
        <form className="au-card" onSubmit={handleLinkReset}>
          <div>
            <h1 className="au-title">Set a new password</h1>
            <p className="au-sub">At least 6 characters.</p>
          </div>
          {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
          {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}
          {passwordFields}
          <button type="submit" className="au-submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save new password'}
          </button>
        </form>
      )}

      <p className="au-foot">
        Remembered it? <Link to="/login">Back to sign in</Link>
      </p>
    </div>
  );
}
