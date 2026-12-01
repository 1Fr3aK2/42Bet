// Tailwind classes shared by the full-screen pages (forum, moderation, users,
// settings, analytics, legal). They live here so each page does not repeat them.
const containerBase = 'mx-auto w-full max-w-[720px] flex-1 overflow-y-auto';

export const forum = {
  // the page that covers the whole site, and its "×" button
  page: 'fixed inset-0 z-[100] flex bg-night text-soft',
  close: 'absolute right-6 top-5 cursor-pointer border-0 bg-transparent text-[28px] leading-none text-steel hover:text-soft max-[600px]:right-4 max-[600px]:top-3',
  // the centred column of content (the legal pages use a slightly different padding)
  containerBase,
  container: `${containerBase} px-16 py-12 max-[600px]:px-4 max-[600px]:pb-6 max-[600px]:pt-14`,
  header: 'mb-5 flex items-center justify-between',
  title: 'text-[26px] max-[600px]:text-[22px]',
  empty: 'py-12 text-center text-faint',
  list: 'flex flex-col gap-3',
  error: 'text-[13px] text-error',
  // search box (the pages add their own width and margin) and drop-down list
  searchBase: 'rounded-md border border-stroke bg-surface px-3.5 py-2.5 text-[15px] text-soft focus:border-gold focus:outline-none',
  select: 'cursor-pointer rounded-md border border-stroke bg-surface px-3 py-2 text-[14px] text-soft focus:border-gold focus:outline-none',
  // text-only buttons ("Report", "Delete", "Filter by date")
  linkBtn: 'cursor-pointer border-0 bg-transparent p-0 text-[13px] text-silver hover:text-soft',
  linkBtnDanger: 'cursor-pointer border-0 bg-transparent p-0 text-[13px] text-down hover:text-[#ff6b6b]',
  // solid orange button ("New post", "Save changes")
  primaryBtn: 'cursor-pointer rounded-md border-0 bg-gold px-5 py-2.5 font-semibold text-night disabled:cursor-default disabled:opacity-60',
  // buttons of the moderation and users pages
  modBtn: 'cursor-pointer rounded-md border border-stroke bg-transparent px-4 py-2 text-[14px] font-semibold text-soft enabled:hover:border-[#3a4458] enabled:hover:bg-raised disabled:cursor-default disabled:opacity-50',
  modBtnDanger: 'cursor-pointer rounded-md border border-[#c0392b] bg-[#c0392b] px-4 py-2 text-[14px] font-semibold text-white enabled:hover:border-[#a93226] enabled:hover:bg-[#a93226] disabled:cursor-not-allowed disabled:opacity-60',
};

// Small coloured label of a post or comment: "pending", "visible" or "removed"
const BADGE_COLORS = {
  pending: 'bg-[#3a2f16] text-gold',
  visible: 'bg-[#16301f] text-[#4caf50]',
  removed: 'bg-[#3a1a1a] text-down',
};
export function badge(status) {
  return `whitespace-nowrap rounded-[10px] px-2 py-0.5 text-[11px] ${BADGE_COLORS[status] ?? ''}`;
}