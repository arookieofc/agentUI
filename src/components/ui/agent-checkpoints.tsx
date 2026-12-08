import React, { useState } from 'react';
import {
  RotateCcw,
  GitCommit,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Clock,
  FileCode,
  ArrowRight,
} from 'lucide-react';
import { cn, formatDuration, formatCost } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface CheckpointItem {
  id: string;
  sha: string;
  label: string;
  summary: string;
  filesChanged: number;
  durationMs: number;
  costUsd: number;
  status: 'ok' | 'warn' | 'active';
}

export interface RewindBranch {
  id: string;
  fromIndex: number;
  label: string;
  checkpoints: CheckpointItem[];
}

export interface AgentCheckpointsProps {
  runTitle: string;
  baseCheckpoints: CheckpointItem[];
  className?: string;
}

const RETRY_TEMPLATES: Record<number, CheckpointItem[]> = {
  0: [
    {
      id: 'rw-0-1',
      sha: '9f1c2e',
      label: 'Strict schema parse',
      summary: 'Re-planned from clean repo state using Zod strict schema validation.',
      filesChanged: 2,
      durationMs: 1240,
      costUsd: 0.014,
      status: 'ok',
    },
    {
      id: 'rw-0-2',
      sha: '4d8a10',
      label: 'Green suite',
      summary: 'All 62 unit and contract tests passing without fallback casts.',
      filesChanged: 3,
      durationMs: 1850,
      costUsd: 0.021,
      status: 'active',
    },
  ],
  1: [
    {
      id: 'rw-1-1',
      sha: 'b73e09',
      label: 'Cursor pagination',
      summary: 'Switched away from offset pagination to keyset cursor after rewind.',
      filesChanged: 4,
      durationMs: 1620,
      costUsd: 0.019,
      status: 'ok',
    },
    {
      id: 'rw-1-2',
      sha: 'c29f44',
      label: 'Verify p95 < 25ms',
      summary: 'Load benchmark passed at 16.2ms p95; zero duplicate rows across pages.',
      filesChanged: 2,
      durationMs: 1410,
      costUsd: 0.016,
      status: 'active',
    },
  ],
  2: [
    {
      id: 'rw-2-1',
      sha: 'e54a81',
      label: 'Fix race in cache',
      summary: 'Replaced fire-and-forget invalidation with awaited singleflight lock.',
      filesChanged: 2,
      durationMs: 1180,
      costUsd: 0.012,
      status: 'ok',
    },
    {
      id: 'rw-2-2',
      sha: 'f01d77',
      label: 'Pass integration',
      summary: 'Flaky concurrency test passed 25/25 consecutive runs.',
      filesChanged: 1,
      durationMs: 2040,
      costUsd: 0.018,
      status: 'active',
    },
  ],
};

