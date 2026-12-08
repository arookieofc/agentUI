import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SetupTaskItem {
  id: string;
  label: string;
  description?: string;
  estimate?: string;
  completed?: boolean;
}

export interface SetupTaskGroup {
  id: string;
  title: string;
  defaultOpen?: boolean;
  items: SetupTaskItem[];
}

export interface SetupGuideProps {
  title?: string;
  groups: SetupTaskGroup[];
  onToggleItem?: (groupId: string, itemId: string, completed: boolean) => void;
  className?: string;
}

const DEFAULT_GROUPS: SetupTaskGroup[] = [
  {
    id: 'connect',
    title: 'Connect data sources',
    defaultOpen: true,
    items: [
      {
        id: 'c-1',
        label: 'Link GitHub organization',
        description: 'Sync pull requests, issues, and CI status checks.',
        estimate: '1 min',
        completed: true,
      },
      {
        id: 'c-2',
        label: 'Import product documentation',
        description: 'Index Notion or Markdown runbooks for retrieval.',
        estimate: '2 min',
        completed: true,
      },
      {
        id: 'c-3',
        label: 'Connect Slack notifications channel',
        description: 'Route approval prompts to #agent-ops.',
        estimate: '1 min',
        completed: false,
      },
    ],
  },
  {
    id: 'agents',
    title: 'Configure runtime & guardrails',
    defaultOpen: true,
    items: [
      {
        id: 'a-1',
        label: 'Set monthly token budget ceiling',
        description: 'Soft alert at 80%, automatic pause at 100%.',
        estimate: '1 min',
        completed: true,
      },
      {
        id: 'a-2',
        label: 'Define human approval rules',
        description: 'Require explicit confirmation for write tool calls.',
        estimate: '3 min',
        completed: false,
      },
      {
        id: 'a-3',
        label: 'Attach custom MCP tools',
        description: 'Register internal staging search and SQL read endpoints.',
        estimate: '4 min',
        completed: false,
      },
    ],
  },
  {
    id: 'launch',
    title: 'Verify & launch',
    defaultOpen: false,
    items: [
      {
        id: 'l-1',
        label: 'Run dry-run evaluation batch',
        description: 'Score 25 baseline prompts before enabling auto-triggers.',
        estimate: '2 min',
        completed: false,
      },
      {
        id: 'l-2',
        label: 'Enable production webhook',
        description: 'Start processing incoming events on main.',
        estimate: '1 min',
        completed: false,
      },
    ],
  },
];

export const SetupGuide: React.FC<SetupGuideProps> = ({
  title = 'Workspace setup guide',
  groups: initialGroups,
  onToggleItem,
  className,
}) => {
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const group of initialGroups) {
      for (const item of group.items) {
        map[item.id] = Boolean(item.completed);
      }
    }
    return map;
  });

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const group of initialGroups) {
      map[group.id] = group.defaultOpen ?? true;
    }
    return map;
  });

  const allItems = initialGroups.flatMap((g) => g.items);
  const totalCount = allItems.length;
  const completedCount = allItems.filter((item) => completedMap[item.id]).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isAllDone = completedCount === totalCount && totalCount > 0;

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const toggleItem = (groupId: string, itemId: string) => {
    setCompletedMap((prev) => {
      const nextValue = !prev[itemId];
      onToggleItem?.(groupId, itemId, nextValue);
      return { ...prev, [itemId]: nextValue };
    });
  };

  const handleReset = () => {
    const reset: Record<string, boolean> = {};
    for (const group of initialGroups) {
      for (const item of group.items) {
        reset[item.id] = Boolean(item.completed);
      }
    }
    setCompletedMap(reset);
  };

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Overall Progress Header */}
      <div className="border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
              {title}
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)] tabular-nums">
              {isAllDone
                ? 'All setup tasks complete — workspace is ready.'
                : `${totalCount - completedCount} tasks remaining across ${initialGroups.length} groups`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-medium tabular-nums',
                isAllDone
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[var(--muted-bg)] text-[var(--text)]'
              )}
            >
              {completedCount}/{totalCount}
            </span>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset checklist to defaults"
              title="Reset to defaults"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Overall progress bar */}
        <div className="mt-3 flex items-center gap-3">
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted-bg)]"
          >
            <div
              className={cn(
                'h-full rounded-full transition-[width,background-color] duration-400 ease-[var(--ease-out)]',
                isAllDone ? 'bg-emerald-500' : 'bg-[var(--accent)]'
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="w-9 text-right font-mono text-[11.5px] font-medium text-[var(--text-muted)] tabular-nums">
            {percent}%
          </span>
        </div>
      </div>

      {/* Collapsible Task Groups */}
      <div className="divide-y divide-[var(--border)]">
        {initialGroups.map((group) => {
          const isOpen = Boolean(openGroups[group.id]);
          const remaining = group.items.filter((i) => !completedMap[i.id]).length;
          const groupDone = remaining === 0;

          return (
            <div key={group.id}>
              {/* Group header */}
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <ChevronRight
                    className={cn(
                      'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200',
                      isOpen && 'rotate-90 text-[var(--text)]'
                    )}
                  />
                  <span className="truncate text-[13px] font-semibold text-[var(--text)]">
                    {group.title}
                  </span>
                </div>

                {groupDone ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3 stroke-[2.5]" />
                    Done
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                    {remaining} left
                  </span>
                )}
              </button>

              {/* Collapsible items body */}
              <div
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-250 ease-[var(--ease-out)]',
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                )}
              >
                <div className="overflow-hidden">
                  <div className="space-y-0.5 border-t border-[var(--border)]/60 bg-[var(--preview)]/60 px-2.5 py-2">
                    {group.items.map((item) => {
                      const checked = Boolean(completedMap[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleItem(group.id, item.id)}
                          aria-pressed={checked}
                          className="group flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-all duration-150',
                              checked
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-[var(--border)] bg-[var(--card)] text-transparent group-hover:border-[var(--text-subtle)]'
                            )}
                          >
                            <Check className="h-3 w-3 stroke-[2.75]" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={cn(
                                  'text-[13px] font-medium transition-all duration-200',
                                  checked
                                    ? 'text-[var(--text-muted)] line-through decoration-[var(--text-subtle)] opacity-75'
                                    : 'text-[var(--text)]'
                                )}
                              >
                                {item.label}
                              </span>
                              {item.estimate && !checked && (
                                <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                                  ~{item.estimate}
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p
                                className={cn(
                                  'mt-0.5 text-[12px] leading-snug transition-opacity duration-200',
                                  checked
                                    ? 'text-[var(--text-subtle)] opacity-70'
                                    : 'text-[var(--text-muted)]'
                                )}
                              >
                                {item.description}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function SetupGuideDemo() {
  return (
    <div className="w-full max-w-[580px] mx-auto">
      <SetupGuide groups={DEFAULT_GROUPS} />
    </div>
  );
}
