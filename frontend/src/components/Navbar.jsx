import ProfileDropdown from './ProfileDropdown';

// Tailwind classes that are used by more than one element of the bar
const ICON_BTN =
  'flex cursor-pointer items-center justify-center rounded border-0 bg-transparent p-1.5 text-muted transition-colors duration-150 hover:bg-hover hover:text-accent';
const DIVIDER = 'mx-1 h-6 w-px bg-edge max-[600px]:hidden';
const NAV_BTN =
  'cursor-pointer rounded border-[1.5px] px-[18px] py-2 font-term text-[11px] font-bold uppercase tracking-[0.12em] transition-colors duration-150 max-[600px]:px-3';
// "Login": outlined button. "Register": filled button.
const NAV_BTN_GHOST = `${NAV_BTN} border-edge bg-transparent text-muted hover:border-accent hover:text-accent`;
const NAV_BTN_SOLID = `${NAV_BTN} border-accent bg-accent text-page hover:border-accent-hover hover:bg-accent-hover`;

export default function Navbar({ balance, onRegisterClick, onLoginClick, onSettingsClick, onForumClick, onModerationClick, onAdminClick, onDepositClick, currentUser, onLogout }) {
  return (
    <nav className="relative flex h-16 items-center justify-between border-b border-line bg-page px-8 max-[600px]:h-auto max-[600px]:flex-wrap max-[600px]:gap-2 max-[600px]:px-4 max-[600px]:py-2.5">
      <div className="logo">
        <span className="select-none text-[20px] font-bold uppercase tracking-[0.12em] text-ink max-[600px]:text-[17px]">42Bet</span>
      </div>

      <div className="flex items-center gap-2.5 max-[600px]:w-full max-[600px]:justify-between max-[600px]:gap-1.5">
        <div className="flex items-center gap-1">
          <button className={ICON_BTN} title="Search the forum" aria-label="Search the forum" onClick={onForumClick}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
          <button className={ICON_BTN} title="Forum" onClick={onForumClick}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
          </button>
          <button className={ICON_BTN} title="Analytics" aria-label="Analytics" onClick={() => { window.location.hash = '#/analytics'; }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <line x1="6" y1="20" x2="6" y2="14" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="18" y1="20" x2="18" y2="10" />
            </svg>
          </button>
          <button className={ICON_BTN} title="Settings" onClick={onSettingsClick}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </div>

        <div className={DIVIDER} />

        {/* The balance comes from the server: null for guests and while it loads */}
        {balance !== null && (
          <>
            <div className="flex flex-col items-end gap-px px-1.5">
              <span className="text-[9px] uppercase tracking-[0.15em] text-dim">Balance</span>
              <span className="text-[13px] font-bold tracking-[0.06em] text-accent">
                {balance.toLocaleString('en-US', { minimumFractionDigits: 0 })} T€
              </span>
            </div>

            <button className={ICON_BTN} title="Add or withdraw funds" aria-label="Add or withdraw funds" onClick={onDepositClick}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>

            <div className={DIVIDER} />
          </>
        )}

        {currentUser ? (
          <ProfileDropdown
            user={currentUser}
            onLogout={onLogout}
            onSettingsClick={onSettingsClick}
            onModerationClick={onModerationClick}
            onAdminClick={onAdminClick}
          />
        ) : (
          <>
            <button className={NAV_BTN_GHOST} onClick={onLoginClick}>Login</button>
            <button className={NAV_BTN_SOLID} onClick={onRegisterClick}>Register</button>
          </>
        )}
      </div>
    </nav>
  );
}