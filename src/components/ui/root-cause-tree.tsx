import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type FaultVerdict = 'failure' | 'ruled-out' | 'confirmed';

export interface FaultNode {
  id: string;
  parentId: string | null;
  label: string;
  metric: string;
  evidence: string;
  verdict: FaultVerdict;
  /** Order in which the agent checks this hypothesis (0 = root failure) */
  checkOrder: number;
  /** Normalized SVG coordinates on 640x250 canvas */
  x: number;
  y: number;
}

export interface RootCauseTreeProps {
  nodes?: FaultNode[];
  className?: string;
}

const DEFAULT_NODES: FaultNode[] = [
  {
    id: 'root',
    parentId: null,
    label: '502 on /v2/checkout',
    metric: '14.2% error rate',
    evidence: 'Edge gateway timed out waiting for upstream checkout-api pods at 04:12 UTC.',
    verdict: 'failure',
    checkOrder: 0,
    x: 320,
    y: 34,
  },
  {
    id: 'h-dns',
    parentId: 'root',
    label: 'DNS / TLS handshake',
    metric: 'p99 11ms · OK',
    evidence: 'Synthetic probes confirm edge-to-origin TLS handshakes stayed healthy at 11ms.',
    verdict: 'ruled-out',
    checkOrder: 1,
    x: 112,
    y: 120,
  },
  {
    id: 'h-db',
    parentId: 'root',
    label: 'DB connection pool',
    metric: '100/100 leased',
    evidence: 'PgBouncer wait queue spiked to 312 clients with 4.9s average wait time.',
    verdict: 'confirmed',
    checkOrder: 2,
    x: 320,
    y: 120,
  },
  {
    id: 'h-mem',
    parentId: 'root',
    label: 'Pod OOM / CPU throttle',
    metric: 'CPU 41% · OK',
    evidence: 'Kubernetes metrics show zero pod restarts and steady 41% CPU across 6 replicas.',
    verdict: 'ruled-out',
    checkOrder: 3,
    x: 528,
    y: 120,
  },
  {
    id: 'h-db-lock',
    parentId: 'h-db',
    label: 'DDL migration lock',
    metric: '0 AccessExclusive',
    evidence: 'pg_locks contained no blocking DDL locks during the incident window.',
    verdict: 'ruled-out',
    checkOrder: 4,
    x: 205,
    y: 208,
  },
  {
    id: 'h-db-scan',
    parentId: 'h-db',
    label: 'Unindexed webhook scan',
    metric: 'SeqScan 4.8s · ROOT',
    evidence:
      '410 concurrent Stripe retries triggered sequential scans on billing_events (28M rows), saturating the pool.',
    verdict: 'confirmed',
    checkOrder: 5,
    x: 435,
    y: 208,
  },
];

