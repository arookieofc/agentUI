import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { cn, formatCost, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type TreeNodeStatus = 'running' | 'done' | 'waiting' | 'retried';

export interface AgentTreeNode {
  id: string;
  name: string;
  role: string;
  model: string;
  variant: AgentMarkVariant;
  color: string;
  status: TreeNodeStatus;
  elapsedMs: number;
  selfCostUsd: number;
  children?: AgentTreeNode[];
}

export interface AgentTreeProps {
  root?: AgentTreeNode;
  className?: string;
}

const DEFAULT_TREE: AgentTreeNode = {
  id: 'orch',
  name: 'Release Orchestrator',
  role: 'Coordinates v2.4 launch checklist',
  model: 'claude-3.7-sonnet',
  variant: 'bot',
  color: '#1d93d2',
  status: 'running',
  elapsedMs: 42_600,
  selfCostUsd: 0.0312,
  children: [
    {
      id: 'backend',
      name: 'Backend Migration Lead',
      role: 'Validates schema & rollback safety',
      model: 'claude-3.7-sonnet',
      variant: 'code',
      color: '#8b5cf6',
      status: 'done',
      elapsedMs: 18_400,
      selfCostUsd: 0.0184,
      children: [
        {
          id: 'sql-lint',
          name: 'SQL Plan Verifier',
          role: 'EXPLAIN ANALYZE on 6 migrations',
          model: 'gpt-4o-mini',
          variant: 'grid',
          color: '#10b981',
          status: 'done',
          elapsedMs: 6_200,
          selfCostUsd: 0.0041,
        },
        {
          id: 'seed-check',
          name: 'Staging Dry-Run',
          role: 'Replay snapshot & lock checks',
          model: 'gpt-4o-mini',
          variant: 'orbit',
          color: '#0ea5e9',
          status: 'retried',
          elapsedMs: 9_800,
          selfCostUsd: 0.0063,
        },
      ],
    },
    {
      id: 'frontend',
      name: 'UI Regression Agent',
      role: 'Captures light & dark visual diffs',
      model: 'claude-3.5-haiku',
      variant: 'spark',
      color: '#0ea5e9',
      status: 'running',
      elapsedMs: 24_100,
      selfCostUsd: 0.0145,
      children: [
        {
          id: 'e2e',
          name: 'Playwright Runner',
          role: '48 critical checkout assertions',
          model: 'tool-worker',
          variant: 'grid',
          color: '#1d93d2',
          status: 'running',
          elapsedMs: 15_300,
          selfCostUsd: 0.0092,
        },
        {
          id: 'a11y',
          name: 'Contrast & Aria Audit',
          role: 'WCAG AA checks across 12 routes',
          model: 'gpt-4o-mini',
          variant: 'shield',
          color: '#10b981',
          status: 'done',
          elapsedMs: 5_100,
          selfCostUsd: 0.0034,
        },
      ],
    },
    {
      id: 'changelog',
      name: 'Release Notes Writer',
      role: 'Drafts customer-facing summary',
      model: 'claude-3.5-haiku',
      variant: 'spark',
      color: '#f59e0b',
      status: 'waiting',
      elapsedMs: 3_400,
      selfCostUsd: 0.0028,
    },
  ],
};

function computeRollup(node: AgentTreeNode): {
  totalCost: number;
  descendantCount: number;
  doneCount: number;
  runningCount: number;
} {
  let totalCost = node.selfCostUsd;
  let descendantCount = 0;
  let doneCount = 0;
  let runningCount = 0;

  for (const child of node.children ?? []) {
    const sub = computeRollup(child);
    totalCost += sub.totalCost;
    descendantCount += 1 + sub.descendantCount;
    doneCount += (child.status === 'done' || child.status === 'retried' ? 1 : 0) + sub.doneCount;
    runningCount += (child.status === 'running' ? 1 : 0) + sub.runningCount;
  }

  return { totalCost, descendantCount, doneCount, runningCount };
}

function collectParentIds(node: AgentTreeNode, out: string[] = []): string[] {
  if (node.children && node.children.length > 0) {
    out.push(node.id);
    node.children.forEach((c) => collectParentIds(c, out));
  }
  return out;
}

const StatusBadge: React.FC<{ status: TreeNodeStatus }> = ({ status }) => {
  switch (status) {
    case 'running':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]">
          <Loader2 className="h-2.5 w-2.5 animate-spin" />
          Running
        </span>
      );
    case 'done':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-2.5 w-2.5" />
          Done
        </span>
      );
    case 'retried':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-2.5 w-2.5" />
          Retried · OK
        </span>
      );
    case 'waiting':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
          <Clock className="h-2.5 w-2.5" />
          Waiting
        </span>
      );
  }
};

