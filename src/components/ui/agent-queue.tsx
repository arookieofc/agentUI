import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  XCircle,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface QueueJob {
  id: string;
  label: string;
  kind: string;
  progress: number; // 0..100
  willFail?: boolean;
}

export interface WorkerSlot {
  slotId: number;
  name: string;
  variant: AgentMarkVariant;
  color: string;
  job: QueueJob | null;
}

export interface AgentQueueProps {
  className?: string;
}

const JOB_TEMPLATES = [
  { label: 'Summarize PR #1504 diff', kind: 'code' },
  { label: 'Embed 480 docs chunks', kind: 'index' },
  { label: 'Verify Stripe webhook payload', kind: 'billing' },
  { label: 'Audit npm lockfile CVEs', kind: 'security' },
  { label: 'Generate SQL index plan', kind: 'db' },
  { label: 'Triage Intercom ticket #841', kind: 'support' },
  { label: 'Draft changelog bullet', kind: 'docs' },
];

const INITIAL_WORKERS: WorkerSlot[] = [
  {
    slotId: 1,
    name: 'Worker 01',
    variant: 'code',
    color: '#1d93d2',
    job: { id: 'job-101', label: 'Run regression harness', kind: 'qa', progress: 62 },
  },
  {
    slotId: 2,
    name: 'Worker 02',
    variant: 'orbit',
    color: '#7c3aed',
    job: { id: 'job-102', label: 'Index billing events', kind: 'index', progress: 34 },
  },
  {
    slotId: 3,
    name: 'Worker 03',
    variant: 'spark',
    color: '#059669',
    job: null,
  },
];

const INITIAL_PENDING: QueueJob[] = [
  { id: 'job-103', label: 'Patch OAuth refresh claim', kind: 'security', progress: 0 },
  { id: 'job-104', label: 'Sync Stripe metered batch', kind: 'billing', progress: 0, willFail: true },
  { id: 'job-105', label: 'Rebuild search embeddings', kind: 'index', progress: 0 },
];

const INITIAL_SETTLED: { job: QueueJob; status: 'done' | 'failed' }[] = [
  { job: { id: 'job-099', label: 'Validate migration checksum', kind: 'db', progress: 100 }, status: 'done' },
  { job: { id: 'job-100', label: 'Post canary telemetry digest', kind: 'ops', progress: 100 }, status: 'done' },
];

