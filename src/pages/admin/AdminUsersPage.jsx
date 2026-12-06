import { useEffect, useState } from 'react';
import { Button, Card, DataTable } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [allowlist, setAllowlist] = useState([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = async () => {
    const [usersRes, allowRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, email, role, is_active')
        .order('created_at', { ascending: false }),
      supabase
        .from('employee_allowlist')
        .select('id, email, full_name, created_at')
        .order('created_at', { ascending: false }),
    ]);

    if (usersRes.error) {
      setErrorMsg(usersRes.error.message);
    } else {
      setUsers(usersRes.data || []);
    }

    if (!allowRes.error) {
      setAllowlist(allowRes.data || []);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAddEmployeeEmail = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();

    const { error } = await supabase.from('employee_allowlist').insert({
      email: cleanEmail,
      full_name: fullName.trim() || null,
      created_by: user?.id || null,
    });

    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setEmail('');
    setFullName('');
    setSuccessMsg(`${cleanEmail} is now marked as an employee. When they register or log in, they will enter the Employee Workspace.`);
    await loadData();
  };

  const handleRemoveAllowlist = async (entry) => {
    setErrorMsg('');
    setSuccessMsg('');

    const { error } = await supabase
      .from('employee_allowlist')
      .delete()
      .eq('id', entry.id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSuccessMsg(`Removed ${entry.email} from employee allowlist.`);
    await loadData();
  };

  const handleToggleActive = async (u) => {
    setErrorMsg('');
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: !u.is_active })
      .eq('id', u.id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadData();
  };

  return (
    <div className="nx-stack-lg">
      <div>
        <h1 style={{ margin: 0 }}>Users &amp; employee access</h1>
        <p className="nx-muted" style={{ margin: '4px 0 0' }}>
          Clients get access automatically on sign-up. Add employee emails here so they automatically receive the employee role.
        </p>
      </div>

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}

      <div className="nx-grid-2">
        <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
          <h2 className="nx-card-title">Mark email as employee</h2>
          <p className="nx-small" style={{ margin: 0 }}>
            Pre-approve an employee email. Once they sign up or log in with this email, they go straight to the Employee Workspace.
          </p>

          <form onSubmit={handleAddEmployeeEmail} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-allow-email">
                Employee email address
              </label>
              <input
                id="emp-allow-email"
                type="email"
                className="nx-input"
                placeholder="employee@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-allow-name">
                Employee full name (optional)
              </label>
              <input
                id="emp-allow-name"
                type="text"
                className="nx-input"
                placeholder="Tunde Bello"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Mark as Employee'}
            </Button>
          </form>
        </Card>

        <Card className="nx-stack-md" style={{ alignSelf: 'start' }}>
          <h2 className="nx-card-title">Pre-approved employee emails</h2>
          <DataTable
            columns={[
              { key: 'email', label: 'Email', render: (a) => <strong>{a.email}</strong> },
              { key: 'name', label: 'Name', render: (a) => a.full_name || '—' },
              {
                key: 'action',
                label: '',
                render: (a) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveAllowlist(a)}
                  >
                    Remove
                  </Button>
                ),
              },
            ]}
            rows={allowlist}
            emptyTitle="No pre-approved employee emails yet"
          />
        </Card>
      </div>

      <div className="nx-stack-md">
        <h2 style={{ margin: 0 }}>Registered accounts</h2>
        <DataTable
          columns={[
            { key: 'name', label: 'Name', render: (u) => u.full_name || '—' },
            { key: 'email', label: 'Email', render: (u) => u.email },
            { key: 'role', label: 'Role', render: (u) => u.role },
            {
              key: 'active',
              label: 'Status',
              render: (u) => (u.is_active ? 'active' : 'inactive'),
            },
            {
              key: 'action',
              label: '',
              render: (u) => (
                <Button size="sm" variant="secondary" onClick={() => handleToggleActive(u)}>
                  {u.is_active ? 'Deactivate' : 'Activate'}
                </Button>
              ),
            },
          ]}
          rows={users}
          emptyTitle="No registered users yet"
        />
      </div>
    </div>
  );
}