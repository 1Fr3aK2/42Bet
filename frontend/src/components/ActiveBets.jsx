import { fmt, formatTime } from '../utils/format';
import { PAYOUT } from '../data/constants';
import { secondsLeft } from '../hooks/useBets';
import { panel } from './panelStyles';

// One "label ........ value" line of a bet card
function Row({ label, value, color = 'text-ink' }) {
  return (
    <div className="flex items-center justify-between border-b border-hover py-2 last:border-b-0">
      <span className="text-[10px] uppercase tracking-[0.12em] text-dim">{label}</span>
      <span className={`text-[13px] font-bold tracking-[0.05em] ${color}`}>{value}</span>
    </div>
  );
}

export default function ActiveBets({ bets, now }) {
  const visible = bets.filter((b) => b.status === 'active' || b.status === 'queued');
  if (visible.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      {visible.map((bet) => (
        <div className={panel.card} key={bet.id}>
          <div className={`${panel.title} mb-3.5`}>{bet.status === 'queued' ? 'Queued Bet' : 'Active Bet'}</div>

          <Row label="Coin" value={bet.coin} />
          <Row label="Direction" value={bet.direction.toUpperCase()} color={bet.direction === 'up' ? 'text-up' : 'text-down'} />
          <Row label="Entry price" value={bet.entryPrice ? fmt(bet.entryPrice) : '--'} />
          <Row label="Ends in" value={formatTime(secondsLeft(bet, now))} />
          <Row label="Amount" value={`T€ ${bet.amount.toLocaleString()}`} />
          <Row label="Potential win" value={`T€ ${Math.floor(bet.amount * PAYOUT).toLocaleString()}`} color="text-up" />
        </div>
      ))}
    </div>
  );
}