export const AgentQueue: React.FC<AgentQueueProps> = ({ className }) => {
  const [pending, setPending] = useState<QueueJob[]>(INITIAL_PENDING);
  const [workers, setWorkers] = useState<WorkerSlot[]>(INITIAL_WORKERS);
  const [settled, setSettled] = useState<{ job: QueueJob; status: 'done' | 'failed' }[]>(
    INITIAL_SETTLED
  );
  const [history, setHistory] = useState<number[]>([2, 3, 5, 4, 6, 5, 4, 3, 4, 3, 3, 3]);
  const [paused, setPaused] = useState<boolean>(false);
  const counterRef = useRef<number>(106);

  // Refs to read fresh state inside interval cleanly
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  useEffect(() => {
    if (paused) return;
    const tick = window.setInterval(() => {
      const finishedBatch: { job: QueueJob; status: 'done' | 'failed' }[] = [];
      let nextPending = [...pendingRef.current];

      setWorkers((prevWorkers) =>
        prevWorkers.map((slot) => {
          if (slot.job) {
            const nextProg = slot.job.progress + 18 + (slot.slotId * 4);
            if (nextProg >= 100) {
              finishedBatch.push({
                job: { ...slot.job, progress: 100 },
                status: slot.job.willFail ? 'failed' : 'done',
              });
              const pulled = nextPending.shift() ?? null;
              return { ...slot, job: pulled };
            }
            return { ...slot, job: { ...slot.job, progress: nextProg } };
          }
          const pulled = nextPending.shift() ?? null;
          return { ...slot, job: pulled };
        })
      );

      if (nextPending.length !== pendingRef.current.length) {
        pendingRef.current = nextPending;
        setPending(nextPending);
      }

      if (finishedBatch.length > 0) {
        setSettled((prev) => [...finishedBatch, ...prev].slice(0, 6));
      }

      setHistory((prev) => [...prev.slice(-19), nextPending.length]);
    }, 650);

    return () => window.clearInterval(tick);
  }, [paused]);

  const enqueueJobs = (count: number) => {
    const created: QueueJob[] = [];
    for (let i = 0; i < count; i++) {
      const idNum = counterRef.current++;
      const tpl = JOB_TEMPLATES[idNum % JOB_TEMPLATES.length];
      created.push({
        id: `job-${idNum}`,
        label: tpl.label,
        kind: tpl.kind,
        progress: 0,
        willFail: idNum % 7 === 0,
      });
    }
    setPending((prev) => {
      const next = [...prev, ...created];
      pendingRef.current = next;
      setHistory((h) => [...h.slice(-19), next.length]);
      return next;
    });
  };

  const retryFailed = (job: QueueJob) => {
    setSettled((prev) => prev.filter((item) => item.job.id !== job.id));
    setPending((prev) => {
      const next = [{ ...job, progress: 0, willFail: false }, ...prev];
      pendingRef.current = next;
      return next;
    });
  };

  const handleReset = () => {
    pendingRef.current = INITIAL_PENDING;
    setPending(INITIAL_PENDING);
    setWorkers(INITIAL_WORKERS);
    setSettled(INITIAL_SETTLED);
    setHistory([2, 3, 5, 4, 6, 5, 4, 3, 4, 3, 3, 3]);
    setPaused(false);
  };

  // Build SVG Area Chart path
  const chartW = 560;
  const chartH = 74;
  const maxVal = Math.max(6, ...history);
  const points = history.map((val, idx) => {
    const x = history.length <= 1 ? 0 : (idx / (history.length - 1)) * chartW;
    const y = chartH - 8 - (val / maxVal) * (chartH - 18);
    return [x, y] as [number, number];
  });
  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${chartW} ${chartH} L 0 ${chartH} Z`;
  const lastPt = points[points.length - 1] ?? [0, chartH];

  const activeWorkerCount = workers.filter((w) => w.job !== null).length;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[var(--text)] tracking-[-0.01em]">
            Agent Queue
          </span>
          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] tabular-nums">
            {activeWorkerCount}/{workers.length} slots busy
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => enqueueJobs(1)}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Add job
          </button>
          <button
            type="button"
            onClick={() => enqueueJobs(3)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
            title="Enqueue 3 jobs to spike backlog"
          >
            <Zap className="h-3 w-3 text-amber-500" />
            Burst +3
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            title="Reset queue"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Live Queue-Depth Area Chart */}
      <div className="border-b border-[var(--border)] bg-[var(--preview)] px-4 pt-2.5 pb-2">
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="font-medium text-[var(--text-muted)]">Queue depth (backlog)</span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="text-[var(--text-subtle)]">
              Peak: <strong className="text-[var(--text)]">{Math.max(...history)}</strong>
            </span>
            <span className="text-[var(--accent)] font-semibold">
              Pending: {pending.length}
            </span>
          </div>
        </div>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-[64px] overflow-visible">
          <defs>
            <linearGradient id="queue-depth-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d93d2" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#1d93d2" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <line
            x1={0}
            y1={chartH - 8}
            x2={chartW}
            y2={chartH - 8}
            stroke="var(--border)"
            strokeDasharray="3 3"
          />
          <path d={areaPath} fill="url(#queue-depth-fill)" />
          <path
            d={linePath}
            fill="none"
            stroke="#1d93d2"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle cx={lastPt[0]} cy={lastPt[1]} r={3.5} fill="#1d93d2" />
        </svg>
      </div>

      {/* Three-Column Flow: Pending -> Worker Slots -> Settled */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
        {/* Pending Column */}
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            <span>Pending</span>
            <span className="font-mono tabular-nums">{pending.length}</span>
          </div>
          <div className="space-y-1.5 min-h-[154px]">
            {pending.length === 0 ? (
              <div className="flex h-[140px] items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-[11.5px] text-[var(--text-subtle)]">
                Queue drained
              </div>
            ) : (
              pending.slice(0, 4).map((job) => (
                <div
                  key={job.id}
                  className="rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-2 animate-aui-fade-up"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11.5px] font-medium text-[var(--text)] truncate">
                      {job.label}
                    </span>
                    <span className="font-mono text-[9.5px] text-[var(--text-subtle)] shrink-0">
                      {job.kind}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[var(--text-subtle)]">
                    {job.id} · waiting
                  </div>
                </div>
              ))
            )}
            {pending.length > 4 && (
              <div className="text-center font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                +{pending.length - 4} more queued
              </div>
            )}
          </div>
        </div>

        {/* Active Worker Slots */}
        <div className="p-3 space-y-2 bg-[var(--panel)]/40">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            <span>Worker slots</span>
            <span className="font-mono tabular-nums">{workers.length}</span>
          </div>
          <div className="space-y-2">
            {workers.map((slot) => (
              <div
                key={slot.slotId}
                className={cn(
                  'rounded-lg border p-2.5 transition-all',
                  slot.job
                    ? 'border-[var(--accent)]/35 bg-[var(--card)] shadow-[var(--shadow-card)]'
                    : 'border-dashed border-[var(--border)] bg-[var(--preview)]/60'
                )}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <AgentPixelMark
                      variant={slot.variant}
                      color={slot.job ? slot.color : '#8f8f8f'}
                      size={12}
                      active={Boolean(slot.job) && !paused}
                    />
                    <span className="text-[11px] font-semibold text-[var(--text)]">
                      {slot.name}
                    </span>
                  </div>
                  {slot.job ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent)] tabular-nums">
                      <Loader2 className={cn('h-2.5 w-2.5', !paused && 'animate-spin')} />
                      {Math.min(99, slot.job.progress)}%
                    </span>
                  ) : (
                    <span className="text-[10px] text-[var(--text-subtle)]">Idle</span>
                  )}
                </div>

                {slot.job ? (
                  <>
                    <div className="mt-1 truncate text-[11.5px] text-[var(--text-muted)]">
                      {slot.job.label}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${Math.min(100, slot.job.progress)}%`,
                          backgroundColor: slot.color,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="mt-1 text-[11px] text-[var(--text-subtle)]">
                    Ready for next job
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Settled Column (Done / Failed) */}
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            <span>Done / Failed</span>
            <span className="font-mono tabular-nums">{settled.length}</span>
          </div>
          <div className="space-y-1.5">
            {settled.map(({ job, status }) => (
              <div
                key={`${job.id}-${status}`}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 animate-aui-fade-up',
                  status === 'done'
                    ? 'border-[var(--border)] bg-[var(--card)]'
                    : 'border-rose-500/30 bg-rose-500/8'
                )}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {status === 'done' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <span className="truncate text-[11.5px] text-[var(--text)]">
                    {job.label}
                  </span>
                </div>
                {status === 'failed' ? (
                  <button
                    type="button"
                    onClick={() => retryFailed(job)}
                    className="shrink-0 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                  >
                    Retry
                  </button>
                ) : (
                  <span className="shrink-0 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                    OK
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AgentQueueDemo() {
  return (
    <div className="w-full max-w-[760px] mx-auto">
      <AgentQueue />
    </div>
  );
}
