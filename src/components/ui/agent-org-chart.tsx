import React, { useState } from 'react';
import { AlertTriangle, Bell, Check, RotateCcw, Shield, User } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export interface OrgNode {
  id: string;
  kind: 'human' | 'agent';
  name: string;
  role: string;
  parentId?: string;
  initials?: string;
  variant?: AgentMarkVariant;
  color: string;
  badge?: string;
  x: number; // center X in 720px SVG coordinate space
  y: number; // center Y in 340px SVG coordinate space
}

export interface AgentOrgChartProps {
  nodes?: OrgNode[];
  className?: string;
}

const DEFAULT_NODES: OrgNode[] = [
  {
    id: 'vp',
    kind: 'human',
    name: 'Elena Park',
    role: 'VP Engineering',
    initials: 'EP',
    color: '#171717',
    badge: 'Final approver',
    x: 360,
    y: 44,
  },
  {
    id: 'mgr-infra',
    kind: 'human',
    name: 'Marcus Chen',
    role: 'Infra Lead',
    parentId: 'vp',
    initials: 'MC',
    color: '#1d93d2',
    badge: 'On-call',
    x: 190,
    y: 152,
  },
  {
    id: 'mgr-prod',
    kind: 'human',
    name: 'Sora Sato',
    role: 'Billing Lead',
    parentId: 'vp',
    initials: 'SS',
    color: '#7c3aed',
    badge: 'Owner',
    x: 530,
    y: 152,
  },
  {
    id: 'ag-deploy',
    kind: 'agent',
    name: 'Canary Bot',
    role: 'Deploy Agent',
    parentId: 'mgr-infra',
    variant: 'shield',
    color: '#059669',
    badge: 'L2 Auto',
    x: 100,
    y: 274,
  },
  {
    id: 'ag-db',
    kind: 'agent',
    name: 'Schema Guard',
    role: 'Migration Agent',
    parentId: 'mgr-infra',
    variant: 'grid',
    color: '#d97706',
    badge: 'L1 Guided',
    x: 280,
    y: 274,
  },
  {
    id: 'ag-bill',
    kind: 'agent',
    name: 'Ledger Sync',
    role: 'Stripe Agent',
    parentId: 'mgr-prod',
    variant: 'orbit',
    color: '#1d93d2',
    badge: 'L2 Auto',
    x: 450,
    y: 274,
  },
  {
    id: 'ag-triage',
    kind: 'agent',
    name: 'Triage Scout',
    role: 'Support Agent',
    parentId: 'mgr-prod',
    variant: 'spark',
    color: '#e11d48',
    badge: 'L3 Auto',
    x: 620,
    y: 274,
  },
];

function getEscalationChain(startId: string, nodes: OrgNode[]): string[] {
  const chain: string[] = [startId];
  let curr = nodes.find((n) => n.id === startId);
  while (curr?.parentId) {
    chain.push(curr.parentId);
    curr = nodes.find((n) => n.id === curr?.parentId);
  }
  return chain;
}

function sampleSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number
): [number, number] {
  const midY = (y1 + y2) / 2;
  // 3 orthogonal segments: (x1,y1)->(x1,midY)->(x2,midY)->(x2,y2)
  const d1 = Math.abs(midY - y1);
  const d2 = Math.abs(x2 - x1);
  const d3 = Math.abs(y2 - midY);
  const total = d1 + d2 + d3 || 1;
  const dist = t * total;
  if (dist <= d1) {
    const r = d1 === 0 ? 0 : dist / d1;
    return [x1, y1 + (midY - y1) * r];
  }
  if (dist <= d1 + d2) {
    const r = d2 === 0 ? 0 : (dist - d1) / d2;
    return [x1 + (x2 - x1) * r, midY];
  }
  const r = d3 === 0 ? 0 : (dist - d1 - d2) / d3;
  return [x2, midY + (y2 - midY) * r];
}

