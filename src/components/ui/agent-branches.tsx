import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  GitBranch,
  GitMerge,
  Clock,
  CheckCircle2,
  Loader2,
  Cpu,
} from 'lucide-react';
import { cn, formatDuration, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface BranchLane {
  id: number;
  name: string;
  color: string;
  variant: AgentMarkVariant;
}

export interface BranchNode {
  id: string;
  lane: number;
  step: number; // timeline column (0..7)
  label: string;
  detail: string;
  durationMs: number;
  tokens: number;
  artifact?: string;
  parents: string[];
  isMerge?: boolean;
}

export interface AgentBranchesProps {
  title: string;
  lanes: BranchLane[];
  nodes: BranchNode[];
  className?: string;
}

export const AgentBranches: React.FC<AgentBranchesProps> = ({
  title,
  lanes,
  nodes,
  className,
}) => {
  // tick represents live progress through timeline steps (0..8)
  const [tick, setTick] = useState<number>(5);
  const [playing, setPlaying] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string>('n-merge');

  const maxStep = Math.max(...nodes.map((n) => n.step), 1);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTick((prev) => {
        if (prev >= maxStep + 1) {
          setPlaying(false);
          return maxStep + 1;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearInterval(id);
  }, [playing, maxStep]);

  const handlePlayToggle = () => {
    if (tick >= maxStep + 1) {
      setTick(1);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  const handleReplay = () => {
    setTick(1);
    setPlaying(true);
  };

  const nodeStatus = (node: BranchNode): 'done' | 'active' | 'waiting' | 'pending' => {
    if (node.step < tick) return 'done';
    if (node.step === tick) {
      return node.isMerge ? 'waiting' : 'active';
    }
    if (node.isMerge && tick >= node.step - 1) return 'waiting';
    return 'pending';
  };

  const svgWidth = 620;
  const svgHeight = 200;
  const padX = 48;
  const padY = 34;
  const stepX = (step: number) =>
    padX + (step / Math.max(maxStep, 1)) * (svgWidth - padX * 2);
  const laneY = (lane: number) =>
    padY + (lane / Math.max(lanes.length - 1, 1)) * (svgHeight - padY * 2);

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const selectedNode = nodeMap.get(selectedId) ?? nodes[0];
  const selectedLane = lanes.find((l) => l.id === selectedNode.lane) ?? lanes[0];
  const selectedStatus = nodeStatus(selectedNode);

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2 min-w-0">
          <GitBranch className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <h3 className="text-[13px] font-semibold truncate">{title}</h3>
          <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-[var(--muted-bg)] text-[var(--text-muted)]">
            {Math.min(tick, maxStep + 1)}/{maxStep + 1} stages
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="aui-btn-primary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium cursor-pointer"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {playing ? 'Pause' : tick >= maxStep + 1 ? 'Run again' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11.5px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            title="Replay from start"
          >
            <RotateCcw className="w-3 h-3" />
            Replay
          </button>
        </div>
      </div>

      {/* Lane Legend */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2 border-b border-[var(--border)] bg-[var(--preview)] text-[11px]">
        {lanes.map((lane) => (
          <div key={lane.id} className="inline-flex items-center gap-1.5">
            <AgentPixelMark variant={lane.variant} color={lane.color} size={12} />
            <span className="font-medium text-[var(--text)]">{lane.name}</span>
          </div>
        ))}
      </div>

      {/* Git-style Commit Graph SVG */}
      <div className="px-3 py-3 bg-[var(--card)] overflow-x-auto aui-scroll">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[480px] h-auto select-none"
          role="img"
          aria-label="Parallel agent branch execution graph"
        >
          {/* Faint horizontal guide rails */}
          {lanes.map((lane) => (
            <line
              key={lane.id}
              x1={padX - 18}
              y1={laneY(lane.id)}
              x2={svgWidth - padX + 18}
              y2={laneY(lane.id)}
              stroke="var(--border)"
              strokeWidth={1}
              strokeDasharray="2 4"
            />
          ))}

          {/* Curved edges between parent -> child */}
          {nodes.map((node) =>
            node.parents.map((pid) => {
              const parent = nodeMap.get(pid);
              if (!parent) return null;
              const x1 = stepX(parent.step);
              const y1 = laneY(parent.lane);
              const x2 = stepX(node.step);
              const y2 = laneY(node.lane);
              const midX = (x1 + x2) / 2;

              const colorLane =
                node.lane !== 0 ? lanes[node.lane] : lanes[parent.lane];
              const st = nodeStatus(node);
              const isReached = st === 'done' || st === 'active';
              const isWaitingEdge = st === 'waiting' && nodeStatus(parent) === 'done';

              return (
                <g key={`${pid}-${node.id}`}>
                  <path
                    d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={colorLane?.color ?? '#1d93d2'}
                    strokeWidth={isReached ? 2.5 : 2}
                    strokeOpacity={isReached ? 0.9 : isWaitingEdge ? 0.55 : 0.2}
                    strokeDasharray={st === 'active' || isWaitingEdge ? '5 4' : undefined}
                    className={st === 'active' ? 'animate-aui-dash' : undefined}
                    strokeLinecap="round"
                  />
                </g>
              );
            })
          )}

          {/* Nodes */}
          {nodes.map((node) => {
            const cx = stepX(node.step);
            const cy = laneY(node.lane);
            const lane = lanes[node.lane] ?? lanes[0];
            const st = nodeStatus(node);
            const isSelected = node.id === selectedId;

            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
              >
                {/* Pulse ring for active / waiting merge node */}
                {(st === 'active' || st === 'waiting') && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={13}
                    fill="none"
                    stroke={st === 'waiting' ? '#f59e0b' : lane.color}
                    strokeWidth={1.5}
                    strokeOpacity={0.55}
                    className="animate-pulse"
                  />
                )}

                {/* Selection ring */}
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={12}
                    fill="none"
                    stroke="var(--text)"
                    strokeWidth={1.5}
                    strokeDasharray="2 2"
                  />
                )}

                {/* Main commit dot */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={node.isMerge ? 8.5 : 7}
                  fill={
                    st === 'done'
                      ? lane.color
                      : st === 'waiting'
                      ? '#f59e0b'
                      : 'var(--card)'
                  }
                  stroke={st === 'waiting' ? '#f59e0b' : lane.color}
                  strokeWidth={2.2}
                  opacity={st === 'pending' ? 0.35 : 1}
                />

                {/* Inner white dot when active */}
                {st === 'active' && (
                  <circle cx={cx} cy={cy} r={3} fill={lane.color} />
                )}

                {/* Short label */}
                <text
                  x={cx}
                  y={cy + (node.lane === 0 ? -15 : 21)}
                  textAnchor="middle"
                  className="text-[10px] font-medium"
                  fill={isSelected ? 'var(--text)' : 'var(--text-muted)'}
                  opacity={st === 'pending' ? 0.45 : 1}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--panel)]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-center shrink-0 mt-0.5">
              <AgentPixelMark
                variant={selectedLane.variant}
                color={selectedLane.color}
                size={14}
                active={selectedStatus === 'active'}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold">
                  {selectedNode.label}
                </span>
                <span
                  className="text-[11px] font-medium"
                  style={{ color: selectedLane.color }}
                >
                  {selectedLane.name}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium',
                    selectedStatus === 'done'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : selectedStatus === 'waiting'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : selectedStatus === 'active'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                  )}
                >
                  {selectedStatus === 'done' && <CheckCircle2 className="w-2.5 h-2.5" />}
                  {selectedStatus === 'active' && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
                  {selectedStatus === 'waiting' && <GitMerge className="w-2.5 h-2.5" />}
                  {selectedStatus === 'waiting'
                    ? 'Waiting on branches'
                    : selectedStatus}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                {selectedNode.detail}
              </p>
              {selectedNode.artifact && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--card)] border border-[var(--border)] font-mono text-[11px] text-[var(--text)]">
                  {selectedNode.artifact}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(selectedNode.durationMs)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              {formatCompactNumber(selectedNode.tokens)} tok
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const DEMO_LANES: BranchLane[] = [
  { id: 0, name: 'Lead Planner', color: '#1d93d2', variant: 'bot' },
  { id: 1, name: 'Security Audit', color: '#8b5cf6', variant: 'shield' },
  { id: 2, name: 'Perf Bench', color: '#10b981', variant: 'spark' },
  { id: 3, name: 'Schema Diff', color: '#f59e0b', variant: 'grid' },
];

const DEMO_NODES: BranchNode[] = [
  {
    id: 'n-root',
    lane: 0,
    step: 0,
    label: 'Plan PR #612',
    detail: 'Parsed 19 changed files across auth middleware and checkout worker; forked 3 specialist sub-agents.',
    durationMs: 840,
    tokens: 1420,
    parents: [],
  },
  {
    id: 'n-sec-1',
    lane: 1,
    step: 2,
    label: 'JWT Scan',
    detail: 'Verified token audience checks and rotated signing key fallback.',
    durationMs: 1620,
    tokens: 3180,
    artifact: '0 vulnerabilities',
    parents: ['n-root'],
  },
  {
    id: 'n-sec-2',
    lane: 1,
    step: 4,
    label: 'RBAC Matrix',
    detail: 'Checked 14 tenant permission boundaries against new admin endpoints.',
    durationMs: 1290,
    tokens: 2450,
    artifact: 'rbac-report.json',
    parents: ['n-sec-1'],
  },
  {
    id: 'n-perf-1',
    lane: 2,
    step: 2,
    label: 'Load Replay',
    detail: 'Replayed 5k synthetic checkout webhooks against staging pod.',
    durationMs: 2890,
    tokens: 1960,
    artifact: 'p99: 18.4ms (-41%)',
    parents: ['n-root'],
  },
  {
    id: 'n-perf-2',
    lane: 2,
    step: 5,
    label: 'Heap Diff',
    detail: 'Confirmed zero retained closures after 10 minute soak window.',
    durationMs: 2150,
    tokens: 1510,
    artifact: 'heap-delta: +0.2MB',
    parents: ['n-perf-1'],
  },
  {
    id: 'n-db-1',
    lane: 3,
    step: 3,
    label: 'Migration Dry-run',
    detail: 'Tested shadow schema upgrade on 4M row snapshot without lock timeouts.',
    durationMs: 1940,
    tokens: 1880,
    artifact: '0 lock hazards',
    parents: ['n-root'],
  },
  {
    id: 'n-merge',
    lane: 0,
    step: 6,
    label: 'Join & Synthesize',
    detail: 'Lead agent waits for Security Audit, Perf Bench, and Schema Diff to complete before authoring final review.',
    durationMs: 1120,
    tokens: 2890,
    artifact: 'PR review ready',
    parents: ['n-root', 'n-sec-2', 'n-perf-2', 'n-db-1'],
    isMerge: true,
  },
  {
    id: 'n-ship',
    lane: 0,
    step: 7,
    label: 'Post Approval',
    detail: 'Published concise PR summary with verified benchmarks and green status check.',
    durationMs: 410,
    tokens: 680,
    artifact: 'Check passed · 3/3',
    parents: ['n-merge'],
  },
];

export default function AgentBranchesDemo() {
  return (
    <AgentBranches
      title="PR #612 Parallel Verification Run"
      lanes={DEMO_LANES}
      nodes={DEMO_NODES}
    />
  );
}
