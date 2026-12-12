import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../components/ui/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../lib/supabase';

export function LoginPage() {
  const { signIn, isAuthenticated, isActive, role, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (loading || !isAuthenticated) return;
    if (!isActive || !role) {
      navigate('/unauthorized', { replace: true });
      return;
    }
    const target = location.state?.from?.pathname || getDashboardPathForRole(role);
    navigate(target, { replace: true });
  }, [loading, isAuthenticated, isActive, role, location.state, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const { error, profile } = await signIn({ email, password });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (!profile?.is_active || !profile?.role) {
      navigate('/unauthorized', { replace: true });
      return;
    }

    const redirectTo = location.state?.from?.pathname || getDashboardPathForRole(profile.role);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="au-stack">
      <form className="au-card" onSubmit={handleSubmit}>
        <div>
          <h1 className="au-title">Welcome back</h1>
          <p className="au-sub">Clients, developers and admins all sign in here.</p>
        </div>

        {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}

        <label className="au-field" htmlFor="login-email">
          Email address
          <input
            id="login-email"
            type="email"
            className="au-input"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <div className="au-field">
          <div className="au-label-row">
            <label htmlFor="login-password">Password</label>
            <Link to="/reset-password">Forgot it?</Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="au-submit" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="au-foot">
        New to Nexora? <Link to="/register">Create a client account</Link>
      </p>
    </div>
  );
}
