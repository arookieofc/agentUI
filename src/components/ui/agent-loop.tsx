import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type LoopStageStatus = 'done' | 'active' | 'reworking' | 'pending';

export interface LoopStage {
  id: string;
  name: string;
  agent: string;
  variant: AgentMarkVariant;
  color: string;
  status: LoopStageStatus;
  durationMs: number;
  passes: number;
}

export interface ReworkArc {
  id: string;
  fromStageId: string;
  toStageId: string;
  count: number;
  severity: 'amber' | 'rose' | 'violet';
  reason: string;
  resolution: string;
  timestamp: string;
}

export interface AgentLoopProps {
  stages?: LoopStage[];
  reworkArcs?: ReworkArc[];
  className?: string;
}

const DEFAULT_STAGES: LoopStage[] = [
  {
    id: 'plan',
    name: 'Plan',
    agent: 'Architect',
    variant: 'orbit',
    color: '#1d93d2',
    status: 'done',
    durationMs: 14_200,
    passes: 1,
  },
  {
    id: 'build',
    name: 'Build',
    agent: 'Coder',
    variant: 'code',
    color: '#7c3aed',
    status: 'done',
    durationMs: 52_800,
    passes: 3,
  },
  {
    id: 'qa',
    name: 'QA',
    agent: 'Test Runner',
    variant: 'spark',
    color: '#059669',
    status: 'done',
    durationMs: 38_400,
    passes: 3,
  },
  {
    id: 'review',
    name: 'Review',
    agent: 'Reviewer',
    variant: 'grid',
    color: '#d97706',
    status: 'done',
    durationMs: 19_100,
    passes: 2,
  },
  {
    id: 'security',
    name: 'Security',
    agent: 'Sentinel',
    variant: 'shield',
    color: '#e11d48',
    status: 'active',
    durationMs: 11_500,
    passes: 1,
  },
];

const DEFAULT_ARCS: ReworkArc[] = [
  {
    id: 'arc-qa-build',
    fromStageId: 'qa',
    toStageId: 'build',
    count: 2,
    severity: 'amber',
    reason: 'Flaky integration suite uncovered race condition in webhook retry queue and missing idempotency header.',
    resolution: 'Added Redis NX lock + deterministic clock mock; 142/142 specs passed on pass #3.',
    timestamp: 'Pass 2 & 3',
  },
  {
    id: 'arc-rev-build',
    fromStageId: 'review',
    toStageId: 'build',
    count: 1,
    severity: 'violet',
    reason: 'Reviewer flagged unindexed WHERE clause on `audit_events.org_id` that would trigger seq scan.',
    resolution: 'Added composite index migration and verified EXPLAIN cost < 12.',
    timestamp: 'Pass 2',
  },
  {
    id: 'arc-sec-plan',
    fromStageId: 'security',
    toStageId: 'plan',
    count: 1,
    severity: 'rose',
    reason: 'Static taint check detected user-supplied callback URL passed to outbound fetcher without SSRF allowlist.',
    resolution: 'Updated spec to enforce private-CIDR blocklist before egress.',
    timestamp: 'Pass 1',
  },
];

const ARC_COLOR: Record<ReworkArc['severity'], { stroke: string; badgeBg: string; text: string }> = {
  amber: {
    stroke: '#d97706',
    badgeBg: 'bg-amber-500/12 border-amber-500/35 text-amber-700 dark:text-amber-300',
    text: 'text-amber-600 dark:text-amber-400',
  },
  violet: {
    stroke: '#7c3aed',
    badgeBg: 'bg-violet-500/12 border-violet-500/35 text-violet-700 dark:text-violet-300',
    text: 'text-violet-600 dark:text-violet-400',
  },
  rose: {
    stroke: '#e11d48',
    badgeBg: 'bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-300',
    text: 'text-rose-600 dark:text-rose-400',
  },
};

