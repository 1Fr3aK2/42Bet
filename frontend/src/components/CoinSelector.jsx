import { COINS } from '../data/constants';
import { toggleBtn } from './panelStyles';

export default function CoinSelector({ selectedCoin, onSelect }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COINS.map((coin) => (
        <button
          key={coin}
          className={`${toggleBtn(coin === selectedCoin)} rounded px-3.5 py-1.5 text-[11px] tracking-[0.1em]`}
          onClick={() => onSelect(coin)}
        >
          {coin}
        </button>
      ))}
    </div>
  );
}