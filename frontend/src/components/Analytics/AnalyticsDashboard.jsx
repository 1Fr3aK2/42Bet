import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Pie, PieChart,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { getAnalytics } from '../../api/analytics';
import { betsToCsv, download, fmt, price, reportLines, signed, textToPdf } from './exporters';
import { forum } from '../forumStyles';

// Analytics dashboard of the logged-in user's bets, opened at #/analytics by
// the Analytics button of the navbar. It is rendered next to <App /> in
// main.jsx, reads the login token from localStorage (like src/api/users.js)
// and reloads by itself when the server says one of the user's bets changed.

const HASH = '#/analytics';
const GREEN = '#2ea84b';
const RED = '#e05252';
const ORANGE = '#e8a020';
const MUTED = '#8892aa';
const GRID = '#1e2330';
const TOOLTIP_STYLE = { background: '#13151e', border: '1px solid #1e2330', fontSize: 12 };
const OUTCOMES = [
  { key: 'won', label: 'Won', color: GREEN },
  { key: 'lost', label: 'Lost', color: RED },
  { key: 'refunded', label: 'Refunded', color: MUTED },
];
const GROUP_COLORS = { BTC: ORANGE, ETH: '#7b8cde', Up: GREEN, Down: RED };
const RANGES = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: 'All time', days: null },
];
const NO_FILTERS = { from: '', to: '', coin: '', direction: '' };

const tone = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : '');

// Tailwind classes used in more than one place of the dashboard
const TONE = { up: 'text-up', down: 'text-down' }; // colour of a profit or loss
const toneClass = (n) => TONE[tone(n)] ?? '';
const BUTTON = 'cursor-pointer rounded-md border bg-panel px-3 py-1.5 text-[13px] [font-family:inherit] enabled:hover:border-accent enabled:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40';
const button = (active) => `${BUTTON} ${active ? 'border-accent text-accent' : 'border-stroke text-mist'}`;
const FIELD = 'rounded-md border border-stroke bg-surface px-2 py-1.5 text-[13px] text-soft [font-family:inherit]';
const FIELD_LABEL = 'flex flex-col gap-1 text-[12px] text-muted';
const CARD = 'm-0 min-w-0 rounded-lg border border-line bg-panel p-4';
const CARD_TITLE = 'mb-3 block text-[11px] font-normal uppercase tracking-[0.08em] text-muted';
const MESSAGE = 'py-6 text-[13px] text-muted';
const MESSAGE_ERROR = 'py-6 text-[13px] text-error';
const TABLE = 'w-full border-collapse text-[13px] text-mist';
const CELL = 'whitespace-nowrap border-b border-line px-2 py-1.5';
const TH = `${CELL} text-[11px] font-normal uppercase tracking-[0.06em] text-muted`;
const TH_LEFT = `${TH} text-left`; // a <th className={TH_LEFT}> is centred by default
const TH_RIGHT = `${TH} text-right`;
const CELL_RIGHT = `${CELL} text-right`; // numbers
const percent = (rate) => (rate === null ? '—' : `${rate}%`);
const shortDay = (day) => new Date(`${day}T00:00`).toLocaleDateString([], { day: '2-digit', month: 'short' });
const dateTime = (time) =>
  new Date(time).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

