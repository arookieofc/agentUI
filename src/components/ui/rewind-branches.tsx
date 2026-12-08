import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  GitCommit,
  Plus,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface RewindCheckpoint {
  id: string;
  step: number;
  label: string;
  tool: string;
  summary: string;
  durationMs: number;
  branchId: string;
  parentId: string | null;
}

export interface RewindBranchesProps {
  initialCheckpoints?: RewindCheckpoint[];
  className?: string;
}

const INITIAL_CHECKPOINTS: RewindCheckpoint[] = [
  {
    id: 'cp-1',
    step: 1,
    label: 'Inspect schema & failing test',
    tool: 'read_file',
    summary: 'Loaded billing/webhooks.ts and reproduced duplicate insert in test suite.',
    durationMs: 1200,
    branchId: 'main',
    parentId: null,
  },
  {
    id: 'cp-2',
    step: 2,
    label: 'Propose idempotency guard',
    tool: 'plan_patch',
    summary: 'Identified composite key (tenant_id, invoice_id) as stable deduplication target.',
    durationMs: 1850,
    branchId: 'main',
    parentId: 'cp-1',
  },
  {
    id: 'cp-3',
    step: 3,
    label: 'Edit webhook handler (in-memory lock)',
    tool: 'edit_file',
    summary: 'Added local Map cache — works single-node but misses multi-replica replays.',
    durationMs: 2400,
    branchId: 'main',
    parentId: 'cp-2',
  },
  {
    id: 'cp-4',
    step: 4,
    label: 'Run integration suite',
    tool: 'run_tests',
    summary: '1 failure: multi-worker replay test still inserted duplicate charge.',
    durationMs: 3100,
    branchId: 'main',
    parentId: 'cp-3',
  },
];

const FORK_STEP_TEMPLATES = [
  {
    label: 'Switch to Postgres advisory upsert',
    tool: 'edit_file',
    summary: 'Replaced local Map with ON CONFLICT (tenant_id, invoice_id) DO NOTHING.',
    durationMs: 2150,
  },
  {
    label: 'Re-run multi-worker replay tests',
    tool: 'run_tests',
    summary: 'All 48 billing & concurrency tests passed cleanly across 4 simulated workers.',
    durationMs: 2740,
  },
  {
    label: 'Generate migration & summary',
    tool: 'write_file',
    summary: 'Prepared zero-downtime concurrent index migration ready for PR review.',
    durationMs: 1420,
  },
];

