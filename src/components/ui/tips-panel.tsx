import React, { useState } from 'react';
import { Bell, Check, GitBranch, KeyRound, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface TipItem {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  doneLabel?: string;
  icon: React.ReactNode;
}

export interface TipsPanelProps {
  title?: string;
  subtitle?: string;
  tips?: TipItem[];
  defaultDoneIds?: string[];
  className?: string;
}

const DEFAULT_TIPS: TipItem[] = [
  {
    id: 'budget',
    title: 'Cap runaway spend',
    description: 'Set a $25 daily alert before background loops spike.',
    actionLabel: 'Set limit',
    doneLabel: 'Limit active',
    icon: <Bell className="h-3.5 w-3.5" />,
  },
  {
    id: 'approval',
    title: 'Guard shell writes',
    description: 'Require one-click approval before agents edit prod configs.',
    actionLabel: 'Enable guard',
    doneLabel: 'Guarded',
    icon: <Shield className="h-3.5 w-3.5" />,
  },
  {
    id: 'repo',
    title: 'Connect GitHub PRs',
    description: 'Let review agents leave inline diffs on pull requests.',
    actionLabel: 'Connect',
    doneLabel: 'Connected',
    icon: <GitBranch className="h-3.5 w-3.5" />,
  },
  {
    id: 'secrets',
    title: 'Rotate staging key',
    description: 'Your sandbox token is 84 days old — refresh in one click.',
    actionLabel: 'Rotate key',
    doneLabel: 'Rotated',
    icon: <KeyRound className="h-3.5 w-3.5" />,
  },
];

export const TipsPanel: React.FC<TipsPanelProps> = ({
  title = 'Quick wins for your agents',
  subtitle = 'One-click setup steps to harden reliability',
  tips = DEFAULT_TIPS,
  defaultDoneIds = ['budget'],
  className,
}) => {
  const [doneIds, setDoneIds] = useState<string[]>(defaultDoneIds);

  const completedCount = tips.filter((t) => doneIds.includes(t.id)).length;
  const pct = tips.length > 0 ? Math.round((completedCount / tips.length) * 100) : 0;

  const toggleTip = (id: string) => {
    setDoneIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header + Progress */}
      <div className="border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-[var(--text)]">{title}</div>
              <div className="truncate text-[11px] text-[var(--text-muted)]">{subtitle}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
              <span className="text-[var(--text)]">{completedCount}</span>/{tips.length} done
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => setDoneIds([])}
                className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Slim progress bar */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Tips grid */}
      <div className="grid grid-cols-1 gap-2.5 p-3.5 sm:grid-cols-2">
        {tips.map((tip) => {
          const isDone = doneIds.includes(tip.id);

          return (
            <div
              key={tip.id}
              className={cn(
                'flex flex-col justify-between gap-3 rounded-[11px] border p-3 transition-all duration-200',
                isDone
                  ? 'border-[var(--panel-stroke)] bg-[var(--preview)]/80'
                  : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
              )}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={cn(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border transition-all duration-200',
                    isDone
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-[var(--panel-stroke)] bg-[var(--preview)] text-[var(--text-muted)]'
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : tip.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={cn(
                      'text-xs font-semibold transition-colors',
                      isDone ? 'text-[var(--text-muted)] line-through decoration-[var(--text-subtle)]' : 'text-[var(--text)]'
                    )}
                  >
                    {tip.title}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-muted)]">
                    {tip.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end">
                {isDone ? (
                  <button
                    type="button"
                    onClick={() => toggleTip(tip.id)}
                    title="Click to undo"
                    className="inline-flex items-center gap-1 rounded-[7px] bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-400 cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    <span>{tip.doneLabel ?? 'Done'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleTip(tip.id)}
                    className="rounded-[7px] border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    {tip.actionLabel}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function TipsPanelDemo() {
  return <TipsPanel />;
}