// "YYYY-MM-DD" of a date in local time, the format of <input type="date">.
function dayString(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function rangeDates(days) {
  const today = new Date();
  return { from: dayString(new Date(today.getTime() - (days - 1) * 86400000)), to: dayString(today) };
}

// The filters as the API expects them: whole local days as ISO dates.
function toQuery(filters) {
  return {
    from: filters.from && new Date(`${filters.from}T00:00:00`).toISOString(),
    to: filters.to && new Date(`${filters.to}T23:59:59.999`).toISOString(),
    coin: filters.coin,
    direction: filters.direction,
    tzOffset: new Date().getTimezoneOffset(),
  };
}

export default function AnalyticsDashboard() {
  const [open, setOpen] = useState(window.location.hash === HASH);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const token = open ? localStorage.getItem('token') : null;
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to);

  useEffect(() => {
    const onHashChange = () => setOpen(window.location.hash === HASH);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const close = useCallback(() => {
    // Remove the hash without reloading the page or adding a history entry.
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setOpen(false);
  }, []);

  // Focus the title, so screen readers start there, and close with Escape.
  useEffect(() => {
    if (!open) return undefined;
    document.getElementById('analytics-title')?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  const load = useCallback(async () => {
    if (!token || invalidRange) return;
    try {
      setData(await getAnalytics(toQuery(filters), token));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [token, filters, invalidRange]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  // Real time: the server sends "bets:changed" on the /bets namespace when one
  // of the user's bets is placed or settled, and the dashboard reloads.
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    if (!open || !token) return undefined;
    const socket = io('/bets', { auth: { token } });
    socket.on('connect', () => setLive(true));
    socket.on('disconnect', () => setLive(false));
    socket.on('bets:changed', () => loadRef.current());
    return () => {
      socket.disconnect();
      setLive(false);
    };
  }, [open, token]);

  if (!open) return null;

  const setFilter = (name) => (e) => setFilters((f) => ({ ...f, [name]: e.target.value }));
  const activeRange = RANGES.find(({ days }) => {
    const dates = days === null ? { from: '', to: '' } : rangeDates(days);
    return filters.from === dates.from && filters.to === dates.to;
  });
  const fileDate = dayString(new Date());

  function exportPdf() {
    let username;
    try {
      username = JSON.parse(localStorage.getItem('currentUser'))?.username;
    } catch {
      username = undefined;
    }
    download(textToPdf(reportLines({ data, filters, username })), `42Bet-analytics-${fileDate}.pdf`);
  }

  let body;
  if (!token) body = <p className={MESSAGE}>Log in to see the analytics of your bets.</p>;
  else if (invalidRange) {
    body = <p className={MESSAGE_ERROR} role="alert">The start date must be on or before the end date.</p>;
  } else if (!data) {
    body = error
      ? <p className={MESSAGE_ERROR} role="alert">{error}</p>
      : <p className={MESSAGE}>Loading…</p>;
  } else {
    // A failed reload keeps the last data on screen, with the error above it.
    body = (
      <>
        {error && <p className="mt-2.5 text-[13px] text-error" role="alert">{error}</p>}
        <Dashboard data={data} />
      </>
    );
  }

  return (
    <div className={forum.page} role="dialog" aria-modal="true" aria-labelledby="analytics-title">
      <button className={forum.close} onClick={close} aria-label="Close">×</button>
      <div className="mx-auto w-full max-w-[1180px] flex-1 overflow-y-auto px-12 py-10 [color-scheme:dark] max-[700px]:px-4 max-[700px]:pb-8 max-[700px]:pt-14">
        <header className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="text-[26px] focus:outline-none" id="analytics-title" tabIndex={-1}>Analytics</h1>
          {token && <span className={`rounded-full border px-2.5 py-0.5 text-[12px] before:mr-1.5 before:content-['●'] ${live ? 'border-up/40 text-up' : 'border-stroke text-muted'}`}>{live ? 'Live' : 'Offline'}</span>}
          <div className="ml-auto flex gap-2 max-[700px]:ml-0" role="group" aria-label="Export">
            <button className={button(false)} disabled={!data || !token}
              onClick={() => download(betsToCsv(data.bets), `42Bet-bets-${fileDate}.csv`, 'text/csv')}>
              Export CSV
            </button>
            <button className={button(false)} disabled={!data || !token}
              onClick={() => download(JSON.stringify({ filters, ...data }, null, 2), `42Bet-analytics-${fileDate}.json`, 'application/json')}>
              Export JSON
            </button>
            <button className={button(false)} disabled={!data || !token} onClick={exportPdf}>Export PDF</button>
          </div>
        </header>

        {token && (
          <div className="mb-5 flex flex-wrap items-end gap-x-3.5 gap-y-2.5" role="group" aria-label="Filters">
            {RANGES.map(({ label, days }) => (
              <button key={label} className={button(activeRange?.days === days)}
                aria-pressed={activeRange?.days === days}
                onClick={() => setFilters((f) => ({ ...f, ...(days === null ? { from: '', to: '' } : rangeDates(days)) }))}>
                {label}
              </button>
            ))}
            <label className={FIELD_LABEL}>
              From
              <input className={FIELD} type="date" value={filters.from} max={filters.to || undefined} onChange={setFilter('from')} />
            </label>
            <label className={FIELD_LABEL}>
              To
              <input className={FIELD} type="date" value={filters.to} min={filters.from || undefined} onChange={setFilter('to')} />
            </label>
            <label className={FIELD_LABEL}>
              Coin
              <select className={FIELD} value={filters.coin} onChange={setFilter('coin')}>
                <option value="">All</option>
                <option value="BTC">BTC</option>
                <option value="ETH">ETH</option>
              </select>
            </label>
            <label className={FIELD_LABEL}>
              Direction
              <select className={FIELD} value={filters.direction} onChange={setFilter('direction')}>
                <option value="">All</option>
                <option value="up">Up</option>
                <option value="down">Down</option>
              </select>
            </label>
          </div>
        )}

        {body}
      </div>
    </div>
  );
}

function Kpi({ label, value, detail, valueTone = '' }) {
  return (
    <div className="rounded-lg border border-line bg-panel px-4 py-3.5">
      <div className="text-[11px] uppercase tracking-[0.08em] text-muted">{label}</div>
      <div className={`mt-1.5 text-[22px] font-bold ${TONE[valueTone] ?? 'text-soft'}`}>{value}</div>
      {detail && <div className="mt-1 text-[12px] text-muted">{detail}</div>}
    </div>
  );
}

function Dashboard({ data }) {
  const { summary } = data;
  const outcomes = OUTCOMES.map((o) => ({ ...o, value: summary[o.key] })).filter((o) => o.value > 0);
  const groups = [
    ...data.byCoin,
    ...data.byDirection.map((g) => ({ ...g, name: g.name === 'up' ? 'Up' : 'Down' })),
  ].map((g) => ({ ...g, rate: g.winRate ?? 0, label: percent(g.winRate) }));
  // Cumulative profit after each settled bet, from 0: bets settled seconds
  // apart stay readable, which a time axis would squeeze into one spike.
  const profitLine = data.profitOverTime.length
    ? [{ n: 0, time: null, profit: 0 }, ...data.profitOverTime.map((p, i) => ({ n: i + 1, ...p }))]
    : [];

  return (
    <>
      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        <Kpi label="Balance" value={`${fmt(summary.balance)} T€`} />
        <Kpi label="Profit" value={`${signed(summary.profit)} T€`} valueTone={tone(summary.profit)}
          detail={`${fmt(summary.paidOut)} T€ paid out`} />
        <Kpi label="Win rate" value={percent(summary.winRate)}
          detail={`${summary.won} won · ${summary.lost} lost · ${summary.refunded} refunded`} />
        <Kpi label="Bets" value={fmt(summary.bets)} detail={`${summary.active} still running`} />
        <Kpi label="Wagered" value={`${fmt(summary.wagered)} T€`} />
        <Kpi label="Best bet" value={summary.bestBet === null ? '—' : `${signed(summary.bestBet)} T€`}
          valueTone={tone(summary.bestBet)}
          detail={summary.worstBet === null ? undefined : `worst: ${signed(summary.worstBet)} T€`} />
      </div>

      {summary.bets === 0 ? (
        <p className={MESSAGE}>No bets in this period. Place a bet and it will show up here.</p>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-4 max-[700px]:grid-cols-1">
            <figure className={`${CARD} col-span-full`}>
              <figcaption className={CARD_TITLE}>Cumulative profit after each settled bet (T€)</figcaption>
              {profitLine.length ? (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={profitLine} margin={{ top: 8, right: 16 }}>
                    <CartesianGrid stroke={GRID} vertical={false} />
                    <XAxis dataKey="n" type="number" domain={[0, 'dataMax']} allowDecimals={false}
                      tickFormatter={(n) => (n === 0 ? 'start' : `#${n}`)} stroke={MUTED} fontSize={11} />
                    <YAxis stroke={MUTED} fontSize={11} width={60} tickFormatter={fmt} />
                    <ReferenceLine y={0} stroke={MUTED} strokeDasharray="4 4" />
                    <Tooltip contentStyle={TOOLTIP_STYLE}
                      labelFormatter={(n, items) => (n === 0 ? 'Start' : `Bet #${n} · ${dateTime(items?.[0]?.payload.time)}`)}
                      formatter={(v) => [`${signed(v)} T€`, 'Profit']} />
                    <Line type="linear" dataKey="profit" stroke={ORANGE} strokeWidth={2}
                      dot={profitLine.length <= 60 ? { r: 3, fill: ORANGE } : false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className={MESSAGE}>Your bets are still running.</p>
              )}
            </figure>

            <figure className={CARD}>
              <figcaption className={CARD_TITLE}>Profit by day (€)</figcaption>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.profitByDay}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="day" tickFormatter={shortDay} stroke={MUTED} fontSize={11} />
                  <YAxis stroke={MUTED} fontSize={11} width={60} tickFormatter={fmt} />
                  {/* extendDomain keeps 0 on the axis, so every bar starts at zero. */}
                  <ReferenceLine y={0} stroke={MUTED} ifOverflow="extendDomain" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={shortDay} cursor={{ fill: '#1a1d26' }}
                    formatter={(v) => [`${signed(v)} T€`, 'Profit']} />
                  <Bar dataKey="profit" isAnimationActive={false}>
                    {data.profitByDay.map((d) => <Cell key={d.day} fill={d.profit < 0 ? RED : GREEN} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <details className="mt-2 text-[12px] text-muted">
                <summary className="cursor-pointer">Data table</summary>
                <table className={TABLE}>
                  <thead><tr><th className={TH_LEFT}>Day</th><th className={TH_RIGHT}>Bets</th><th className={TH_RIGHT}>Profit</th></tr></thead>
                  <tbody>
                    {data.profitByDay.map((d) => (
                      <tr key={d.day}><td className={CELL}>{d.day}</td><td className={CELL_RIGHT}>{d.bets}</td>
                        <td className={`${CELL_RIGHT} ${toneClass(d.profit)}`}>{signed(d.profit)} T€</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </figure>

            <figure className={CARD}>
              <figcaption className={CARD_TITLE}>Results</figcaption>
              {outcomes.length ? (
                <div className="flex items-center gap-3 max-[700px]:flex-col">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={outcomes} dataKey="value" nameKey="label" innerRadius={55} outerRadius={85}
                        paddingAngle={2} stroke="none" isAnimationActive={false}>
                        {outcomes.map((o) => <Cell key={o.key} fill={o.color} />)}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="min-w-[120px] list-none text-[13px] text-mist">
                    {OUTCOMES.map((o) => (
                      <li className="my-1.5" key={o.key}><span className="mr-2 inline-block h-2.5 w-2.5 rounded-[2px]" style={{ background: o.color }} />{o.label}: {summary[o.key]}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className={MESSAGE}>Your bets are still running.</p>
              )}
            </figure>

            <figure className={CARD}>
              <figcaption className={CARD_TITLE}>Win rate by coin and direction</figcaption>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={groups} margin={{ top: 18 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="name" stroke={MUTED} fontSize={11} />
                  <YAxis domain={[0, 100]} stroke={MUTED} fontSize={11} width={45} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#1a1d26' }}
                    formatter={(v, name, { payload }) => [`${percent(payload.winRate)} of ${payload.bets} bets`, 'Win rate']} />
                  <Bar dataKey="rate" minPointSize={2} isAnimationActive={false}>
                    {groups.map((g) => <Cell key={g.name} fill={GROUP_COLORS[g.name] ?? ORANGE} />)}
                    <LabelList dataKey="label" position="top" fill="#c9cfdb" fontSize={11} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <details className="mt-2 text-[12px] text-muted">
                <summary className="cursor-pointer">Data table</summary>
                <table className={TABLE}>
                  <thead>
                    <tr><th className={TH_LEFT}></th><th className={TH_RIGHT}>Bets</th><th className={TH_RIGHT}>Won</th><th className={TH_RIGHT}>Lost</th>
                      <th className={TH_RIGHT}>Win rate</th><th className={TH_RIGHT}>Profit</th></tr>
                  </thead>
                  <tbody>
                    {groups.map((g) => (
                      <tr key={g.name}><td className={CELL}>{g.name}</td><td className={CELL_RIGHT}>{g.bets}</td><td className={CELL_RIGHT}>{g.won}</td>
                        <td className={CELL_RIGHT}>{g.lost}</td><td className={CELL_RIGHT}>{percent(g.winRate)}</td>
                        <td className={`${CELL_RIGHT} ${toneClass(g.profit)}`}>{signed(g.profit)} T€</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </figure>
          </div>

          <LatestBets bets={data.bets} total={summary.bets} />
        </>
      )}
    </>
  );
}

function LatestBets({ bets, total }) {
  const shown = bets.slice(0, 10);
  return (
    <section className={CARD} aria-labelledby="analytics-latest">
      <h2 id="analytics-latest" className={CARD_TITLE}>Latest bets</h2>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <thead>
            <tr><th className={TH_LEFT}>Placed</th><th className={TH_LEFT}>Coin</th><th className={TH_LEFT}>Direction</th><th className={TH_RIGHT}>Stake</th>
              <th className={TH_RIGHT}>Entry → exit (EUR)</th><th className={TH_LEFT}>Result</th><th className={TH_RIGHT}>Profit</th></tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <td className={CELL}>{dateTime(b.createdAt)}</td>
                <td className={CELL}>{b.coin}</td>
                <td className={`${CELL} ${b.direction === 'up' ? 'text-up' : 'text-down'}`}>{b.direction}</td>
                <td className={CELL_RIGHT}>{fmt(b.amount)} T€</td>
                <td className={CELL_RIGHT}>{price(b.entryPrice)} → {price(b.exitPrice)}</td>
                <td className={CELL}>{b.status}</td>
                <td className={`${CELL_RIGHT} ${b.status === 'active' ? '' : toneClass(b.payout - b.amount)}`}>
                  {b.status === 'active' ? '—' : `${signed(b.payout - b.amount)} T€`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2.5 text-[13px] text-muted">
        The {shown.length} newest of {fmt(total)} bets in this period. The exports include up to 500.
      </p>
    </section>
  );
}