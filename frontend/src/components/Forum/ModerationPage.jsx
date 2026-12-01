import { useState, useEffect, useCallback } from 'react';
import {
  getReports,
  resolveReport,
  getPendingContent,
  reviewContent,
  getModerationLogs,
} from '../../api/forum';
import { forum, badge } from '../forumStyles';

// Tailwind classes of the cards of this page
const CARD = 'flex flex-col gap-3.5 rounded-lg border border-rim bg-surface px-[18px] py-4 max-[600px]:p-3.5';
const CARD_HEAD = 'flex items-center justify-between gap-2 text-[12px] text-faint';
const CARD_TYPE = 'font-bold uppercase tracking-[0.08em] text-gold';
const TARGET = 'rounded-md border border-rim bg-night px-3.5 py-3';
const TARGET_MISSING = `${TARGET} text-[14px] italic text-faint`;
const TARGET_TEXT = 'whitespace-pre-wrap break-words text-[14px] leading-normal text-fog';
const TARGET_META = 'mt-2 flex items-center gap-2 text-[12px] text-faint';
const LABEL = 'mb-1 text-[11px] uppercase tracking-[0.08em] text-faint';
const REASON = 'whitespace-pre-wrap break-words text-[14px] text-soft';
const NOTE_INPUT = 'w-full resize-y rounded-md border border-stroke bg-night px-3 py-2 text-[14px] text-soft [font-family:inherit] focus:border-gold focus:outline-none';
const ACTIONS = 'flex flex-wrap gap-2.5';
const TAB = 'cursor-pointer rounded-md border px-4 py-2 text-[14px]';
const tabColors = (active) =>
  active
    ? 'border-gold bg-gold font-semibold text-night'
    : 'border-stroke bg-transparent text-silver hover:border-[#3a4458] hover:text-soft';

const TABS = [
  { value: 'pending', label: 'Reports' },
  { value: 'flagged', label: 'Auto-flagged' },
  { value: 'logs', label: 'Moderation Logs' },
];

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '';
}

// Label and badge colour (the post badges are reused) of each log entry.
const LOG_ACTIONS = {
  reported: { label: 'Reported', badge: 'pending' },
  auto_flagged: { label: 'Auto-flagged', badge: 'pending' },
  dismiss: { label: 'Report dismissed', badge: 'visible' },
  approve: { label: 'Approved', badge: 'visible' },
  remove: { label: 'Content removed', badge: 'removed' },
};

