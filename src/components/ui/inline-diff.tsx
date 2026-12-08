import React, { useMemo, useState } from 'react';
import {
  Check,
  X,
  Undo2,
  RotateCcw,
  Sparkles,
  CheckCheck,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type DiffHunkStatus = 'pending' | 'accepted' | 'rejected';

export interface DiffHunkSegment {
  type: 'hunk';
  id: string;
  removed?: string;
  added?: string;
  reason: string;
}

export interface PlainTextSegment {
  type: 'text';
  text: string;
}

export type InlineDiffSegment = PlainTextSegment | DiffHunkSegment;

export interface InlineDiffProps {
  title?: string;
  agentName?: string;
  segments: InlineDiffSegment[];
  className?: string;
}

const DEMO_SEGMENTS: InlineDiffSegment[] = [
  { type: 'text', text: 'Our Q4 release introduces ' },
  {
    type: 'hunk',
    id: 'h1',
    removed: 'a bunch of new performance improvements',
    added: 'sub-200ms streaming responses',
    reason: 'Replaced vague phrasing with measurable latency target',
  },
  { type: 'text', text: ' across all workspace agents. Teams can now ' },
  {
    type: 'hunk',
    id: 'h2',
    removed: 'set up custom rules for when',
    added: 'define granular approval policies before',
    reason: 'Aligned with security & governance terminology',
  },
  { type: 'text', text: ' an agent executes external write tools. ' },
  {
    type: 'hunk',
    id: 'h3',
    added: 'Every action is logged to an immutable audit trail with one-click rollback. ',
    reason: 'Added missing compliance highlight from launch brief',
  },
  { type: 'text', text: 'Existing API keys ' },
  {
    type: 'hunk',
    id: 'h4',
    removed: 'probably will not need to be rotated right away',
    added: 'remain valid without manual rotation',
    reason: 'Removed hedging for confident technical tone',
  },
  { type: 'text', text: ', and legacy webhooks ' },
  {
    type: 'hunk',
    id: 'h5',
    removed: 'are totally deprecated as of next Tuesday',
    added: 'will be supported through March 31',
    reason: 'Corrected deprecation timeline per migration policy',
  },
  { type: 'text', text: '.' },
];

type StatusMap = Record<string, DiffHunkStatus>;

export const InlineDiff: React.FC<InlineDiffProps> = ({
  title = 'Release Notes — Editorial Polish',
  agentName = 'Editor Agent',
  segments,
  className,
}) => {
  const hunkIds = useMemo(
    () =>
      segments
        .filter((s): s is DiffHunkSegment => s.type === 'hunk')
        .map((s) => s.id),
    [segments]
  );

  const initialStatuses = useMemo<StatusMap>(() => {
    const map: StatusMap = {};
    hunkIds.forEach((id) => {
      map[id] = 'pending';
    });
    return map;
  }, [hunkIds]);

  const [statuses, setStatuses] = useState<StatusMap>(initialStatuses);
  const [history, setHistory] = useState<StatusMap[]>([]);
  const [activeId, setActiveId] = useState<string | null>(hunkIds[0] ?? null);
  const [previewClean, setPreviewClean] = useState(false);

  const pendingIds = useMemo(
    () => hunkIds.filter((id) => statuses[id] === 'pending'),
    [hunkIds, statuses]
  );

  const acceptedCount = hunkIds.filter((id) => statuses[id] === 'accepted').length;
  const rejectedCount = hunkIds.filter((id) => statuses[id] === 'rejected').length;

  const commitChange = (next: StatusMap, nextActive?: string | null) => {
    setHistory((prev) => [...prev, statuses]);
    setStatuses(next);
    if (nextActive !== undefined) {
      setActiveId(nextActive);
    }
  };

  const applyHunkDecision = (id: string, decision: 'accepted' | 'rejected') => {
    const next: StatusMap = { ...statuses, [id]: decision };
    const remaining = hunkIds.filter((hid) => next[hid] === 'pending');
    const curIndex = hunkIds.indexOf(id);
    const nextPending =
      remaining.find((hid) => hunkIds.indexOf(hid) > curIndex) ??
      remaining[0] ??
      null;
    commitChange(next, nextPending);
  };

  const handleAcceptAll = () => {
    const next: StatusMap = { ...statuses };
    hunkIds.forEach((id) => {
      if (next[id] === 'pending') next[id] = 'accepted';
    });
    commitChange(next, null);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setStatuses(prev);
    const firstPending = hunkIds.find((id) => prev[id] === 'pending') ?? null;
    setActiveId(firstPending);
  };

  const handleReset = () => {
    setHistory([]);
    setStatuses(initialStatuses);
    setActiveId(hunkIds[0] ?? null);
    setPreviewClean(false);
  };

  const stepFocus = (dir: -1 | 1) => {
    const pool = pendingIds.length > 0 ? pendingIds : hunkIds;
    if (pool.length === 0) return;
    const idx = activeId ? pool.indexOf(activeId) : -1;
    const nextIdx =
      idx === -1
        ? dir === 1
          ? 0
          : pool.length - 1
        : (idx + dir + pool.length) % pool.length;
    setActiveId(pool[nextIdx]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (previewClean) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepFocus(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepFocus(-1);
    } else if ((e.key === 'a' || e.key === 'A') && activeId) {
      e.preventDefault();
      applyHunkDecision(activeId, 'accepted');
    } else if ((e.key === 'r' || e.key === 'R') && activeId) {
      e.preventDefault();
      applyHunkDecision(activeId, 'rejected');
    } else if (e.key === 'Escape') {
      setActiveId(null);
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40',
        className
      )}
    >
      {/* Top Header & Bulk Actions */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="spark" color="#1d93d2" size={15} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                {title}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                <Sparkles className="h-2.5 w-2.5" />
                {agentName}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {pendingIds.length} pending · {acceptedCount} accepted · {rejectedCount} rejected
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPreviewClean((p) => !p)}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition',
              previewClean
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            <Eye className="h-3 w-3" />
            {previewClean ? 'Show Diff' : 'Clean View'}
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-40"
          >
            <Undo2 className="h-3 w-3" />
            Undo
            {history.length > 0 && (
              <span className="rounded bg-[var(--muted-bg)] px-1 font-mono text-[10px] tabular-nums">
                {history.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleAcceptAll}
            disabled={pendingIds.length === 0}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium disabled:opacity-40"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Accept All
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              title="Reset all edits"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Prose Document Surface */}
      <div className="relative rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-5 py-5">
        <p className="text-[14px] leading-[1.9] text-[var(--text)]">
          {segments.map((seg, i) => {
            if (seg.type === 'text') {
              return <React.Fragment key={`t-${i}`}>{seg.text}</React.Fragment>;
            }

            const st = statuses[seg.id] ?? 'pending';
            const isActive = activeId === seg.id && !previewClean;

            if (previewClean) {
              const finalStr = st === 'rejected' ? seg.removed ?? '' : seg.added ?? '';
              return <React.Fragment key={seg.id}>{finalStr}</React.Fragment>;
            }

            if (st === 'accepted') {
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setActiveId(isActive ? null : seg.id)}
                  className={cn(
                    'relative mx-0.5 inline rounded px-1 py-0.5 text-left transition',
                    'bg-emerald-500/8 text-[var(--text)] decoration-emerald-500/40 underline decoration-dotted underline-offset-4 hover:bg-emerald-500/14',
                    isActive && 'ring-1 ring-[var(--accent)]'
                  )}
                >
                  {seg.added || <span className="italic text-[var(--text-subtle)]">[deleted]</span>}
                  {isActive && (
                    <HunkPopover
                      hunk={seg}
                      status={st}
                      onAccept={() => applyHunkDecision(seg.id, 'accepted')}
                      onReject={() => applyHunkDecision(seg.id, 'rejected')}
                      onClose={() => setActiveId(null)}
                    />
                  )}
                </button>
              );
            }

            if (st === 'rejected') {
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setActiveId(isActive ? null : seg.id)}
                  className={cn(
                    'relative mx-0.5 inline rounded px-1 py-0.5 text-left transition',
                    'bg-[var(--muted-bg)] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:bg-[var(--hover-bg)]',
                    isActive && 'ring-1 ring-[var(--accent)]'
                  )}
                >
                  {seg.removed || <span className="italic text-[var(--text-subtle)]">[kept empty]</span>}
                  {isActive && (
                    <HunkPopover
                      hunk={seg}
                      status={st}
                      onAccept={() => applyHunkDecision(seg.id, 'accepted')}
                      onReject={() => applyHunkDecision(seg.id, 'rejected')}
                      onClose={() => setActiveId(null)}
                    />
                  )}
                </button>
              );
            }

            // Pending diff hunk
            return (
              <span
                key={seg.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveId(isActive ? null : seg.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveId(isActive ? null : seg.id);
                  }
                }}
                className={cn(
                  'relative mx-0.5 inline cursor-pointer rounded-md px-0.5 py-0.5 transition',
                  isActive
                    ? 'ring-2 ring-[var(--accent)]/60 ring-offset-1 ring-offset-[var(--card)]'
                    : 'hover:ring-1 hover:ring-[var(--border)]'
                )}
              >
                {seg.removed && (
                  <span className="rounded-sm bg-rose-500/12 px-1 py-0.5 text-rose-700 line-through decoration-rose-500/70 dark:bg-rose-500/18 dark:text-rose-300">
                    {seg.removed}
                  </span>
                )}
                {seg.removed && seg.added && <span className="mx-0.5" />}
                {seg.added && (
                  <span className="rounded-sm bg-emerald-500/12 px-1 py-0.5 text-emerald-700 dark:bg-emerald-500/18 dark:text-emerald-300">
                    {seg.added}
                  </span>
                )}

                {isActive && (
                  <HunkPopover
                    hunk={seg}
                    status={st}
                    onAccept={() => applyHunkDecision(seg.id, 'accepted')}
                    onReject={() => applyHunkDecision(seg.id, 'rejected')}
                    onClose={() => setActiveId(null)}
                  />
                )}
              </span>
            );
          })}
        </p>
      </div>

      {/* Footer keyboard shortcuts & stepper */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px]">
              ←
            </kbd>
            <kbd className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px]">
              →
            </kbd>
            Navigate hunks
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px]">
              A
            </kbd>
            Accept
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px]">
              R
            </kbd>
            Reject
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepFocus(-1)}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            aria-label="Previous edit hunk"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-1.5 font-mono text-[10.5px] tabular-nums">
            {activeId ? `${hunkIds.indexOf(activeId) + 1}/${hunkIds.length}` : `${hunkIds.length} edits`}
          </span>
          <button
            type="button"
            onClick={() => stepFocus(1)}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            aria-label="Next edit hunk"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface HunkPopoverProps {
  hunk: DiffHunkSegment;
  status: DiffHunkStatus;
  onAccept: () => void;
  onReject: () => void;
  onClose: () => void;
}

