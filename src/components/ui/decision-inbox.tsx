import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface DecisionAction {
  label: string;
  confirmedLabel?: string;
  tone?: 'primary' | 'positive' | 'neutral';
}

export interface DecisionItem {
  id: string;
  title: string;
  context: string;
  tag: string;
  timestamp: string;
  agent?: {
    name: string;
    variant: AgentMarkVariant;
    color: string;
  };
  primaryAction: DecisionAction;
  secondaryAction: DecisionAction;
}

export interface DecisionResolution {
  item: DecisionItem;
  originalIndex: number;
  choice: 'primary' | 'secondary';
  confirmedLabel: string;
}

export interface DecisionInboxProps {
  items: DecisionItem[];
  onResolve?: (resolution: DecisionResolution) => void;
  onUndo?: (resolution: DecisionResolution) => void;
  onReset?: () => void;
  className?: string;
}

type RowPhase = 'open' | 'confirming' | 'folding';

interface TransitionState {
  phase: RowPhase;
  choice: 'primary' | 'secondary';
  confirmedLabel: string;
}

const DEFAULT_DECISIONS: DecisionItem[] = [
  {
    id: 'dec-1',
    title: 'Publish changelog v2.14 to customer portal',
    context: 'Release notes drafted from 11 merged PRs with migration snippet.',
    tag: 'Release',
    timestamp: '2m ago',
    agent: { name: 'Release Agent', variant: 'spark', color: '#1d93d2' },
    primaryAction: { label: 'Approve', confirmedLabel: 'Approved', tone: 'primary' },
    secondaryAction: { label: 'Defer', confirmedLabel: 'Deferred', tone: 'neutral' },
  },
  {
    id: 'dec-2',
    title: 'Merge retry backoff fix into main',
    context: 'PR #482 passed 94 checks · +38 / -12 lines across 2 files.',
    tag: 'Code',
    timestamp: '9m ago',
    agent: { name: 'Code Reviewer', variant: 'code', color: '#7c3aed' },
    primaryAction: { label: 'Merge', confirmedLabel: 'Merged', tone: 'primary' },
    secondaryAction: { label: 'Hold', confirmedLabel: 'Held', tone: 'neutral' },
  },
  {
    id: 'dec-3',
    title: 'Send weekly usage digest to 64 workspace admins',
    context: 'Includes token cost breakdown and top 3 automation runs.',
    tag: 'Comms',
    timestamp: '21m ago',
    agent: { name: 'Ops Digest', variant: 'orbit', color: '#059669' },
    primaryAction: { label: 'Send', confirmedLabel: 'Sent', tone: 'primary' },
    secondaryAction: { label: 'Skip', confirmedLabel: 'Skipped', tone: 'neutral' },
  },
  {
    id: 'dec-4',
    title: 'Rotate staging webhook signing secret',
    context: 'Current secret expires in 48 hours · zero-downtime dual-key swap.',
    tag: 'Security',
    timestamp: '34m ago',
    agent: { name: 'Guardrail Bot', variant: 'shield', color: '#d97706' },
    primaryAction: { label: 'Approve', confirmedLabel: 'Approved', tone: 'primary' },
    secondaryAction: { label: 'Defer', confirmedLabel: 'Deferred', tone: 'neutral' },
  },
];

