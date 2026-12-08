import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface ScheduledAgentRun {
  id: string;
  name: string;
  agentVariant: AgentMarkVariant;
  color: string;
  /** Start hour in 0..23 */
  startHour: number;
  /** Duration in hours (1..12) */
  durationHours: number;
  /** Requests per minute consumed while active */
  rpm: number;
  model: string;
}

export interface RateLimitPlannerProps {
  runs: ScheduledAgentRun[];
  limitRpm: number;
  onChangeRuns?: (next: ScheduledAgentRun[]) => void;
  className?: string;
}

const DEFAULT_RUNS: ScheduledAgentRun[] = [
  {
    id: 'run-sync',
    name: 'CRM Lead Enricher',
    agentVariant: 'orbit',
    color: '#1d93d2',
    startHour: 8,
    durationHours: 5,
    rpm: 280,
    model: 'sonnet-4',
  },
  {
    id: 'run-triage',
    name: 'Support Inbox Triage',
    agentVariant: 'spark',
    color: '#8b5cf6',
    startHour: 9,
    durationHours: 4,
    rpm: 240,
    model: 'haiku-3.5',
  },
  {
    id: 'run-audit',
    name: 'Codebase Security Sweep',
    agentVariant: 'shield',
    color: '#10b981',
    startHour: 10,
    durationHours: 4,
    rpm: 220,
    model: 'sonnet-4',
  },
  {
    id: 'run-digest',
    name: 'Analytics Digest Writer',
    agentVariant: 'bot',
    color: '#f59e0b',
    startHour: 11,
    durationHours: 3,
    rpm: 160,
    model: 'gpt-4.1',
  },
];

function formatHour(h: number): string {
  const clamped = ((h % 24) + 24) % 24;
  return `${String(clamped).padStart(2, '0')}:00`;
}

function computeHourlyLoad(runs: ScheduledAgentRun[]): number[] {
  const loads = new Array<number>(24).fill(0);
  for (const run of runs) {
    for (let offset = 0; offset < run.durationHours; offset++) {
      const hour = run.startHour + offset;
      if (hour >= 0 && hour < 24) {
        loads[hour] += run.rpm;
      }
    }
  }
  return loads;
}

function spreadRunsUnderLimit(
  runs: ScheduledAgentRun[],
  limitRpm: number
): ScheduledAgentRun[] {
  // Greedy bin-packing across 24h minimizing peak load and eliminating overflow
  const sorted = [...runs].sort((a, b) => b.rpm * b.durationHours - a.rpm * a.durationHours);
  const loads = new Array<number>(24).fill(0);
  const placed = new Map<string, number>();

  for (const run of sorted) {
    let bestStart = 0;
    let bestScore = Infinity;

    for (let start = 0; start <= 24 - run.durationHours; start++) {
      let peakAfter = 0;
      let overflowSum = 0;
      let totalLoad = 0;
      for (let h = start; h < start + run.durationHours; h++) {
        const next = loads[h] + run.rpm;
        peakAfter = Math.max(peakAfter, next);
        if (next > limitRpm) overflowSum += next - limitRpm;
        totalLoad += next;
      }
      // Prefer zero overflow, then lowest peak, then balanced total load
      const score = overflowSum * 10000 + peakAfter * 100 + totalLoad + start * 0.5;
      if (score < bestScore) {
        bestScore = score;
        bestStart = start;
      }
    }

    placed.set(run.id, bestStart);
    for (let h = bestStart; h < bestStart + run.durationHours; h++) {
      loads[h] += run.rpm;
    }
  }

  return runs.map((r) => ({
    ...r,
    startHour: placed.get(r.id) ?? r.startHour,
  }));
}

