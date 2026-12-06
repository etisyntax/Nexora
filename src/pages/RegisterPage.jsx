import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/ui/Primitives';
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
      setInfoMsg('Account created. Check your email if confirmation is required, then sign in.');
    }
  };

  return (
    <div className="nx-container" style={{ maxWidth: 460, padding: '48px 20px' }}>
      <Card>
        <h1 className="nx-card-title" style={{ fontSize: '1.4rem' }}>
          Create your NEXORA account
        </h1>
        <p className="nx-muted" style={{ marginTop: 0 }}>
          Register to submit project requests and track work.
        </p>

        {errorMsg && (
          <div className="nx-alert nx-alert-error" style={{ marginBottom: 14 }}>
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="nx-alert nx-alert-success" style={{ marginBottom: 14 }}>
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="nx-stack-md">
          <div className="nx-field">
            <label className="nx-label" htmlFor="reg-name">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              className="nx-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="reg-company">
              Company name (optional)
            </label>
            <input
              id="reg-company"
              type="text"
              className="nx-input"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="reg-phone">
              Phone number (optional)
            </label>
            <input
              id="reg-phone"
              type="tel"
              className="nx-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="reg-email">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              className="nx-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="reg-password">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              minLength={6}
              className="nx-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="nx-small" style={{ marginTop: 16, marginBottom: 0 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>
            Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}