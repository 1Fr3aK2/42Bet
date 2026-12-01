// Tailwind classes shared by the betting page (price, coin buttons, chart,
// active bets, history). They live here so each component does not repeat them.
export const panel = {
  // box used by the chart, each active bet and the history
  card: 'rounded-lg border border-line bg-panel p-5',
  // small grey heading of those boxes (add mb-3.5 where it needs space below)
  title: 'text-[10px] uppercase tracking-[0.2em] text-dim',
  // "BTC  €67,423.51  +0.12%" line (the colour of the change is added where it is used)
  priceRow: 'flex items-baseline gap-3 max-[600px]:flex-wrap max-[600px]:gap-y-1',
  priceCoin: 'text-[13px] font-bold tracking-[0.1em] text-muted',
  priceChange: 'text-[13px] font-bold tracking-[0.08em]',
};

// Outlined button that turns solid orange when it is the selected one
// (coin buttons, Chart/Activity tabs, candle sizes). The size is added by each use.
export function toggleBtn(active) {
  return `cursor-pointer border font-term font-bold transition-all duration-150 ${
    active
      ? 'border-accent bg-accent text-page'
      : 'border-edge bg-transparent text-muted hover:border-accent hover:text-accent'
  }`;
}