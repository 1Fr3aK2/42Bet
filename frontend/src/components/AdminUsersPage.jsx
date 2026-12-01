import { useState, useEffect, useCallback } from 'react';
import { getUsers, updateUserRole, deleteUser } from '../api/users';
import { forum } from './forumStyles';

const ROLE_ORDER = { ADMIN: 0, MODERATOR: 1, USER: 2 };

// Colours of the role label of each user
const ROLE_BADGE = {
  ADMIN: 'bg-[#3a2f16] text-gold',
  MODERATOR: 'bg-[#16293a] text-[#5aa9e6]',
  USER: 'bg-[#1a1f2b] text-steel',
};

// Admin only: list every user, promote/demote moderators and delete accounts.
export default function AdminUsersPage({ token, currentUser, onClose }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null); // user whose "Delete" is waiting for a yes/no
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setUsers(await getUsers(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleRoleChange(user, role) {
    setBusyId(user.id);
    setError('');
    try {
      const updated = await updateUserRole(token, user.id, role);
      setUsers((us) => us.map((u) => (u.id === user.id ? { ...u, role: updated.role } : u)));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user) {
    setBusyId(user.id);
    setError('');
    setNotice('');
    try {
      await deleteUser(token, user.id);
      setUsers((us) => us.filter((u) => u.id !== user.id));
      setNotice(`${user.username} was deleted.`);
    } catch (err) {
      setError(
        err.status >= 500
          ? 'The user could not be deleted. Please try again.'
          : err.message
      );
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const visible = users
    .filter((u) => roleFilter === 'ALL' || u.role === roleFilter)
    .filter(
      (u) =>
        !query ||
        u.username.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query)
    )
    .sort(
      (a, b) =>
        (ROLE_ORDER[a.role] ?? 3) - (ROLE_ORDER[b.role] ?? 3) ||
        a.username.localeCompare(b.username)
    );

  return (
    <div className={forum.page}>
      <button className={forum.close} onClick={onClose}>×</button>

      <div className={forum.container}>
        <div className={forum.header}>
          <h1 className={forum.title}>Manage users</h1>
        </div>

        <div className="mb-4 flex flex-wrap gap-3">
          <input
            className={`${forum.searchBase} min-w-[200px] flex-1`}
            type="text"
            placeholder="Search by username or email..."
            aria-label="Search users by username or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={forum.select}
            value={roleFilter}
            aria-label="Filter by role"
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="ALL">All roles</option>
            <option value="ADMIN">Admins</option>
            <option value="MODERATOR">Moderators</option>
            <option value="USER">Users</option>
          </select>
        </div>

        {error && <div className={forum.error}>{error}</div>}
        {notice && <div className="my-2 rounded-md border border-[#2ecc71]/35 bg-[#2ecc71]/10 px-3 py-2.5 text-[13px] text-[#2ecc71]">{notice}</div>}

        {loading ? (
          <div className={forum.empty}>Loading...</div>
        ) : visible.length === 0 ? (
          <div className={forum.empty}>No users match these filters.</div>
        ) : (
          <>
            <div className="mb-3 text-[13px] text-faint">
              {visible.length} {visible.length === 1 ? 'user' : 'users'}
            </div>
            <div className={forum.list}>
              {visible.map((u) => (
                <div className="flex items-center gap-3.5 rounded-lg border border-rim bg-surface px-4 py-3 max-[600px]:flex-wrap" key={u.id}>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold font-bold text-night">
                    {u.avatar ? <img className="h-full w-full object-cover" src={u.avatar} alt="" /> : u.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-semibold">
                      {u.username}
                      {u.id === currentUser?.id && ' (you)'}
                    </span>
                    <span className="truncate text-[12px] text-faint">{u.email}</span>
                  </div>

                  <span className={`whitespace-nowrap rounded-[10px] px-[9px] py-[3px] text-[11px] font-bold uppercase tracking-[0.06em] ${ROLE_BADGE[u.role] ?? ''}`}>{u.role}</span>

                  {u.role === 'USER' && (
                    <button
                      className={forum.modBtn}
                      disabled={busyId === u.id}
                      onClick={() => handleRoleChange(u, 'MODERATOR')}
                    >
                      Make moderator
                    </button>
                  )}
                  {u.role === 'MODERATOR' && (
                    <button
                      className={forum.modBtn}
                      disabled={busyId === u.id}
                      onClick={() => handleRoleChange(u, 'USER')}
                    >
                      Remove moderator
                    </button>
                  )}

                  {/* Admins and your own account cannot be deleted from here */}
                  {u.role !== 'ADMIN' && u.id !== currentUser?.id && (
                    confirmId === u.id ? (
                      <span className="flex flex-wrap items-center gap-2 text-[13px]">
                        <span>Delete {u.username} and all their posts and comments?</span>
                        <button
                          className={forum.modBtnDanger}
                          disabled={busyId === u.id}
                          onClick={() => handleDelete(u)}
                        >
                          Yes, delete
                        </button>
                        <button
                          className={forum.modBtn}
                          disabled={busyId === u.id}
                          onClick={() => setConfirmId(null)}
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        className={forum.modBtnDanger}
                        disabled={busyId === u.id}
                        onClick={() => setConfirmId(u.id)}
                      >
                        Delete
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}