export const AgentOrgChart: React.FC<AgentOrgChartProps> = ({
  nodes = DEFAULT_NODES,
  className,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('ag-db');
  const [escalatingFromId, setEscalatingFromId] = useState<string | null>(null);
  const [pulseStep, setPulseStep] = useState<number>(0); // 0..1 travelling upward
  const [acknowledged, setAcknowledged] = useState<boolean>(false);

  const escalationChain = escalatingFromId
    ? getEscalationChain(escalatingFromId, nodes)
    : [];

  useAnimationFrame(
    (dtMs) => {
      setPulseStep((p) => (p + (0.035 / 36) * dtMs) % 1);
    },
    Boolean(escalatingFromId && !acknowledged)
  );

  const triggerEscalation = (agentId?: string) => {
    const target = agentId ?? selectedAgentId;
    setSelectedAgentId(target);
    setEscalatingFromId(target);
    setAcknowledged(false);
    setPulseStep(0);
  };

  const handleReset = () => {
    setEscalatingFromId(null);
    setAcknowledged(false);
    setPulseStep(0);
  };

  const agentNode = nodes.find((n) => n.id === (escalatingFromId ?? selectedAgentId));
  const ownerNode = agentNode?.parentId
    ? nodes.find((n) => n.id === agentNode.parentId)
    : undefined;

  // Compute live pulse position along child -> parent connector
  const pulsePoint = (() => {
    if (!escalatingFromId || acknowledged || escalationChain.length < 2) return null;
    const child = nodes.find((n) => n.id === escalationChain[0]);
    const parent = nodes.find((n) => n.id === escalationChain[1]);
    if (!child || !parent) return null;
    return sampleSegment(child.x, child.y - 26, parent.x, parent.y + 26, pulseStep);
  })();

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
            Agent Org Chart
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            3 humans · 4 agents
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerEscalation()}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/12 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
          >
            <AlertTriangle className="h-3 w-3" />
            Trigger escalation
          </button>
          {escalatingFromId && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Interactive SVG Org Tree */}
      <div className="px-3 py-3 bg-[var(--card)]">
        <svg
          viewBox="0 0 720 330"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Human and AI agent organizational chart"
        >
          {/* Orthogonal Reporting Connectors */}
          {nodes.map((node) => {
            if (!node.parentId) return null;
            const parent = nodes.find((p) => p.id === node.parentId);
            if (!parent) return null;
            const x1 = node.x;
            const y1 = node.y - 26;
            const x2 = parent.x;
            const y2 = parent.y + 26;
            const midY = (y1 + y2) / 2;
            const isOnEscalationPath =
              !acknowledged &&
              escalationChain.includes(node.id) &&
              escalationChain.includes(parent.id);
            const isDirectEscalation =
              !acknowledged &&
              escalationChain[0] === node.id &&
              escalationChain[1] === parent.id;

            const d = `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
            return (
              <g key={`edge-${node.id}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={isOnEscalationPath ? '#d97706' : 'var(--border)'}
                  strokeWidth={isDirectEscalation ? 2.6 : isOnEscalationPath ? 1.8 : 1.5}
                  strokeDasharray={isOnEscalationPath && !isDirectEscalation ? '4 4' : 'none'}
                  opacity={isOnEscalationPath ? 1 : 0.9}
                />
              </g>
            );
          })}

          {/* Animated Amber Escalation Pulse Travelling Up Connector */}
          {pulsePoint && (
            <g>
              <circle cx={pulsePoint[0]} cy={pulsePoint[1]} r={11} fill="#f59e0b" opacity={0.25} />
              <circle cx={pulsePoint[0]} cy={pulsePoint[1]} r={5.5} fill="#f59e0b" />
              <circle cx={pulsePoint[0]} cy={pulsePoint[1]} r={2.2} fill="#ffffff" />
            </g>
          )}

          {/* Nodes Rendered via ForeignObject for crisp affectUI cards */}
          {nodes.map((node) => {
            const isEscalatingSource = escalatingFromId === node.id && !acknowledged;
            const isAlertedOwner =
              !acknowledged &&
              escalationChain.length > 1 &&
              escalationChain[1] === node.id;
            const isSelected = selectedAgentId === node.id;
            const cardW = node.kind === 'human' ? 168 : 146;
            const cardH = 54;

            return (
              <foreignObject
                key={node.id}
                x={node.x - cardW / 2}
                y={node.y - cardH / 2}
                width={cardW}
                height={cardH}
                className="overflow-visible"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (node.kind === 'agent') {
                      setSelectedAgentId(node.id);
                      if (escalatingFromId) triggerEscalation(node.id);
                    }
                  }}
                  className={cn(
                    'flex h-full w-full items-center gap-2 rounded-xl border px-2.5 text-left transition-all',
                    node.kind === 'agent' ? 'cursor-pointer' : 'cursor-default',
                    isEscalatingSource || isAlertedOwner
                      ? 'border-amber-500 bg-amber-500/12 shadow-[0_0_0_3px_rgba(245,158,11,0.16)]'
                      : isSelected && node.kind === 'agent'
                      ? 'border-[var(--accent)]/50 bg-[var(--card)] shadow-[var(--shadow-pop)]'
                      : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] hover:border-[var(--text-subtle)]'
                  )}
                >
                  {node.kind === 'human' ? (
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold text-white"
                      style={{ backgroundColor: isAlertedOwner ? '#d97706' : node.color }}
                    >
                      {node.initials ?? <User className="h-3.5 w-3.5" />}
                    </div>
                  ) : (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
                      <AgentPixelMark
                        variant={node.variant ?? 'bot'}
                        color={isEscalatingSource ? '#d97706' : node.color}
                        size={14}
                        active={isEscalatingSource}
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[11.5px] font-semibold text-[var(--text)]">
                        {node.name}
                      </span>
                      {isAlertedOwner && (
                        <Bell className="h-3 w-3 shrink-0 text-amber-500 animate-bounce" />
                      )}
                    </div>
                    <div className="truncate text-[10px] text-[var(--text-muted)]">
                      {node.role}
                    </div>
                  </div>
                </button>
              </foreignObject>
            );
          })}
        </svg>
      </div>

      {/* Escalation Status Bar */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-2.5 text-[11.5px] transition-colors',
          escalatingFromId && !acknowledged
            ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
            : 'bg-[var(--preview)] text-[var(--text-muted)]'
        )}
      >
        {escalatingFromId && !acknowledged && agentNode && ownerNode ? (
          <>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>{agentNode.name}</strong> escalated blocked schema policy to{' '}
                <strong>{ownerNode.name}</strong> ({ownerNode.role})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAcknowledged(true)}
              className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            >
              <Check className="h-3 w-3" />
              Acknowledge
            </button>
          </>
        ) : acknowledged && ownerNode ? (
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
            <Shield className="h-3.5 w-3.5" />
            Escalation acknowledged by {ownerNode.name} — agent resumed within guardrail.
          </div>
        ) : (
          <span>
            Select any agent card and click <strong>Trigger escalation</strong> to route an alert pulse to its human owner.
          </span>
        )}
      </div>
    </div>
  );
};

export default function AgentOrgChartDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <AgentOrgChart />
    </div>
  );
}
