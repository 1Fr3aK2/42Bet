import { panel } from './panelStyles';

export default function HistoryList({ history }) {
  return (
    <div className={`${panel.card} flex-1`}>
      <div className={`${panel.title} mb-3.5`}>Recent Results</div>
      <div className="flex flex-col gap-2">
        {history.length === 0 && (
          <div className="py-5 text-center text-[11px] uppercase tracking-[0.1em] text-edge">No bets yet — place your first bet</div>
        )}

        {history.map((h) => {
          // Settled bets from the server: won, lost or refunded (same price,
          // or settled too late), with the payout the server credited.
          const diff = h.exitPrice ? ((h.exitPrice - h.entryPrice) / h.entryPrice) * 100 : 0;
          const sign = diff >= 0 ? '+' : '';
          const payout = h.status === 'won' ? `+T€ ${h.payout}` : h.status === 'lost' ? `-T€ ${h.amount}` : 'Refunded';
          const result = h.status === 'won' ? 'text-up' : h.status === 'lost' ? 'text-down' : 'text-muted';
          return (
            <div className="flex items-center justify-between rounded-[5px] border border-line bg-page px-3 py-2.5" key={h.id}>
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-bold tracking-[0.08em] text-ink">{h.coin}</span>
                <span className={`rounded-[3px] px-[7px] py-0.5 text-[10px] font-bold tracking-[0.1em] ${h.direction === 'up' ? 'bg-up/15 text-up' : 'bg-down/15 text-down'}`}>
                  {h.direction.toUpperCase()}
                </span>
                <span className="text-[10px] tracking-[0.06em] text-dim">{sign}{diff.toFixed(3)}%</span>
              </div>
              <span className={`text-[12px] font-bold tracking-[0.06em] ${result}`}>{payout}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}