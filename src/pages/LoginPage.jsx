import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/ui/Primitives';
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
    <div className="nx-container" style={{ maxWidth: 440, padding: '56px 20px' }}>
      <Card>
        <h1 className="nx-card-title" style={{ fontSize: '1.4rem' }}>
          Sign in to NEXORA
        </h1>
        <p className="nx-muted" style={{ marginTop: 0 }}>
          Access your workspace, project updates and billing.
        </p>

        {errorMsg && (
          <div className="nx-alert nx-alert-error" style={{ marginBottom: 14 }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="nx-stack-md">
          <div className="nx-field">
            <label className="nx-label" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="nx-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="nx-field">
            <div className="nx-row-between">
              <label className="nx-label" htmlFor="login-password">
                Password
              </label>
              <Link to="/reset-password" className="nx-small">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              className="nx-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="nx-small" style={{ marginTop: 16, marginBottom: 0 }}>
          Need an account?{' '}
          <Link to="/register" style={{ fontWeight: 600 }}>
            Create one
          </Link>
        </p>
      </Card>
    </div>
  );
}