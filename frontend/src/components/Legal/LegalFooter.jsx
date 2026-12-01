import { useEffect, useState } from 'react';
import PrivacyPolicy from './PrivacyPolicy';
import TermsOfService from './TermsOfService';
import { forum } from '../forumStyles';

// The text of the legal pages is plain <h1>, <h2>, <p>, <ul>... so it is styled
// from here, with Tailwind's [&_tag] classes, instead of one class per element.
const LEGAL_TEXT =
  `${forum.containerBase} px-16 py-12 leading-[1.6] text-mist [color-scheme:dark] max-[600px]:px-5 max-[600px]:pb-8 max-[600px]:pt-14 ` +
  '[&_h1]:mb-1 [&_h1]:text-[26px] [&_h1]:text-soft [&_h1:focus]:outline-none ' +
  '[&_h2]:mb-2 [&_h2]:mt-7 [&_h2]:text-[18px] [&_h2]:text-soft ' +
  '[&_p]:mb-3 [&_ul]:mb-3 [&_ul]:pl-[22px] [&_li]:mb-1.5 [&_a]:text-soft';

// Footer with the links to the legal pages. The open page follows the URL
// hash (#/privacy, #/terms): each page has its own link, the browser's back
// button closes it, and no server route is needed. It is rendered next to
// <App /> in main.jsx, so the rest of the app does not change.
const PAGES = {
  '#/privacy': PrivacyPolicy,
  '#/terms': TermsOfService,
};

export default function LegalFooter() {
  const [hash, setHash] = useState(window.location.hash);
  const Page = PAGES[hash];

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function close() {
    // Remove the hash without reloading the page or adding a history entry.
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setHash('');
  }

  useEffect(() => {
    if (!Page) return undefined;
    // Move the focus to the page title, so screen readers start reading there.
    document.getElementById('legal-title')?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [Page]);

  return (
    <>
      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line bg-page px-8 py-4 text-[13px] text-steel max-[600px]:p-4">
        <span>© 2026 42Bet · a 42 Lisboa student project</span>
        <nav className="flex gap-5" aria-label="Legal">
          <a className="text-mist underline-offset-[3px] hover:text-white focus-visible:text-white" href="#/privacy">Privacy Policy</a>
          <a className="text-mist underline-offset-[3px] hover:text-white focus-visible:text-white" href="#/terms">Terms of Service</a>
        </nav>
      </footer>

      {Page && (
        <div className={forum.page} role="dialog" aria-modal="true" aria-labelledby="legal-title">
          <button className={forum.close} onClick={close} aria-label="Close">×</button>
          <div className={LEGAL_TEXT}>
            <Page />
          </div>
        </div>
      )}
    </>
  );
}