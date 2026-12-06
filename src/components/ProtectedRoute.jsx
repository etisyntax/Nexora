import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../lib/supabase';

export function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, isActive, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="nx-container" style={{ padding: '64px 20px', textAlign: 'center' }}>
        <p className="nx-muted">Loading workspace...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isActive || !role) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPathForRole(role)} replace />;
  }

  return <Outlet />;
}