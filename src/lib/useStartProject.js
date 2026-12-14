import { useAuth } from '../context/AuthContext';

/**
 * Where "Start a project" style buttons on the public site should go.
 * Visitors sign up; signed-in clients go straight to a new request;
 * team members (developers, admins) go to their own dashboard.
 */
export function useStartProject() {
  const { isAuthenticated, role, dashboardPath } = useAuth();
  if (!isAuthenticated) {
    return { signedIn: false, isClient: false, to: '/register', label: 'Start a project', dashboardPath: '/login' };
  }
  if (role === 'client') {
    return { signedIn: true, isClient: true, to: '/client/requests', label: 'Start a project', dashboardPath };
  }
  return { signedIn: true, isClient: false, to: dashboardPath, label: 'Open dashboard', dashboardPath };
}
