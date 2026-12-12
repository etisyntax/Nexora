import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wordmark } from '../components/brand/Wordmark';

const NAV_LINKS = [
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Work' },
  { to: '/about', label: 'How we work' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const { isAuthenticated, dashboardPath } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div>
      <header className="nx-pub-header">
        <div className="nx-container nx-pub-header-inner">
          <Link to="/" className="nx-pub-brand" aria-label="Nexora home" onClick={() => setMenuOpen(false)}>
            <Wordmark tone="light" size={26} />
          </Link>

          <button
            type="button"
            className="nx-pub-menu-toggle"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>

          <div className={`nx-pub-nav-wrap ${menuOpen ? 'is-open' : ''}`}>
            <nav className="nx-pub-nav" aria-label="Main">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `nx-pub-nav-link ${isActive ? 'active' : ''}`}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="nx-pub-actions">
              {isAuthenticated ? (
                <Link to={dashboardPath} className="nx-pub-cta" onClick={() => setMenuOpen(false)}>
                  Go to dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="nx-pub-signin" onClick={() => setMenuOpen(false)}>
                    Sign in
                  </Link>
                  <Link to="/register" className="nx-pub-cta" onClick={() => setMenuOpen(false)}>
                    Start a project
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="nx-pub-footer">
        <div className="nx-container">
          <div className="nx-footer-grid">
            <div className="nx-stack-sm">
              <Link to="/" aria-label="Nexora home">
                <Wordmark tone="light" size={30} />
              </Link>
              <p style={{ color: 'var(--nx-text-on-dark-muted)', fontSize: '0.92rem', margin: '8px 0 0', maxWidth: 300 }}>
                Custom software and client delivery portals, with every milestone, file and invoice in one place.
              </p>
            </div>

            <div>
              <h4 className="nx-footer-heading">Platform</h4>
              <ul className="nx-footer-links">
                <li><Link to="/services">Services and pricing</Link></li>
                <li><Link to="/portfolio">Work</Link></li>
                <li><Link to="/register">Start a project</Link></li>
                <li><Link to="/login">Client sign in</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="nx-footer-heading">Company</h4>
              <ul className="nx-footer-links">
                <li><Link to="/about">How we work</Link></li>
                <li><Link to="/contact">Request a quote</Link></li>
                <li><Link to="/login">Team sign in</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="nx-footer-heading">Contact</h4>
              <ul className="nx-footer-links">
                <li>hello@nexora.ng</li>
                <li>Abuja and Lagos, Nigeria</li>
                <li>Mon to Fri, 9am to 6pm WAT</li>
              </ul>
            </div>
          </div>

          <div className="nx-footer-bottom">
            <span>© {new Date().getFullYear()} Nexora Technologies Ltd.</span>
            <span>Built for transparent software delivery.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
