import { formatTime } from '../utils/format';

// Countdown to the player's next result. There are no rounds: every bet lasts
// `duration` seconds from the moment it is placed, and the server settles it
// at the end. `secondsLeft` is null when the player has no bet running.
export default function Timer({ secondsLeft, duration }) {
  const running = secondsLeft !== null;
  const progress = running ? (secondsLeft / duration) * 100 : 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] uppercase tracking-[0.15em] text-muted">{running ? 'Next result in' : 'Each bet lasts'}</span>
        <span className="text-[22px] font-bold tracking-[0.08em] text-ink">{formatTime(running ? secondsLeft : duration)}</span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-[2px] bg-hover">
        {/* The width changes every second, so it is the one style that stays inline */}
        <div
          className="h-full w-full rounded-[2px] bg-accent transition-[width] duration-1000 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}