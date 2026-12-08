import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Database,
  FileCode,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type ConflictUrgency = 'Critical' | 'High' | 'Medium';

export interface OverlapAgent {
  id: string;
  name: string;
  owner: string;
  variant: AgentMarkVariant;
  color: string;
  side: 'left' | 'right';
  slotIndex: number; // 0, 1, 2
}

export interface ResourceConflict {
  id: string;
  resource: string;
  resourceKind: 'db' | 'file' | 'queue';
  urgency: ConflictUrgency;
  reason: string;
  leftAgentId: string;
  rightAgentId: string;
  y: number;
}

export interface AgentOverlapMapProps {
  agents?: OverlapAgent[];
  conflicts?: ResourceConflict[];
  className?: string;
}

const DEFAULT_AGENTS: OverlapAgent[] = [
  {
    id: 'ag-1',
    name: 'Schema Migrator',
    owner: 'Maya',
    variant: 'grid',
    color: '#1d93d2',
    side: 'left',
    slotIndex: 0,
  },
  {
    id: 'ag-2',
    name: 'Auth Refactor',
    owner: 'Liam',
    variant: 'code',
    color: '#7c3aed',
    side: 'left',
    slotIndex: 1,
  },
  {
    id: 'ag-3',
    name: 'Cost Sweeper',
    owner: 'Priya',
    variant: 'orbit',
    color: '#059669',
    side: 'left',
    slotIndex: 2,
  },
  {
    id: 'ag-4',
    name: 'Backfill Worker',
    owner: 'Noah',
    variant: 'shield',
    color: '#d97706',
    side: 'right',
    slotIndex: 0,
  },
  {
    id: 'ag-5',
    name: 'SDK Sync Bot',
    owner: 'Elena',
    variant: 'spark',
    color: '#e11d48',
    side: 'right',
    slotIndex: 1,
  },
  {
    id: 'ag-6',
    name: 'Cache Warmer',
    owner: 'Omar',
    variant: 'bot',
    color: '#0284c7',
    side: 'right',
    slotIndex: 2,
  },
];

const DEFAULT_CONFLICTS: ResourceConflict[] = [
  {
    id: 'cf-1',
    resource: 'prod.invoices table',
    resourceKind: 'db',
    urgency: 'Critical',
    reason: 'ALTER TABLE lock collides with concurrent 80k-row backfill batch.',
    leftAgentId: 'ag-1',
    rightAgentId: 'ag-4',
    y: 62,
  },
  {
    id: 'cf-2',
    resource: 'src/auth/session.ts',
    resourceKind: 'file',
    urgency: 'High',
    reason: 'Both agents editing token refresh signature on overlapping git hunks.',
    leftAgentId: 'ag-2',
    rightAgentId: 'ag-5',
    y: 146,
  },
  {
    id: 'cf-3',
    resource: 'redis:eu-west-pool',
    resourceKind: 'queue',
    urgency: 'Medium',
    reason: 'TTL eviction sweep racing with warm-up prefetch keys.',
    leftAgentId: 'ag-3',
    rightAgentId: 'ag-6',
    y: 230,
  },
];

const URGENCY_STYLES: Record<
  ConflictUrgency,
  { stroke: string; badge: string; dot: string }
