import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CornerDownRight,
  Lock,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type LedgerSystem = 'GitHub' | 'Postgres' | 'Stripe' | 'Slack' | 'Email';

export interface LedgerEntry {
  id: string;
  system: LedgerSystem;
  action: string;
  resource: string;
  timestamp: string;
  agent: {
    name: string;
    variant: AgentMarkVariant;
    color: string;
  };
  reversible: boolean;
  irreversibleReason?: string;
  dependsOn?: string[]; // IDs of earlier entries this entry depends on
}

export interface AgentLedgerProps {
  entries?: LedgerEntry[];
  onUndo?: (undoneIds: string[]) => void;
  className?: string;
}

const DEFAULT_ENTRIES: LedgerEntry[] = [
  {
    id: 'led-1',
    system: 'Postgres',
    action: 'Inserted billing_plan_override row for org_acme',
    resource: 'prod.billing_overrides#8841',
    timestamp: '10:14:02',
    agent: { name: 'Billing Agent', variant: 'grid', color: '#1d93d2' },
    reversible: true,
  },
  {
    id: 'led-2',
    system: 'Stripe',
    action: 'Created prorated credit note (-$420.00)',
    resource: 'cn_1R9xKp2eZvKYlo',
    timestamp: '10:14:09',
    agent: { name: 'Billing Agent', variant: 'grid', color: '#1d93d2' },
    reversible: true,
    dependsOn: ['led-1'],
  },
  {
    id: 'led-3',
    system: 'GitHub',
    action: 'Committed enterprise quota bump in config/plans.json',
    resource: 'commit 9a4f12c · main',
    timestamp: '10:14:18',
    agent: { name: 'Release Bot', variant: 'code', color: '#7c3aed' },
    reversible: true,
    dependsOn: ['led-1'],
  },
  {
    id: 'led-4',
    system: 'Slack',
    action: 'Posted renewal confirmation summary in #acct-acme',
    resource: 'msg/1744510461.008',
    timestamp: '10:14:25',
    agent: { name: 'Ops Notifier', variant: 'spark', color: '#059669' },
    reversible: true,
    dependsOn: ['led-2', 'led-3'],
  },
  {
    id: 'led-5',
    system: 'Email',
    action: 'Dispatched receipt PDF to finance@acme.io',
    resource: 'smtp-id <94c2@mail.app>',
    timestamp: '10:14:31',
    agent: { name: 'Ops Notifier', variant: 'spark', color: '#d97706' },
    reversible: false,
    irreversibleReason: 'External SMTP delivery already accepted by recipient server and cannot be recalled.',
    dependsOn: ['led-2'],
  },
];

