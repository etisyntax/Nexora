import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';

export function DashboardLayout({ portalTitle, navItems }) {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="nx-dash-shell">
      <aside className="nx-sidebar">
        <div className="nx-stack-md">
          <div className="nx-row" style={{ padding: '4px 8px' }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: '#1d4ed8',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
              }}
            >
              N
            </span>
            <div>
              <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.95rem' }}>NEXORA</div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{portalTitle}</div>
            </div>
          </div>

          <nav className="nx-stack-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nx-side-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="nx-stack-sm" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 14 }}>
          <div style={{ padding: '0 6px' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#fff' }}>
              {profile?.full_name || 'User'}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{role || 'member'}</div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            style={{ color: '#cbd5e1', justifyContent: 'flex-start' }}
          >
            Sign Out
          </Button>

          <Link to="/" className="nx-side-link" style={{ fontSize: '0.84rem' }}>
            Public Site
          </Link>
        </div>
      </aside>

      <div className="nx-dash-main">
        <Outlet />
      </div>
    </div>
  );
}