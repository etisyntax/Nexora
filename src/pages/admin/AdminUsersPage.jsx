import { useCallback, useEffect, useState } from 'react';
import { Button, Card, PageHeader } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { useConfirm } from '../../components/ui/useConfirm';

const ROLE_LABELS = { client: 'Client', employee: 'Developer', admin: 'Admin' };
const ROLE_TABS = [
  { key: 'all', label: 'Everyone' },
  { key: 'client', label: 'Clients' },
  { key: 'employee', label: 'Developers' },
  { key: 'admin', label: 'Admins' },
];

function initialsOf(name = '') {
  return (
    name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
}

export function AdminUsersPage() {
  const [confirm, confirmDialog] = useConfirm();
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [allowlist, setAllowlist] = useState([]);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = useCallback(async () => {
    const [usersRes, allowRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email, role, is_active').order('created_at', { ascending: false }),
      supabase.from('employee_allowlist').select('id, email, full_name, created_at').order('created_at', { ascending: false }),
    ]);
    if (usersRes.error) setErrorMsg(usersRes.error.message);
    else setUsers(usersRes.data || []);
    if (!allowRes.error) setAllowlist(allowRes.data || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const clear = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  const userByEmail = Object.fromEntries(users.filter((u) => u.email).map((u) => [u.email.toLowerCase(), u]));
  const allowed = new Set(allowlist.map((a) => a.email.toLowerCase()));

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    clear();
    setSubmitting(true);
    const clean = email.trim().toLowerCase();
    const { error } = await supabase.from('employee_allowlist').insert({
      email: clean,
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
    const existing = userByEmail[clean];
    setSuccessMsg(
      existing && existing.role === 'client'
        ? `${clean} already has a client account. Use "Make developer" in the list below to switch it.`
        : `${clean} is approved. They land in the developer workspace when they sign up.`
    );
    await loadData();
  };

  const handleRemove = async (entry) => {
    const ok = await confirm({
      title: `Remove ${entry.email}?`,
      body: 'If they have not signed up yet, they will join as a client instead of a developer.',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!ok) return;
    clear();
    const { error } = await supabase.from('employee_allowlist').delete().eq('id', entry.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg(`Removed ${entry.email}. Existing accounts keep their role.`);
    await loadData();
  };

  const handleToggleActive = async (u) => {
    if (u.is_active) {
      const ok = await confirm({
        title: `Deactivate ${u.full_name || u.email}?`,
        body: 'They will be signed out of the portal and cannot sign in until you activate them again.',
        confirmLabel: 'Deactivate',
        tone: 'danger',
      });
      if (!ok) return;
    }
    clear();
    setBusyId(u.id);
    const { error } = await supabase.from('profiles').update({ is_active: !u.is_active }).eq('id', u.id);
    setBusyId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await loadData();
  };

  // A person who signed up before their email was approved still has the
  // client role; this moves them across.
  const handleMakeDeveloper = async (u) => {
    const ok = await confirm({
      title: `Make ${u.full_name || u.email} a developer?`,
      body: 'They move from the client portal to the developer workspace next time they sign in.',
      confirmLabel: 'Make developer',
    });
    if (!ok) return;
    clear();
    setBusyId(u.id);
    const { error } = await supabase.from('profiles').update({ role: 'employee' }).eq('id', u.id);
    setBusyId(null);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setSuccessMsg(`${u.full_name || u.email} is now a developer. They see the developer workspace next time they sign in.`);
    await loadData();
  };

  const q = query.trim().toLowerCase();
  const shown = users.filter(
    (u) =>
      (tab === 'all' || u.role === tab) &&
      (!q || (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q))
  );

  return (
    <div className="nx-stack-lg">
      {confirmDialog}
      <PageHeader title="Users and roles" description="Approve developer emails and manage every account." />

      {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
      {successMsg && <div className="nx-alert nx-alert-success">{successMsg}</div>}

      <div className="pt-split">
        <Card className="pt-side nx-stack-md" style={{ alignSelf: 'flex-start' }}>
          <div>
            <h2 className="nx-card-title" style={{ margin: 0 }}>Add a developer</h2>
            <p className="nx-small" style={{ margin: '4px 0 0' }}>When this email signs up, it goes to the developer workspace.</p>
          </div>
          <form onSubmit={handleAdd} className="nx-stack-md">
            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-allow-name">Full name</label>
              <input id="emp-allow-name" type="text" className="nx-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="nx-field">
              <label className="nx-label" htmlFor="emp-allow-email">Work email</label>
              <input id="emp-allow-email" type="email" className="nx-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Approve email'}</Button>
            </div>
          </form>
        </Card>

        <Card className="pt-main nx-stack-sm">
          <div className="pt-card-head">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Approved developer emails</h2>
            <span className="nx-pill nx-pill-neutral">{allowlist.length}</span>
          </div>
          {allowlist.length === 0 ? (
            <p className="nx-small" style={{ margin: 0 }}>None yet.</p>
          ) : (
            <div className="pt-list">
              {allowlist.map((a) => {
                const account = userByEmail[a.email.toLowerCase()];
                const state = !account
                  ? { label: 'Not signed up', cls: 'nx-pill-pending' }
                  : account.role === 'employee'
                    ? { label: 'Signed up', cls: 'nx-pill-success' }
                    : account.role === 'client'
                      ? { label: 'Signed up as client', cls: 'nx-pill-error' }
                      : { label: ROLE_LABELS[account.role] || account.role, cls: 'nx-pill-neutral' };
                return (
                  <div key={a.id} className="pt-list-item">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="pt-list-title" style={{ wordBreak: 'break-all' }}>{a.email}</div>
                      <div className="pt-list-meta">{a.full_name || 'No name given'}</div>
                    </div>
                    <span className={`nx-pill ${state.cls}`}>{state.label}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleRemove(a)}>Remove</Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="nx-stack-sm">
        <div className="ad-filters">
          <div className="pt-tabs" role="group" aria-label="Filter by role">
            {ROLE_TABS.map((t) => (
              <button key={t.key} type="button" className={`pt-tab ${tab === t.key ? 'is-active' : ''}`} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label}
                <span className="pt-count">{t.key === 'all' ? users.length : users.filter((u) => u.role === t.key).length}</span>
              </button>
            ))}
          </div>
          <input
            type="search"
            className="nx-input ad-search"
            placeholder="Search name or email"
            aria-label="Search accounts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {shown.length === 0 ? (
          <div className="nx-empty"><strong style={{ color: 'var(--nx-text)' }}>No accounts match</strong></div>
        ) : (
          <div className="nx-table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => {
                  const isMe = u.id === user?.id;
                  const canPromote = u.role === 'client' && u.email && allowed.has(u.email.toLowerCase());
                  return (
                    <tr key={u.id}>
                      <td>
                        <span className="ad-person">
                          <span className="pc-avatar" aria-hidden="true">{initialsOf(u.full_name || u.email)}</span>
                          <strong>{u.full_name || '—'}</strong>
                          {isMe && <span className="nx-small">(you)</span>}
                        </span>
                      </td>
                      <td style={{ wordBreak: 'break-all' }}>{u.email}</td>
                      <td><span className={`ad-role ad-role-${u.role}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
                      <td>
                        <span className={`nx-pill ${u.is_active ? 'nx-pill-success' : 'nx-pill-neutral'}`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td>
                        <span className="nx-row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          {canPromote && (
                            <Button size="sm" variant="primary" disabled={busyId === u.id} onClick={() => handleMakeDeveloper(u)}>Make developer</Button>
                          )}
                          {!isMe && (
                            <Button size="sm" variant="ghost" disabled={busyId === u.id} onClick={() => handleToggleActive(u)}>
                              {u.is_active ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
