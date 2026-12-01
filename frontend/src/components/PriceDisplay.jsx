import { fmt } from '../utils/format';
import { panel } from './panelStyles';

// One box of the row under the price: small label above, value below
function Stat({ label, value, color = 'text-ink' }) {
  return (
    <div className="flex flex-1 flex-col gap-1 border-r border-line px-3.5 py-2.5 last:border-r-0 max-[600px]:min-w-0 max-[600px]:px-2.5 max-[600px]:py-2">
      <span className="text-[9px] uppercase tracking-[0.15em] text-dim">{label}</span>
      <span className={`text-[13px] font-bold tracking-[0.04em] max-[600px]:text-[12px] max-[600px]:[overflow-wrap:anywhere] ${color}`}>
        {value}
      </span>
    </div>
  );
}

export default function PriceDisplay({ coin, price, basePrice, stats }) {
  const changePct = ((price - basePrice) / basePrice) * 100;
  const sign = changePct >= 0 ? '+' : '';
  const isUp = changePct >= 0;

  return (
    <>
      <div className={panel.priceRow}>
        <span className={panel.priceCoin}>{coin}</span>
        <span className="text-[32px] font-bold tracking-[0.04em] text-ink max-[600px]:text-[26px]">{fmt(price)}</span>
        <span className={`${panel.priceChange} ${isUp ? 'text-up' : 'text-down'}`}>
          {sign}{changePct.toFixed(2)}%
        </span>
      </div>

      <div className="flex overflow-hidden rounded-md border border-line">
        <Stat label="24H High" value={fmt(stats.high)} color="text-up" />
        <Stat label="24H Low" value={fmt(stats.low)} color="text-down" />
        <Stat label="Volume" value={stats.volume} />
      </div>
    </>
  );
}