import React, { useMemo, useState } from 'react';
import { Check, Pause, Play, RotateCcw, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export type LaneTaskStatus = 'done' | 'active' | 'blocked' | 'denied';

export interface LaneTask {
  id: string;
  laneId: string;
  label: string;
  startPct: number; // 0..100
  endPct: number; // for active tasks, grows toward nowPct
  status: LaneTaskStatus;
  approvalReason?: string;
}

export interface LaneHandoff {
  id: string;
  fromTaskId: string;
  toTaskId: string;
  label: string;
}

export interface AgentLane {
  id: string;
  name: string;
  role: string;
  variant: AgentMarkVariant;
  color: string;
}

export interface AgentLanesProps {
  lanes?: AgentLane[];
  tasks?: LaneTask[];
  handoffs?: LaneHandoff[];
  className?: string;
}

const DEFAULT_LANES: AgentLane[] = [
  { id: 'planner', name: 'Planner', role: 'Spec & DAG', variant: 'orbit', color: '#1d93d2' },
  { id: 'builder', name: 'Builder', role: 'Codegen', variant: 'code', color: '#7c3aed' },
  { id: 'qa', name: 'QA Runner', role: 'Verify', variant: 'spark', color: '#059669' },
  { id: 'deployer', name: 'Deployer', role: 'Release', variant: 'shield', color: '#d97706' },
];

const INITIAL_TASKS: LaneTask[] = [
  { id: 't1', laneId: 'planner', label: 'Decompose PR #418', startPct: 4, endPct: 24, status: 'done' },
  { id: 't2', laneId: 'builder', label: 'Patch auth middleware', startPct: 26, endPct: 50, status: 'done' },
  { id: 't3', laneId: 'builder', label: 'Update SDK types', startPct: 53, endPct: 72, status: 'active' },
  { id: 't4', laneId: 'qa', label: 'Run 142 integration tests', startPct: 48, endPct: 72, status: 'active' },
  {
    id: 't5',
    laneId: 'deployer',
    label: 'Promote canary 10%',
    startPct: 58,
    endPct: 74,
    status: 'blocked',
    approvalReason: 'Needs prod traffic shift OK',
  },
];

const INITIAL_HANDOFFS: LaneHandoff[] = [
  { id: 'h1', fromTaskId: 't1', toTaskId: 't2', label: 'Spec handoff' },
  { id: 'h2', fromTaskId: 't2', toTaskId: 't4', label: 'Build artifact' },
  { id: 'h3', fromTaskId: 't2', toTaskId: 't5', label: 'Canary image' },
];

export const AgentLanes: React.FC<AgentLanesProps> = ({
  lanes = DEFAULT_LANES,
  tasks: propTasks,
  handoffs = INITIAL_HANDOFFS,
  className,
}) => {
  const seedTasks = propTasks ?? INITIAL_TASKS;
  const [tasks, setTasks] = useState<LaneTask[]>(seedTasks);
  const [nowPct, setNowPct] = useState<number>(72);
  const [playing, setPlaying] = useState<boolean>(true);
  const [hoveredHandoff, setHoveredHandoff] = useState<string | null>(null);

  useAnimationFrame((dtMs) => {
    setNowPct((prev) => {
      const next = prev + (0.45 / 140) * dtMs;
      return next >= 94 ? 72 : next;
    });
  }, playing);

  const handleDecision = (taskId: string, decision: 'approve' | 'deny') => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        if (decision === 'approve') {
          return { ...t, status: 'active', label: 'Canary 10% rolling out' };
        }
        return { ...t, status: 'denied', label: 'Canary rollout denied', endPct: nowPct };
      })
    );
  };

  const handleReset = () => {
    setTasks(seedTasks);
    setNowPct(72);
    setPlaying(true);
  };

  // Coordinates in SVG viewBox (0..1000 x 0..(lanes.length * 56))
  const rowHeight = 56;
  const svgHeight = lanes.length * rowHeight;
  const svgWidth = 1000;

  const laneIndexMap = useMemo(() => {
    const map: Record<string, number> = {};
    lanes.forEach((l, i) => {
      map[l.id] = i;
    });
    return map;
  }, [lanes]);

  const taskMap = useMemo(() => {
    const map: Record<string, LaneTask> = {};
    tasks.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tasks]);

  const getVisualEnd = (t: LaneTask) => {
    if (t.status === 'active') return Math.max(t.startPct + 6, nowPct);
    if (t.status === 'blocked') return Math.max(t.endPct, nowPct);
    return t.endPct;
  };

  const elapsedSeconds = Math.round(((nowPct - 4) / 90) * 180);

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
            Agent Lanes
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] tabular-nums">
            <span className={cn('h-1.5 w-1.5 rounded-full bg-[var(--accent)]', playing && 'animate-pulse')} />
            Live · T+{elapsedSeconds}s
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? 'Pause' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Time Scale Row */}
      <div className="grid grid-cols-[124px_1fr] border-b border-[var(--border)] bg-[var(--preview)] text-[10px] font-mono text-[var(--text-subtle)]">
        <div className="border-r border-[var(--border)] px-3 py-1.5 uppercase tracking-wider">
          Agent
        </div>
        <div className="relative flex items-center justify-between px-3 py-1.5 tabular-nums">
          <span>00:00</span>
          <span>00:45</span>
          <span>01:30</span>
          <span>02:15</span>
          <span>03:00</span>
          {/* Floating Now Badge */}
          <div
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-sm"
            style={{ left: `${nowPct}%` }}
          >
            NOW
          </div>
        </div>
      </div>

      {/* Main Timeline Grid */}
      <div className="grid grid-cols-[124px_1fr]">
        {/* Left Agent Column */}
        <div className="divide-y divide-[var(--border)] border-r border-[var(--border)] bg-[var(--panel)]">
          {lanes.map((lane) => {
            const hasActive = tasks.some(
              (t) => t.laneId === lane.id && t.status === 'active'
            );
            return (
              <div
                key={lane.id}
                className="flex h-[56px] items-center gap-2 px-3"
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)]">
                  <AgentPixelMark
                    variant={lane.variant}
                    color={lane.color}
                    size={13}
                    active={hasActive && playing}
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="truncate text-[11.5px] font-medium text-[var(--text)]">
                    {lane.name}
                  </div>
                  <div className="truncate text-[10px] text-[var(--text-subtle)]">
                    {lane.role}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Timeline Canvas */}
        <div className="relative overflow-hidden bg-[var(--card)]">
          {/* Subtle vertical grid guides */}
          <div className="pointer-events-none absolute inset-0 flex justify-between px-0">
            {[0, 25, 50, 75, 100].map((p) => (
              <div
                key={p}
                className="h-full w-px bg-[var(--border)]/50"
                style={{ opacity: p === 0 || p === 100 ? 0 : 0.6 }}
              />
            ))}
          </div>

          {/* Diagonal Handoff SVG Overlay */}
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full z-10"
          >
            <defs>
              <marker
                id="lane-arrow"
                viewBox="0 0 8 8"
                refX="6"
                refY="4"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="var(--text-subtle)" />
              </marker>
              <marker
                id="lane-arrow-active"
                viewBox="0 0 8 8"
                refX="6"
                refY="4"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#1d93d2" />
              </marker>
            </defs>
            {handoffs.map((h) => {
              const from = taskMap[h.fromTaskId];
              const to = taskMap[h.toTaskId];
              if (!from || !to) return null;
              const fromRow = laneIndexMap[from.laneId];
              const toRow = laneIndexMap[to.laneId];
              const x1 = (from.endPct / 100) * svgWidth;
              const y1 = fromRow * rowHeight + rowHeight / 2;
              const x2 = (to.startPct / 100) * svgWidth;
              const y2 = toRow * rowHeight + rowHeight / 2;
              const cx1 = x1 + (x2 - x1) * 0.5;
              const isHot = hoveredHandoff === h.id;
              return (
                <g key={h.id}>
                  <path
                    d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx1} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={isHot ? '#1d93d2' : 'var(--text-subtle)'}
                    strokeWidth={isHot ? 2.4 : 1.5}
                    strokeDasharray="4 3"
                    markerEnd={isHot ? 'url(#lane-arrow-active)' : 'url(#lane-arrow)'}
                    opacity={isHot ? 1 : 0.75}
                  />
                  <circle cx={x1} cy={y1} r={3} fill={isHot ? '#1d93d2' : 'var(--text-muted)'} />
                </g>
              );
            })}
          </svg>

          {/* Vertical NOW Hairline */}
          <div
            className="pointer-events-none absolute inset-y-0 z-20 w-[1.5px] bg-[var(--accent)]"
            style={{ left: `${nowPct}%` }}
          >
            <div className="absolute -left-[3px] top-0 h-2 w-2 rounded-full bg-[var(--accent)]" />
          </div>

          {/* Lane Rows & Task Bars */}
          <div className="relative z-10 divide-y divide-[var(--border)]">
            {lanes.map((lane) => {
              const laneTasks = tasks.filter((t) => t.laneId === lane.id);
              return (
                <div key={lane.id} className="relative h-[56px] w-full">
                  {laneTasks.map((task) => {
                    const end = getVisualEnd(task);
                    const widthPct = Math.max(8, end - task.startPct);
                    const isBlocked = task.status === 'blocked';
                    const isDenied = task.status === 'denied';
                    const isActive = task.status === 'active';

                    return (
                      <div
                        key={task.id}
                        style={{
                          left: `${task.startPct}%`,
                          width: `${Math.min(widthPct, 99 - task.startPct)}%`,
                        }}
                        className={cn(
                          'absolute top-1/2 -translate-y-1/2 h-8 rounded-lg border px-2 flex items-center justify-between gap-1.5 text-[11px] font-medium transition-[background-color,border-color] duration-150 overflow-hidden',
                          task.status === 'done' &&
                            'border-[var(--border)] bg-[var(--preview)] text-[var(--text)]',
                          isActive &&
                            'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text)] shadow-xs',
                          isBlocked &&
                            'border-amber-500/45 bg-amber-500/12 text-amber-800 dark:text-amber-300 z-30 min-w-[175px]',
                          isDenied &&
                            'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300 line-through'
                        )}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={cn(
                              'h-2 w-2 shrink-0 rounded-full',
                              isBlocked && 'bg-amber-500 animate-pulse',
                              isDenied && 'bg-rose-500'
                            )}
                            style={
                              !isBlocked && !isDenied
                                ? { backgroundColor: lane.color }
                                : undefined
                            }
                          />
                          <span className="truncate">{task.label}</span>
                        </div>

                        {isBlocked && (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDecision(task.id, 'approve')}
                              className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                              title="Approve blocked step"
                            >
                              <Check className="h-2.5 w-2.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(task.id, 'deny')}
                              className="inline-flex items-center gap-0.5 rounded-full bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-500 transition-colors cursor-pointer"
                              title="Deny blocked step"
                            >
                              <X className="h-2.5 w-2.5" />
                              Deny
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Handoff Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[var(--text-subtle)]">Handoffs:</span>
          {handoffs.map((h) => (
            <button
              key={h.id}
              type="button"
              onMouseEnter={() => setHoveredHandoff(h.id)}
              onMouseLeave={() => setHoveredHandoff(null)}
              className={cn(
                'rounded-full border px-2 py-0.5 text-[10.5px] transition-colors cursor-pointer',
                hoveredHandoff === h.id
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)]'
              )}
            >
              {h.label}
            </button>
          ))}
        </div>
        <span className="text-[10.5px] text-[var(--text-subtle)]">
          Hover a handoff or approve the amber bar
        </span>
      </div>
    </div>
  );
};

export default function AgentLanesDemo() {
  return (
    <div className="w-full max-w-[760px] mx-auto">
      <AgentLanes />
    </div>
  );
}