export const RateLimitPlanner: React.FC<RateLimitPlannerProps> = ({
  runs,
  limitRpm,
  onChangeRuns,
  className,
}) => {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOriginRef = useRef<{
    id: string;
    startX: number;
    initialStartHour: number;
    trackWidth: number;
  } | null>(null);

  const hourlyLoad = useMemo(() => computeHourlyLoad(runs), [runs]);
  const peakRpm = useMemo(() => Math.max(...hourlyLoad, 0), [hourlyLoad]);
  const maxOverflow = Math.max(0, peakRpm - limitRpm);
  const overflowHours = useMemo(
    () => hourlyLoad.filter((v) => v > limitRpm).length,
    [hourlyLoad, limitRpm]
  );

  // Chart dimensions
  const chartW = 640;
  const chartH = 160;
  const padL = 44;
  const padR = 14;
  const padT = 18;
  const padB = 24;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const yMax = Math.max(limitRpm * 1.45, peakRpm * 1.12, 800);

  const xForHour = (h: number) => padL + (h / 24) * innerW;
  const yForVal = (v: number) => padT + innerH - (v / yMax) * innerH;
  const limitY = yForVal(limitRpm);

  // Build crisp step-interpolated path across 0..24h
  const { linePath, areaPath } = useMemo(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let h = 0; h < 24; h++) {
      const x0 = xForHour(h);
      const x1 = xForHour(h + 1);
      const y = yForVal(hourlyLoad[h]);
      pts.push({ x: x0, y }, { x: x1, y });
    }
    const line = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baseY = padT + innerH;
    const area = `${line} L ${xForHour(24).toFixed(1)} ${baseY.toFixed(1)} L ${xForHour(0).toFixed(1)} ${baseY.toFixed(1)} Z`;
    return { linePath: line, areaPath: area };
  }, [hourlyLoad, yMax]);

  const updateRunStart = (id: string, nextStart: number) => {
    if (!onChangeRuns) return;
    onChangeRuns(
      runs.map((r) => {
        if (r.id !== id) return r;
        const clamped = Math.max(0, Math.min(24 - r.durationHours, nextStart));
        return { ...r, startHour: clamped };
      })
    );
  };

  const handleSpreadOut = () => {
    if (!onChangeRuns) return;
    onChangeRuns(spreadRunsUnderLimit(runs, limitRpm));
  };

  const handlePointerDownBar = (
    e: React.PointerEvent<HTMLDivElement>,
    run: ScheduledAgentRun
  ) => {
    const track = e.currentTarget.parentElement;
    if (!track) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(run.id);
    dragOriginRef.current = {
      id: run.id,
      startX: e.clientX,
      initialStartHour: run.startHour,
      trackWidth: track.getBoundingClientRect().width || 1,
    };
  };

  const handlePointerMoveBar = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const deltaX = e.clientX - origin.startX;
    const deltaHours = Math.round((deltaX / origin.trackWidth) * 24);
    updateRunStart(origin.id, origin.initialStartHour + deltaHours);
  };

  const handlePointerUpBar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      dragOriginRef.current = null;
      setDraggingId(null);
    }
  };

  const runHasOverflow = (run: ScheduledAgentRun) => {
    for (let h = run.startHour; h < run.startHour + run.durationHours; h++) {
      if ((hourlyLoad[h] ?? 0) > limitRpm) return true;
    }
    return false;
  };

  const yTicks = [0, Math.round(limitRpm / 2), limitRpm, Math.round(yMax / 100) * 100];

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-[-0.01em]">
              Rate Limit Planner
            </h3>
            {maxOverflow > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 tabular-nums">
                <AlertTriangle className="h-3 w-3" />
                +{maxOverflow} req/m over ({overflowHours}h)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                <CheckCircle2 className="h-3 w-3" />
                Under {limitRpm} req/m ceiling
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Drag runs or nudge hours to keep aggregate API throughput below quota.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] text-[var(--text-muted)] tabular-nums">
            <span>Peak</span>
            <span
              className={cn(
                'font-semibold',
                maxOverflow > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[var(--text)]'
              )}
            >
              {peakRpm}
            </span>
            <span>/ {limitRpm} rpm</span>
          </div>
          <button
            type="button"
            onClick={handleSpreadOut}
            disabled={maxOverflow === 0}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-all cursor-pointer',
              maxOverflow > 0
                ? 'aui-btn-primary'
                : 'border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-muted)] opacity-60 cursor-default'
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Spread out
          </button>
        </div>
      </div>

      {/* Top SVG Load Chart */}
      <div className="relative border-b border-[var(--border)] bg-[var(--preview)] px-3 pt-3 pb-2">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="w-full h-auto select-none"
          onMouseLeave={() => setHoveredHour(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * chartW;
            const h = Math.floor(((relX - padL) / innerW) * 24);
            if (h >= 0 && h < 24) setHoveredHour(h);
            else setHoveredHour(null);
          }}
        >
          <defs>
            {/* Rose/red diagonal hatch pattern for overflow region */}
            <pattern
              id="rlp-overflow-hatch"
              width="7"
              height="7"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="7" height="7" fill="rgba(225, 29, 72, 0.14)" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke="#e11d48"
                strokeWidth="1.75"
                strokeOpacity="0.65"
              />
            </pattern>
            {/* Clip above ceiling line */}
            <clipPath id="rlp-above-limit">
              <rect x={padL} y={padT} width={innerW} height={Math.max(0, limitY - padT)} />
            </clipPath>
            {/* Clip below ceiling line */}
            <clipPath id="rlp-below-limit">
              <rect
                x={padL}
                y={limitY}
                width={innerW}
                height={Math.max(0, padT + innerH - limitY)}
              />
            </clipPath>
            <linearGradient id="rlp-safe-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d93d2" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1d93d2" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = yForVal(tick);
            if (y < padT - 4 || y > padT + innerH + 2) return null;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={chartW - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                  strokeOpacity={tick === 0 ? 0.9 : 0.55}
                />
                <text
                  x={padL - 7}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Safe area beneath ceiling */}
          <path
            d={areaPath}
            fill="url(#rlp-safe-grad)"
            clipPath="url(#rlp-below-limit)"
            style={{ transition: 'all 260ms var(--ease-out)' }}
          />

          {/* Overflow hatched area above ceiling */}
          <path
            d={areaPath}
            fill="url(#rlp-overflow-hatch)"
            clipPath="url(#rlp-above-limit)"
            style={{ transition: 'all 260ms var(--ease-out)' }}
          />

          {/* Main total rpm stroke beneath limit */}
          <path
            d={linePath}
            fill="none"
            stroke="#1d93d2"
            strokeWidth="2"
            strokeLinejoin="round"
            clipPath="url(#rlp-below-limit)"
          />

          {/* Overflow top stroke in crisp rose */}
          <path
            d={linePath}
            fill="none"
            stroke="#e11d48"
            strokeWidth="2.2"
            strokeLinejoin="round"
            clipPath="url(#rlp-above-limit)"
          />

          {/* Dashed API rate-limit ceiling */}
          <line
            x1={padL}
            y1={limitY}
            x2={chartW - padR}
            y2={limitY}
            stroke="#e11d48"
            strokeWidth="1.25"
            strokeDasharray="4 3.5"
            strokeOpacity="0.85"
          />
          <g transform={`translate(${chartW - padR - 86}, ${limitY - 16})`}>
            <rect
              width="86"
              height="14"
              rx="4"
              fill="var(--card)"
              stroke="rgba(225, 29, 72, 0.35)"
              strokeWidth="0.9"
            />
            <text
              x="43"
              y="10"
              textAnchor="middle"
              fill="#e11d48"
              fontSize="8.5"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              LIMIT {limitRpm}/m
            </text>
          </g>

          {/* X-axis hour ticks */}
          {[0, 4, 8, 12, 16, 20, 24].map((h) => (
            <text
              key={h}
              x={xForHour(h)}
              y={chartH - 6}
              textAnchor={h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}
              fill="var(--text-muted)"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              {h === 24 ? '24:00' : formatHour(h)}
            </text>
          ))}

          {/* Hover column highlight */}
          {hoveredHour !== null && (
            <g>
              <rect
                x={xForHour(hoveredHour)}
                y={padT}
                width={innerW / 24}
                height={innerH}
                fill={
                  hourlyLoad[hoveredHour] > limitRpm
                    ? 'rgba(225, 29, 72, 0.10)'
                    : 'rgba(29, 147, 210, 0.08)'
                }
              />
              <circle
                cx={xForHour(hoveredHour + 0.5)}
                cy={yForVal(hourlyLoad[hoveredHour])}
                r="3.5"
                fill={hourlyLoad[hoveredHour] > limitRpm ? '#e11d48' : '#1d93d2'}
                stroke="var(--card)"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>

        {/* Floating hover readout */}
        {hoveredHour !== null && (
          <div className="pointer-events-none absolute top-2.5 left-14 inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)]/95 px-2 py-1 text-[11px] shadow-[var(--shadow-card)] backdrop-blur-sm tabular-nums">
            <span className="font-mono text-[var(--text-muted)]">
              {formatHour(hoveredHour)}–{formatHour(hoveredHour + 1)}
            </span>
            <span className="font-semibold text-[var(--text)]">
              {hourlyLoad[hoveredHour]} req/m
            </span>
            {hourlyLoad[hoveredHour] > limitRpm ? (
              <span className="font-medium text-rose-600 dark:text-rose-400">
                +{hourlyLoad[hoveredHour] - limitRpm} over
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400">
                {limitRpm - hourlyLoad[hoveredHour]} free
              </span>
            )}
          </div>
        )}
      </div>

      {/* Per-Run Interactive Timeline Rows */}
      <div className="divide-y divide-[var(--border)]">
        {runs.map((run) => {
          const isOverflowing = runHasOverflow(run);
          const leftPct = (run.startHour / 24) * 100;
          const widthPct = (run.durationHours / 24) * 100;
          const isDragging = draggingId === run.id;

          return (
            <div
              key={run.id}
              className="grid grid-cols-1 sm:grid-cols-[185px_1fr_64px] items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-[var(--hover-bg)]/50"
            >
              {/* Agent Info */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]"
                >
                  <AgentPixelMark
                    variant={run.agentVariant}
                    color={run.color}
                    size={15}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[12px] font-medium text-[var(--text)]">
                      {run.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)] tabular-nums">
                    <span className="font-mono">{run.rpm} rpm</span>
                    <span>·</span>
                    <span className="font-mono">
                      {formatHour(run.startHour)}–{formatHour(run.startHour + run.durationHours)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 24h Interactive Bar Track */}
              <div className="relative h-7 rounded-md border border-[var(--border)] bg-[var(--preview)] overflow-hidden">
                {/* 4h subtle vertical gridlines */}
                {[4, 8, 12, 16, 20].map((h) => (
                  <div
                    key={h}
                    className="pointer-events-none absolute top-0 bottom-0 w-px bg-[var(--border)]/60"
                    style={{ left: `${(h / 24) * 100}%` }}
                  />
                ))}

                {/* Draggable scheduled run block */}
                <div
                  role="slider"
                  aria-label={`${run.name} schedule start hour`}
                  aria-valuemin={0}
                  aria-valuemax={24 - run.durationHours}
                  aria-valuenow={run.startHour}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      updateRunStart(run.id, run.startHour - 1);
                    } else if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      updateRunStart(run.id, run.startHour + 1);
                    }
                  }}
                  onPointerDown={(e) => handlePointerDownBar(e, run)}
                  onPointerMove={handlePointerMoveBar}
                  onPointerUp={handlePointerUpBar}
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    backgroundColor: isOverflowing
                      ? 'rgba(225, 29, 72, 0.14)'
                      : `${run.color}1f`,
                    borderColor: isOverflowing ? '#e11d48' : run.color,
                  }}
                  className={cn(
                    'absolute top-0.5 bottom-0.5 flex items-center justify-between gap-1 rounded-[5px] border px-1.5 select-none touch-none',
                    isDragging
                      ? 'cursor-grabbing shadow-sm z-10'
                      : 'cursor-grab transition-all duration-200'
                  )}
                >
                  <GripVertical
                    className="h-3 w-3 shrink-0 opacity-60"
                    style={{ color: isOverflowing ? '#e11d48' : run.color }}
                  />
                  <span
                    className="truncate font-mono text-[10px] font-semibold tabular-nums"
                    style={{ color: isOverflowing ? '#e11d48' : run.color }}
                  >
                    {run.durationHours}h
                  </span>
                </div>
              </div>

              {/* Left / Right Nudge Arrows */}
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  aria-label={`Shift ${run.name} earlier`}
                  disabled={run.startHour <= 0}
                  onClick={() => updateRunStart(run.id, run.startHour - 1)}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Shift ${run.name} later`}
                  disabled={run.startHour + run.durationHours >= 24}
                  onClick={() => updateRunStart(run.id, run.startHour + 1)}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer disabled:cursor-default"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function RateLimitPlannerDemo() {
  const [runs, setRuns] = useState<ScheduledAgentRun[]>(DEFAULT_RUNS);
  const limitRpm = 600;

  const isDefault = runs.every((r, i) => r.startHour === DEFAULT_RUNS[i].startHour);

  return (
    <div className="w-full space-y-2.5">
      <RateLimitPlanner runs={runs} limitRpm={limitRpm} onChangeRuns={setRuns} />
      <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-muted)]">
        <span>Tip: Drag any bar horizontally or click Spread out to auto-balance.</span>
        {!isDefault && (
          <button
            type="button"
            onClick={() => setRuns(DEFAULT_RUNS)}
            className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset peak collision
          </button>
        )}
      </div>
    </div>
  );
}