export const DecisionInbox: React.FC<DecisionInboxProps> = ({
  items: initialItems,
  onResolve,
  onUndo,
  onReset,
  className,
}) => {
  const [openIds, setOpenIds] = useState<string[]>(() => initialItems.map((i) => i.id));
  const [transitions, setTransitions] = useState<Record<string, TransitionState>>({});
  const [history, setHistory] = useState<DecisionResolution[]>([]);
  const timersRef = useRef<Map<string, number[]>>(new Map());

  const clearItemTimers = useCallback((id: string) => {
    const ids = timersRef.current.get(id);
    if (ids) {
      ids.forEach((t) => window.clearTimeout(t));
      timersRef.current.delete(id);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((ids) => ids.forEach((t) => window.clearTimeout(t)));
    timersRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const itemMap = new Map(initialItems.map((item, idx) => [item.id, { item, idx }]));
  const visibleItems = openIds
    .map((id) => itemMap.get(id)?.item)
    .filter((item): item is DecisionItem => Boolean(item));

  const activeOpenCount = visibleItems.filter((item) => !transitions[item.id]).length;

  const handleAnswer = (item: DecisionItem, choice: 'primary' | 'secondary') => {
    if (transitions[item.id]) return;

    const action = choice === 'primary' ? item.primaryAction : item.secondaryAction;
    const confirmedLabel = action.confirmedLabel ?? `${action.label}d`;
    const originalIndex = itemMap.get(item.id)?.idx ?? 0;

    setTransitions((prev) => ({
      ...prev,
      [item.id]: { phase: 'confirming', choice, confirmedLabel },
    }));

    const t1 = window.setTimeout(() => {
      setTransitions((prev) => {
        const current = prev[item.id];
        if (!current) return prev;
        return {
          ...prev,
          [item.id]: { ...current, phase: 'folding' },
        };
      });
    }, 520);

    const t2 = window.setTimeout(() => {
      const resolution: DecisionResolution = {
        item,
        originalIndex,
        choice,
        confirmedLabel,
      };
      setOpenIds((prev) => prev.filter((id) => id !== item.id));
      setTransitions((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      setHistory((prev) => [...prev, resolution]);
      timersRef.current.delete(item.id);
      onResolve?.(resolution);
    }, 800);

    timersRef.current.set(item.id, [t1, t2]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    clearItemTimers(last.item.id);
    setHistory((prev) => prev.slice(0, -1));
    setTransitions((prev) => {
      if (!prev[last.item.id]) return prev;
      const next = { ...prev };
      delete next[last.item.id];
      return next;
    });
    setOpenIds((prev) => {
      if (prev.includes(last.item.id)) return prev;
      const next = [...prev, last.item.id];
      next.sort((a, b) => (itemMap.get(a)?.idx ?? 0) - (itemMap.get(b)?.idx ?? 0));
      return next;
    });
    onUndo?.(last);
  };

  const handleReset = () => {
    clearAllTimers();
    setTransitions({});
    setHistory([]);
    setOpenIds(initialItems.map((i) => i.id));
    onReset?.();
  };

  const primaryCount = history.filter((h) => h.choice === 'primary').length;
  const secondaryCount = history.filter((h) => h.choice === 'secondary').length;

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
            Decisions
          </span>
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
              activeOpenCount > 0
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            )}
          >
            {activeOpenCount > 0 ? `${activeOpenCount} open` : 'All clear'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)] transition-colors',
              history.length > 0
                ? 'hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer'
                : 'opacity-40 cursor-not-allowed'
            )}
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={history.length === 0 && Object.keys(transitions).length === 0}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)] transition-colors',
              history.length > 0 || Object.keys(transitions).length > 0
                ? 'hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer'
                : 'opacity-40 cursor-not-allowed'
            )}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Decision List */}
      {visibleItems.length > 0 ? (
        <div role="list" className="divide-y divide-[var(--border)]">
          {visibleItems.map((item) => {
            const tr = transitions[item.id];
            const isFolding = tr?.phase === 'folding';
            const isConfirming = tr?.phase === 'confirming';

            return (
              <div
                key={item.id}
                role="listitem"
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-280 ease-[var(--ease-out)]',
                  isFolding ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
                )}
              >
                <div className="overflow-hidden">
                  <div
                    className={cn(
                      'flex flex-col gap-3 px-4 py-3.5 transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between',
                      isConfirming &&
                        (tr.choice === 'primary'
                          ? 'bg-emerald-500/[0.06]'
                          : 'bg-[var(--muted-bg)]')
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.agent && (
                          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--text-muted)]">
                            <AgentPixelMark
                              variant={item.agent.variant}
                              color={item.agent.color}
                              size={13}
                            />
                            {item.agent.name}
                          </span>
                        )}
                        <span className="rounded-md border border-[var(--border)] bg-[var(--preview)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
                          {item.tag}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-subtle)] tabular-nums">
                          <Clock className="h-3 w-3" />
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="text-[13.5px] font-medium leading-snug text-[var(--text)]">
                        {item.title}
                      </p>
                      <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                        {item.context}
                      </p>
                    </div>

                    {/* Right side: Quick answers OR brief confirmation */}
                    <div className="flex shrink-0 items-center gap-2 sm:pl-3">
                      {tr ? (
                        <div
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium animate-aui-fade-up',
                            tr.choice === 'primary'
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                          )}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          {tr.confirmedLabel}
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAnswer(item, 'secondary')}
                            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
                          >
                            {item.secondaryAction.label}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAnswer(item, 'primary')}
                            className="aui-btn-primary inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
                          >
                            {item.primaryAction.label}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center animate-aui-fade-up">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="text-[14px] font-semibold text-[var(--text)]">
            No open decisions
          </p>
          <p className="mt-1 text-[12.5px] text-[var(--text-muted)] tabular-nums">
            {primaryCount} confirmed · {secondaryCount} deferred or skipped
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo last
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset inbox
            </button>
          </div>
        </div>
      )}

      {/* Subtle footer summary when partially answered */}
      {visibleItems.length > 0 && history.length > 0 && (
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2 text-[11.5px] text-[var(--text-muted)]">
          <span className="truncate">
            Last:{' '}
            <span className="font-medium text-[var(--text)]">
              {history[history.length - 1].confirmedLabel}
            </span>{' '}
            — {history[history.length - 1].item.title}
          </span>
          <span className="shrink-0 pl-2 font-mono tabular-nums text-[var(--text-subtle)]">
            {history.length}/{initialItems.length}
          </span>
        </div>
      )}
    </div>
  );
};

export default function DecisionInboxDemo() {
  return (
    <div className="w-full max-w-[680px] mx-auto">
      <DecisionInbox items={DEFAULT_DECISIONS} />
    </div>
  );
}
