import { useState } from 'react';
import { updateUser, changePassword, AVATAR_TYPES } from '../api/users';
import { forum } from './forumStyles';

// Tailwind classes used more than once in this page
const FIELD_LABEL = 'flex flex-col gap-1.5 text-[13px] text-silver';
const FIELD_INPUT = 'rounded-md border border-stroke bg-surface px-3 py-2.5 text-[15px] text-soft focus:border-gold focus:outline-none';
const FORM = 'flex w-full max-w-[380px] flex-col gap-[18px]';
const FORM_TITLE = 'mb-2 text-[22px]';
// Tab of the left menu (a line on its left, or under it on phones). The colours depend on the active tab.
const TAB = 'cursor-pointer border-y-0 border-r-0 border-l-[3px] px-6 py-3 text-left text-[15px] max-[600px]:border-l-0 max-[600px]:border-b-[3px] max-[600px]:px-3.5 max-[600px]:py-2.5';
const tabColors = (active) =>
  active ? 'border-gold bg-raised text-gold' : 'border-transparent bg-transparent text-silver hover:bg-raised hover:text-soft';

export default function SettingsPage({ user, onClose, onUpdate }) {
  const [tab, setTab] = useState('profile');

  return (
    <div className={`${forum.page} max-[600px]:flex-col`}>
      <button className={forum.close} onClick={onClose}>×</button>

      <aside className="flex w-[220px] shrink-0 flex-col border-r border-rim bg-surface py-8 max-[600px]:w-auto max-[600px]:flex-row max-[600px]:border-r-0 max-[600px]:border-b max-[600px]:pb-0 max-[600px]:pl-2 max-[600px]:pr-14 max-[600px]:pt-3">
        <div className="px-6 pb-4 text-[13px] uppercase tracking-[0.04em] text-faint max-[600px]:hidden">Account</div>
        <button
          className={`${TAB} ${tabColors(tab === 'profile')}`}
          onClick={() => setTab('profile')}
        >
          Profile
        </button>
        <button
          className={`${TAB} ${tabColors(tab === 'security')}`}
          onClick={() => setTab('security')}
        >
          Security
        </button>
      </aside>

      <section className="flex flex-1 justify-center overflow-y-auto px-6 py-16 max-[600px]:px-4 max-[600px]:py-6">
        {tab === 'profile' && <ProfileTab user={user} onUpdate={onUpdate} />}
        {tab === 'security' && <SecurityTab />}
      </section>
    </div>
  );
}

function ProfileTab({ user, onUpdate }) {
  const [username, setUsername] = useState(user?.username || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function handleAvatarChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    // Pictures only: the server refuses anything else. Big photos are fine,
    // they are shrunk before being sent (api/users.js).
    if (!AVATAR_TYPES.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('The picture must be a PNG, JPEG, GIF or WebP image of 10 MB or less');
      return;
    }
    setError('');
    setAvatarFile(file);
    // The preview is read as a data: URL (not a blob: one), which the page's
    // Content-Security-Policy accepts like the saved avatar.
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const updated = await updateUser({ username, avatarFile });
      onUpdate(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const initial = username.charAt(0).toUpperCase() || '?';

  return (
    <form className={FORM} onSubmit={handleSave}>
      <h2 className={FORM_TITLE}>Profile</h2>

      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gold text-[24px] font-bold text-night">
          {avatarPreview ? <img className="h-full w-full object-cover" src={avatarPreview} alt="Avatar preview" /> : initial}
        </div>
        <label className="cursor-pointer rounded-md border border-stroke px-3.5 py-2 text-[14px] text-gold hover:bg-raised">
          Change picture
          <input type="file" accept={AVATAR_TYPES.join(',')} onChange={handleAvatarChange} hidden />
        </label>
      </div>

      <label className={FIELD_LABEL}>
        Username
        <input
          className={FIELD_INPUT}
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_.\-]{3,20}"
          title="3 to 20 letters, digits, _ . or -"
        />
      </label>

      {error && <div className={forum.error}>{error}</div>}

      <button type="submit" className={`${forum.primaryBtn} self-start`} disabled={saving}>
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
}

function SecurityTab() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setSaving(true);
    try {
      await changePassword(form);
      setSuccess(true);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={FORM} onSubmit={handleSave}>
      <h2 className={FORM_TITLE}>Security</h2>

      <label className={FIELD_LABEL}>
        Current password
        <input className={FIELD_INPUT} type="password" name="currentPassword" value={form.currentPassword} onChange={handleChange} required />
      </label>
      <label className={FIELD_LABEL}>
        New password
        <input className={FIELD_INPUT} type="password" name="newPassword" value={form.newPassword} onChange={handleChange} required minLength={8} />
      </label>
      <label className={FIELD_LABEL}>
        Confirm new password
        <input className={FIELD_INPUT} type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} required minLength={8} />
      </label>

      {error && <div className={forum.error}>{error}</div>}
      {success && <div className="text-[14px] text-[#4caf50]">Password updated</div>}

      <button type="submit" className={`${forum.primaryBtn} self-start`} disabled={saving}>
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
}