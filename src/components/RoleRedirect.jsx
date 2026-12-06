import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../lib/supabase';

export function RoleRedirect() {
  const { isAuthenticated, isActive, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="nx-container" style={{ padding: '64px 20px', textAlign: 'center' }}>
        <p className="nx-muted">Redirecting...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isActive || !role) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Navigate to={getDashboardPathForRole(role)} replace />;
}