interface TreeBranchProps {
  node: AgentTreeNode;
  depth: number;
  collapsedIds: Set<string>;
  onToggle: (id: string) => void;
}

const TreeBranch: React.FC<TreeBranchProps> = ({ node, depth, collapsedIds, onToggle }) => {
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const isCollapsed = collapsedIds.has(node.id);
  const rollup = useMemo(() => computeRollup(node), [node]);

  return (
    <div className="relative">
      {/* Node Card */}
      <div
        className={cn(
          'rounded-[var(--radius-card)] border bg-[var(--card)] px-3 py-2.5 transition-all',
          node.status === 'running'
            ? 'border-[var(--accent)]/35 shadow-[var(--shadow-card)]'
            : 'border-[var(--border)] hover:border-[var(--border-soft)]'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => onToggle(node.id)}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                aria-label={isCollapsed ? `Expand ${node.name}` : `Collapse ${node.name}`}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <span className="w-1" />
            )}

            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
              style={{
                borderColor: `${node.color}40`,
                backgroundColor: `${node.color}14`,
              }}
            >
              <AgentPixelMark
                variant={node.variant}
                color={node.color}
                size={13}
                active={node.status === 'running'}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-[12.5px] font-semibold text-[var(--text)]">
                  {node.name}
                </span>
                <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--text-muted)]">
                  {node.model}
                </span>
              </div>
              <p className="truncate text-[11px] text-[var(--text-muted)]">{node.role}</p>
            </div>
          </div>

          {/* Right metrics: Status + Elapsed + Rolled-up Cost */}
          <div className="flex shrink-0 items-center gap-2.5">
            <StatusBadge status={node.status} />
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {formatDuration(node.elapsedMs)}
            </span>
            <div className="text-right tabular-nums">
              <div className="font-mono text-[11.5px] font-semibold text-[var(--text)]">
                {formatCost(rollup.totalCost)}
              </div>
              {hasChildren && (
                <div className="font-mono text-[9px] text-[var(--text-subtle)]">
                  self {formatCost(node.selfCostUsd)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Folded Single-Line Branch Summary when Collapsed */}
        {hasChildren && isCollapsed && (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-left text-[11px] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--text)] animate-aui-fade-up"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Layers className="h-3 w-3 shrink-0 text-[var(--accent)]" />
              <span className="font-medium text-[var(--text)]">
                +{rollup.descendantCount} sub-agent{rollup.descendantCount > 1 ? 's' : ''} folded
              </span>
              <span className="text-[var(--text-subtle)]">·</span>
              <span>
                {rollup.doneCount} done
                {rollup.runningCount > 0 ? `, ${rollup.runningCount} running` : ''}
              </span>
            </span>
            <span className="shrink-0 font-mono text-[10.5px] text-[var(--accent)] tabular-nums">
              branch {formatCost(rollup.totalCost - node.selfCostUsd)}
            </span>
          </button>
        )}
      </div>

      {/* Expanded Child Branches with Crisp Tree Lines */}
      {hasChildren && !isCollapsed && (
        <div className="relative mt-2 ml-4 space-y-2 border-l border-[var(--border)] pl-4">
          {node.children!.map((child) => (
            <div key={child.id} className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-[17px] top-5 h-3.5 w-4 -translate-y-full rounded-bl-lg border-b border-l border-[var(--border)]"
              />
              <TreeBranch
                node={child}
                depth={depth + 1}
                collapsedIds={collapsedIds}
                onToggle={onToggle}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AgentTree: React.FC<AgentTreeProps> = ({ root = DEFAULT_TREE, className }) => {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set(['backend']));
  const allParentIds = useMemo(() => collectParentIds(root), [root]);
  const rootRollup = useMemo(() => computeRollup(root), [root]);

  const toggleId = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded = collapsedIds.size === 0;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Multi-Agent Tree
              </span>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {1 + rootRollup.descendantCount} agents · {formatCost(rootRollup.totalCost)} total
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Costs roll up into parent branches · click chevrons to fold subtrees
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setCollapsedIds(allExpanded ? new Set(allParentIds.slice(1)) : new Set())
          }
          className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          {allExpanded ? 'Fold sub-branches' : 'Expand all'}
        </button>
      </div>

      <TreeBranch
        node={root}
        depth={0}
        collapsedIds={collapsedIds}
        onToggle={toggleId}
      />
    </div>
  );
};

export default function AgentTreeDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentTree />
    </div>
  );
}
