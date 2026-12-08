import React, { useState, useMemo } from 'react';
import { Clock, Cpu, Hourglass, PauseCircle, Wrench } from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type TimeCategoryId = 'working' | 'tools' | 'waiting' | 'idle';

export interface TimeSplitSegment {
  id: TimeCategoryId;
  label: string;
  detail: string;
  durationMs: number;
  color: string;
  dotClass: string;
}

export interface TimeSplitRun {
  id: string;
  name: string;
  badge: string;
  segments: TimeSplitSegment[];
}

export interface AgentTimeSplitProps {
  runs?: TimeSplitRun[];
  tickCount?: number;
  className?: string;
}

const DEFAULT_RUNS: TimeSplitRun[] = [
  {
    id: 'run-pr',
    name: 'PR #418 Auth Fix',
    badge: '14 tool calls',
    segments: [
      {
        id: 'working',
        label: 'Working',
        detail: 'Planning, reasoning & code synthesis',
        durationMs: 56_400,
        color: '#1d93d2',
        dotClass: 'bg-[#1d93d2]',
      },
      {
        id: 'tools',
        label: 'Tool calls',
        detail: '14 sandbox, git & vitest calls',
        durationMs: 41_200,
        color: '#8b5cf6',
        dotClass: 'bg-violet-500',
      },
      {
        id: 'waiting',
        label: 'Waiting on you',
        detail: '1 approval gate (git push)',
        durationMs: 31_800,
        color: '#f59e0b',
        dotClass: 'bg-amber-500',
      },
      {
        id: 'idle',
        label: 'Idle',
        detail: 'Queue & sandbox warm-up gaps',
        durationMs: 8_600,
        color: '#a3a3a3',
        dotClass: 'bg-neutral-400',
      },
    ],
  },
  {
    id: 'run-audit',
    name: 'DB Schema Audit',
    badge: '29 tool calls',
    segments: [
      {
        id: 'working',
        label: 'Working',
        detail: 'Index analysis & query plans',
        durationMs: 34_800,
        color: '#1d93d2',
        dotClass: 'bg-[#1d93d2]',
      },
      {
        id: 'tools',
        label: 'Tool calls',
        detail: '29 EXPLAIN ANALYZE queries',
        durationMs: 68_500,
        color: '#8b5cf6',
        dotClass: 'bg-violet-500',
      },
      {
        id: 'waiting',
        label: 'Waiting on you',
        detail: 'No approval needed',
        durationMs: 6_200,
        color: '#f59e0b',
        dotClass: 'bg-amber-500',
      },
      {
        id: 'idle',
        label: 'Idle',
        detail: 'Rate-limit pacing windows',
        durationMs: 12_500,
        color: '#a3a3a3',
        dotClass: 'bg-neutral-400',
      },
    ],
  },
  {
    id: 'run-triage',
    name: 'Incident Triage',
    badge: '8 tool calls',
    segments: [
      {
        id: 'working',
        label: 'Working',
        detail: 'Correlating traces & logs',
        durationMs: 22_100,
        color: '#1d93d2',
        dotClass: 'bg-[#1d93d2]',
      },
      {
        id: 'tools',
        label: 'Tool calls',
        detail: 'Datadog, PagerDuty & Sentry',
        durationMs: 18_400,
        color: '#8b5cf6',
        dotClass: 'bg-violet-500',
      },
      {
        id: 'waiting',
        label: 'Waiting on you',
        detail: '2 human confirmations',
        durationMs: 49_200,
        color: '#f59e0b',
        dotClass: 'bg-amber-500',
      },
      {
        id: 'idle',
        label: 'Idle',
        detail: 'Polling backoff intervals',
        durationMs: 5_300,
        color: '#a3a3a3',
        dotClass: 'bg-neutral-400',
      },
    ],
  },
];

function categoryIcon(id: TimeCategoryId) {
  switch (id) {
    case 'working':
      return Cpu;
    case 'tools':
      return Wrench;
    case 'waiting':
      return Hourglass;
    case 'idle':
      return PauseCircle;
  }
}

