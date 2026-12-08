import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { cn, formatCost, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type WorkerCellStatus = 'queued' | 'running' | 'retried' | 'done' | 'failed';

export interface WorkerCell {
  id: number;
  label: string;
  shard: string;
  status: WorkerCellStatus;
  attempts: number;
  latencyMs: number;
  costUsd: number;
  note: string;
  willRetry: boolean;
  willFail: boolean;
}

export interface FanOutGridProps {
  totalWorkers?: number;
  jobTitle?: string;
  className?: string;
}

function buildInitialCells(count: number): WorkerCell[] {
  return Array.from({ length: count }, (_, idx) => {
    const id = idx + 1;
    const willFail = id === 19 || id === 41;
    const willRetry = !willFail && (id === 7 || id === 14 || id === 28 || id === 35);
    const latencyMs = 240 + ((id * 73) % 420);
    const costUsd = 0.0007 + ((id * 17) % 6) * 0.0001;
    return {
      id,
      label: `w-${String(id).padStart(2, '0')}`,
      shard: `invoice_batch_${String(id).padStart(3, '0')}.pdf`,
      status: 'queued',
      attempts: 0,
      latencyMs,
      costUsd,
      note: 'Waiting for worker slot',
      willRetry,
      willFail,
    };
  });
}

const STATUS_CELL_CLASSES: Record<WorkerCellStatus, string> = {
  queued: 'bg-[var(--muted-bg)] border-[var(--border)]',
  running: 'bg-[#1d93d2] border-[#1d93d2] animate-pulse',
  retried: 'bg-amber-500 border-amber-500',
  done: 'bg-emerald-500 border-emerald-500/80',
  failed: 'bg-rose-500 border-rose-500',
};

const STATUS_BADGE_CLASSES: Record<WorkerCellStatus, string> = {
  queued: 'bg-[var(--muted-bg)] text-[var(--text-muted)]',
  running: 'bg-[var(--accent-soft)] text-[#1d93d2]',
  retried: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  done: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  failed: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
};

export function FanOutGrid({
  totalWorkers = 48,
  jobTitle = 'Lead Orchestrator → 48 Parallel Invoice Extractors',
  className,
}: FanOutGridProps) {
  const [cells, setCells] = useState<WorkerCell[]>(() => {
    // Seed initial frame with some already in flight so gallery preview looks alive immediately
    const base = buildInitialCells(totalWorkers);
    return base.map((c, idx) => {
      if (idx < 14) {
        if (c.willFail) {
          return { ...c, status: 'failed', attempts: 3, note: 'Schema validation checksum failed' };
        }
        return {
          ...c,
          status: 'done',
          attempts: c.willRetry ? 2 : 1,
          note: c.willRetry ? 'Recovered after 429 backoff' : 'Extracted 14 fields · verified',
        };
      }
      if (idx < 22) {
        return {
          ...c,
          status: c.willRetry ? 'retried' : 'running',
          attempts: c.willRetry ? 2 : 1,
          note: c.willRetry ? 'Retrying after transient rate limit…' : 'Parsing line items…',
        };
      }
      return c;
    });
  });

  const [isPaused, setIsPaused] = useState(false);
  const [selectedId, setSelectedId] = useState<number>(19);

  const counts = cells.reduce(
    (acc, c) => {
      acc[c.status] += 1;
      return acc;
    },
    { queued: 0, running: 0, retried: 0, done: 0, failed: 0 } as Record<WorkerCellStatus, number>
  );

  const finishedCount = counts.done + counts.failed;
  const isComplete = finishedCount === cells.length;

  useEffect(() => {
    if (isPaused || isComplete) return;
    const interval = window.setInterval(() => {
      setCells((prev) => {
        const next = prev.map((c) => ({ ...c }));
        // Advance up to 3 running/retried cells to terminal state
        let advanced = 0;
        for (const cell of next) {
          if (advanced >= 3) break;
          if (cell.status === 'running') {
            if (cell.willRetry && cell.attempts < 2) {
              cell.status = 'retried';
              cell.attempts = 2;
              cell.note = 'Retrying after transient 429 backoff…';
            } else if (cell.willFail) {
              cell.status = 'failed';
              cell.attempts = 3;
              cell.note = 'Schema validation checksum failed';
            } else {
              cell.status = 'done';
              cell.note = 'Extracted 14 fields · verified';
            }
            advanced += 1;
          } else if (cell.status === 'retried') {
            cell.status = 'done';
            cell.note = 'Recovered on retry #2 · verified';
            advanced += 1;
          }
        }

        // Pull up to 4 queued cells into running
        let started = 0;
        for (const cell of next) {
          if (started >= 4) break;
          if (cell.status === 'queued') {
            cell.status = 'running';
            cell.attempts = 1;
            cell.note = 'Extracting structured fields…';
            started += 1;
          }
        }
        return next;
      });
    }, 520);

    return () => window.clearInterval(interval);
  }, [isPaused, isComplete]);

  const runningCost = cells
    .filter((c) => c.status !== 'queued')
    .reduce((sum, c) => sum + c.costUsd * Math.max(1, c.attempts * 0.65), 0);

  const remaining = cells.length - finishedCount;
  const etaMs = remaining * 260;
  const progressPct = Math.round((finishedCount / cells.length) * 100);
  const selectedCell = cells.find((c) => c.id === selectedId) ?? cells[0];

  const handleReplay = () => {
    setIsPaused(false);
    setCells(buildInitialCells(totalWorkers));
  };

  const handleRetryFailed = () => {
    setIsPaused(false);
    setCells((prev) =>
      prev.map((c) =>
        c.status === 'failed'
          ? {
              ...c,
              status: 'retried',
              willFail: false,
              attempts: c.attempts + 1,
              note: 'Manual retry dispatched with fallback parser…',
            }
          : c
      )
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="grid" active={!isComplete && !isPaused} size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Fan-out Grid
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {cells.length} workers
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">{jobTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isComplete && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReplay}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Telemetry Row */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-2">
          <div className="text-[10px] text-[var(--text-muted)]">Progress</div>
          <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums">
            <span>
              {finishedCount}/{cells.length}
            </span>
            <span className="text-[10px] font-normal text-[var(--text-muted)]">
              ({progressPct}%)
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-2">
          <div className="text-[10px] text-[var(--text-muted)]">Running Cost</div>
          <div className="mt-0.5 font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums">
            {formatCost(runningCost)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-2">
          <div className="text-[10px] text-[var(--text-muted)]">Est. Remaining</div>
          <div className="mt-0.5 flex items-center gap-1 font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums">
            <Clock className="h-3 w-3 text-[var(--text-muted)]" />
            <span>{isComplete ? '0.0s' : formatDuration(etaMs)}</span>
          </div>
        </div>
      </div>

      {/* Lead-to-Grid Fan-Out SVG Trunk + Live Worker Cell Grid */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3">
        {/* Mini SVG Fan-Out Curves */}
        <div className="flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--text)] shadow-xs">
            <Activity className="h-3 w-3 text-[#1d93d2]" />
            <span>lead-orchestrator</span>
          </div>
          <svg viewBox="0 0 400 22" className="w-full max-w-[420px] h-5" aria-hidden="true">
            {[40, 100, 160, 240, 300, 360].map((tx) => (
              <path
                key={tx}
                d={`M 200 0 C 200 12, ${tx} 10, ${tx} 22`}
                fill="none"
                stroke={!isComplete && !isPaused ? '#1d93d2' : 'var(--border)'}
                strokeOpacity={!isComplete && !isPaused ? 0.55 : 0.7}
                strokeWidth="1.2"
                strokeDasharray={!isComplete && !isPaused ? '3 3' : undefined}
                className={!isComplete && !isPaused ? 'animate-aui-dash' : undefined}
              />
            ))}
          </svg>
        </div>

        {/* 48-Cell Worker Matrix */}
        <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
          {cells.map((cell) => {
            const isSelected = cell.id === selectedCell.id;
            return (
              <button
                key={cell.id}
                type="button"
                onMouseEnter={() => setSelectedId(cell.id)}
                onClick={() => setSelectedId(cell.id)}
                aria-label={`${cell.label} ${cell.status}`}
                className={cn(
                  'aspect-square w-full rounded-md border transition-transform cursor-pointer',
                  STATUS_CELL_CLASSES[cell.status],
                  isSelected && 'scale-110 ring-2 ring-[var(--text)] ring-offset-1 ring-offset-[var(--preview)]'
                )}
              />
            );
          })}
        </div>

        {/* State Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[10px]">
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-emerald-500" />
              Done {counts.done}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-[#1d93d2]" />
              Running {counts.running}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-amber-500" />
              Retried {counts.retried}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-rose-500" />
              Failed {counts.failed}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-[var(--muted-bg)] border border-[var(--border)]" />
              Queued {counts.queued}
            </span>
          </div>

          {counts.failed > 0 && (
            <button
              type="button"
              onClick={handleRetryFailed}
              className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              Retry {counts.failed} failed
            </button>
          )}
        </div>
      </div>

      {/* Hovered / Selected Cell Inspector */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[11px] font-semibold text-[var(--text)]">
            {selectedCell.label}
          </span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 font-mono text-[9.5px] font-medium capitalize',
              STATUS_BADGE_CLASSES[selectedCell.status]
            )}
          >
            {selectedCell.status}
          </span>
          <span className="font-mono text-[10.5px] text-[var(--text-muted)] truncate">
            {selectedCell.shard}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[10.5px] text-[var(--text-muted)]">
          <span className="truncate max-w-[220px] flex items-center gap-1">
            {selectedCell.status === 'failed' && (
              <AlertTriangle className="h-3 w-3 text-rose-500 shrink-0" />
            )}
            {selectedCell.note}
          </span>
          <span className="font-mono tabular-nums shrink-0 text-[var(--text)]">
            {selectedCell.status === 'queued'
              ? '—'
              : `${formatDuration(selectedCell.latencyMs)} · ${formatCost(selectedCell.costUsd)}`}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function FanOutGridDemo() {
  return <FanOutGrid />;
}