export const AgentCheckpoints: React.FC<AgentCheckpointsProps> = ({
  runTitle,
  baseCheckpoints,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    baseCheckpoints[2]?.id ?? baseCheckpoints[0].id
  );
  const [activeRewind, setActiveRewind] = useState<RewindBranch | null>(null);
  const [attemptCount, setAttemptCount] = useState<number>(1);

  const handleRewind = (index: number) => {
    const nextAttempt = attemptCount + 1;
    setAttemptCount(nextAttempt);
    const tpl = RETRY_TEMPLATES[index] ?? RETRY_TEMPLATES[1];
    const cloned = tpl.map((cp, i) => ({
      ...cp,
      id: `${cp.id}-a${nextAttempt}-${i}`,
    }));
    setActiveRewind({
      id: `attempt-${nextAttempt}`,
      fromIndex: index,
      label: `Attempt #${nextAttempt}`,
      checkpoints: cloned,
    });
    setSelectedId(cloned[cloned.length - 1].id);
  };

  const handleReset = () => {
    setActiveRewind(null);
    setAttemptCount(1);
    setSelectedId(baseCheckpoints[2]?.id ?? baseCheckpoints[0].id);
  };

  const allNodes: { cp: CheckpointItem; branch: 'main' | 'rewind'; index: number; abandoned: boolean }[] = [
    ...baseCheckpoints.map((cp, index) => ({
      cp,
      branch: 'main' as const,
      index,
      abandoned: Boolean(activeRewind && index > activeRewind.fromIndex),
    })),
    ...(activeRewind
      ? activeRewind.checkpoints.map((cp, index) => ({
          cp,
          branch: 'rewind' as const,
          index: activeRewind.fromIndex + 1 + index,
          abandoned: false,
        }))
      : []),
  ];

  const selectedEntry =
    allNodes.find((n) => n.cp.id === selectedId) ?? allNodes[0];

  const colCount = Math.max(
    baseCheckpoints.length,
    activeRewind ? activeRewind.fromIndex + 1 + activeRewind.checkpoints.length : 0
  );

  const svgWidth = 640;
  const svgHeight = activeRewind ? 172 : 104;
  const padX = 56;
  const xForCol = (col: number) =>
    padX + (col / Math.max(colCount - 1, 1)) * (svgWidth - padX * 2);
  const mainY = 46;
  const rewindY = 126;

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
          <AgentPixelMark variant="code" color="#1d93d2" size={16} />
          <h3 className="text-[13px] font-semibold truncate">{runTitle}</h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--muted-bg)] text-[var(--text-muted)]">
            <GitBranch className="w-3 h-3" />
            {activeRewind ? activeRewind.label : 'Attempt #1'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {activeRewind && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Original timeline
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Checkpoint Graph */}
      <div className="px-3 py-3 overflow-x-auto aui-scroll bg-[var(--card)]">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[480px] h-auto select-none transition-all"
        >
          {/* Main branch segments */}
          {baseCheckpoints.slice(0, -1).map((cp, idx) => {
            const x1 = xForCol(idx);
            const x2 = xForCol(idx + 1);
            const isAbandonedSeg = Boolean(
              activeRewind && idx >= activeRewind.fromIndex
            );
            return (
              <line
                key={`m-seg-${cp.id}`}
                x1={x1}
                y1={mainY}
                x2={x2}
                y2={mainY}
                stroke={isAbandonedSeg ? 'var(--text-subtle)' : '#1d93d2'}
                strokeWidth={isAbandonedSeg ? 1.75 : 2.5}
                strokeDasharray={isAbandonedSeg ? '4 4' : undefined}
                opacity={isAbandonedSeg ? 0.45 : 0.9}
              />
            );
          })}

          {/* Rewind branch curve + horizontal segments */}
          {activeRewind && (
            <g className="animate-aui-fade-up">
              <path
                d={`M ${xForCol(activeRewind.fromIndex)} ${mainY} C ${xForCol(activeRewind.fromIndex) + 32} ${mainY}, ${xForCol(activeRewind.fromIndex + 1) - 32} ${rewindY}, ${xForCol(activeRewind.fromIndex + 1)} ${rewindY}`}
                fill="none"
                stroke="#10b981"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              {activeRewind.checkpoints.slice(0, -1).map((cp, idx) => (
                <line
                  key={`r-seg-${cp.id}`}
                  x1={xForCol(activeRewind.fromIndex + 1 + idx)}
                  y1={rewindY}
                  x2={xForCol(activeRewind.fromIndex + 2 + idx)}
                  y2={rewindY}
                  stroke="#10b981"
                  strokeWidth={2.5}
                />
              ))}
              {/* Abandoned label pill */}
              <text
                x={xForCol(baseCheckpoints.length - 1)}
                y={mainY - 18}
                textAnchor="middle"
                className="text-[9.5px] font-medium"
                fill="var(--text-subtle)"
              >
                abandoned branch
              </text>
              {/* New branch label */}
              <text
                x={xForCol(activeRewind.fromIndex + 1) - 18}
                y={rewindY + 34}
                textAnchor="start"
                className="text-[10px] font-semibold"
                fill="#10b981"
              >
                {activeRewind.label} (active)
              </text>
            </g>
          )}

          {/* Base Checkpoint Nodes */}
          {baseCheckpoints.map((cp, idx) => {
            const cx = xForCol(idx);
            const abandoned = Boolean(activeRewind && idx > activeRewind.fromIndex);
            const isPivot = Boolean(activeRewind && idx === activeRewind.fromIndex);
            const isSelected = selectedId === cp.id;
            const nodeColor = abandoned
              ? 'var(--text-subtle)'
              : cp.status === 'warn'
              ? '#f59e0b'
              : '#1d93d2';

            return (
              <g
                key={cp.id}
                onClick={() => setSelectedId(cp.id)}
                className="cursor-pointer"
                opacity={abandoned ? 0.48 : 1}
              >
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={mainY}
                    r={13}
                    fill="none"
                    stroke="var(--text)"
                    strokeWidth={1.5}
                    strokeDasharray="2 2"
                  />
                )}
                <circle
                  cx={cx}
                  cy={mainY}
                  r={isPivot ? 8.5 : 7}
                  fill={abandoned ? 'var(--card)' : nodeColor}
                  stroke={nodeColor}
                  strokeWidth={2.2}
                />
                {isPivot && (
                  <circle cx={cx} cy={mainY} r={3} fill="#ffffff" />
                )}
                <text
                  x={cx}
                  y={mainY - 14}
                  textAnchor="middle"
                  className="font-mono text-[9.5px]"
                  fill="var(--text-subtle)"
                >
                  {cp.sha}
                </text>
                <text
                  x={cx}
                  y={mainY + 22}
                  textAnchor="middle"
                  className="text-[10.5px] font-medium"
                  fill={isSelected ? 'var(--text)' : 'var(--text-muted)'}
                >
                  {cp.label}
                </text>
              </g>
            );
          })}

          {/* Rewind Checkpoint Nodes */}
          {activeRewind &&
            activeRewind.checkpoints.map((cp, idx) => {
              const cx = xForCol(activeRewind.fromIndex + 1 + idx);
              const isSelected = selectedId === cp.id;
              return (
                <g
                  key={cp.id}
                  onClick={() => setSelectedId(cp.id)}
                  className="cursor-pointer animate-aui-fade-up"
                >
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={rewindY}
                      r={13}
                      fill="none"
                      stroke="var(--text)"
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={rewindY}
                    r={7.5}
                    fill="#10b981"
                    stroke="#10b981"
                    strokeWidth={2}
                  />
                  <text
                    x={cx}
                    y={rewindY - 14}
                    textAnchor="middle"
                    className="font-mono text-[9.5px]"
                    fill="#10b981"
                  >
                    {cp.sha}
                  </text>
                  <text
                    x={cx}
                    y={rewindY + 21}
                    textAnchor="middle"
                    className="text-[10.5px] font-medium"
                    fill={isSelected ? 'var(--text)' : 'var(--text-muted)'}
                  >
                    {cp.label}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>

      {/* Selected Checkpoint Detail + Rewind CTA */}
      <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--panel)] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--muted-bg)] text-[var(--text)]">
              <GitCommit className="w-3 h-3" />
              {selectedEntry.cp.sha}
            </span>
            <span className="text-[12.5px] font-semibold">
              {selectedEntry.cp.label}
            </span>
            {selectedEntry.abandoned ? (
              <span className="text-[10.5px] px-1.5 py-0.5 rounded-full bg-[var(--muted-bg)] text-[var(--text-muted)]">
                Abandoned · still inspectable
              </span>
            ) : selectedEntry.branch === 'rewind' ? (
              <span className="inline-flex items-center gap-1 text-[10.5px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Sparkles className="w-2.5 h-2.5" />
                Active rewind branch
              </span>
            ) : selectedEntry.cp.status === 'warn' ? (
              <span className="inline-flex items-center gap-1 text-[10.5px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-2.5 h-2.5" />
                Regression detected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10.5px] px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <CheckCircle2 className="w-2.5 h-2.5" />
                Snapshot saved
              </span>
            )}
          </div>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            {selectedEntry.cp.summary}
          </p>
          <div className="mt-1.5 flex items-center gap-3 text-[11px] font-mono tabular-nums text-[var(--text-subtle)]">
            <span className="inline-flex items-center gap-1">
              <FileCode className="w-3 h-3" />
              {selectedEntry.cp.filesChanged} files
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(selectedEntry.cp.durationMs)}
            </span>
            <span>{formatCost(selectedEntry.cp.costUsd)}</span>
          </div>
        </div>

        {/* Rewind CTA when an earlier base checkpoint is selected */}
        {selectedEntry.branch === 'main' &&
        selectedEntry.index < baseCheckpoints.length - 1 ? (
          <button
            type="button"
            onClick={() => handleRewind(selectedEntry.index)}
            className="aui-btn-primary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Rewind here
            <ArrowRight className="w-3 h-3 opacity-70" />
          </button>
        ) : (
          <div className="text-[11px] text-[var(--text-muted)] px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)]">
            Select an earlier checkpoint to branch &amp; rewind
          </div>
        )}
      </div>
    </div>
  );
};