const HunkPopover: React.FC<HunkPopoverProps> = ({
  hunk,
  status,
  onAccept,
  onReject,
  onClose,
}) => {
  return (
    <span
      onClick={(e) => e.stopPropagation()}
      className="animate-aui-fade-up absolute left-1/2 top-full z-30 mt-2 flex w-64 -translate-x-1/2 flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-left shadow-[var(--shadow-pop)]"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="text-[11px] leading-snug text-[var(--text-muted)]">
          {hunk.reason}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-0.5 text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          aria-label="Close popover"
        >
          <X className="h-3 w-3" />
        </button>
      </span>
      <span className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onAccept}
          className={cn(
            'flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition',
            status === 'accepted'
              ? 'bg-emerald-600 text-white'
              : 'bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
          )}
        >
          <Check className="h-3 w-3" />
          Accept
          <span className="ml-0.5 font-mono text-[9.5px] opacity-70">A</span>
        </button>
        <button
          type="button"
          onClick={onReject}
          className={cn(
            'flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition',
            status === 'rejected'
              ? 'bg-rose-600 text-white'
              : 'bg-rose-500/12 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'
          )}
        >
          <X className="h-3 w-3" />
          Reject
          <span className="ml-0.5 font-mono text-[9.5px] opacity-70">R</span>
        </button>
      </span>
    </span>
  );
};

export default function InlineDiffDemo() {
  return <InlineDiff segments={DEMO_SEGMENTS} />;
}