const SYSTEM_STYLE: Record<LedgerSystem, { badgeClass: string }> = {
  GitHub: {
    badgeClass: 'bg-[var(--muted-bg)] text-[var(--text)] border-[var(--border)]',
  },
  Postgres: {
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/20',
  },
  Stripe: {
    badgeClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  },
  Slack: {
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  Email: {
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
};

function getDownstreamIds(targetId: string, entries: LedgerEntry[]): Set<string> {
  const visited = new Set<string>();
  const queue = [targetId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const entry of entries) {
      if (entry.dependsOn?.includes(current) && !visited.has(entry.id)) {
        visited.add(entry.id);
        queue.push(entry.id);
      }
    }
  }
  return visited;
}

export const AgentLedger: React.FC<AgentLedgerProps> = ({
  entries = DEFAULT_ENTRIES,
  onUndo,
  className,
}) => {
  const [hoveredUndoId, setHoveredUndoId] = useState<string | null>(null);
  const [lockedInspectId, setLockedInspectId] = useState<string | null>(null);
  const [revertedIds, setRevertedIds] = useState<Set<string>>(() => new Set());

  const cascadeSet = useMemo(() => {
    if (!hoveredUndoId) return new Set<string>();
    return getDownstreamIds(hoveredUndoId, entries);
  }, [hoveredUndoId, entries]);

  const irreversibleInCascade = useMemo(() => {
    const list: LedgerEntry[] = [];
    cascadeSet.forEach((id) => {
      const e = entries.find((x) => x.id === id);
      if (e && !e.reversible) list.push(e);
    });
    return list;
  }, [cascadeSet, entries]);

  const handleUndo = (entryId: string) => {
    const downstream = getDownstreamIds(entryId, entries);
    const toRevert = [entryId];
    downstream.forEach((id) => {
      const item = entries.find((e) => e.id === id);
      if (item?.reversible) toRevert.push(id);
    });
    setRevertedIds((prev) => {
      const next = new Set(prev);
      toRevert.forEach((id) => next.add(id));
      return next;
    });
    setHoveredUndoId(null);
    onUndo?.(toRevert);
  };

  const handleReset = () => {
    setRevertedIds(new Set());
    setHoveredUndoId(null);
    setLockedInspectId(null);
  };

  const activeCount = entries.filter((e) => !revertedIds.has(e.id)).length;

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
            Agent Ledger
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            {activeCount} active · {revertedIds.size} undone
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

      {/* Live Cascade Preview Banner */}
      <div
        className={cn(
          'border-b border-[var(--border)] px-4 py-2 text-[11.5px] transition-colors flex flex-wrap items-center justify-between gap-2',
          hoveredUndoId
            ? irreversibleInCascade.length > 0
              ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
            : 'bg-[var(--preview)] text-[var(--text-muted)]'
        )}
      >
        {hoveredUndoId ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Undoing this change cascades to{' '}
              <strong className="tabular-nums">{cascadeSet.size}</strong> downstream{' '}
              {cascadeSet.size === 1 ? 'action' : 'actions'}.
            </span>
            {irreversibleInCascade.length > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px]">
                <Lock className="h-3 w-3" />
                {irreversibleInCascade.length} locked external effect cannot be recalled
              </span>
            )}
          </>
        ) : (
          <span>Hover any Undo button to preview dependent downstream mutations.</span>
        )}
      </div>

      {/* Ledger Rows */}
      <div className="divide-y divide-[var(--border)]">
        {entries.map((entry) => {
          const isReverted = revertedIds.has(entry.id);
          const isTarget = hoveredUndoId === entry.id;
          const isCascaded = cascadeSet.has(entry.id);
          const isLockedOpen = lockedInspectId === entry.id;
          const sys = SYSTEM_STYLE[entry.system];

          return (
            <div
              key={entry.id}
              className={cn(
                'px-4 py-3 transition-colors',
                isReverted && 'opacity-50 bg-[var(--preview)]',
                isTarget && 'bg-amber-500/10',
                isCascaded &&
                  (entry.reversible
                    ? 'bg-amber-500/8'
                    : 'bg-rose-500/10')
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
                    <AgentPixelMark
                      variant={entry.agent.variant}
                      color={entry.agent.color}
                      size={14}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium',
                          sys.badgeClass
                        )}
                      >
                        <BrandLogo name={entry.system} size={16} />
                        {entry.system}
                      </span>
                      <span
                        className={cn(
                          'text-[12.5px] font-medium text-[var(--text)]',
                          isReverted && 'line-through'
                        )}
                      >
                        {entry.action}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--text-subtle)]">
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                        {entry.resource}
                      </span>
                      <span className="font-mono tabular-nums">{entry.timestamp}</span>
                      {entry.dependsOn && entry.dependsOn.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] text-[var(--text-muted)]">
                          <CornerDownRight className="h-3 w-3" />
                          depends on {entry.dependsOn.join(', ')}
                        </span>
                      )}
                    </div>

                    {/* Cascade Pill on Downstream Highlight */}
                    {isCascaded && !isReverted && (
                      <div
                        className={cn(
                          'mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                          entry.reversible
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        )}
                      >
                        {entry.reversible ? (
                          <>Will also roll back (dependent)</>
                        ) : (
                          <>
                            <Lock className="h-2.5 w-2.5" />
                            Dependent but irreversible — manual follow-up needed
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Action */}
                <div className="shrink-0">
                  {isReverted ? (
                    <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
                      Rolled back
                    </span>
                  ) : entry.reversible ? (
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredUndoId(entry.id)}
                      onMouseLeave={() => setHoveredUndoId(null)}
                      onFocus={() => setHoveredUndoId(entry.id)}
                      onBlur={() => setHoveredUndoId(null)}
                      onClick={() => handleUndo(entry.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                        isTarget
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
                      )}
                    >
                      <Undo2 className="h-3 w-3" />
                      Undo
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setLockedInspectId(isLockedOpen ? null : entry.id)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                      title={entry.irreversibleReason}
                    >
                      <Lock className="h-3 w-3" />
                      Locked
                    </button>
                  )}
                </div>
              </div>

              {/* Irreversible Explanation Drawer */}
              {!entry.reversible && (isLockedOpen || isCascaded) && entry.irreversibleReason && (
                <div className="mt-2.5 ml-9 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-700 dark:text-rose-300 flex items-start gap-2 animate-aui-fade-up">
                  <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{entry.irreversibleReason}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function AgentLedgerDemo() {
  return (
    <div className="w-full max-w-[700px] mx-auto">
      <AgentLedger />
    </div>
  );
}
