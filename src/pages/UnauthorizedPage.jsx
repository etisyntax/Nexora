import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function UnauthorizedPage() {
  const { dashboardPath, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSwitchAccount = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="au-plain">
      <span className="au-lock">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="var(--nx-accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      </span>
      <h1 className="au-title">You do not have access to this area.</h1>
      <p className="au-sub" style={{ margin: 0 }}>
        It belongs to a different role, or your account is not active. Ask an admin if this looks wrong.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <Link to={dashboardPath || '/'} className="au-btn au-btn-accent">Back to my workspace</Link>
        <button type="button" className="au-btn au-btn-line-light" onClick={handleSwitchAccount}>
          Sign in as someone else
        </button>
      </div>
    </div>
  );
}
