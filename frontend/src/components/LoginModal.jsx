import { useState } from 'react';
import { loginUser } from '../api/auth';
import { modal } from './modalStyles';

export default function LoginModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { access_token } = await loginUser(form);
      onSuccess(access_token);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={modal.overlay} onClick={onClose}>
      <div className={modal.box} onClick={(e) => e.stopPropagation()}>
        <h2 className={modal.title}>Login</h2>
        <form className={modal.form} onSubmit={handleSubmit}>

          {/* The backend accepts the username or the email in this field */}
          <input className={modal.field} name="username" type="text" placeholder="Username or email" aria-label="Username or email" autoComplete="username" value={form.username} onChange={handleChange} required />
          <input className={modal.field} name="password" type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" value={form.password} onChange={handleChange} required />
          {error && <div className={modal.error}>{error}</div>}
          <button className={modal.submit} type="submit" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
        </form>
        <button className={modal.close} aria-label="Close" onClick={onClose}>×</button>
      </div>
    </div>
  );
}