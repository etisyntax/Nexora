import { Link, Outlet } from 'react-router-dom';
import { Button } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';

export function PublicLayout() {
  const { isAuthenticated, dashboardPath } = useAuth();

  return (
    <div>
      <header className="nx-pub-header">
        <div className="nx-container nx-row-between" style={{ height: 68 }}>
          <Link to="/" className="nx-row" style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                fontSize: '0.95rem',
                fontWeight: 800,
              }}
            >
              N
            </span>
            <span>NEXORA</span>
          </Link>

          <div className="nx-row">
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button variant="primary" size="sm">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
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
              <div className="nx-row" style={{ color: '#ffffff', fontWeight: 800, fontSize: '1.05rem' }}>
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    background: '#2563eb',
                    color: '#ffffff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '0.85rem',
                  }}
                >
                  N
                </span>
                <span>NEXORA</span>
              </div>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem', margin: '8px 0 0', maxWidth: 280 }}>
                Software engineering, client delivery portals, and digital product execution with complete milestone visibility.
              </p>
            </div>

            <div>
              <h4 className="nx-footer-heading">Platform</h4>
              <ul className="nx-footer-links">
                <li><Link to="/services">Services &amp; Pricing</Link></li>
                <li><Link to="/portfolio">Case Studies</Link></li>
                <li><Link to="/client/requests">Start a Project</Link></li>
                <li><Link to="/login">Client Sign In</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="nx-footer-heading">Company</h4>
              <ul className="nx-footer-links">
                <li><Link to="/about">About NEXORA</Link></li>
                <li><Link to="/contact">Request a Quote</Link></li>
                <li><Link to="/register">Create Account</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="nx-footer-heading">Contact</h4>
              <ul className="nx-footer-links">
                <li>Abuja &amp; Lagos, Nigeria</li>
                <li>hello@nexora.ng</li>
                <li>Mon – Fri, 9:00 AM – 6:00 PM WAT</li>
              </ul>
            </div>
          </div>

          <div className="nx-footer-bottom">
            <span>© {new Date().getFullYear()} NEXORA Technologies Ltd. All rights reserved.</span>
            <span>Built for transparent software delivery.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}