export const RewindBranches: React.FC<RewindBranchesProps> = ({
  initialCheckpoints = INITIAL_CHECKPOINTS,
  className,
}) => {
  const [checkpoints, setCheckpoints] = useState<RewindCheckpoint[]>(initialCheckpoints);
  const [liveBranchId, setLiveBranchId] = useState<string>('main');
  const [forkCount, setForkCount] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string>(
    initialCheckpoints[initialCheckpoints.length - 1]?.id ?? 'cp-1'
  );

  // Determine which checkpoints are on the active lineage (from live head back to root)
  const { liveIds, branchColumns, rowPositions } = useMemo(() => {
    const byId = new Map(checkpoints.map((c) => [c.id, c]));
    const liveBranchNodes = checkpoints.filter((c) => c.branchId === liveBranchId);
    const liveHead = liveBranchNodes[liveBranchNodes.length - 1];

    const activeSet = new Set<string>();
    let cur: RewindCheckpoint | undefined = liveHead;
    while (cur) {
      activeSet.add(cur.id);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }

    // Assign each branchId a horizontal lane (column 0 = main, 1 = fork-1, etc.)
    const branches: string[] = [];
    for (const c of checkpoints) {
      if (!branches.includes(c.branchId)) branches.push(c.branchId);
    }
    const cols = new Map<string, number>();
    branches.forEach((b, idx) => cols.set(b, idx));

    // Layout nodes in graph coordinates (horizontal time axis = step, vertical lane = branch)
    const positions = new Map<string, { x: number; y: number; lane: number }>();
    const stepX = 118;
    const laneY = 54;
    for (const c of checkpoints) {
      const lane = cols.get(c.branchId) ?? 0;
      positions.set(c.id, {
        x: 42 + (c.step - 1) * stepX,
        y: 34 + lane * laneY,
        lane,
      });
    }

    return { liveIds: activeSet, branchColumns: branches, rowPositions: positions };
  }, [checkpoints, liveBranchId]);

  const selectedNode = checkpoints.find((c) => c.id === selectedId) ?? checkpoints[0];

  const handleRewind = (target: RewindCheckpoint) => {
    const nextForkNum = forkCount + 1;
    const nextBranchId = `attempt-${nextForkNum + 1}`;
    const template = FORK_STEP_TEMPLATES[0];
    const newId = `cp-f${nextForkNum}-1`;

    const newNode: RewindCheckpoint = {
      id: newId,
      step: target.step + 1,
      label: template.label,
      tool: template.tool,
      summary: template.summary,
      durationMs: template.durationMs,
      branchId: nextBranchId,
      parentId: target.id,
    };

    setForkCount(nextForkNum);
    setCheckpoints((prev) => [...prev, newNode]);
    setLiveBranchId(nextBranchId);
    setSelectedId(newId);
  };

  const handleAdvanceStep = () => {
    const liveNodes = checkpoints.filter((c) => c.branchId === liveBranchId);
    const head = liveNodes[liveNodes.length - 1];
    if (!head || head.step >= 5) return;

    const templateIdx = Math.min(liveNodes.length, FORK_STEP_TEMPLATES.length - 1);
    const tpl = FORK_STEP_TEMPLATES[templateIdx];
    const newId = `cp-${liveBranchId}-${head.step + 1}`;
    const newNode: RewindCheckpoint = {
      id: newId,
      step: head.step + 1,
      label: tpl.label,
      tool: tpl.tool,
      summary: tpl.summary,
      durationMs: tpl.durationMs,
      branchId: liveBranchId,
      parentId: head.id,
    };
    setCheckpoints((prev) => [...prev, newNode]);
    setSelectedId(newId);
  };

  const handleReset = () => {
    setCheckpoints(initialCheckpoints);
    setLiveBranchId('main');
    setForkCount(0);
    setSelectedId(initialCheckpoints[initialCheckpoints.length - 1].id);
  };

  const maxStep = Math.max(...checkpoints.map((c) => c.step), 4);
  const svgWidth = Math.max(520, 42 + maxStep * 118);
  const svgHeight = Math.max(88, 28 + branchColumns.length * 54);

  const liveHead = useMemo(() => {
    const nodes = checkpoints.filter((c) => c.branchId === liveBranchId);
    return nodes[nodes.length - 1];
  }, [checkpoints, liveBranchId]);

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={14} />
          </div>
          <span className="text-[13px] font-semibold text-[var(--text)]">
            Rewind Branches
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#1d93d2]">
            <GitBranch className="h-3 w-3" />
            {liveBranchId}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {liveHead && liveHead.step < 5 && (
            <button
              type="button"
              onClick={handleAdvanceStep}
              className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Next step
            </button>
          )}
          {forkCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Git-Graph SVG Canvas */}
      <div className="overflow-x-auto border-b border-[var(--border)] bg-[var(--preview)] px-3 py-3 aui-scroll">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[460px] h-auto select-none"
        >
          {/* Edges: draw abandoned edges first, then live edges on top */}
          {[false, true].map((drawLive) =>
            checkpoints.map((cp) => {
              if (!cp.parentId) return null;
              const from = rowPositions.get(cp.parentId);
              const to = rowPositions.get(cp.id);
              if (!from || !to) return null;

              const isLiveEdge = liveIds.has(cp.id) && liveIds.has(cp.parentId);
              if (isLiveEdge !== drawLive) return null;

              const midX = (from.x + to.x) / 2;
              const pathD =
                from.y === to.y
                  ? `M ${from.x} ${from.y} L ${to.x} ${to.y}`
                  : `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;

              return (
                <path
                  key={`edge-${cp.id}`}
                  d={pathD}
                  fill="none"
                  stroke={isLiveEdge ? '#1d93d2' : 'var(--text-subtle)'}
                  strokeWidth={isLiveEdge ? 2.5 : 1.75}
                  strokeDasharray={isLiveEdge ? undefined : '4 4'}
                  strokeLinecap="round"
                  opacity={isLiveEdge ? 1 : 0.65}
                />
              );
            })
          )}

          {/* Branch lane labels */}
          {branchColumns.map((bId, idx) => {
            const isCurrent = bId === liveBranchId;
            return (
              <text
                key={`lane-${bId}`}
                x={8}
                y={34 + idx * 54 + 3}
                fontSize="8.5"
                fontFamily="var(--font-mono)"
                fill={isCurrent ? '#1d93d2' : 'var(--text-subtle)'}
                fontWeight={isCurrent ? '600' : '400'}
              >
                {idx === 0 ? 'v1' : `v${idx + 1}`}
              </text>
            );
          })}

          {/* Checkpoint Nodes */}
          {checkpoints.map((cp) => {
            const pos = rowPositions.get(cp.id);
            if (!pos) return null;
            const isLive = liveIds.has(cp.id);
            const isSelected = selectedId === cp.id;
            const isHead = liveHead?.id === cp.id;

            return (
              <g
                key={cp.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => setSelectedId(cp.id)}
                className="cursor-pointer"
              >
                {/* Selection ring */}
                {isSelected && (
                  <circle
                    r={13}
                    fill={isLive ? 'rgba(29, 147, 210, 0.14)' : 'var(--muted-bg)'}
                    stroke={isLive ? '#1d93d2' : 'var(--text-muted)'}
                    strokeWidth="1.25"
                  />
                )}

                {/* Node dot */}
                <circle
                  r={isHead ? 7.5 : 6.5}
                  fill={isLive ? '#1d93d2' : 'var(--card)'}
                  stroke={isLive ? '#1d93d2' : 'var(--text-subtle)'}
                  strokeWidth={isLive ? 2 : 1.75}
                  strokeDasharray={!isLive ? '2.5 2' : undefined}
                />
                {isHead && <circle r={2.5} fill="#ffffff" />}

                {/* Step label */}
                <text
                  y={-13}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                  fill={isLive ? 'var(--text)' : 'var(--text-subtle)'}
                  fontWeight={isSelected ? '700' : '500'}
                >
                  cp-{cp.step}
                </text>
                <text
                  y={21}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                  fill={isLive ? 'var(--text-muted)' : 'var(--text-subtle)'}
                >
                  {cp.tool}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Checkpoint Inspector */}
      {selectedNode && (
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <GitCommit
                  className={cn(
                    'h-4 w-4 shrink-0',
                    liveIds.has(selectedNode.id)
                      ? 'text-[#1d93d2]'
                      : 'text-[var(--text-subtle)]'
                  )}
                />
                <span className="text-[13px] font-semibold text-[var(--text)]">
                  Step {selectedNode.step}: {selectedNode.label}
                </span>
                {liveIds.has(selectedNode.id) ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[#1d93d2]">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    Live lineage
                  </span>
                ) : (
                  <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                    Abandoned future
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[var(--text-muted)] pl-6">
                {selectedNode.summary}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {formatDuration(selectedNode.durationMs)}
              </span>
              {selectedNode.id !== liveHead?.id && (
                <button
                  type="button"
                  onClick={() => handleRewind(selectedNode)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1d93d2]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[#1d93d2] hover:bg-[#1d93d2]/15 transition-colors cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Rewind & fork here
                </button>
              )}
            </div>
          </div>

          {/* Quick Checkpoint Picker Strip */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border)]">
            <span className="text-[10.5px] text-[var(--text-subtle)] mr-1">
              Click any node or quick-rewind:
            </span>
            {checkpoints
              .filter((c) => c.step <= 3)
              .slice(0, 3)
              .map((cp) => (
                <button
                  key={`quick-${cp.id}`}
                  type="button"
                  onClick={() => handleRewind(cp)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] hover:border-[#1d93d2]/50 hover:text-[#1d93d2] transition-colors cursor-pointer"
                >
                  <Undo2 className="h-2.5 w-2.5" />
                  cp-{cp.step}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default function RewindBranchesDemo() {
  return <RewindBranches />;
}
