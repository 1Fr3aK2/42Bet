import { PAYOUT } from '../data/constants';

const QUICK_AMOUNTS = [50, 100, 250, 500];

// 50 / 100 / 250 / 500 / MAX buttons (greyed out for guests)
const QUICK_BTN =
  'cursor-pointer rounded-[3px] border border-edge bg-transparent px-2.5 py-[5px] font-term text-[10px] font-bold tracking-[0.08em] text-muted transition-all duration-150 enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40';
// UP and DOWN buttons (the green or red background is added where it is used)
const BET_BTN =
  'flex cursor-pointer items-center justify-center gap-2 rounded-md border-0 p-4 font-term text-[14px] font-bold tracking-[0.12em] text-white transition-[opacity,translate] duration-150 enabled:hover:-translate-y-px enabled:hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-30';
// Colour of the status line under the buttons
const STATUS_COLORS = { up: 'text-up', down: 'text-down' };

export default function BetSection({ betAmount, onAmountChange, balance, onBet, betStatus, loggedIn, placing, amountError }) {
  const win = Math.floor((parseFloat(betAmount) || 0) * PAYOUT);
  // Guests cannot bet, and nothing is sent while a bet is on its way or the amount is wrong.
  const canBet = loggedIn && !placing && !amountError;
  const status = loggedIn ? betStatus : { text: 'Log in or register to place bets', type: '' };

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <label className="mb-2 block text-[10px] uppercase tracking-[0.15em] text-muted" htmlFor="bet-amount">Bet amount</label>

        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_AMOUNTS.map((amt) => (
            <button key={amt} className={QUICK_BTN} disabled={!loggedIn} onClick={() => onAmountChange(amt)}>
              {amt}
            </button>
          ))}
          <button className={QUICK_BTN} disabled={!loggedIn} onClick={() => onAmountChange(Math.floor(balance))}>
            MAX
          </button>
        </div>

        <div className="flex items-center overflow-hidden rounded border border-edge bg-page">
          <span className="select-none border-r border-edge px-3 py-2.5 text-[12px] font-bold tracking-[0.08em] text-accent">T€</span>
          {/* Whole positive amounts only: a change with anything but digits
              (letters, "-", "." or "e") is ignored. */}
          <input
            id="bet-amount"
            className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 font-term text-[14px] font-bold tracking-[0.05em] text-ink outline-none disabled:cursor-not-allowed disabled:opacity-40"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            value={betAmount}
            disabled={!loggedIn}
            aria-invalid={Boolean(amountError)}
            aria-describedby={amountError ? 'bet-amount-error' : undefined}
            onChange={(e) => /^\d*$/.test(e.target.value) && onAmountChange(e.target.value)}
          />
        </div>
        {amountError && <div id="bet-amount-error" className="text-[13px] text-error">{amountError}</div>}
      </div>

      <div className="text-[11px] uppercase tracking-[0.08em] text-dim">
        Payout: <span className="font-bold text-accent">x{PAYOUT}</span>
        &nbsp;·&nbsp; Win: <span className="font-bold text-ink">T€ {win.toLocaleString()}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button className={`${BET_BTN} bg-up`} disabled={!canBet} onClick={() => onBet('up')}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <polyline points="18 15 12 9 6 15" />
          </svg>
          UP
        </button>
        <button className={`${BET_BTN} bg-down`} disabled={!canBet} onClick={() => onBet('down')}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <polyline points="6 9 12 15 18 9" />
          </svg>
          DOWN
        </button>
      </div>

      <div className={`min-h-[18px] text-center text-[11px] uppercase tracking-[0.1em] ${STATUS_COLORS[status.type] ?? 'text-muted'}`}>
        {status.text}
      </div>
    </div>
  );
}