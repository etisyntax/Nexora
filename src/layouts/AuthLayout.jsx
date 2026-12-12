import { Link, Outlet } from 'react-router-dom';
import { Wordmark } from '../components/brand/Wordmark';

/**
 * Shell for sign in, create account, reset password and no-access.
 * A focused forest screen with one centred card: no marketing
 * header or footer, and no split-panel layout.
 */
export function AuthLayout() {
  return (
    <div className="au-shell">
      <div className="au-top">
        <Link to="/" aria-label="Nexora home">
          <Wordmark tone="light" size={26} />
        </Link>
        <Link to="/" className="au-back">Back to site</Link>
      </div>
      <main className="au-main">
        <Outlet />
      </main>
    </div>
  );
}
