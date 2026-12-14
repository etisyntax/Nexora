import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PasswordRules } from '../components/ui/PasswordRules';
import { passwordProblem } from '../lib/password';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../lib/supabase';

export function RegisterPage() {
  const { signUp, isAuthenticated, isActive, role, loading } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (loading || !isAuthenticated) return;
    if (isActive && role) {
      navigate(getDashboardPathForRole(role), { replace: true });
    }
  }, [loading, isAuthenticated, isActive, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (submitting) return;
    const problem = passwordProblem(password);
    if (problem) {
      setErrorMsg(problem);
      return;
    }
    setSubmitting(true);

    const { error, data } = await signUp({
      fullName,
      companyName,
      phone,
      email,
      password,
    });

    setSubmitting(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data?.session) {
      navigate('/dashboard', { replace: true });
    } else {
      setInfoMsg('Account created. Check your email to confirm it, then sign in.');
    }
  };

  return (
    <div className="au-stack au-stack-wide">
      <form className="au-card" onSubmit={handleSubmit}>
        <div>
          <h1 className="au-title">Open your client portal</h1>
          <p className="au-sub">Free to create. You send your first brief from inside.</p>
        </div>

        {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
        {infoMsg && <div className="nx-alert nx-alert-success">{infoMsg}</div>}

        <label className="au-field" htmlFor="reg-name">
          Full name
          <input id="reg-name" type="text" className="au-input" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </label>

        <div className="au-pair">
          <label className="au-field" htmlFor="reg-company">
            <span>Company <small>optional</small></span>
            <input id="reg-company" type="text" className="au-input" autoComplete="organization" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          </label>
          <label className="au-field" htmlFor="reg-phone">
            <span>Phone <small>optional</small></span>
            <input id="reg-phone" type="tel" className="au-input" autoComplete="tel" placeholder="+234" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
        </div>

        <label className="au-field" htmlFor="reg-email">
          Email address
          <input id="reg-email" type="email" className="au-input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>

        <div className="au-field">
          <label htmlFor="reg-password">Password</label>
          <PasswordInput id="reg-password" autoComplete="new-password" minLength={8} required aria-describedby="reg-password-rules" value={password} onChange={(e) => { setPassword(e.target.value); setErrorMsg(''); }} />
          <PasswordRules id="reg-password-rules" value={password} />
        </div>

        <button type="submit" className="au-submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>

        <div className="au-note">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
            <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01" />
          </svg>
          <span>Joining as a developer? Use the email your admin approved and you will land in the developer workspace.</span>
        </div>
      </form>

      <p className="au-foot">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