const DEMO_CHECKPOINTS: CheckpointItem[] = [
  {
    id: 'cp-0',
    sha: 'a10e4c',
    label: 'Inspect repo',
    summary: 'Indexed feed API routes and cursor query helpers across 14 files.',
    filesChanged: 0,
    durationMs: 780,
    costUsd: 0.006,
    status: 'ok',
  },
  {
    id: 'cp-1',
    sha: '3b92d1',
    label: 'Draft query',
    summary: 'Added offset pagination query to GET /v2/events endpoint.',
    filesChanged: 3,
    durationMs: 1420,
    costUsd: 0.015,
    status: 'ok',
  },
  {
    id: 'cp-2',
    sha: '7c44f8',
    label: 'Wire cache',
    summary: 'Added Redis list cache invalidation on webhook write path.',
    filesChanged: 4,
    durationMs: 1890,
    costUsd: 0.022,
    status: 'ok',
  },
  {
    id: 'cp-3',
    sha: 'd81a02',
    label: 'Load test',
    summary: 'Benchmark flagged 410ms tail latency and duplicate items under concurrent writes.',
    filesChanged: 1,
    durationMs: 2650,
    costUsd: 0.028,
    status: 'warn',
  },
  {
    id: 'cp-4',
    sha: 'e90b6a',
    label: 'Retry patch',
    summary: 'Attempted mutex workaround on offset counter; still flaky on page boundary.',
    filesChanged: 2,
    durationMs: 1940,
    costUsd: 0.019,
    status: 'warn',
  },
];

export default function AgentCheckpointsDemo() {
  return (
    <AgentCheckpoints
      runTitle="Events Feed Pagination Refactor"
      baseCheckpoints={DEMO_CHECKPOINTS}
    />
  );
}