> = {
  Critical: {
    stroke: '#e11d48',
    badge: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  High: {
    stroke: '#d97706',
    badge: 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  Medium: {
    stroke: '#1d93d2',
    badge: 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]',
    dot: 'bg-[var(--accent)]',
  },
};

export const AgentOverlapMap: React.FC<AgentOverlapMapProps> = ({
  agents = DEFAULT_AGENTS,
  conflicts = DEFAULT_CONFLICTS,
  className,
}) => {
  const [selectedConflictId, setSelectedConflictId] = useState<string>(conflicts[0]?.id ?? '');
  const [pausedAgents, setPausedAgents] = useState<Record<string, boolean>>({});
  const [resolvedConflicts, setResolvedConflicts] = useState<Record<string, string>>({});

  const slotY = [62, 146, 230];
  const leftAnchorX = 192;
  const centerLeftX = 278;
  const centerRightX = 442;
  const rightAnchorX = 528;

  const isConflictCleared = (c: ResourceConflict) =>
    Boolean(resolvedConflicts[c.id]) ||
    Boolean(pausedAgents[c.leftAgentId]) ||
    Boolean(pausedAgents[c.rightAgentId]);

  const openCount = useMemo(
    () => conflicts.filter((c) => !isConflictCleared(c)).length,
    [conflicts, resolvedConflicts, pausedAgents]
  );

  const selected = conflicts.find((c) => c.id === selectedConflictId) ?? conflicts[0];
  const leftAg = agents.find((a) => a.id === selected?.leftAgentId);
  const rightAg = agents.find((a) => a.id === selected?.rightAgentId);

  const togglePauseAgent = (agentId: string) => {
    setPausedAgents((prev) => ({ ...prev, [agentId]: !prev[agentId] }));
  };

  const resolveConflict = (conflictId: string) => {
    setResolvedConflicts((prev) => ({
      ...prev,
      [conflictId]: 'Serialized with advisory lock',
    }));
  };

  const handleReset = () => {
    setPausedAgents({});
    setResolvedConflicts({});
    setSelectedConflictId(conflicts[0]?.id ?? '');
  };

  const renderResourceIcon = (kind: ResourceConflict['resourceKind']) => {
    if (kind === 'db') return <Database className="h-3 w-3 shrink-0" />;
    if (kind === 'file') return <FileCode className="h-3 w-3 shrink-0" />;
    return <Zap className="h-3 w-3 shrink-0" />;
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
            Agent Overlap Map
          </span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
              openCount > 0
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            )}
          >
            {openCount > 0 ? `${openCount} open collisions` : 'All clear'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Overlap SVG Diagram */}
      <div className="px-3 py-3 bg-[var(--card)]">
        <svg
          viewBox="0 0 720 292"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Agent resource collision overlap map"
        >
          {/* Curved Collision Links */}
          {conflicts.map((conflict) => {
            const lAg = agents.find((a) => a.id === conflict.leftAgentId);
            const rAg = agents.find((a) => a.id === conflict.rightAgentId);
            if (!lAg || !rAg) return null;
            const ly = slotY[lAg.slotIndex];
            const ry = slotY[rAg.slotIndex];
            const cy = conflict.y;
            const cleared = isConflictCleared(conflict);
            const isSel = selected?.id === conflict.id;
            const stroke = cleared ? '#059669' : URGENCY_STYLES[conflict.urgency].stroke;

            const leftPath = `M ${leftAnchorX} ${ly} C ${leftAnchorX + 42} ${ly}, ${centerLeftX - 38} ${cy}, ${centerLeftX} ${cy}`;
            const rightPath = `M ${centerRightX} ${cy} C ${centerRightX + 38} ${cy}, ${rightAnchorX - 42} ${ry}, ${rightAnchorX} ${ry}`;

            return (
              <g key={`links-${conflict.id}`} opacity={isSel ? 1 : 0.6}>
                <path
                  d={leftPath}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isSel ? 2.4 : 1.6}
                  strokeDasharray={cleared ? '4 4' : 'none'}
                  className={cn(!cleared && isSel && 'animate-aui-dash')}
                />
                <path
                  d={rightPath}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isSel ? 2.4 : 1.6}
                  strokeDasharray={cleared ? '4 4' : 'none'}
                />
                <circle cx={leftAnchorX} cy={ly} r={3.2} fill={stroke} />
                <circle cx={rightAnchorX} cy={ry} r={3.2} fill={stroke} />
              </g>
            );
          })}

          {/* Left & Right Agent Chips */}
          {agents.map((ag) => {
            const y = slotY[ag.slotIndex];
            const x = ag.side === 'left' ? 12 : 528;
            const paused = Boolean(pausedAgents[ag.id]);
            const involvedInSelected =
              selected?.leftAgentId === ag.id || selected?.rightAgentId === ag.id;

            return (
              <foreignObject
                key={ag.id}
                x={x}
                y={y - 25}
                width={180}
                height={50}
                className="overflow-visible"
              >
                <button
                  type="button"
                  onClick={() => togglePauseAgent(ag.id)}
                  className={cn(
                    'flex h-full w-full items-center justify-between gap-2 rounded-xl border px-2.5 text-left transition-all cursor-pointer',
                    paused
                      ? 'border-[var(--border)] bg-[var(--preview)] opacity-65'
                      : involvedInSelected
                      ? 'border-[var(--text)]/25 bg-[var(--card)] shadow-[var(--shadow-pop)]'
                      : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] hover:border-[var(--text-subtle)]'
                  )}
                  title={paused ? 'Click to resume agent' : 'Click to pause agent'}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
                      <AgentPixelMark
                        variant={ag.variant}
                        color={paused ? '#8f8f8f' : ag.color}
                        size={13}
                        active={!paused && involvedInSelected}
                      />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[11.5px] font-semibold text-[var(--text)]">
                        {ag.name}
                      </div>
                      <div className="truncate text-[10px] text-[var(--text-muted)]">
                        {ag.owner}&apos;s agent
                      </div>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-medium',
                      paused
                        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    )}
                  >
                    {paused ? 'Paused' : 'Live'}
                  </span>
                </button>
              </foreignObject>
            );
          })}

          {/* Center Urgency-Ranked Conflict Badges */}
          {conflicts.map((conflict) => {
            const cleared = isConflictCleared(conflict);
            const isSel = selected?.id === conflict.id;
            const style = URGENCY_STYLES[conflict.urgency];

            return (
              <foreignObject
                key={conflict.id}
                x={centerLeftX}
                y={conflict.y - 26}
                width={centerRightX - centerLeftX}
                height={52}
                className="overflow-visible"
              >
                <button
                  type="button"
                  onClick={() => setSelectedConflictId(conflict.id)}
                  className={cn(
                    'flex h-full w-full flex-col justify-center rounded-xl border px-2.5 text-left transition-all cursor-pointer',
                    cleared
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : style.badge,
                    isSel && 'ring-2 ring-[var(--focus-ring-soft)] shadow-[var(--shadow-pop)]'
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider">
                      {cleared ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
                      )}
                      {cleared ? 'Resolved' : conflict.urgency}
                    </span>
                    {renderResourceIcon(conflict.resourceKind)}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10.5px] font-medium text-[var(--text)]">
                    {conflict.resource}
                  </div>
                </button>
              </foreignObject>
            );
          })}
        </svg>
      </div>

      {/* Selected Conflict Action Footer */}
      {selected && leftAg && rightAg && (
        <div className="border-t border-[var(--border)] bg-[var(--preview)] px-4 py-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {isConflictCleared(selected) ? (
                  <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                )}
                <span className="font-mono text-[12px] font-semibold text-[var(--text)]">
                  {selected.resource}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {leftAg.owner} vs {rightAg.owner}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] text-[var(--text-muted)]">
                {resolvedConflicts[selected.id]
                  ? `Resolved: ${resolvedConflicts[selected.id]}.`
                  : pausedAgents[leftAg.id] || pausedAgents[rightAg.id]
                  ? 'Collision paused — one agent yielded resource lock.'
                  : selected.reason}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => togglePauseAgent(leftAg.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              >
                {pausedAgents[leftAg.id] ? (
                  <Play className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Pause className="h-3 w-3 text-amber-600" />
                )}
                {pausedAgents[leftAg.id] ? `Resume ${leftAg.owner}` : `Pause ${leftAg.owner}`}
              </button>
              <button
                type="button"
                onClick={() => togglePauseAgent(rightAg.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              >
                {pausedAgents[rightAg.id] ? (
                  <Play className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Pause className="h-3 w-3 text-amber-600" />
                )}
                {pausedAgents[rightAg.id] ? `Resume ${rightAg.owner}` : `Pause ${rightAg.owner}`}
              </button>
              {!isConflictCleared(selected) && (
                <button
                  type="button"
                  onClick={() => resolveConflict(selected.id)}
                  className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
                >
                  <Check className="h-3 w-3" />
                  Serialize lock
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function AgentOverlapMapDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <AgentOverlapMap />
    </div>
  );
}
