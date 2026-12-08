import React, { useMemo, useState } from 'react';
import {
  Check,
  X,
  RotateCcw,
  User,
  Wrench,
  Clock,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type SwimlaneId = 'human' | 'planner' | 'executor' | 'tools';

export interface SwimlaneTask {
  id: string;
  lane: SwimlaneId;
  label: string;
  detail: string;
  start: number; // 0..100 timeline percent
  end: number; // 0..100 timeline percent
  durationMs: number;
  status: 'done' | 'active' | 'blocked' | 'rejected';
  gatedBy?: string;
}

export interface SwimlaneGate {
  id: string;
  lane: SwimlaneId;
  at: number; // 0..100 timeline percent
  title: string;
  description: string;
  risk: 'low' | 'medium' | 'high';
  decision: 'pending' | 'approved' | 'rejected';
}

export interface SwimlaneHandoff {
  id: string;
  fromTaskId: string;
  toTaskId: string;
  label?: string;
  viaGateId?: string;
}

export interface HandoffSwimlanesProps {
  title?: string;
  tasks: SwimlaneTask[];
  gates: SwimlaneGate[];
  handoffs: SwimlaneHandoff[];
  onGateDecision?: (gateId: string, decision: 'approved' | 'rejected') => void;
  onReset?: () => void;
  className?: string;
}

const LANE_META: {
  id: SwimlaneId;
  label: string;
  sublabel: string;
  kind: 'human' | 'agent' | 'tool';
  markVariant?: AgentMarkVariant;
  color: string;
}[] = [
  {
    id: 'human',
    label: 'Human',
    sublabel: 'Reviewer',
    kind: 'human',
    color: '#f59e0b',
  },
  {
    id: 'planner',
    label: 'Planner',
    sublabel: 'Agent · o3',
    kind: 'agent',
    markVariant: 'orbit',
    color: '#1d93d2',
  },
  {
    id: 'executor',
    label: 'Coder',
    sublabel: 'Agent · Sonnet',
    kind: 'agent',
    markVariant: 'code',
    color: '#8b5cf6',
  },
  {
    id: 'tools',
    label: 'Tools',
    sublabel: 'Git & CI',
    kind: 'tool',
    color: '#10b981',
  },
];

const INITIAL_GATES: SwimlaneGate[] = [
  {
    id: 'gate-plan',
    lane: 'human',
    at: 38,
    title: 'Approve migration plan',
    description: 'Allows Coder Agent to alter 3 billing schema tables in staging.',
    risk: 'medium',
    decision: 'approved',
  },
  {
    id: 'gate-deploy',
    lane: 'human',
    at: 76,
    title: 'Approve production PR merge',
    description: 'Merges PR #418 and triggers rolling deploy to us-east-1.',
    risk: 'high',
    decision: 'pending',
  },
];

const INITIAL_TASKS: SwimlaneTask[] = [
  {
    id: 't1',
    lane: 'human',
    label: 'File brief',
    detail: 'Scoped requirement: add idempotency key to webhook worker.',
    start: 2,
    end: 15,
    durationMs: 4200,
    status: 'done',
  },
  {
    id: 't2',
    lane: 'planner',
    label: 'Draft DAG plan',
    detail: 'Mapped 4 affected modules and drafted zero-downtime migration.',
    start: 16,
    end: 34,
    durationMs: 6800,
    status: 'done',
  },
  {
    id: 't3',
    lane: 'executor',
    label: 'Patch & test',
    detail: 'Updated webhook-worker.ts and added 11 integration tests.',
    start: 42,
    end: 60,
    durationMs: 14200,
    status: 'done',
    gatedBy: 'gate-plan',
  },
  {
    id: 't4',
    lane: 'tools',
    label: 'CI + staging',
    detail: 'Ran vitest (48/48 passed) and verified staging replay.',
    start: 60,
    end: 73,
    durationMs: 9100,
    status: 'done',
    gatedBy: 'gate-plan',
  },
  {
    id: 't5',
    lane: 'tools',
    label: 'Merge & deploy',
    detail: 'Merges PR #418 and rolls out canary to 20% traffic.',
    start: 80,
    end: 96,
    durationMs: 11400,
    status: 'blocked',
    gatedBy: 'gate-deploy',
  },
];

const INITIAL_HANDOFFS: SwimlaneHandoff[] = [
  { id: 'h1', fromTaskId: 't1', toTaskId: 't2', label: 'Spec' },
  { id: 'h2', fromTaskId: 't2', toTaskId: 't3', label: 'Plan', viaGateId: 'gate-plan' },
  { id: 'h3', fromTaskId: 't3', toTaskId: 't4', label: 'Diff' },
  { id: 'h4', fromTaskId: 't4', toTaskId: 't5', label: 'Release', viaGateId: 'gate-deploy' },
];

export const HandoffSwimlanes: React.FC<HandoffSwimlanesProps> = ({
  title = 'Release Handoff Timeline',
  tasks,
  gates,
  handoffs,
  onGateDecision,
  onReset,
  className,
}) => {
  const [selectedGateId, setSelectedGateId] = useState<string | null>('gate-deploy');
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  const svgWidth = 760;
  const labelWidth = 114;
  const plotLeft = labelWidth + 10;
  const plotRight = svgWidth - 18;
  const plotWidth = plotRight - plotLeft;
  const headerHeight = 28;
  const laneHeight = 56;
  const svgHeight = headerHeight + LANE_META.length * laneHeight + 12;

  const xOf = (pct: number) => plotLeft + (pct / 100) * plotWidth;
  const laneIndexOf = (lane: SwimlaneId) => LANE_META.findIndex((l) => l.id === lane);
  const yCenterOf = (lane: SwimlaneId) => headerHeight + laneIndexOf(lane) * laneHeight + laneHeight / 2;

  const gateMap = useMemo(() => {
    const m = new Map<string, SwimlaneGate>();
    gates.forEach((g) => m.set(g.id, g));
    return m;
  }, [gates]);

  const resolvedTasks = useMemo(() => {
    return tasks.map((t) => {
      if (!t.gatedBy) return t;
      const g = gateMap.get(t.gatedBy);
      if (!g) return t;
      if (g.decision === 'approved') {
        return { ...t, status: t.status === 'blocked' ? ('done' as const) : t.status };
      }
      if (g.decision === 'rejected') {
        return { ...t, status: 'rejected' as const };
      }
      return { ...t, status: 'blocked' as const };
    });
  }, [tasks, gateMap]);

  const taskMap = useMemo(() => {
    const m = new Map<string, SwimlaneTask>();
    resolvedTasks.forEach((t) => m.set(t.id, t));
    return m;
  }, [resolvedTasks]);

  const selectedGate = selectedGateId ? gateMap.get(selectedGateId) ?? null : null;
  const hoveredTask = hoveredTaskId ? taskMap.get(hoveredTaskId) ?? null : null;

  const pendingCount = gates.filter((g) => g.decision === 'pending').length;
  const totalDurationMs = resolvedTasks
    .filter((t) => t.status === 'done')
    .reduce((acc, t) => acc + t.durationMs, 0);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={15} />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              {title}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Click any amber diamond gate to approve or reject handoffs inline
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums',
              pendingCount > 0
                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                pendingCount > 0 ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
              )}
            />
            {pendingCount > 0 ? `${pendingCount} gate awaiting` : 'All gates resolved'}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] text-[var(--text-muted)] tabular-nums">
            <Clock className="h-3 w-3" />
            {formatDuration(totalDurationMs)}
          </span>

          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                setSelectedGateId('gate-deploy');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              title="Reset timeline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Swimlanes SVG Canvas */}
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block h-auto w-full min-w-[560px] select-none"
          role="img"
          aria-label="Handoff swimlanes timeline"
        >
          <defs>
            <marker
              id="hs-arrow-muted"
              viewBox="0 0 8 8"
              refX="6.5"
              refY="4"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="var(--text-subtle)" />
            </marker>
            <marker
              id="hs-arrow-active"
              viewBox="0 0 8 8"
              refX="6.5"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="#1d93d2" />
            </marker>
            <marker
              id="hs-arrow-amber"
              viewBox="0 0 8 8"
              refX="6.5"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="#f59e0b" />
            </marker>
          </defs>

          {/* Time axis header & vertical ticks */}
          {[0, 20, 40, 60, 80, 100].map((tick) => {
            const x = xOf(tick);
            const sec = Math.round((tick / 100) * 50);
            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={headerHeight}
                  x2={x}
                  y2={svgHeight - 8}
                  stroke="var(--border)"
                  strokeDasharray="2 3"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={17}
                  textAnchor="middle"
                  className="fill-[var(--text-subtle)] text-[9.5px] font-mono tabular-nums"
                >
                  {sec}s
                </text>
              </g>
            );
          })}

          {/* Horizontal swimlanes */}
          {LANE_META.map((lane, idx) => {
            const yTop = headerHeight + idx * laneHeight;
            return (
              <g key={lane.id}>
                <rect
                  x={0}
                  y={yTop}
                  width={svgWidth}
                  height={laneHeight}
                  fill={idx % 2 === 1 ? 'var(--muted-bg)' : 'transparent'}
                />
                <line
                  x1={0}
                  y1={yTop}
                  x2={svgWidth}
                  y2={yTop}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                {/* Lane left divider */}
                <line
                  x1={labelWidth}
                  y1={yTop}
                  x2={labelWidth}
                  y2={yTop + laneHeight}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                {/* Lane indicator dot */}
                <circle
                  cx={18}
                  cy={yTop + laneHeight / 2}
                  r={4}
                  fill={lane.color}
                  fillOpacity={0.9}
                />
                <text
                  x={30}
                  y={yTop + laneHeight / 2 - 2}
                  className="fill-[var(--text)] text-[11px] font-semibold"
                >
                  {lane.label}
                </text>
                <text
                  x={30}
                  y={yTop + laneHeight / 2 + 11}
                  className="fill-[var(--text-muted)] text-[9.5px]"
                >
                  {lane.sublabel}
                </text>
              </g>
            );
          })}

          {/* Handoff arrows crossing lanes */}
          {handoffs.map((h) => {
            const from = taskMap.get(h.fromTaskId);
            const to = taskMap.get(h.toTaskId);
            if (!from || !to) return null;

            const gate = h.viaGateId ? gateMap.get(h.viaGateId) : undefined;
            const isHighlighted =
              hoveredTaskId === from.id ||
              hoveredTaskId === to.id ||
              (gate && selectedGateId === gate.id);

            const x1 = xOf(from.end);
            const y1 = yCenterOf(from.lane);
            const x2 = xOf(to.start) - 3;
            const y2 = yCenterOf(to.lane);

            const isPendingGate = gate?.decision === 'pending';
            const isRejectedGate = gate?.decision === 'rejected';
            const strokeColor = isRejectedGate
              ? '#e11d48'
              : isHighlighted
              ? '#1d93d2'
              : isPendingGate
              ? '#f59e0b'
              : 'var(--text-subtle)';
            const markerId = isHighlighted
              ? 'url(#hs-arrow-active)'
              : isPendingGate
              ? 'url(#hs-arrow-amber)'
              : 'url(#hs-arrow-muted)';

            if (gate) {
              const gx = xOf(gate.at);
              const gy = yCenterOf(gate.lane);
              const pathToGate = `M ${x1} ${y1} C ${x1 + 18} ${y1}, ${gx - 18} ${gy}, ${gx - 12} ${gy}`;
              const pathFromGate = `M ${gx + 12} ${gy} C ${gx + 22} ${gy}, ${x2 - 18} ${y2}, ${x2} ${y2}`;
              return (
                <g key={h.id}>
                  <path
                    d={pathToGate}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? 1.8 : 1.3}
                    strokeDasharray={isPendingGate ? '4 3' : undefined}
                    className={isPendingGate ? 'animate-aui-dash' : undefined}
                  />
                  <path
                    d={pathFromGate}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? 1.8 : 1.3}
                    strokeDasharray={isPendingGate || isRejectedGate ? '4 3' : undefined}
                    markerEnd={markerId}
                  />
                </g>
              );
            }

            const midX = (x1 + x2) / 2;
            const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
            return (
              <path
                key={h.id}
                d={d}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isHighlighted ? 1.8 : 1.3}
                markerEnd={markerId}
              />
            );
          })}

          {/* Task blocks */}
          {resolvedTasks.map((task) => {
            const laneMeta = LANE_META.find((l) => l.id === task.lane)!;
            const x = xOf(task.start);
            const w = Math.max(48, xOf(task.end) - x);
            const cy = yCenterOf(task.lane);
            const h = 30;
            const y = cy - h / 2;
            const isHovered = hoveredTaskId === task.id;
            const isBlocked = task.status === 'blocked';
            const isRejected = task.status === 'rejected';

            return (
              <g
                key={task.id}
                onMouseEnter={() => setHoveredTaskId(task.id)}
                onMouseLeave={() => setHoveredTaskId(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={7}
                  fill={
                    isRejected
                      ? 'rgba(225, 29, 72, 0.08)'
                      : isBlocked
                      ? 'var(--preview)'
                      : 'var(--panel)'
                  }
                  stroke={
                    isRejected
                      ? '#e11d48'
                      : isHovered
                      ? '#1d93d2'
                      : isBlocked
                      ? 'var(--border)'
                      : laneMeta.color
                  }
                  strokeOpacity={isBlocked || isHovered || isRejected ? 1 : 0.45}
                  strokeWidth={isHovered ? 1.75 : 1.2}
                  strokeDasharray={isBlocked ? '4 3' : undefined}
                />
                {/* Left accent bar inside block */}
                <rect
                  x={x + 3}
                  y={y + 5}
                  width={3}
                  height={h - 10}
                  rx={1.5}
                  fill={isRejected ? '#e11d48' : isBlocked ? 'var(--text-subtle)' : laneMeta.color}
                />
                <text
                  x={x + 11}
                  y={cy + 3.5}
                  className={cn(
                    'text-[10.5px] font-medium',
                    isRejected
                      ? 'fill-rose-600 dark:fill-rose-400'
                      : isBlocked
                      ? 'fill-[var(--text-muted)]'
                      : 'fill-[var(--text)]'
                  )}
                >
                  {task.label}
                </text>
              </g>
            );
          })}

          {/* Amber diamond approval gates */}
          {gates.map((gate) => {
            const gx = xOf(gate.at);
            const gy = yCenterOf(gate.lane);
            const isSelected = selectedGateId === gate.id;
            const size = 12;

            const fillColor =
              gate.decision === 'approved'
                ? '#10b981'
                : gate.decision === 'rejected'
                ? '#e11d48'
                : '#f59e0b';

            return (
              <g
                key={gate.id}
                onClick={() => setSelectedGateId(gate.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Approval gate: ${gate.title}`}
              >
                {/* Vertical subtle drop-line showing gate synchronization across lanes */}
                <line
                  x1={gx}
                  y1={headerHeight + 4}
                  x2={gx}
                  y2={svgHeight - 10}
                  stroke={fillColor}
                  strokeOpacity={isSelected ? 0.35 : 0.16}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />

                {gate.decision === 'pending' && (
                  <polygon
                    points={`${gx},${gy - size - 5} ${gx + size + 5},${gy} ${gx},${gy + size + 5} ${gx - size - 5},${gy}`}
                    fill={fillColor}
                    fillOpacity={0.18}
                    className="animate-pulse"
                  />
                )}

                <polygon
                  points={`${gx},${gy - size} ${gx + size},${gy} ${gx},${gy + size} ${gx - size},${gy}`}
                  fill={fillColor}
                  stroke={isSelected ? 'var(--text)' : 'var(--card)'}
                  strokeWidth={isSelected ? 2 : 1.5}
                />

                {/* Tiny icon glyph inside diamond */}
                {gate.decision === 'approved' ? (
                  <path
                    d={`M ${gx - 4} ${gy} L ${gx - 1.2} ${gy + 3} L ${gx + 4.5} ${gy - 3}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : gate.decision === 'rejected' ? (
                  <path
                    d={`M ${gx - 3.2} ${gy - 3.2} L ${gx + 3.2} ${gy + 3.2} M ${gx + 3.2} ${gy - 3.2} L ${gx - 3.2} ${gy + 3.2}`}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                ) : (
                  <circle cx={gx} cy={gy} r={2.4} fill="#ffffff" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Gate Decision Bar / Hovered Task Inspector */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {selectedGate ? (
          <div className="flex flex-1 flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5">
            <div className="flex items-start gap-2.5">
              <div
                className={cn(
                  'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                  selectedGate.decision === 'approved'
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : selectedGate.decision === 'rejected'
                    ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                )}
              >
                {selectedGate.decision === 'approved' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : selectedGate.decision === 'rejected' ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold text-[var(--text)]">
                    {selectedGate.title}
                  </span>
                  <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    {selectedGate.risk} risk
                  </span>
                  <span
                    className={cn(
                      'text-[11px] font-medium capitalize',
                      selectedGate.decision === 'approved'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : selectedGate.decision === 'rejected'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                    )}
                  >
                    · {selectedGate.decision}
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                  {selectedGate.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onGateDecision?.(selectedGate.id, 'rejected')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition',
                  selectedGate.decision === 'rejected'
                    ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-400'
                )}
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => onGateDecision?.(selectedGate.id, 'approved')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition',
                  selectedGate.decision === 'approved'
                    ? 'bg-emerald-600 text-white'
                    : 'aui-btn-primary'
                )}
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Subtle hover detail footer */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <User className="h-3 w-3 text-amber-500" /> Human
          </span>
          <span className="inline-flex items-center gap-1">
            <AgentPixelMark variant="bot" color="#1d93d2" size={11} /> Agents
          </span>
          <span className="inline-flex items-center gap-1">
            <Wrench className="h-3 w-3 text-emerald-500" /> Tools
          </span>
          <span className="inline-flex items-center gap-1">
            <ArrowRight className="h-3 w-3 text-[var(--text-subtle)]" /> Handoff
          </span>
        </div>

        <div className="truncate text-right tabular-nums">
          {hoveredTask ? (
            <span>
              <strong className="font-medium text-[var(--text)]">{hoveredTask.label}</strong>:{' '}
              {hoveredTask.detail} ({formatDuration(hoveredTask.durationMs)})
            </span>
          ) : (
            <span>Hover any task block to inspect artifact handoff</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default function HandoffSwimlanesDemo() {
  const [gates, setGates] = useState<SwimlaneGate[]>(INITIAL_GATES);

  const handleDecision = (gateId: string, decision: 'approved' | 'rejected') => {
    setGates((prev) =>
      prev.map((g) => (g.id === gateId ? { ...g, decision } : g))
    );
  };

  const handleReset = () => {
    setGates(INITIAL_GATES);
  };

  return (
    <HandoffSwimlanes
      tasks={INITIAL_TASKS}
      gates={gates}
      handoffs={INITIAL_HANDOFFS}
      onGateDecision={handleDecision}
      onReset={handleReset}
    />
  );
}
