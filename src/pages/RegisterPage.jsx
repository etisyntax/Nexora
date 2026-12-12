import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../components/ui/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../lib/supabase';

// Rough strength guide: length plus a mix of character types.
function passwordStrength(value) {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.max(score, 1);
}

const STRENGTH = [
  null,
  { label: 'Weak. Make it longer and mix in numbers.', color: 'var(--nx-error-text)' },
  { label: 'Fair. Add numbers or symbols.', color: 'var(--nx-warning-text)' },
  { label: 'Good. A symbol would make it strong.', color: 'var(--nx-success-text)' },
  { label: 'Strong.', color: 'var(--nx-success-text)' },
];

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

  const strength = passwordStrength(password);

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
          <PasswordInput id="reg-password" autoComplete="new-password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          {password && (
            <>
              <div className="au-meter" aria-hidden="true">
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} style={n <= strength ? { background: STRENGTH[strength].color } : undefined} />
                ))}
              </div>
              <small style={{ color: STRENGTH[strength].color, fontWeight: 500 }}>{STRENGTH[strength].label}</small>
            </>
          )}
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
