import { useEffect, useState } from 'react';
import { Button, Card } from '../../components/ui/Primitives';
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

  return (
    <div className="nx-stack-lg" style={{ maxWidth: 600 }}>
      <h1 style={{ margin: 0 }}>Profile settings</h1>

      <Card className="nx-stack-md">
        <div className="nx-row">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={fullName || 'Avatar'}
              style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: 'var(--nx-dark)',
                color: 'var(--nx-text-on-dark)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
              }}
            >
              {initials}
            </div>
          )}
          <div>
            <label className="nx-label" htmlFor="avatar-upload">
              Upload avatar
            </label>
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>

        {errorMsg && <div className="nx-alert nx-alert-error">{errorMsg}</div>}
        {savedMsg && <div className="nx-alert nx-alert-success">{savedMsg}</div>}

        <form onSubmit={handleSave} className="nx-stack-md">
          <div className="nx-field">
            <label className="nx-label" htmlFor="prof-name">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              className="nx-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="prof-phone">
              Phone number
            </label>
            <input
              id="prof-phone"
              type="tel"
              className="nx-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="prof-company">
              Company name
            </label>
            <input
              id="prof-company"
              type="text"
              className="nx-input"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>

          <div className="nx-field">
            <label className="nx-label" htmlFor="prof-email">
              Email address
            </label>
            <input
              id="prof-email"
              type="email"
              className="nx-input"
              value={profile?.email || user?.email || ''}
              disabled
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </Card>
    </div>
  );
}