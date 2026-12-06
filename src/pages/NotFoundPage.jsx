import { Link } from 'react-router-dom';
import { Button, Card } from '../components/ui/Primitives';

export function NotFoundPage() {
  return (
    <div className="nx-container" style={{ maxWidth: 460, padding: '72px 20px' }}>
      <Card style={{ textAlign: 'center', padding: '32px 24px' }}>
        <h1 className="nx-card-title" style={{ fontSize: '1.45rem' }}>
          Page not found
        </h1>
        <p className="nx-muted" style={{ margin: '8px 0 20px' }}>
          The page you are looking for does not exist.
        </p>
        <Link to="/">
          <Button variant="primary">Back to Home</Button>
        </Link>
      </Card>
    </div>
  );
}