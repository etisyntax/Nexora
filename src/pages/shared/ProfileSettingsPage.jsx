import { useEffect, useState } from 'react';
import { Button, Card, PageHeader } from '../../components/ui/Primitives';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { PasswordRules } from '../../components/ui/PasswordRules';
import { passwordProblem } from '../../lib/password';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export function ProfileSettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setCompanyName(profile.company_name || '');
    }
  }, [profile]);

  const initials = (profile?.full_name || user?.email || 'NX')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setErrorMsg('');
    setSavedMsg('');
    setSaving(true);

    let avatarUrl = profile?.avatar_url || null;

    if (avatarFile) {
      const ext = avatarFile.name.split('.').pop() || 'png';
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, avatarFile, { upsert: true });

      if (uploadErr) {
        setSaving(false);
        setErrorMsg(uploadErr.message);
        return;
      }

      const { data: pubData } = supabase.storage.from('avatars').getPublicUrl(path);
      avatarUrl = pubData.publicUrl;
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        company_name: companyName.trim() || null,
        avatar_url: avatarUrl,
      })
      .eq('id', user.id);

    setSaving(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    await refreshProfile();
    setSavedMsg('Profile updated.');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (pwSaving) return;
    const problem = passwordProblem(newPassword, confirmPassword);
    if (problem) {
      setPwMsg({ type: 'error', text: problem });
      return;
    }
    setPwSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwSaving(false);
    if (error) {
      setPwMsg({ type: 'error', text: error.message });
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setPwMsg({ type: 'success', text: 'Password updated.' });
  };

  const previewUrl = avatarFile ? URL.createObjectURL(avatarFile) : profile?.avatar_url;
  const roleLabel = { client: 'Client', employee: 'Developer', admin: 'Admin' }[profile?.role] || 'Member';

  return (
    <div className="nx-stack-lg">
      <PageHeader title="Profile" />

      <div className="pt-split">
        <Card className="nx-stack-md" style={{ flex: '1 1 260px', alignItems: 'center', textAlign: 'center', padding: '32px 24px' }}>
          {previewUrl ? (
            <img src={previewUrl} alt={fullName || 'Your photo'} className="pt-avatar-lg" style={{ objectFit: 'cover' }} />
          ) : (
            <div className="pt-avatar-lg" aria-hidden="true">{initials}</div>
          )}
          <div>
            <div className="nx-card-title" style={{ margin: 0 }}>{profile?.full_name || 'Your name'}</div>
            <div className="nx-small">
              {roleLabel}
              {profile?.company_name ? ` · ${profile.company_name}` : ''}
            </div>
          </div>
          <label className="nx-btn nx-btn-secondary" htmlFor="avatar-upload" style={{ cursor: 'pointer' }}>
            {avatarFile ? 'Change photo' : 'Upload photo'}
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
            />
          </label>
          <span className="nx-small">{avatarFile ? 'Save changes to keep it.' : 'Square images work best.'}</span>
        </Card>

        <div className="nx-stack-md" style={{ flex: '3 1 440px', minWidth: 0 }}>
          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Personal details</h2>
            {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
            {savedMsg && <div className="nx-alert nx-alert-success">{savedMsg}</div>}
            <form onSubmit={handleSave} className="nx-stack-md">
              <div className="pt-pair">
                <div className="nx-field">
                  <label className="nx-label" htmlFor="prof-name">Full name</label>
                  <input id="prof-name" type="text" className="nx-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div className="nx-field">
                  <label className="nx-label" htmlFor="prof-phone">Phone number</label>
                  <input id="prof-phone" type="tel" className="nx-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="nx-field">
                  <label className="nx-label" htmlFor="prof-company">Company</label>
                  <input id="prof-company" type="text" className="nx-input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </div>
                <div className="nx-field">
                  <label className="nx-label" htmlFor="prof-email">Email address</label>
                  <input id="prof-email" type="email" className="nx-input" value={profile?.email || user?.email || ''} disabled />
                </div>
              </div>
              <div>
                <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
              </div>
            </form>
          </Card>

          <Card className="nx-stack-md">
            <h2 className="nx-card-title" style={{ margin: 0 }}>Password</h2>
            {pwMsg.text && <div className={`nx-alert nx-alert-${pwMsg.type}`}>{pwMsg.text}</div>}
            <form onSubmit={handlePasswordChange} className="nx-stack-md">
              <div className="pt-pair">
                <div className="nx-field">
                  <label className="nx-label" htmlFor="prof-pw">New password</label>
                  <PasswordInput id="prof-pw" autoComplete="new-password" minLength={8} aria-describedby="prof-pw-rules" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                  {newPassword && <PasswordRules id="prof-pw-rules" value={newPassword} />}
                </div>
                <div className="nx-field">
                  <label className="nx-label" htmlFor="prof-pw2">Confirm new password</label>
                  <PasswordInput id="prof-pw2" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </div>
              </div>
              <div>
                <Button type="submit" variant="secondary" disabled={pwSaving}>{pwSaving ? 'Updating...' : 'Update password'}</Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