export const AgentLoop: React.FC<AgentLoopProps> = ({
  stages: initialStages = DEFAULT_STAGES,
  reworkArcs: initialArcs = DEFAULT_ARCS,
  className,
}) => {
  const [stages, setStages] = useState<LoopStage[]>(initialStages);
  const [arcs, setArcs] = useState<ReworkArc[]>(initialArcs);
  const [selectedArcId, setSelectedArcId] = useState<string>(initialArcs[0]?.id ?? '');
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    if (!simulating) return;
    const t1 = window.setTimeout(() => {
      setStages((prev) =>
        prev.map((s) =>
          s.id === 'security'
            ? { ...s, status: 'reworking' }
            : s.id === 'build'
            ? { ...s, status: 'active', passes: s.passes + 1 }
            : s
        )
      );
      setArcs((prev) =>
        prev.map((a) =>
          a.id === 'arc-qa-build' ? { ...a, count: a.count + 1 } : a
        )
      );
      setSelectedArcId('arc-qa-build');
    }, 550);

    const t2 = window.setTimeout(() => {
      setStages((prev) =>
        prev.map((s) =>
          s.id === 'build'
            ? { ...s, status: 'done', durationMs: s.durationMs + 8400 }
            : s.id === 'security'
            ? { ...s, status: 'done', passes: s.passes + 1, durationMs: s.durationMs + 4200 }
            : s
        )
      );
      setSimulating(false);
    }, 2000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [simulating]);

  const handleReset = () => {
    setSimulating(false);
    setStages(initialStages);
    setArcs(initialArcs);
    setSelectedArcId(initialArcs[0]?.id ?? '');
  };

  const selectedArc = arcs.find((a) => a.id === selectedArcId) ?? arcs[0];
  const totalReworks = arcs.reduce((acc, a) => acc + a.count, 0);

  // Compute stage centers on 1000px SVG viewBox
  const svgW = 1000;
  const svgH = 148;
  const stageCount = stages.length;
  const stageCenterX = (stageId: string) => {
    const idx = stages.findIndex((s) => s.id === stageId);
    if (idx < 0) return svgW / 2;
    const colW = svgW / stageCount;
    return idx * colW + colW / 2;
  };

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
            Agent Loop
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-medium text-amber-600 dark:text-amber-400 tabular-nums">
            <RefreshCw className="h-2.5 w-2.5" />
            {totalReworks} rework loops
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={simulating}
            onClick={() => setSimulating(true)}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium disabled:opacity-60 cursor-pointer"
          >
            <Play className="h-3 w-3" />
            {simulating ? 'Reworking...' : 'Simulate loop'}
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

      {/* Pipeline + SVG Arcs Canvas */}
      <div className="px-4 pt-4 pb-2">
        {/* Horizontal Stage Cards */}
        <div className="grid grid-cols-5 gap-2">
          {stages.map((stage, idx) => {
            const isHighlighted =
              selectedArc &&
              (selectedArc.fromStageId === stage.id || selectedArc.toStageId === stage.id);
            return (
              <div key={stage.id} className="relative flex items-center">
                <div
                  className={cn(
                    'w-full rounded-[var(--radius-preview)] border p-2.5 transition-all',
                    isHighlighted
                      ? 'border-[var(--accent)]/45 bg-[var(--preview)] shadow-[var(--shadow-card)]'
                      : 'border-[var(--border)] bg-[var(--card)]',
                    stage.status === 'active' && 'ring-1 ring-[var(--accent)]/30'
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <AgentPixelMark
                      variant={stage.variant}
                      color={stage.color}
                      size={13}
                      active={stage.status === 'active' || stage.status === 'reworking'}
                    />
                    {stage.status === 'done' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {stage.status === 'active' && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)] shrink-0" />
                    )}
                    {stage.status === 'reworking' && (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    )}
                  </div>
                  <div className="mt-2 text-[12px] font-semibold text-[var(--text)] truncate">
                    {stage.name}
                  </div>
                  <div className="text-[10px] text-[var(--text-subtle)] truncate">
                    {stage.agent}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                    <span>{formatDuration(stage.durationMs)}</span>
                    <span className="rounded bg-[var(--muted-bg)] px-1 py-px text-[9.5px]">
                      ×{stage.passes}
                    </span>
                  </div>
                </div>
                {idx < stages.length - 1 && (
                  <ArrowRight className="pointer-events-none absolute -right-2.5 z-10 h-3 w-3 text-[var(--text-subtle)]" />
                )}
              </div>
            );
          })}
        </div>

        {/* Underneath Curved Rework SVG Arcs */}
        <div className="relative -mt-1">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[126px] overflow-visible"
            aria-label="Rework loop-back arcs"
          >
            {arcs.map((arc, index) => {
              const xFrom = stageCenterX(arc.fromStageId);
              const xTo = stageCenterX(arc.toStageId);
              const span = Math.abs(xFrom - xTo);
              const depth = 46 + index * 32 + span * 0.04;
              const midX = (xFrom + xTo) / 2;
              const isSelected = selectedArc?.id === arc.id;
              const theme = ARC_COLOR[arc.severity];
              // Quadratic Bezier curve below stages
              const pathD = `M ${xFrom} 8 Q ${midX} ${depth * 1.48} ${xTo} 10`;
              // Point on quadratic curve at t = 0.5
              const badgeY = 0.25 * 8 + 0.5 * (depth * 1.48) + 0.25 * 10;

              return (
                <g
                  key={arc.id}
                  onClick={() => setSelectedArcId(arc.id)}
                  className="cursor-pointer group"
                >
                  {/* Wide invisible hit target */}
                  <path d={pathD} fill="none" stroke="transparent" strokeWidth={18} />
                  {/* Visible arc */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={theme.stroke}
                    strokeWidth={isSelected ? 2.6 : 1.7}
                    strokeDasharray={isSelected ? 'none' : '5 4'}
                    opacity={isSelected ? 1 : 0.55}
                    className="transition-all duration-200 group-hover:opacity-100"
                  />
                  {/* Source anchor dot */}
                  <circle
                    cx={xFrom}
                    cy={8}
                    r={isSelected ? 4 : 3}
                    fill={theme.stroke}
                    opacity={isSelected ? 1 : 0.7}
                  />
                  {/* Target arrowhead pointing upward into stage card */}
                  <polygon
                    points={`${xTo},4 ${xTo - 5},14 ${xTo + 5},14`}
                    fill={theme.stroke}
                    opacity={isSelected ? 1 : 0.75}
                  />
                  {/* Iteration count pill at arc apex */}
                  <g transform={`translate(${midX}, ${badgeY})`}>
                    <rect
                      x={-22}
                      y={-12}
                      width={44}
                      height={24}
                      rx={12}
                      fill="var(--card)"
                      stroke={theme.stroke}
                      strokeWidth={isSelected ? 2 : 1.3}
                    />
                    <text
                      x={0}
                      y={4}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      fontFamily="var(--font-mono)"
                      fill={theme.stroke}
                    >
                      ×{arc.count}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Selected Rework Inspector */}
      {selectedArc && (
        <div className="border-t border-[var(--border)] bg-[var(--preview)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums',
                  ARC_COLOR[selectedArc.severity].badgeBg
                )}
              >
                {stages.find((s) => s.id === selectedArc.fromStageId)?.name} →{' '}
                {stages.find((s) => s.id === selectedArc.toStageId)?.name} · ×{selectedArc.count}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-subtle)]">
                <Clock className="h-3 w-3" />
                {selectedArc.timestamp}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {arcs.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedArcId(a.id)}
                  className={cn(
                    'rounded-md px-2 py-0.5 font-mono text-[10.5px] transition-colors cursor-pointer',
                    selectedArc.id === a.id
                      ? 'bg-[var(--card)] text-[var(--text)] ring-1 ring-[var(--border)] font-medium'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  )}
                >
                  {a.fromStageId}→{a.toStageId}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-2 text-[12px] text-[var(--text)] leading-relaxed">
            {selectedArc.reason}
          </p>
          <p className="mt-1 text-[11.5px] text-[var(--text-muted)]">
            <span className="font-medium text-emerald-600 dark:text-emerald-400">Resolution: </span>
            {selectedArc.resolution}
          </p>
        </div>
      )}
    </div>
  );
};

export default function AgentLoopDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <AgentLoop />
    </div>
  );
}