export const RootCauseTree: React.FC<RootCauseTreeProps> = ({
  nodes = DEFAULT_NODES,
  className,
}) => {
  const maxOrder = useMemo(() => Math.max(...nodes.map((n) => n.checkOrder)), [nodes]);
  const [step, setStep] = useState<number>(maxOrder);
  const [playing, setPlaying] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string>('h-db-scan');

  useEffect(() => {
    if (!playing) return;
    if (step >= maxOrder) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setStep((s) => {
        const next = Math.min(maxOrder, s + 1);
        const target = nodes.find((n) => n.checkOrder === next);
        if (target) setSelectedId(target.id);
        return next;
      });
    }, 900);
    return () => window.clearTimeout(id);
  }, [playing, step, maxOrder, nodes]);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  // Confirmed path upward to root failure (only lights up once confirmed leaf is reached)
  const confirmedPathIds = useMemo(() => {
    const confirmedLeaf = nodes.find(
      (n) => n.verdict === 'confirmed' && n.checkOrder === maxOrder && step >= n.checkOrder
    );
    const set = new Set<string>();
    let cur: FaultNode | undefined = confirmedLeaf;
    while (cur) {
      set.add(cur.id);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    return set;
  }, [nodes, byId, maxOrder, step]);

  const selectedNode = byId.get(selectedId) ?? nodes[0];

  const handleReplay = () => {
    setStep(0);
    setSelectedId('root');
    setPlaying(true);
  };

  const handleStep = () => {
    setPlaying(false);
    setStep((prev) => {
      const next = prev >= maxOrder ? 0 : prev + 1;
      const found = nodes.find((n) => n.checkOrder === next);
      if (found) setSelectedId(found.id);
      return next;
    });
  };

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
            <AgentPixelMark
              variant="shield"
              color={confirmedPathIds.size > 0 ? '#e11d48' : '#1d93d2'}
              size={14}
              active={playing}
            />
          </div>
          <span className="text-[13px] font-semibold text-[var(--text)]">
            Root Cause Tree
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
            check {step}/{maxOrder}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (step >= maxOrder) {
                handleReplay();
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? 'Pause' : step >= maxOrder ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <StepForward className="h-3 w-3" />
            Step
          </button>
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Restart diagnosis"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Fault Tree */}
      <div className="border-b border-[var(--border)] bg-[var(--preview)] p-3">
        <svg viewBox="0 0 640 250" className="w-full h-auto select-none">
          <defs>
            <filter id="rct-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#e11d48" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Connecting Bezier Branches */}
          {nodes.map((node) => {
            if (!node.parentId) return null;
            const parent = byId.get(node.parentId);
            if (!parent) return null;

            const isChecked = step >= node.checkOrder;
            const isConfirmedEdge =
              confirmedPathIds.has(node.id) && confirmedPathIds.has(parent.id);
            const isRuledOut = isChecked && node.verdict === 'ruled-out';

            const startY = parent.y + 22;
            const endY = node.y - 22;
            const midY = (startY + endY) / 2;
            const d = `M ${parent.x} ${startY} C ${parent.x} ${midY}, ${node.x} ${midY}, ${node.x} ${endY}`;

            return (
              <path
                key={`branch-${node.id}`}
                d={d}
                fill="none"
                stroke={
                  isConfirmedEdge
                    ? '#e11d48'
                    : isRuledOut
                      ? 'var(--text-subtle)'
                      : isChecked
                        ? '#f59e0b'
                        : 'var(--border)'
                }
                strokeWidth={isConfirmedEdge ? 2.6 : 1.5}
                strokeDasharray={isRuledOut ? '4 3' : undefined}
                opacity={isRuledOut ? 0.4 : 1}
                className={cn(isConfirmedEdge && 'transition-all duration-300')}
              />
            );
          })}

          {/* Fault Tree Nodes */}
          {nodes.map((node) => {
            const isChecked = step >= node.checkOrder;
            const isCheckingNow = playing && step + 1 === node.checkOrder;
            const isRuledOut = isChecked && node.verdict === 'ruled-out';
            const isOnConfirmedPath = confirmedPathIds.has(node.id);
            const isRootCauseLeaf =
              isOnConfirmedPath && node.checkOrder === maxOrder;
            const isSelected = selectedId === node.id;

            const boxW = node.id === 'root' ? 196 : 172;
            const boxH = 44;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x - boxW / 2}, ${node.y - boxH / 2})`}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                opacity={isRuledOut ? 0.48 : 1}
                filter={isRootCauseLeaf ? 'url(#rct-glow)' : undefined}
              >
                <rect
                  width={boxW}
                  height={boxH}
                  rx={10}
                  fill={
                    isRootCauseLeaf
                      ? 'rgba(225, 29, 72, 0.14)'
                      : isOnConfirmedPath
                        ? 'rgba(245, 158, 11, 0.10)'
                        : 'var(--card)'
                  }
                  stroke={
                    isRootCauseLeaf
                      ? '#e11d48'
                      : isOnConfirmedPath
                        ? '#f59e0b'
                        : isSelected
                          ? '#1d93d2'
                          : isCheckingNow
                            ? '#1d93d2'
                            : 'var(--border)'
                  }
                  strokeWidth={isRootCauseLeaf || isSelected ? 1.8 : 1.1}
                />

                {/* Status dot */}
                <circle
                  cx={14}
                  cy={15}
                  r={4}
                  fill={
                    node.verdict === 'failure'
                      ? '#e11d48'
                      : !isChecked
                        ? 'var(--border)'
                        : isRuledOut
                          ? 'var(--text-subtle)'
                          : isRootCauseLeaf
                            ? '#e11d48'
                            : '#f59e0b'
                  }
                />

                {/* Node title (strikethrough if ruled out) */}
                <text
                  x={25}
                  y={18.5}
                  fontSize="11"
                  fontWeight="600"
                  fill={isRuledOut ? 'var(--text-muted)' : 'var(--text)'}
                  textDecoration={isRuledOut ? 'line-through' : undefined}
                >
                  {node.label}
                </text>

                {/* Metric subtitle */}
                <text
                  x={25}
                  y={34}
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                  fill={
                    isRootCauseLeaf
                      ? '#e11d48'
                      : isOnConfirmedPath
                        ? '#d97706'
                        : 'var(--text-muted)'
                  }
                >
                  {!isChecked ? 'Pending check…' : node.metric}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Hypothesis Evidence Footer */}
      {selectedNode && (
        <div className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-[12px]">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {selectedNode.verdict === 'failure' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            ) : step < selectedNode.checkOrder ? (
              <Loader2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)] animate-spin" />
            ) : selectedNode.verdict === 'ruled-out' ? (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-subtle)]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'font-semibold text-[var(--text)]',
                    step >= selectedNode.checkOrder &&
                      selectedNode.verdict === 'ruled-out' &&
                      'line-through text-[var(--text-muted)]'
                  )}
                >
                  {selectedNode.label}
                </span>
                <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                  · {selectedNode.metric}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)] leading-relaxed">
                {step < selectedNode.checkOrder
                  ? 'Agent has not evaluated this hypothesis yet. Press Step or Play.'
                  : selectedNode.evidence}
              </p>
            </div>
          </div>

          {step >= selectedNode.checkOrder && selectedNode.verdict === 'confirmed' && (
            <span className="shrink-0 rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-rose-600 dark:text-rose-400">
              {selectedNode.checkOrder === maxOrder ? 'Root Cause' : 'Contributing Factor'}
            </span>
          )}
          {step >= selectedNode.checkOrder && selectedNode.verdict === 'ruled-out' && (
            <span className="shrink-0 rounded-full bg-[var(--muted-bg)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
              Ruled out
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default function RootCauseTreeDemo() {
  return <RootCauseTree />;
}
