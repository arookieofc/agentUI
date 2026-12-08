import React, { useState } from 'react';
import {
  FileCode,
  GitCommit,
  GitPullRequest,
  Minus,
  Plus,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface DiffLine {
  type: 'context' | 'add' | 'remove';
  text: string;
}

export interface DiffEditStep {
  id: string;
  stepNumber: number;
  timestamp: string;
  file: string;
  summary: string;
  added: number;
  removed: number;
  cumAdded: number;
  cumRemoved: number;
  hunkHeader: string;
  diffLines: DiffLine[];
}

export interface DiffTimelineProps {
  prTitle?: string;
  branch?: string;
  steps?: DiffEditStep[];
  className?: string;
}

const DEFAULT_STEPS: DiffEditStep[] = [
  {
    id: 'e1',
    stepNumber: 1,
    timestamp: '14:02:11',
    file: 'src/rate-limit/bucket.ts',
    summary: 'Add sliding-window token bucket interface',
    added: 34,
    removed: 6,
    cumAdded: 34,
    cumRemoved: 6,
    hunkHeader: '@@ -12,6 +12,11 @@ export interface BucketConfig',
    diffLines: [
      { type: 'context', text: ' export interface BucketConfig {' },
      { type: 'remove', text: '-  maxRequests: number;' },
      { type: 'add', text: '+  capacity: number;' },
      { type: 'add', text: '+  refillPerSec: number;' },
      { type: 'add', text: '+  burstAllowance?: number;' },
      { type: 'context', text: '   windowMs: number;' },
      { type: 'context', text: ' }' },
    ],
  },
  {
    id: 'e2',
    stepNumber: 2,
    timestamp: '14:02:38',
    file: 'src/rate-limit/redis-store.ts',
    summary: 'Replace non-atomic INCR with Lua atomic script',
    added: 48,
    removed: 22,
    cumAdded: 82,
    cumRemoved: 28,
    hunkHeader: '@@ -41,9 +41,12 @@ async function consumeToken',
    diffLines: [
      { type: 'context', text: ' export async function consumeToken(key: string) {' },
      { type: 'remove', text: '-  const count = await redis.incr(key);' },
      { type: 'remove', text: '-  if (count === 1) await redis.pexpire(key, ttlMs);' },
      { type: 'add', text: '+  const [allowed, remaining] = await redis.evalsha(' },
      { type: 'add', text: '+    SLIDING_WINDOW_SHA, 1, key, nowMs, capacity' },
      { type: 'add', text: '+  );' },
      { type: 'context', text: '   return { allowed: Boolean(allowed), remaining };' },
    ],
  },
  {
    id: 'e3',
    stepNumber: 3,
    timestamp: '14:03:05',
    file: 'src/middleware/guard.ts',
    summary: 'Emit standard Retry-After and X-RateLimit headers',
    added: 29,
    removed: 14,
    cumAdded: 111,
    cumRemoved: 42,
    hunkHeader: '@@ -27,7 +27,11 @@ export function rateLimitMiddleware',
    diffLines: [
      { type: 'context', text: '   if (!result.allowed) {' },
      { type: 'remove', text: '-    return res.status(429).send("Too many requests");' },
      { type: 'add', text: '+    res.setHeader("Retry-After", Math.ceil(result.resetMs / 1000));' },
      { type: 'add', text: '+    res.setHeader("X-RateLimit-Remaining", "0");' },
      { type: 'add', text: '+    return res.status(429).json({ error: "rate_limited" });' },
      { type: 'context', text: '   }' },
    ],
  },
  {
    id: 'e4',
    stepNumber: 4,
    timestamp: '14:03:49',
    file: 'src/rate-limit/redis-store.ts',
    summary: 'Add fail-open circuit breaker on Redis timeout',
    added: 36,
    removed: 9,
    cumAdded: 147,
    cumRemoved: 51,
    hunkHeader: '@@ -68,6 +68,10 @@ async function consumeToken',
    diffLines: [
      { type: 'context', text: '   } catch (err) {' },
      { type: 'remove', text: '-    throw err;' },
      { type: 'add', text: '+    metrics.increment("ratelimit.store_timeout");' },
      { type: 'add', text: '+    if (config.failOpen) return { allowed: true, degraded: true };' },
      { type: 'add', text: '+    throw err;' },
      { type: 'context', text: '   }' },
    ],
  },
  {
    id: 'e5',
    stepNumber: 5,
    timestamp: '14:04:19',
    file: 'src/middleware/guard.ts',
    summary: 'Remove deprecated fixed-window fallback helper',
    added: 8,
    removed: 31,
    cumAdded: 155,
    cumRemoved: 82,
    hunkHeader: '@@ -84,11 +84,5 @@ export function legacyWindowCheck',
    diffLines: [
      { type: 'remove', text: '-export function legacyWindowCheck(ip: string) {' },
      { type: 'remove', text: '-  const hit = memoryMap.get(ip) ?? 0;' },
      { type: 'remove', text: '-  memoryMap.set(ip, hit + 1);' },
      { type: 'remove', text: '-  return hit < DEFAULT_MAX;' },
      { type: 'remove', text: '-}' },
      { type: 'add', text: '+// Deprecated fixed-window fallback removed in favor of Redis Lua store' },
    ],
  },
  {
    id: 'e6',
    stepNumber: 6,
    timestamp: '14:05:02',
    file: 'tests/rate-limit.spec.ts',
    summary: 'Add burst concurrency & fail-open unit tests',
    added: 63,
    removed: 12,
    cumAdded: 218,
    cumRemoved: 94,
    hunkHeader: '@@ -102,5 +102,12 @@ describe("SlidingWindowStore")',
    diffLines: [
      { type: 'context', text: '   it("allows burst up to capacity then throttles", async () => {' },
      { type: 'remove', text: '-    expect(await hit(10)).toBe(true);' },
      { type: 'add', text: '+    const results = await Promise.all(Array.from({ length: 12 }, () => consume()));' },
      { type: 'add', text: '+    expect(results.filter((r) => r.allowed)).toHaveLength(10);' },
      { type: 'add', text: '+    expect(results.filter((r) => !r.allowed)).toHaveLength(2);' },
      { type: 'context', text: '   });' },
    ],
  },
];

export function DiffTimeline({
  prTitle = 'PR #1842 · Atomic sliding-window rate limiter',
  branch = 'agent/refactor-rate-limiter',
  steps = DEFAULT_STEPS,
  className,
}: DiffTimelineProps) {
  const [selectedId, setSelectedId] = useState<string>(steps[steps.length - 1]?.id ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeStep =
    steps.find((s) => s.id === (hoveredId ?? selectedId)) ?? steps[0];

  const totalAdded = steps[steps.length - 1]?.cumAdded ?? 0;
  const totalRemoved = steps[steps.length - 1]?.cumRemoved ?? 0;

  // Aggregate per-file summary
  const fileMap = new Map<string, { added: number; removed: number; lastStepId: string }>();
  for (const s of steps) {
    const existing = fileMap.get(s.file);
    if (existing) {
      existing.added += s.added;
      existing.removed += s.removed;
      existing.lastStepId = s.id;
    } else {
      fileMap.set(s.file, { added: s.added, removed: s.removed, lastStepId: s.id });
    }
  }
  const fileSummaries = Array.from(fileMap.entries()).map(([file, stats]) => ({
    file,
    ...stats,
  }));
  const maxFileChurn = Math.max(
    1,
    ...fileSummaries.map((f) => f.added + f.removed)
  );

  // SVG chart geometry
  const W = 620;
  const H = 152;
  const padL = 36;
  const padR = 18;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxY = Math.max(totalAdded, totalRemoved, 10) * 1.12;

  const getX = (idx: number) =>
    steps.length <= 1 ? padL + plotW / 2 : padL + (idx / (steps.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / maxY) * plotH;

  const addedPoints = steps.map((s, idx) => `${getX(idx)},${getY(s.cumAdded)}`).join(' ');
  const removedPoints = steps.map((s, idx) => `${getX(idx)},${getY(s.cumRemoved)}`).join(' ');

  const addedArea = `M ${getX(0)},${padT + plotH} ${steps
    .map((s, idx) => `L ${getX(idx)},${getY(s.cumAdded)}`)
    .join(' ')} L ${getX(steps.length - 1)},${padT + plotH} Z`;
  const removedArea = `M ${getX(0)},${padT + plotH} ${steps
    .map((s, idx) => `L ${getX(idx)},${getY(s.cumRemoved)}`)
    .join(' ')} L ${getX(steps.length - 1)},${padT + plotH} Z`;

  const activeIdx = steps.findIndex((s) => s.id === activeStep.id);
  const yTicks = [0, Math.round(maxY / 2), Math.round(maxY)];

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
            <AgentPixelMark variant="code" size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <GitPullRequest className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)] truncate">
                {prTitle}
              </span>
            </div>
            <div className="font-mono text-[10px] text-[var(--text-muted)] truncate">
              {branch} · {steps.length} agent edits
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
          <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
            <Plus className="h-3 w-3" />
            {totalAdded}
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-600 dark:text-rose-400">
            <Minus className="h-3 w-3" />
            {totalRemoved}
          </span>
        </div>
      </div>

      {/* Dual-Line Cumulative SVG Chart */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3">
        <div className="flex items-center justify-between gap-2 mb-1.5 text-[10px]">
          <span className="font-medium text-[var(--text-muted)]">
            Cumulative lines added vs. removed across edits
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Added
            </span>
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Removed
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto select-none overflow-visible"
          role="img"
          aria-label="Cumulative diff timeline chart"
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray="2 3"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[var(--text-muted)] font-mono text-[9px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Area fills */}
          <path d={addedArea} fill="#10b981" fillOpacity="0.1" />
          <path d={removedArea} fill="#f43f5e" fillOpacity="0.09" />

          {/* Dual curves */}
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={addedPoints}
          />
          <polyline
            fill="none"
            stroke="#f43f5e"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={removedPoints}
          />

          {/* Active vertical guide */}
          {activeIdx >= 0 && (
            <line
              x1={getX(activeIdx)}
              y1={padT}
              x2={getX(activeIdx)}
              y2={padT + plotH}
              stroke="#1d93d2"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          )}

          {/* Interactive Edit Nodes */}
          {steps.map((step, idx) => {
            const cx = getX(idx);
            const yAdd = getY(step.cumAdded);
            const yRem = getY(step.cumRemoved);
            const isActive = step.id === activeStep.id;

            return (
              <g
                key={step.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(step.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedId(step.id)}
              >
                {/* Wide invisible hit column */}
                <rect
                  x={cx - 24}
                  y={padT}
                  width={48}
                  height={plotH + 22}
                  fill="transparent"
                />
                <circle
                  cx={cx}
                  cy={yAdd}
                  r={isActive ? 5 : 3.5}
                  fill="var(--card)"
                  stroke="#10b981"
                  strokeWidth={isActive ? 2.5 : 1.8}
                />
                <circle
                  cx={cx}
                  cy={yRem}
                  r={isActive ? 5 : 3.5}
                  fill="var(--card)"
                  stroke="#f43f5e"
                  strokeWidth={isActive ? 2.5 : 1.8}
                />
                <text
                  x={cx}
                  y={H - 6}
                  textAnchor="middle"
                  className={cn(
                    'font-mono text-[9.5px]',
                    isActive
                      ? 'fill-[#1d93d2] font-semibold'
                      : 'fill-[var(--text-muted)]'
                  )}
                >
                  #{step.stepNumber}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Compact Per-File Diff Bars */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {fileSummaries.map((f) => {
          const isActiveFile = activeStep.file === f.file;
          const addPct = (f.added / maxFileChurn) * 100;
          const remPct = (f.removed / maxFileChurn) * 100;
          return (
            <button
              key={f.file}
              type="button"
              onClick={() => setSelectedId(f.lastStepId)}
              className={cn(
                'flex flex-col gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer',
                isActiveFile
                  ? 'border-[#1d93d2]/55 bg-[var(--card)] ring-1 ring-[#1d93d2]/15'
                  : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--text-subtle)]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 min-w-0 font-mono text-[10.5px] text-[var(--text)]">
                  <FileCode className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                  <span className="truncate">{f.file}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] tabular-nums">
                  <span className="text-emerald-600 dark:text-emerald-400">+{f.added}</span>
                  <span className="mx-1 text-[var(--text-subtle)]">/</span>
                  <span className="text-rose-600 dark:text-rose-400">-{f.removed}</span>
                </span>
              </div>
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${addPct}%` }}
                />
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${remPct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Step Unified Diff Snippet */}
      <div className="mt-3 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--preview)] px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <GitCommit className="h-3.5 w-3.5 text-[#1d93d2] shrink-0" />
            <span className="font-mono text-[10px] font-semibold text-[#1d93d2]">
              Edit #{activeStep.stepNumber}
            </span>
            <span className="text-[11px] font-medium text-[var(--text)] truncate">
              {activeStep.summary}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            <span>{activeStep.timestamp}</span>
            <span className="text-emerald-600 dark:text-emerald-400">+{activeStep.added}</span>
            <span className="text-rose-600 dark:text-rose-400">-{activeStep.removed}</span>
          </div>
        </div>

        <div className="border-b border-[var(--border)] bg-[var(--muted-bg)] px-3 py-1 font-mono text-[10px] text-[var(--text-muted)] flex items-center justify-between">
          <span className="truncate">{activeStep.file}</span>
          <span className="truncate ml-2 opacity-80">{activeStep.hunkHeader}</span>
        </div>

        <pre className="overflow-x-auto aui-scroll p-2 font-mono text-[11px] leading-[1.6]">
          {activeStep.diffLines.map((line, i) => (
            <div
              key={i}
              className={cn(
                'px-2 rounded-xs whitespace-pre',
                line.type === 'add' &&
                  'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
                line.type === 'remove' &&
                  'bg-rose-500/12 text-rose-700 dark:text-rose-300',
                line.type === 'context' && 'text-[var(--text-muted)]'
              )}
            >
              {line.text}
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

export default function DiffTimelineDemo() {
  return <DiffTimeline />;
}
