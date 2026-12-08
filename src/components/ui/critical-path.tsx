import React, { useState, useMemo } from 'react';
import {
  Activity,
  Minus,
  Plus,
  RotateCcw,
  Clock,
  Sliders,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface TimelineSpanDef {
  id: string;
  agentName: string;
  taskLabel: string;
  variant: AgentMarkVariant;
  color: string;
  durationSec: number;
  deps: string[];
}

export interface CriticalPathProps {
  initialSpans?: TimelineSpanDef[];
  className?: string;
}

const DEFAULT_SPANS: TimelineSpanDef[] = [
  {
    id: 'plan',
    agentName: 'Orchestrator',
    taskLabel: 'Decompose task graph',
    variant: 'orbit',
    color: '#1d93d2',
    durationSec: 4,
    deps: [],
  },
  {
    id: 'research',
    agentName: 'Researcher',
    taskLabel: 'Index docs & API schema',
    variant: 'spark',
    color: '#8b5cf6',
    durationSec: 11,
    deps: ['plan'],
  },
  {
    id: 'coder',
    agentName: 'Code Agent',
    taskLabel: 'Write handler + migration',
    variant: 'code',
    color: '#1d93d2',
    durationSec: 14,
    deps: ['plan'],
  },
  {
    id: 'security',
    agentName: 'Security Bot',
    taskLabel: 'Static SAST & policy check',
    variant: 'shield',
    color: '#059669',
    durationSec: 6,
    deps: ['research'],
  },
  {
    id: 'tests',
    agentName: 'QA Runner',
    taskLabel: 'Run integration suite & verify',
    variant: 'grid',
    color: '#d97706',
    durationSec: 8,
    deps: ['coder', 'security'],
  },
];

interface ComputedSpan extends TimelineSpanDef {
  es: number; // earliest start
  ef: number; // earliest finish
  ls: number; // latest start
  lf: number; // latest finish
  slack: number;
  isCritical: boolean;
}

function solveCriticalPath(spans: TimelineSpanDef[]): {
  computed: ComputedSpan[];
  makespan: number;
} {
  const byId = new Map<string, ComputedSpan>();
  for (const s of spans) {
    byId.set(s.id, { ...s, es: 0, ef: s.durationSec, ls: 0, lf: 0, slack: 0, isCritical: false });
  }

  // Forward pass (iterate enough times for DAG convergence)
  for (let pass = 0; pass < spans.length; pass++) {
    for (const s of spans) {
      const node = byId.get(s.id)!;
      const es = s.deps.reduce((max, depId) => {
        const dep = byId.get(depId);
        return dep ? Math.max(max, dep.ef) : max;
      }, 0);
      node.es = es;
      node.ef = es + node.durationSec;
    }
  }

  const makespan = Math.max(1, ...Array.from(byId.values()).map((n) => n.ef));

  // Backward pass
  for (const node of byId.values()) {
    node.lf = makespan;
    node.ls = makespan - node.durationSec;
  }

  for (let pass = 0; pass < spans.length; pass++) {
    for (const s of spans) {
      const node = byId.get(s.id)!;
      const dependents = spans.filter((other) => other.deps.includes(s.id));
      if (dependents.length > 0) {
        const lf = Math.min(...dependents.map((d) => byId.get(d.id)!.ls));
        node.lf = lf;
        node.ls = lf - node.durationSec;
      }
    }
  }

  const computed = spans.map((s) => {
    const node = byId.get(s.id)!;
    const slack = Math.max(0, node.ls - node.es);
    return {
      ...node,
      slack,
      isCritical: slack === 0,
    };
  });

  return { computed, makespan };
}

export const CriticalPath: React.FC<CriticalPathProps> = ({
  initialSpans = DEFAULT_SPANS,
  className,
}) => {
  const [durations, setDurations] = useState<Record<string, number>>(() =>
    Object.fromEntries(initialSpans.map((s) => [s.id, s.durationSec]))
  );
  const [selectedId, setSelectedId] = useState<string>('research');

  const spans = useMemo(
    () => initialSpans.map((s) => ({ ...s, durationSec: durations[s.id] ?? s.durationSec })),
    [initialSpans, durations]
  );

  const { computed, makespan } = useMemo(() => solveCriticalPath(spans), [spans]);
  const scaleMax = Math.max(30, makespan + 2);
  const selectedSpan = computed.find((s) => s.id === selectedId) ?? computed[0];
  const criticalCount = computed.filter((c) => c.isCritical).length;

  const nudgeDuration = (id: string, delta: number) => {
    setDurations((prev) => ({
      ...prev,
      [id]: Math.max(2, Math.min(28, (prev[id] ?? 4) + delta)),
    }));
  };

  const handleReset = () => {
    setDurations(Object.fromEntries(initialSpans.map((s) => [s.id, s.durationSec])));
  };

  // Row geometry for SVG dependency arrows
  const rowHeight = 46;
  const chartWidth = 420;
  const chartHeight = computed.length * rowHeight;
  const xForSec = (sec: number) => (sec / scaleMax) * chartWidth;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
              Critical Path
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {criticalCount} critical spans · Nudge any span to run a live what-if
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--accent)] tabular-nums">
            <Clock className="h-3 w-3" />
            <span>Total finish: {makespan}s</span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            title="Reset durations"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Multi-agent swimlanes + SVG critical-path timeline */}
      <div className="p-4 space-y-3">
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
          <div className="grid grid-cols-12 border-b border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-subtle)]">
            <div className="col-span-4">Agent lane</div>
            <div className="col-span-8 flex justify-between tabular-nums">
              <span>0s</span>
              <span>{Math.round(scaleMax * 0.25)}s</span>
              <span>{Math.round(scaleMax * 0.5)}s</span>
              <span>{Math.round(scaleMax * 0.75)}s</span>
              <span>{scaleMax}s</span>
            </div>
          </div>

          <div className="relative grid grid-cols-12">
            {/* Left lane labels */}
            <div className="col-span-4 divide-y divide-[var(--border)]/70 border-r border-[var(--border)]">
              {computed.map((span) => {
                const isSelected = span.id === selectedId;
                return (
                  <button
                    key={span.id}
                    type="button"
                    onClick={() => setSelectedId(span.id)}
                    style={{ height: rowHeight }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-3 text-left transition-colors cursor-pointer',
                      isSelected ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--hover-bg)]'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AgentPixelMark
                        variant={span.variant}
                        color={span.isCritical ? '#1d93d2' : '#8f8f8f'}
                        size={13}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-semibold text-[var(--text)]">
                          {span.agentName}
                        </div>
                        <div className="truncate text-[10px] text-[var(--text-muted)]">
                          {span.taskLabel}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right SVG Timeline Canvas */}
            <div className="col-span-8 relative">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-full block"
                preserveAspectRatio="none"
              >
                {/* Vertical grid ticks */}
                {[0.25, 0.5, 0.75].map((f) => (
                  <line
                    key={f}
                    x1={chartWidth * f}
                    y1={0}
                    x2={chartWidth * f}
                    y2={chartHeight}
                    stroke="var(--border)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                ))}

                {/* Horizontal lane dividers */}
                {computed.map((_, idx) =>
                  idx > 0 ? (
                    <line
                      key={idx}
                      x1={0}
                      y1={idx * rowHeight}
                      x2={chartWidth}
                      y2={idx * rowHeight}
                      stroke="var(--border)"
                      strokeOpacity="0.6"
                      strokeWidth="1"
                    />
                  ) : null
                )}

                {/* Makespan vertical marker */}
                <line
                  x1={xForSec(makespan)}
                  y1={0}
                  x2={xForSec(makespan)}
                  y2={chartHeight}
                  stroke="#1d93d2"
                  strokeOpacity="0.45"
                  strokeDasharray="4 3"
                  strokeWidth="1.2"
                />

                {/* Dependency connector paths */}
                {computed.map((span, idx) =>
                  span.deps.map((depId) => {
                    const depIdx = computed.findIndex((c) => c.id === depId);
                    if (depIdx === -1) return null;
                    const dep = computed[depIdx];
                    const x1 = xForSec(dep.ef);
                    const y1 = depIdx * rowHeight + rowHeight / 2;
                    const x2 = xForSec(span.es);
                    const y2 = idx * rowHeight + rowHeight / 2;
                    const isCritEdge = dep.isCritical && span.isCritical && dep.ef === span.es;
                    const midX = (x1 + x2) / 2;
                    return (
                      <path
                        key={`${depId}-${span.id}`}
                        d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                        fill="none"
                        stroke={isCritEdge ? '#1d93d2' : 'var(--text-subtle)'}
                        strokeOpacity={isCritEdge ? 0.85 : 0.35}
                        strokeWidth={isCritEdge ? 1.8 : 1.1}
                        strokeDasharray={isCritEdge ? undefined : '3 3'}
                      />
                    );
                  })
                )}

                {/* Span bars + slack tails */}
                {computed.map((span, idx) => {
                  const x = xForSec(span.es);
                  const w = Math.max(8, xForSec(span.durationSec));
                  const slackW = xForSec(span.slack);
                  const y = idx * rowHeight + 11;
                  const h = rowHeight - 22;
                  const isSelected = span.id === selectedId;

                  return (
                    <g
                      key={span.id}
                      onClick={() => setSelectedId(span.id)}
                      className="cursor-pointer"
                    >
                      {/* Slack float tail */}
                      {span.slack > 0 && (
                        <rect
                          x={x + w}
                          y={y + h / 2 - 2}
                          width={Math.max(2, slackW)}
                          height={4}
                          rx={2}
                          fill="var(--border)"
                        />
                      )}

                      {/* Main bar */}
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        rx={6}
                        fill={span.isCritical ? '#1d93d2' : 'var(--muted-bg)'}
                        stroke={
                          isSelected
                            ? 'var(--text)'
                            : span.isCritical
                              ? '#1d93d2'
                              : 'var(--border)'
                        }
                        strokeWidth={isSelected ? 1.6 : 1}
                      />

                      {/* Duration label inside or beside bar */}
                      <text
                        x={w > 46 ? x + 8 : x + w + 5}
                        y={y + h / 2 + 3.5}
                        fontSize="10"
                        fontFamily="var(--font-mono)"
                        fontWeight="600"
                        fill={
                          w > 46
                            ? span.isCritical
                              ? '#ffffff'
                              : 'var(--text-muted)'
                            : 'var(--text-muted)'
                        }
                      >
                        {span.durationSec}s
                        {span.slack > 0 && w > 82 ? ` (+${span.slack}s slack)` : ''}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Interactive What-If Nudge Panel */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sliders className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[12px] font-semibold text-[var(--text)]">
                  What-if: {selectedSpan.agentName}
                </span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums',
                    selectedSpan.isCritical
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                  )}
                >
                  {selectedSpan.isCritical ? 'On critical path' : `${selectedSpan.slack}s slack`}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                Window {selectedSpan.es}s → {selectedSpan.ef}s · drag or nudge to shift bottlenecks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => nudgeDuration(selectedSpan.id, -2)}
              className="inline-flex h-7 items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 font-mono text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <Minus className="h-3 w-3" />
              2s
            </button>

            <input
              type="range"
              min={2}
              max={24}
              value={selectedSpan.durationSec}
              onChange={(e) =>
                setDurations((prev) => ({
                  ...prev,
                  [selectedSpan.id]: Number(e.target.value),
                }))
              }
              aria-label={`Adjust duration for ${selectedSpan.agentName}`}
              className="w-24 accent-[#1d93d2] cursor-pointer"
            />

            <button
              type="button"
              onClick={() => nudgeDuration(selectedSpan.id, 2)}
              className="inline-flex h-7 items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 font-mono text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              2s
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function CriticalPathDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <CriticalPath />
    </div>
  );
}
