import React, { useState } from 'react';
import {
  Check,
  X,
  AlertTriangle,
  Activity,
  Pause,
  Play,
  RotateCcw,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';
import { useAnimationFrame } from '../../lib/use-raf';

export interface GraphNode {
  id: string;
  label: string;
  kind: 'agent' | 'tool';
  x: number;
  y: number;
  color: string;
  variant?: AgentMarkVariant;
  needsInput?: boolean;
  inputPrompt?: string;
  recentCalls: { name: string; durationMs: number; status: 'ok' | 'waiting' }[];
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label: string;
}

export interface AgentGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  className?: string;
}

export const AgentGraph: React.FC<AgentGraphProps> = ({
  nodes,
  edges,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>('ag-deploy');
  const [resolvedIds, setResolvedIds] = useState<Record<string, 'approved' | 'denied'>>({});
  const [live, setLive] = useState<boolean>(true);
  const [phase, setPhase] = useState<number>(0);

  useAnimationFrame((dtMs) => {
    setPhase((p) => (p + (0.028 / 45) * dtMs) % 1);
  }, live);

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const selectedNode = nodeMap.get(selectedId) ?? nodes[0];

  const isNodeWaiting = (node: GraphNode) =>
    Boolean(node.needsInput && !resolvedIds[node.id]);

  const waitingCount = nodes.filter(isNodeWaiting).length;

  const resolveNode = (id: string, decision: 'approved' | 'denied') => {
    setResolvedIds((prev) => ({ ...prev, [id]: decision }));
  };

  const resetAll = () => {
    setResolvedIds({});
  };

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-[13px] font-semibold">Live Agent &amp; Tool Graph</h3>
          {waitingCount > 0 ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              <AlertTriangle className="w-3 h-3" />
              {waitingCount} needs input
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3 h-3" />
              Running autonomously
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {Object.keys(resolvedIds).length > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setLive((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text)] cursor-pointer"
          >
            {live ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {live ? 'Pause' : 'Resume'}
          </button>
        </div>
      </div>

      {/* Interactive SVG Network Graph */}
      <div className="p-3 bg-[var(--card)] overflow-x-auto aui-scroll">
        <svg
          viewBox="0 0 640 260"
          className="w-full min-w-[480px] h-auto select-none"
          role="img"
          aria-label="Live network graph of agents and tools"
        >
          {/* Subtle dot grid background */}
          <defs>
            <pattern
              id="aui-graph-dots"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="1.5"
                cy="1.5"
                r="1"
                fill="var(--border)"
                opacity="0.7"
              />
            </pattern>
          </defs>
          <rect width="640" height="260" rx="10" fill="url(#aui-graph-dots)" />

          {/* Edges + Travelling Call & Reply Pulses */}
          {edges.map((edge, idx) => {
            const a = nodeMap.get(edge.from);
            const b = nodeMap.get(edge.to);
            if (!a || !b) return null;

            const isConnectedToSelected =
              selectedId === a.id || selectedId === b.id;
            const waitingEdge = isNodeWaiting(a) || isNodeWaiting(b);

            const tCall = (phase + idx * 0.19) % 1;
            const tReply = (1 - ((phase + idx * 0.19 + 0.5) % 1));

            const callX = a.x + (b.x - a.x) * tCall;
            const callY = a.y + (b.y - a.y) * tCall;
            const replyX = a.x + (b.x - a.x) * tReply;
            const replyY = a.y + (b.y - a.y) * tReply;

            return (
              <g key={edge.id}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={
                    waitingEdge
                      ? '#f59e0b'
                      : isConnectedToSelected
                      ? a.color
                      : 'var(--border)'
                  }
                  strokeWidth={isConnectedToSelected ? 2.2 : 1.5}
                  strokeOpacity={isConnectedToSelected ? 0.85 : 0.7}
                  strokeDasharray={waitingEdge ? '4 4' : undefined}
                />

                {/* Outbound call pulse */}
                {!waitingEdge && (
                  <g>
                    <circle cx={callX} cy={callY} r={5.5} fill={a.color} opacity={0.22} />
                    <circle cx={callX} cy={callY} r={2.8} fill={a.color} />
                  </g>
                )}

                {/* Inbound reply pulse */}
                {!waitingEdge && idx % 2 === 0 && (
                  <g>
                    <circle cx={replyX} cy={replyY} r={5} fill="#10b981" opacity={0.22} />
                    <circle cx={replyX} cy={replyY} r={2.4} fill="#10b981" />
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const waiting = isNodeWaiting(node);
            const resolved = resolvedIds[node.id];
            const isSelected = selectedId === node.id;
            const strokeColor = waiting
              ? '#f59e0b'
              : resolved === 'approved'
              ? '#10b981'
              : node.color;

            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
              >
                {/* Warm amber halo for nodes awaiting human input */}
                {waiting && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={28}
                    fill="#f59e0b"
                    opacity={0.14}
                    className="animate-pulse"
                  />
                )}

                {isSelected && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.kind === 'agent' ? 24 : 19}
                    fill="none"
                    stroke="var(--text)"
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                  />
                )}

                {node.kind === 'agent' ? (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={18}
                    fill="var(--card)"
                    stroke={strokeColor}
                    strokeWidth={2.4}
                  />
                ) : (
                  <rect
                    x={node.x - 17}
                    y={node.y - 15}
                    width={34}
                    height={30}
                    rx={9}
                    fill="var(--card)"
                    stroke={strokeColor}
                    strokeWidth={1.8}
                  />
                )}

                {/* Node center symbol */}
                {node.kind === 'agent' ? (
                  <circle cx={node.x} cy={node.y} r={5} fill={strokeColor} />
                ) : (
                  <foreignObject x={node.x - 10} y={node.y - 10} width={20} height={20}>
                    <div className="flex h-full w-full items-center justify-center text-[var(--text)]">
                      <BrandLogo name={node.label} size={16} />
                    </div>
                  </foreignObject>
                )}

                {/* Label pill below node */}
                <text
                  x={node.x}
                  y={node.y + (node.kind === 'agent' ? 32 : 28)}
                  textAnchor="middle"
                  className={cn(
                    'text-[10.5px]',
                    node.kind === 'agent' ? 'font-semibold' : 'font-mono'
                  )}
                  fill={isSelected ? 'var(--text)' : 'var(--text-muted)'}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Node Inspector & Human Input Resolution */}
      <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--panel)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-center shrink-0 mt-0.5">
              {selectedNode.kind === 'agent' ? (
                <AgentPixelMark
                  variant={selectedNode.variant ?? 'bot'}
                  color={isNodeWaiting(selectedNode) ? '#f59e0b' : selectedNode.color}
                  size={15}
                  active={live}
                />
              ) : (
                <BrandLogo name={selectedNode.label} size={16} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold">
                  {selectedNode.label}
                </span>
                <span className="text-[10px] uppercase tracking-wider font-mono px-1.5 py-0.5 rounded bg-[var(--muted-bg)] text-[var(--text-muted)]">
                  {selectedNode.kind}
                </span>
                {resolvedIds[selectedNode.id] && (
                  <span
                    className={cn(
                      'text-[10.5px] font-medium px-1.5 py-0.5 rounded-full',
                      resolvedIds[selectedNode.id] === 'approved'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    )}
                  >
                    {resolvedIds[selectedNode.id] === 'approved'
                      ? 'Input approved'
                      : 'Skipped by human'}
                  </span>
                )}
              </div>

              {/* Human input resolution banner */}
              {isNodeWaiting(selectedNode) && selectedNode.inputPrompt && (
                <div className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11.5px] text-[var(--text)]">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>{selectedNode.inputPrompt}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => resolveNode(selectedNode.id, 'approved')}
                      className="aui-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveNode(selectedNode.id, 'denied')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Deny
                    </button>
                  </div>
                </div>
              )}

              {/* Recent calls */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedNode.recentCalls.map((call, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11px] font-mono tabular-nums"
                  >
                    <span className="text-[var(--text)]">{call.name}</span>
                    <span className="text-[var(--text-subtle)] inline-flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {formatDuration(call.durationMs)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DEMO_NODES: GraphNode[] = [
  {
    id: 'ag-lead',
    label: 'Orchestrator',
    kind: 'agent',
    x: 105,
    y: 120,
    color: '#1d93d2',
    variant: 'bot',
    recentCalls: [
      { name: 'delegate(Coder)', durationMs: 120, status: 'ok' },
      { name: 'delegate(Deployer)', durationMs: 95, status: 'ok' },
    ],
  },
  {
    id: 'ag-coder',
    label: 'PatchAgent',
    kind: 'agent',
    x: 310,
    y: 62,
    color: '#8b5cf6',
    variant: 'code',
    recentCalls: [
      { name: 'git.diff', durationMs: 180, status: 'ok' },
      { name: 'vitest.run', durationMs: 1420, status: 'ok' },
    ],
  },
  {
    id: 'ag-deploy',
    label: 'ReleaseAgent',
    kind: 'agent',
    x: 310,
    y: 180,
    color: '#10b981',
    variant: 'shield',
    needsInput: true,
    inputPrompt: 'Promote canary build v4.12.0 to 100% EU production traffic?',
    recentCalls: [
      { name: 'k8s.canary_health', durationMs: 410, status: 'ok' },
      { name: 'k8s.rollout_promote', durationMs: 0, status: 'waiting' },
    ],
  },
  {
    id: 'tl-git',
    label: 'github.api',
    kind: 'tool',
    x: 530,
    y: 36,
    color: '#6366f1',
    recentCalls: [
      { name: 'POST /pulls/612/checks', durationMs: 290, status: 'ok' },
    ],
  },
  {
    id: 'tl-pg',
    label: 'postgres.db',
    kind: 'tool',
    x: 530,
    y: 98,
    color: '#336791',
    recentCalls: [
      { name: 'pg.explain_index (0ms lock)', durationMs: 185, status: 'ok' },
    ],
  },
  {
    id: 'tl-stripe',
    label: 'stripe.billing',
    kind: 'tool',
    x: 530,
    y: 160,
    color: '#635BFF',
    recentCalls: [
      { name: 'POST /v1/webhooks/verify', durationMs: 240, status: 'ok' },
    ],
  },
  {
    id: 'tl-slack',
    label: 'slack.ops',
    kind: 'tool',
    x: 530,
    y: 222,
    color: '#2EB67D',
    recentCalls: [
      { name: 'chat.postMessage #releases', durationMs: 140, status: 'ok' },
    ],
  },
];

const DEMO_EDGES: GraphEdge[] = [
  { id: 'e1', from: 'ag-lead', to: 'ag-coder', label: 'patch' },
  { id: 'e2', from: 'ag-lead', to: 'ag-deploy', label: 'release' },
  { id: 'e3', from: 'ag-coder', to: 'tl-git', label: 'pr' },
  { id: 'e4', from: 'ag-coder', to: 'tl-pg', label: 'verify' },
  { id: 'e5', from: 'ag-deploy', to: 'tl-stripe', label: 'billing' },
  { id: 'e6', from: 'ag-deploy', to: 'tl-slack', label: 'notify' },
];

export default function AgentGraphDemo() {
  return <AgentGraph nodes={DEMO_NODES} edges={DEMO_EDGES} />;
}
