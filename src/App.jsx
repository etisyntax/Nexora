import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleRedirect } from './components/RoleRedirect';
import { AuthLayout } from './layouts/AuthLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { PortfolioPage } from './pages/public/PortfolioPage';
import { ContactPage } from './pages/public/ContactPage';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';

import { ClientDashboard } from './pages/client/ClientDashboard';
import { ClientRequestsPage } from './pages/client/ClientRequestsPage';
import { ClientProjectsPage } from './pages/client/ClientProjectsPage';
import { ClientProjectDetailPage } from './pages/client/ClientProjectDetailPage';
import { ClientInvoicesPage } from './pages/client/ClientInvoicesPage';
import { ClientSupportPage } from './pages/client/ClientSupportPage';

import { EmployeeDashboard } from './pages/employee/EmployeeDashboard';
import { EmployeeProjectsPage } from './pages/employee/EmployeeProjectsPage';
import { EmployeeProjectDetailPage } from './pages/employee/EmployeeProjectDetailPage';
import { EmployeeInquiriesPage } from './pages/employee/EmployeeInquiriesPage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminProjectsPage } from './pages/admin/AdminProjectsPage';
import { AdminProjectDetailPage } from './pages/admin/AdminProjectDetailPage';
import { AdminInvoicesPage } from './pages/admin/AdminInvoicesPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminInquiriesPage } from './pages/admin/AdminInquiriesPage';

const CLIENT_NAV = [
  { to: '/client/dashboard', label: 'Overview', end: true },
  { to: '/client/requests', label: 'My Requests' },
  { to: '/client/projects', label: 'My Projects' },
  { to: '/client/invoices', label: 'Invoices & Payments' },
  { to: '/client/support', label: 'Support & Updates' },
  { to: '/client/profile', label: 'Profile Settings' },
];

const EMPLOYEE_NAV = [
  { to: '/employee/dashboard', label: 'Overview', end: true },
  { to: '/employee/projects', label: 'Assigned Projects' },
  { to: '/employee/inquiries', label: 'Public Inquiries' },
  { to: '/employee/profile', label: 'Profile Settings' },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', end: true },
  { to: '/admin/requests', label: 'Project Requests' },
  { to: '/admin/projects', label: 'All Projects' },
  { to: '/admin/invoices', label: 'Invoices' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/users', label: 'Users & Roles' },
  { to: '/admin/content', label: 'Services & Portfolio' },
  { to: '/admin/inquiries', label: 'Inquiries & Tickets' },
  { to: '/admin/profile', label: 'Profile Settings' },
];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
          </Route>

          <Route path="/dashboard" element={<RoleRedirect />} />

          <Route element={<ProtectedRoute allowedRoles={['client']} />}>
            <Route
              path="/client"
              element={<DashboardLayout portalTitle="Client Portal" navItems={CLIENT_NAV} />}
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<ClientDashboard />} />
              <Route path="requests" element={<ClientRequestsPage />} />
              <Route path="projects" element={<ClientProjectsPage />} />
              <Route path="projects/:id" element={<ClientProjectDetailPage />} />
              <Route path="invoices" element={<ClientInvoicesPage />} />
              <Route path="support" element={<ClientSupportPage />} />
              <Route path="profile" element={<ProfileSettingsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
            <Route
              path="/employee"
              element={<DashboardLayout portalTitle="Employee Workspace" navItems={EMPLOYEE_NAV} />}
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<EmployeeDashboard />} />
              <Route path="projects" element={<EmployeeProjectsPage />} />
              <Route path="projects/:id" element={<EmployeeProjectDetailPage />} />
              <Route path="inquiries" element={<EmployeeInquiriesPage />} />
              <Route path="profile" element={<ProfileSettingsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route
              path="/admin"
              element={<DashboardLayout portalTitle="Admin Control Center" navItems={ADMIN_NAV} />}
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="requests" element={<AdminRequestsPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="projects/:id" element={<AdminProjectDetailPage />} />
              <Route path="invoices" element={<AdminInvoicesPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="content" element={<AdminContentPage />} />
              <Route path="inquiries" element={<AdminInquiriesPage />} />
              <Route path="profile" element={<ProfileSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}