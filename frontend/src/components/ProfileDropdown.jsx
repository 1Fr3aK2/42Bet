import { useState, useRef, useEffect } from 'react';

// Tailwind classes of every button of the menu (the colour is added where it is used)
const MENU_ITEM =
  'cursor-pointer rounded border-0 bg-transparent px-2.5 py-2 text-left font-term text-[12px] hover:bg-hover';

export default function ProfileDropdown({ user, onLogout, onSettingsClick, onModerationClick, onAdminClick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initial = user.username.charAt(0).toUpperCase();
  const isAdmin = user.role === 'ADMIN';
  const isStaff = isAdmin || user.role === 'MODERATOR';

  return (
    <div className="relative" ref={ref}>
      <button className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full border-0 bg-accent text-[14px] font-bold text-page" onClick={() => setOpen((o) => !o)}>
        {user.avatar ? <img className="h-full w-full rounded-full object-cover" src={user.avatar} alt="Avatar" /> : initial}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-[100] flex w-40 flex-col gap-0.5 rounded-md border border-line bg-panel p-1.5">
          <div className="mb-1 border-b border-line px-2.5 py-2 text-[11px] font-bold text-muted">
            {user.username}
            {isStaff && <span className="mt-0.5 block text-[10px] uppercase tracking-[0.08em] text-gold">{user.role}</span>}
          </div>
          <button
            className={`${MENU_ITEM} text-ink`}
            onClick={() => {
              setOpen(false);
              onSettingsClick();
            }}
          >
            Settings
          </button>
          {isStaff && (
            <button
              className={`${MENU_ITEM} text-ink`}
              onClick={() => {
                setOpen(false);
                onModerationClick();
              }}
            >
              Moderation
            </button>
          )}
          {isAdmin && (
            <button
              className={`${MENU_ITEM} text-ink`}
              onClick={() => {
                setOpen(false);
                onAdminClick();
              }}
            >
              Manage users
            </button>
          )}
          <button
            className={`${MENU_ITEM} text-down`}
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
