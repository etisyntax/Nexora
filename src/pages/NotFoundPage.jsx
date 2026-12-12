import { Link } from 'react-router-dom';
import { Wordmark } from '../components/brand/Wordmark';
import { useAuth } from '../context/AuthContext';

export function NotFoundPage() {
  const { isAuthenticated, dashboardPath } = useAuth();

  return (
    <div className="nf-page">
      <div className="au-top">
        <Link to="/" aria-label="Nexora home">
          <Wordmark tone="dark" size={26} />
        </Link>
      </div>
      <main className="nf-body">
        <div className="nf-code" aria-hidden="true">404</div>
        <h1 className="au-title" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>This page wandered off.</h1>
        <p className="au-sub" style={{ margin: 0, fontSize: '1.05rem', maxWidth: 440 }}>
          The link may be old, or the page has moved.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <Link to="/" className="au-btn au-btn-accent">Go to homepage</Link>
          {isAuthenticated && (
            <Link to={dashboardPath} className="au-btn au-btn-line-dark">Open my dashboard</Link>
          )}
        </div>
      </main>
    </div>
  );
}
