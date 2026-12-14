import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wordmark } from '../components/brand/Wordmark';

function NavIcon({ label = '' }) {
  const key = label.toLowerCase();
  const props = {
    width: 17,
    height: 17,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { flexShrink: 0, opacity: 0.9 },
  };

  if (key.includes('overview') || key.includes('dashboard')) {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (key.includes('request')) {
    return (
      <svg {...props}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="12" y1="18" x2="12" y2="12" />
        <line x1="9" y1="15" x2="15" y2="15" />
      </svg>
    );
  }
  if (key.includes('project')) {
    return (
      <svg {...props}>
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (key.includes('invoice') || key.includes('payment')) {
    return (
      <svg {...props}>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
      </svg>
    );
  }
  if (key.includes('user') || key.includes('role')) {
    return (
      <svg {...props}>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (key.includes('inbox') || key.includes('inquir') || key.includes('support') || key.includes('ticket')) {
    return (
      <svg {...props}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (key.includes('service') || key.includes('portfolio') || key.includes('content')) {
    return (
      <svg {...props}>
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function DashboardLayout({ portalTitle, navItems }) {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const displayName = profile?.full_name || 'User';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="nx-dash-shell">
      <aside className={`nx-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}>
        <div className="nx-stack-md">
          <div className="nx-row-between" style={{ padding: '4px 8px' }}>
            <div>
              <Link to="/" aria-label="Nexora home">
                <Wordmark tone="light" size={26} />
              </Link>
              <div className="nx-sidebar-portal">{portalTitle}</div>
            </div>

            <button
              type="button"
              className="nx-mobile-nav-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {mobileMenuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>

          <nav className={`nx-stack-sm nx-sidebar-links ${mobileMenuOpen ? 'is-open' : ''}`}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) => `nx-side-link ${isActive ? 'active' : ''}`}
              >
                <NavIcon label={item.label} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div
          className="nx-stack-sm nx-sidebar-foot"
          style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 14 }}
        >
          <Link to="/" className="nx-side-link" title="Open the public website">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, opacity: 0.9 }}>
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span style={{ flex: 1 }}>Public website</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, opacity: 0.6 }}>
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </Link>

          <button type="button" onClick={handleSignOut} className="nx-signout-btn">
            Sign Out
          </button>
        </div>
      </aside>

      <div className="nx-dash-content-wrap">
        <header className="nx-topbar">
          <div className="nx-row" style={{ gap: 10 }}>
            <span className="nx-topbar-badge">{portalTitle}</span>
          </div>

          <div className="nx-row" style={{ gap: 12 }}>
            <Link to={role ? `/${role}/profile` : '/'} className="nx-user-chip" aria-label="Your profile">
              <span className="nx-user-avatar">{initials}</span>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.2 }}>
                  {displayName}
                </div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--nx-text-muted)',
                    textTransform: 'capitalize',
                  }}
                >
                  {role || 'member'}
                </div>
              </div>
            </Link>

          </div>
        </header>

        <main className="nx-dash-main">
          <div className="nx-dash-inner">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}