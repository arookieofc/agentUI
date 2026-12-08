import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Filter,
  ChevronDown,
  ChevronRight,
  Check,
  X,
  Search,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface FilterOption {
  value: string;
  label: string;
  count: number;
  dotColor?: string;
  agentVariant?: AgentMarkVariant;
}

export interface FilterGroup {
  id: string;
  label: string;
  options: FilterOption[];
}

export interface FilterMenuProps {
  groups: FilterGroup[];
  selected: Record<string, string[]>;
  onChange: (next: Record<string, string[]>) => void;
  defaultOpen?: boolean;
  className?: string;
}

export const FilterMenu: React.FC<FilterMenuProps> = ({
  groups,
  selected,
  onChange,
  defaultOpen = true,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [focusedFlatIndex, setFocusedFlatIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const activeChips = useMemo(() => {
    const chips: { groupId: string; groupLabel: string; value: string; label: string }[] = [];
    for (const g of groups) {
      const vals = selected[g.id] ?? [];
      for (const v of vals) {
        const opt = g.options.find((o) => o.value === v);
        if (opt) {
          chips.push({ groupId: g.id, groupLabel: g.label, value: v, label: opt.label });
        }
      }
    }
    return chips;
  }, [groups, selected]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        options: g.options.filter(
          (o) => o.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.options.length > 0);
  }, [groups, search]);

  // Flat list of visible options for keyboard navigation
  const visibleFlatOptions = useMemo(() => {
    const list: { groupId: string; option: FilterOption }[] = [];
    for (const g of filteredGroups) {
      if (collapsed[g.id]) continue;
      for (const opt of g.options) {
        list.push({ groupId: g.id, option: opt });
      }
    }
    return list;
  }, [filteredGroups, collapsed]);

  useEffect(() => {
    if (focusedFlatIndex >= visibleFlatOptions.length) {
      setFocusedFlatIndex(0);
    }
  }, [visibleFlatOptions.length, focusedFlatIndex]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleValue = (groupId: string, value: string) => {
    const current = selected[groupId] ?? [];
    const nextGroup = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ ...selected, [groupId]: nextGroup });
  };

  const clearAll = () => {
    const empty: Record<string, string[]> = {};
    for (const g of groups) empty[g.id] = [];
    onChange(empty);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visibleFlatOptions.length > 0) {
        setFocusedFlatIndex((i) => (i + 1) % visibleFlatOptions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visibleFlatOptions.length > 0) {
        setFocusedFlatIndex((i) => (i - 1 + visibleFlatOptions.length) % visibleFlatOptions.length);
      }
    } else if (e.key === 'Enter' || (e.key === ' ' && document.activeElement?.tagName !== 'INPUT')) {
      const target = visibleFlatOptions[focusedFlatIndex];
      if (target) {
        e.preventDefault();
        toggleValue(target.groupId, target.option.value);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  };

  let runningFlatIdx = -1;

  return (
    <div ref={rootRef} onKeyDown={handleKeyDown} className={cn('w-full space-y-2.5', className)}>
      {/* Top toolbar: Filter trigger + active removable chips bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition shadow-[var(--shadow-card)]',
            open
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
          )}
        >
          <Filter className="h-3.5 w-3.5" />
          <span>Filter</span>
          {activeChips.length > 0 && (
            <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold text-white tabular-nums">
              {activeChips.length}
            </span>
          )}
        </button>

        {/* Active removable chips */}
        {activeChips.map((chip) => (
          <span
            key={`${chip.groupId}-${chip.value}`}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] pl-2.5 pr-1.5 py-1 text-[11.5px] shadow-2xs"
          >
            <span className="text-[var(--text-subtle)]">{chip.groupLabel}:</span>
            <span className="font-medium text-[var(--text)]">{chip.label}</span>
            <button
              type="button"
              aria-label={`Remove ${chip.groupLabel} ${chip.label}`}
              onClick={() => toggleValue(chip.groupId, chip.value)}
              className="ml-0.5 rounded-full p-0.5 text-[var(--text-subtle)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}

        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="rounded-md px-2 py-1 text-[11.5px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Grouped Filter Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Filter options"
          className="w-full max-w-[320px] animate-aui-fade-up rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-pop)] overflow-hidden"
        >
          {/* Quick filter search */}
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-[var(--text-subtle)] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter facets..."
              className="w-full bg-transparent text-[12px] text-[var(--text)] outline-none placeholder:text-[var(--text-subtle)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-[var(--text-subtle)] hover:text-[var(--text)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Collapsible groups */}
          <div className="max-h-[270px] overflow-y-auto aui-scroll divide-y divide-[var(--border)]">
            {filteredGroups.map((group) => {
              const isCollapsed = Boolean(collapsed[group.id]);
              const selectedCount = (selected[group.id] ?? []).length;

              return (
                <div key={group.id} className="p-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                    }
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isCollapsed ? (
                        <ChevronRight className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                      {group.label}
                    </span>
                    {selectedCount > 0 && (
                      <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.2 text-[10px] font-semibold text-[var(--accent)] tabular-nums">
                        {selectedCount}
                      </span>
                    )}
                  </button>

                  {!isCollapsed && (
                    <div className="mt-0.5 space-y-0.5">
                      {group.options.map((opt) => {
                        runningFlatIdx += 1;
                        const myIdx = runningFlatIdx;
                        const isChecked = (selected[group.id] ?? []).includes(opt.value);
                        const isFocused = myIdx === focusedFlatIndex;

                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="checkbox"
                            aria-checked={isChecked}
                            onMouseEnter={() => setFocusedFlatIndex(myIdx)}
                            onClick={() => toggleValue(group.id, opt.value)}
                            className={cn(
                              'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition',
                              isFocused ? 'bg-[var(--hover-bg)]' : 'bg-transparent'
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition',
                                isChecked
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                                  : 'border-[var(--border)] bg-[var(--panel)]'
                              )}
                            >
                              {isChecked && <Check className="h-2.5 w-2.5" />}
                            </span>

                            {opt.agentVariant ? (
                              <AgentPixelMark
                                variant={opt.agentVariant}
                                color={opt.dotColor ?? '#1d93d2'}
                                size={13}
                              />
                            ) : opt.dotColor ? (
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: opt.dotColor }}
                              />
                            ) : null}

                            <span
                              className={cn(
                                'flex-1 truncate',
                                isChecked
                                  ? 'font-medium text-[var(--text)]'
                                  : 'text-[var(--text-muted)]'
                              )}
                            >
                              {opt.label}
                            </span>

                            <span className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                              {opt.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Popover footer */}
          <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-[10.5px] text-[var(--text-subtle)]">
            <span>↑↓ move · ↵ toggle</span>
            <button
              type="button"
              onClick={clearAll}
              disabled={activeChips.length === 0}
              className="font-medium text-[var(--text-muted)] transition hover:text-[var(--text)] disabled:opacity-40"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface DemoRun {
  id: string;
  title: string;
  status: string;
  agent: string;
  priority: string;
}

const DEMO_RUNS: DemoRun[] = [
  { id: 'r1', title: 'Refactor OAuth token refresher', status: 'running', agent: 'forge', priority: 'high' },
  { id: 'r2', title: 'Audit Stripe webhook signatures', status: 'needs_approval', agent: 'sentinel', priority: 'urgent' },
  { id: 'r3', title: 'Generate API changelog for v2.4', status: 'completed', agent: 'atlas', priority: 'normal' },
  { id: 'r4', title: 'Migrate PostgreSQL connection pool', status: 'needs_approval', agent: 'forge', priority: 'urgent' },
  { id: 'r5', title: 'Add keyboard focus ring to modals', status: 'running', agent: 'atlas', priority: 'normal' },
  { id: 'r6', title: 'Scan dependency tree for CVEs', status: 'completed', agent: 'sentinel', priority: 'high' },
];

export default function FilterMenuDemo() {
  const [selected, setSelected] = useState<Record<string, string[]>>({
    status: ['needs_approval'],
    agent: [],
    priority: ['urgent'],
  });

  const groups: FilterGroup[] = useMemo(() => {
    const countBy = (key: keyof DemoRun, val: string) =>
      DEMO_RUNS.filter((r) => r[key] === val).length;

    return [
      {
        id: 'status',
        label: 'Status',
        options: [
          { value: 'running', label: 'Running', count: countBy('status', 'running'), dotColor: '#1d93d2' },
          { value: 'needs_approval', label: 'Needs approval', count: countBy('status', 'needs_approval'), dotColor: '#f59e0b' },
          { value: 'completed', label: 'Completed', count: countBy('status', 'completed'), dotColor: '#10b981' },
        ],
      },
      {
        id: 'agent',
        label: 'Agent',
        options: [
          { value: 'atlas', label: 'Atlas Planner', count: countBy('agent', 'atlas'), dotColor: '#1d93d2', agentVariant: 'orbit' },
          { value: 'forge', label: 'Forge Coder', count: countBy('agent', 'forge'), dotColor: '#10b981', agentVariant: 'code' },
          { value: 'sentinel', label: 'Sentinel Guard', count: countBy('agent', 'sentinel'), dotColor: '#7c3aed', agentVariant: 'shield' },
        ],
      },
      {
        id: 'priority',
        label: 'Priority',
        options: [
          { value: 'urgent', label: 'Urgent', count: countBy('priority', 'urgent'), dotColor: '#dd0674' },
          { value: 'high', label: 'High', count: countBy('priority', 'high'), dotColor: '#f59e0b' },
          { value: 'normal', label: 'Normal', count: countBy('priority', 'normal'), dotColor: '#737373' },
        ],
      },
    ];
  }, []);

  const matchedRuns = useMemo(() => {
    return DEMO_RUNS.filter((run) => {
      const sOk = !selected.status?.length || selected.status.includes(run.status);
      const aOk = !selected.agent?.length || selected.agent.includes(run.agent);
      const pOk = !selected.priority?.length || selected.priority.includes(run.priority);
      return sOk && aOk && pOk;
    });
  }, [selected]);

  return (
    <div className="w-full max-w-[540px] mx-auto space-y-3">
      <FilterMenu groups={groups} selected={selected} onChange={setSelected} />

      <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-[11.5px] text-[var(--text-muted)] flex items-center justify-between">
        <span>Matching agent runs</span>
        <span className="font-mono font-semibold text-[var(--text)] tabular-nums">
          {matchedRuns.length} / {DEMO_RUNS.length}
        </span>
      </div>
    </div>
  );
}