function excerpt(text, max = 200) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// Moderators and admins: review reported posts/comments and resolve them.
export default function ModerationPage({ token, onClose }) {
  const [tab, setTab] = useState('pending');
  const [reports, setReports] = useState([]);
  const [flagged, setFlagged] = useState([]); // posts/comments held by auto-moderation
  const [flaggedCount, setFlaggedCount] = useState(null); // shown on the tab
  const [logs, setLogs] = useState([]); // moderation history
  const [notes, setNotes] = useState({}); // report id / flagged item key -> moderator note
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'flagged') {
        const { posts, comments } = await getPendingContent(token);
        const items = [
          ...posts.map((p) => ({ ...p, type: 'post' })),
          ...comments.map((c) => ({ ...c, type: 'comment' })),
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setFlagged(items);
        setFlaggedCount(items.length);
      } else if (tab === 'logs') {
        setLogs(await getModerationLogs(token));
      } else {
        setReports(await getReports(token, tab));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, tab]);

  useEffect(() => {
    load();
  }, [load]);

  // Fill in the count on the "Auto-flagged" tab as soon as the page opens
  useEffect(() => {
    getPendingContent(token)
      .then(({ posts, comments }) => setFlaggedCount(posts.length + comments.length))
      .catch(() => {});
  }, [token]);

  async function handleResolve(report, action) {
    if (
      action === 'remove' &&
      !confirm(`Remove this ${report.targetType}? It will no longer be visible to anyone.`)
    ) {
      return;
    }

    setBusyId(report.id);
    setError('');
    try {
      await resolveReport(token, report.id, {
        action,
        note: (notes[report.id] || '').trim(),
      });
      // Resolved reports leave the "Pending" list straight away.
      setReports((rs) => rs.filter((r) => r.id !== report.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReview(item, action) {
    if (
      action === 'remove' &&
      !confirm(`Remove this ${item.type}? It will no longer be visible to anyone.`)
    ) {
      return;
    }

    const key = `${item.type}-${item.id}`;
    setBusyId(key);
    setError('');
    try {
      await reviewContent(token, item.type, item.id, {
        action,
        note: (notes[key] || '').trim(),
      });
      setFlagged((fs) => fs.filter((f) => !(f.type === item.type && f.id === item.id)));
      setFlaggedCount((n) => (n === null ? n : Math.max(0, n - 1)));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const isFlaggedTab = tab === 'flagged';
  const isLogsTab = tab === 'logs';
  const list = isFlaggedTab ? flagged : isLogsTab ? logs : reports;

  return (
    <div className={forum.page}>
      <button className={forum.close} onClick={onClose}>×</button>

      <div className={forum.container}>
        <div className={forum.header}>
          <h1 className={forum.title}>Moderation</h1>
        </div>

        <div className="mb-5 flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.value}
              className={`${TAB} ${tabColors(tab === t.value)}`}
              onClick={() => setTab(t.value)}
            >
              {t.label}
              {t.value === 'flagged' && flaggedCount > 0 && (
                <span className="ml-1.5 inline-block min-w-[18px] rounded-[9px] bg-accent px-1.5 py-px text-center text-[11px] font-bold text-[#111]">{flaggedCount}</span>
              )}
            </button>
          ))}
        </div>

        {error && <div className={forum.error}>{error}</div>}

        {loading ? (
          <div className={forum.empty}>Loading...</div>
        ) : list.length === 0 ? (
          <div className={forum.empty}>
            {tab === 'pending' && 'No pending reports. All clear!'}
            {tab === 'flagged' && 'Nothing flagged by the automatic moderation.'}
            {tab === 'logs' && 'No moderation decisions yet.'}
          </div>
        ) : isFlaggedTab ? (
          <div className={forum.list}>
            {flagged.map((item) => {
              const key = `${item.type}-${item.id}`;
              return (
                <FlaggedCard
                  key={key}
                  item={item}
                  note={notes[key] || ''}
                  onNoteChange={(value) => setNotes((n) => ({ ...n, [key]: value }))}
                  busy={busyId === key}
                  onReview={(action) => handleReview(item, action)}
                />
              );
            })}
          </div>
        ) : isLogsTab ? (
          <div className={forum.list}>
            {logs.map((log) => (
              <LogCard key={log.id} log={log} />
            ))}
          </div>
        ) : (
          <div className={forum.list}>
            {reports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                note={notes[report.id] || ''}
                onNoteChange={(value) => setNotes((n) => ({ ...n, [report.id]: value }))}
                busy={busyId === report.id}
                onResolve={(action) => handleResolve(report, action)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// A post or comment the automatic moderation held back for a human decision.
function FlaggedCard({ item, note, onNoteChange, busy, onReview }) {
  const author = item.authorUsername || `user #${item.authorId}`;
  const reasons = Array.isArray(item.moderationReasons) ? item.moderationReasons : [];
  const score =
    typeof item.moderationScore === 'number' ? item.moderationScore.toFixed(2) : null;

  return (
    <div className={CARD}>
      <div className={CARD_HEAD}>
        <span className={CARD_TYPE}>{item.type}</span>
        <span>{formatDate(item.createdAt)}</span>
      </div>

      <div className={TARGET}>
        {item.type === 'post' && <h3>{item.title}</h3>}
        {item.type === 'comment' && item.postTitle && (
          <div className={LABEL}>On post: {item.postTitle}</div>
        )}
        <p className={TARGET_TEXT}>{item.content}</p>
        <div className={TARGET_META}>
          <span>by {author}</span>
          <span className={badge('pending')}>awaiting review</span>
        </div>
      </div>

      <div>
        <div className={LABEL}>
          Flagged automatically{score && ` · score ${score}`}
        </div>
        {reasons.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {reasons.map((reason) => (
              <span className="rounded-[10px] bg-[#3a2f16] px-[9px] py-[3px] text-[12px] text-gold" key={reason}>{reason}</span>
            ))}
          </div>
        ) : (
          <p className={REASON}>No reason recorded.</p>
        )}
      </div>

      <textarea
        className={NOTE_INPUT}
        placeholder="Note for the moderation log (optional)"
        aria-label="Note for the moderation log (optional)"
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        maxLength={500}
        rows={2}
      />
      <div className={ACTIONS}>
        <button className={forum.modBtn} disabled={busy} onClick={() => onReview('approve')}>
          Approve (make visible)
        </button>
        <button
          className={forum.modBtnDanger}
          disabled={busy}
          onClick={() => onReview('remove')}
        >
          Remove {item.type}
        </button>
      </div>
    </div>
  );
}

// One entry of the moderation history: what happened, to what, and who did it.
function LogCard({ log }) {
  const { target } = log;
  const info = LOG_ACTIONS[log.action] || { label: log.action, badge: 'pending' };
  const author = target ? target.authorUsername || `user #${target.authorId}` : '';

  // Who removed it, and what brought it to the moderator: a user report
  // (the log keeps the report id) or the automatic moderation.
  let who = `By ${log.moderatorUsername || 'a deleted account'}`;
  if (log.reportId !== null) {
    who += ` · reported by ${log.reporterUsername || 'a deleted account'}`;
  } else {
    who += ' · flagged by the automatic moderation';
  }

  return (
    <div className={CARD}>
      <div className={CARD_HEAD}>
        <span className={CARD_TYPE}>{log.targetType}</span>
        <span>{formatDate(log.createdAt)}</span>
      </div>

      <div>
        <span className={badge(info.badge)}>{info.label}</span>
      </div>

      {target ? (
        <div className={TARGET}>
          {log.targetType === 'post' && <h3>{target.title}</h3>}
          <p className={TARGET_TEXT}>{excerpt(target.content)}</p>
          <div className={TARGET_META}>
            <span>by {author}</span>
            <span className={badge(target.status)}>{target.status}</span>
          </div>
        </div>
      ) : (
        <div className={TARGET_MISSING}>
          This {log.targetType} no longer exists (its author deleted it).
        </div>
      )}

      <div>
        <div className={LABEL}>{who}</div>
        {log.reason && <p className={REASON}>{log.reason}</p>}
      </div>
    </div>
  );
}

function ReportCard({ report, note, onNoteChange, busy, onResolve }) {
  const { target } = report;
  const isPending = report.status === 'pending';
  const missing = !target; // the author deleted it after it was reported
  const alreadyRemoved = target?.status === 'removed';
  const author = target ? target.authorUsername || `user #${target.authorId}` : '';
  const reporter = report.reporterUsername || `user #${report.reporterId}`;
  const moderator = report.moderatorUsername || `user #${report.moderatorId}`;

  return (
    <div className={CARD}>
      <div className={CARD_HEAD}>
        <span className={CARD_TYPE}>{report.targetType}</span>
        <span>{formatDate(report.createdAt)}</span>
      </div>

      {missing ? (
        <div className={TARGET_MISSING}>
          This {report.targetType} no longer exists (its author deleted it).
        </div>
      ) : (
        <div className={TARGET}>
          {report.targetType === 'post' && <h3>{target.title}</h3>}
          <p className={TARGET_TEXT}>{target.content}</p>
          <div className={TARGET_META}>
            <span>by {author}</span>
            <span className={badge(target.status)}>{target.status}</span>
          </div>
        </div>
      )}

      <div>
        <div className={LABEL}>Reported by {reporter}</div>
        <p className={REASON}>{report.reason}</p>
      </div>

      {isPending ? (
        <>
          <textarea
            className={NOTE_INPUT}
            placeholder="Note for the moderation log (optional)"
            aria-label="Note for the moderation log (optional)"
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            maxLength={500}
            rows={2}
          />
          <div className={ACTIONS}>
            {missing && (
              <button className={forum.modBtn} disabled={busy} onClick={() => onResolve('dismiss')}>
                Close report
              </button>
            )}

            {alreadyRemoved && (
              <button className={forum.modBtn} disabled={busy} onClick={() => onResolve('remove')}>
                Close report (already removed)
              </button>
            )}

            {!missing && !alreadyRemoved && (
              <>
                <button className={forum.modBtn} disabled={busy} onClick={() => onResolve('dismiss')}>
                  Dismiss report
                </button>
                <button
                  className={forum.modBtnDanger}
                  disabled={busy}
                  onClick={() => onResolve('remove')}
                >
                  Remove {report.targetType}
                </button>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="text-[13px] text-silver">
          <strong className="text-soft">{report.resolution === 'remove' ? 'Content removed' : 'Dismissed'}</strong>
          {' '}by {moderator} on {formatDate(report.reviewedAt)}
          {report.moderatorNote && (
            <p className="mt-1.5 whitespace-pre-wrap break-words text-fog">“{report.moderatorNote}”</p>
          )}
        </div>
      )}
    </div>
  );
}