export const AgentTimeSplit: React.FC<AgentTimeSplitProps> = ({
  runs = DEFAULT_RUNS,
  tickCount = 68,
  className,
}) => {
  const [runIdx, setRunIdx] = useState(0);
  const [hoveredCategory, setHoveredCategory] = useState<TimeCategoryId | null>(null);
  const [hoveredTickIdx, setHoveredTickIdx] = useState<number | null>(null);

  const run = runs[runIdx] ?? runs[0];
  const totalMs = useMemo(
    () => run.segments.reduce((acc, s) => acc + s.durationMs, 0),
    [run]
  );

  // Allocate exact integer ticks summing to tickCount
  const ticks = useMemo(() => {
    const raw = run.segments.map((seg) => ({
      seg,
      exact: (seg.durationMs / Math.max(totalMs, 1)) * tickCount,
    }));
    const floors = raw.map((r) => Math.max(1, Math.floor(r.exact)));
    let diff = tickCount - floors.reduce((a, b) => a + b, 0);

    const remainders = raw
      .map((r, i) => ({ i, rem: r.exact - Math.floor(r.exact) }))
      .sort((a, b) => b.rem - a.rem);

    let cursor = 0;
    while (diff !== 0 && cursor < remainders.length * 2) {
      const target = remainders[cursor % remainders.length].i;
      if (diff > 0) {
        floors[target] += 1;
        diff -= 1;
      } else if (floors[target] > 1) {
        floors[target] -= 1;
        diff += 1;
      }
      cursor += 1;
    }

    const result: { index: number; segment: TimeSplitSegment }[] = [];
    let idx = 0;
    run.segments.forEach((seg, sIdx) => {
      for (let k = 0; k < floors[sIdx]; k++) {
        result.push({ index: idx++, segment: seg });
      }
    });
    return result;
  }, [run, totalMs, tickCount]);

  const activeSegment = hoveredCategory
    ? run.segments.find((s) => s.id === hoveredCategory) ?? null
    : null;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top Row: Bold Total Duration + Run Switcher */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={13} />
            <span>Run time breakdown</span>
            <span className="text-[var(--text-subtle)]">·</span>
            <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">{run.badge}</span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-[28px] font-semibold leading-none tracking-tight text-[var(--text)] tabular-nums">
              {activeSegment ? formatDuration(activeSegment.durationMs) : formatDuration(totalMs)}
            </span>
            <span className="text-[12px] font-medium text-[var(--text-muted)] tabular-nums">
              {activeSegment
                ? `${activeSegment.label} · ${Math.round((activeSegment.durationMs / totalMs) * 100)}% of total`
                : 'total elapsed'}
            </span>
          </div>
        </div>

        {/* Run selector tabs */}
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
          {runs.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRunIdx(i);
                setHoveredCategory(null);
              }}
              className={cn(
                'rounded-md px-2 py-1 text-[10.5px] font-medium transition-colors',
                i === runIdx
                  ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {r.name}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Segmented Strip of Thin Vertical Ticks */}
      <div
        className="mb-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-3 py-3.5"
        onMouseLeave={() => {
          setHoveredCategory(null);
          setHoveredTickIdx(null);
        }}
      >
        <div
          className="flex h-10 w-full items-end gap-[2.5px]"
          role="img"
          aria-label="Time split bar composed of vertical ticks"
        >
          {ticks.map(({ index, segment }) => {
            const isHighlighted =
              hoveredCategory === null || hoveredCategory === segment.id;
            const isDirectHover = hoveredTickIdx === index;
            return (
              <button
                key={index}
                type="button"
                aria-label={`${segment.label}: ${formatDuration(segment.durationMs)}`}
                onMouseEnter={() => {
                  setHoveredCategory(segment.id);
                  setHoveredTickIdx(index);
                }}
                onFocus={() => {
                  setHoveredCategory(segment.id);
                  setHoveredTickIdx(index);
                }}
                className="group relative flex h-full flex-1 items-end focus:outline-none"
              >
                <span
                  className="block w-full rounded-[2px] transition-all duration-150"
                  style={{
                    height: isDirectHover ? '100%' : hoveredCategory === segment.id ? '92%' : '82%',
                    backgroundColor: segment.color,
                    opacity: isHighlighted ? (isDirectHover ? 1 : 0.9) : 0.2,
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
          <span>0.0s</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" />
            {hoveredCategory
              ? `Highlighting ${activeSegment?.label}`
              : 'Hover ticks or rows to isolate share'}
          </span>
          <span>{formatDuration(totalMs)}</span>
        </div>
      </div>

      {/* Category Breakdown List */}
      <div className="divide-y divide-[var(--border)] rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        {run.segments.map((seg) => {
          const pct = (seg.durationMs / Math.max(totalMs, 1)) * 100;
          const isHovered = hoveredCategory === seg.id;
          const isDimmed = hoveredCategory !== null && !isHovered;
          const Icon = categoryIcon(seg.id);

          return (
            <div
              key={seg.id}
              onMouseEnter={() => setHoveredCategory(seg.id)}
              onMouseLeave={() => setHoveredCategory(null)}
              className={cn(
                'flex cursor-default items-center justify-between gap-3 px-3 py-2.5 transition-all',
                isHovered && 'bg-[var(--hover-bg)]',
                isDimmed && 'opacity-45'
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-3.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                  style={{ backgroundColor: `${seg.color}16`, color: seg.color }}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium text-[var(--text)]">
                    {seg.label}
                  </div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {seg.detail}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 tabular-nums">
                <span className="font-mono text-[12px] font-semibold text-[var(--text)]">
                  {formatDuration(seg.durationMs)}
                </span>
                <span
                  className="w-12 rounded-full px-1.5 py-0.5 text-right font-mono text-[11px] font-medium"
                  style={{
                    backgroundColor: isHovered ? `${seg.color}1c` : 'var(--muted-bg)',
                    color: isHovered ? seg.color : 'var(--text-muted)',
                  }}
                >
                  {pct.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function AgentTimeSplitDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <AgentTimeSplit />
    </div>
  );
}
