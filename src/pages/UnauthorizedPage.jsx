import { Link, useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';

export function UnauthorizedPage() {
  const { dashboardPath, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSwitchAccount = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="nx-container" style={{ maxWidth: 480, padding: '64px 20px' }}>
      <Card style={{ textAlign: 'center', padding: '32px 24px' }}>
        <h1 className="nx-card-title" style={{ fontSize: '1.4rem' }}>
          You do not have access
        </h1>
        <p className="nx-muted" style={{ margin: '8px 0 20px' }}>
          This page is outside your role, or your account is deactivated.
        </p>
        <div className="nx-row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to={dashboardPath}>
            <Button variant="primary">Go to my dashboard</Button>
          </Link>
          <Button variant="secondary" onClick={handleSwitchAccount}>
            Sign in as another user
          </Button>
        </div>
      </Card>
    </div>
  );
}