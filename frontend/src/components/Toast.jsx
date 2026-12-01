// Colours of each kind of message (type is "win", "loss" or "info")
const COLORS = {
  win: 'border-up bg-[#1a3d24] text-up',
  loss: 'border-down bg-[#3d1a1a] text-down',
  info: 'border-dim bg-hover text-[#c0c6d4]',
};

// Message that slides up from the bottom-right corner (the whole width on phones).
// `show` switches between visible and hidden; the transition animates the change.
export default function Toast({ msg, type, show }) {
  return (
    <div
      className={`pointer-events-none fixed bottom-7 right-7 z-[999] rounded-md border px-5 py-3.5 text-[12px] font-bold uppercase tracking-[0.1em] transition-[opacity,translate] duration-300 max-[600px]:bottom-4 max-[600px]:left-4 max-[600px]:right-4 max-[600px]:text-center ${
        show ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
      } ${COLORS[type] ?? ''}`}
    >
      {msg}
    </div>
  );
}
