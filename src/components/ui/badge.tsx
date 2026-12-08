import React, { useState } from 'react';
import {
  Check,
  AlertTriangle,
  Sparkles,
  Shield,
  Clock,
  X,
  Plus,
  Minus,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type BadgeTone = 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
  icon?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const TONE_STYLES: Record<BadgeTone, { pill: string; dot: string }> = {
  neutral: {
    pill: 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]',
    dot: 'bg-neutral-500 dark:bg-neutral-400',
  },
  blue: {
    pill: 'bg-[#1d93d2]/10 text-[#0f6fa3] dark:text-[#5cc2f5] border-[#1d93d2]/25',
    dot: 'bg-[#1d93d2]',
  },
  emerald: {
    pill: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  amber: {
    pill: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    dot: 'bg-amber-500',
  },
  rose: {
    pill: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
    dot: 'bg-rose-500',
  },
  violet: {
    pill: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
    dot: 'bg-violet-500',
  },
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  size = 'md',
  dot = false,
  pulse = false,
  icon,
  onDismiss,
  className,
}) => {
  const styles = TONE_STYLES[tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium leading-none whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        styles.pill,
        className
      )}
    >
      {(dot || pulse) && (
        <span className="relative inline-flex h-1.5 w-1.5 shrink-0 items-center justify-center">
          {pulse && (
            <span
              className={cn('absolute inset-0 rounded-full opacity-75', styles.dot)}
              style={{ animation: 'aui-pulse-ring 1.7s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}
            />
          )}
          <span className={cn('relative inline-block h-1.5 w-1.5 rounded-full', styles.dot)} />
        </span>
      )}
      {icon && <span className="inline-flex shrink-0 items-center [&>svg]:h-3 [&>svg]:w-3">{icon}</span>}
      <span>{children}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss badge"
          className="-mr-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full opacity-65 transition-opacity hover:opacity-100"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </span>
  );
};

export interface CounterBadgeProps {
  count: number;
  max?: number;
  tone?: BadgeTone;
  className?: string;
}

const COUNTER_SOLID: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--muted-bg)] text-[var(--text)] border-[var(--border)]',
  blue: 'bg-[#1d93d2] text-white border-transparent',
  emerald: 'bg-emerald-600 text-white border-transparent',
  amber: 'bg-amber-500 text-neutral-950 border-transparent',
  rose: 'bg-rose-600 text-white border-transparent',
  violet: 'bg-violet-600 text-white border-transparent',
};

export const CounterBadge: React.FC<CounterBadgeProps> = ({
  count,
  max = 99,
  tone = 'blue',
  className,
}) => {
  const safeCount = Math.max(0, Math.floor(count));
  const label = safeCount > max ? `${max}+` : String(safeCount);

  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-full border px-1.5 text-[11px] font-semibold leading-none tabular-nums',
        COUNTER_SOLID[tone],
        className
      )}
    >
      {label}
    </span>
  );
};

type TaskState = 'running' | 'approval' | 'completed' | 'failed' | 'queued';

const TASK_STATES: Record<
  TaskState,
  { label: string; tone: BadgeTone; pulse?: boolean; dot?: boolean; icon?: React.ReactNode }
> = {
  running: { label: 'Running evals', tone: 'blue', pulse: true },
  approval: { label: 'Needs approval', tone: 'amber', pulse: true },
  completed: { label: 'Verified', tone: 'emerald', icon: <Check /> },
  failed: { label: 'Rate limited', tone: 'rose', icon: <AlertTriangle /> },
  queued: { label: 'Queued', tone: 'neutral', dot: true },
};

export default function BadgeDemo() {
  const [taskState, setTaskState] = useState<TaskState>('running');
  const [count, setCount] = useState(14);
  const [dismissed, setDismissed] = useState<string[]>([]);

  const tags = [
    { id: 'v2', label: 'claude-3.7', tone: 'violet' as BadgeTone, icon: <Sparkles /> },
    { id: 'soc2', label: 'Sandboxed', tone: 'emerald' as BadgeTone, icon: <Shield /> },
    { id: 'sla', label: 'p95 < 400ms', tone: 'blue' as BadgeTone, icon: <Clock /> },
  ].filter((t) => !dismissed.includes(t.id));

  const currentTask = TASK_STATES[taskState];

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text)]">Semantic Status Badges</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Six soft tones, pulsing live indicators, and capped counters
          </p>
        </div>
        <Badge
          tone={currentTask.tone}
          pulse={currentTask.pulse}
          dot={currentTask.dot}
          icon={currentTask.icon}
        >
          {currentTask.label}
        </Badge>
      </div>

      {/* Six soft tones */}
      <div className="mt-4 space-y-4">
        <div>
          <div className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">Soft Tones</div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral" dot>Draft</Badge>
            <Badge tone="blue" pulse>Streaming</Badge>
            <Badge tone="emerald" dot>Healthy</Badge>
            <Badge tone="amber" dot>Approval</Badge>
            <Badge tone="rose" dot>Error</Badge>
            <Badge tone="violet" icon={<Sparkles />}>Agent</Badge>
          </div>
        </div>

        {/* Live state switcher */}
        <div className="rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Interactive Run State
            </span>
            <span className="font-mono text-[10px] text-[var(--text-subtle)]">click to transition</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(TASK_STATES) as TaskState[]).map((key) => {
              const active = taskState === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTaskState(key)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                  )}
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>

        {/* Counters & dismissible metadata */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-[var(--text)]">Inbox</span>
              <CounterBadge count={count} tone={count > 99 ? 'rose' : 'blue'} />
              <CounterBadge count={Math.max(0, count - 10)} tone="neutral" />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrement count"
                onClick={() => setCount((c) => Math.max(0, c - 1))}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              >
                <Minus className="h-3 w-3" />
              </button>
              <button
                type="button"
                aria-label="Increment count"
                onClick={() => setCount((c) => c + 1)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              >
                <Plus className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setCount((c) => (c > 99 ? 14 : 128))}
                className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 font-mono text-[10px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              >
                {count > 99 ? 'Reset' : '99+'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] px-3.5 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.length > 0 ? (
                tags.map((t) => (
                  <Badge
                    key={t.id}
                    tone={t.tone}
                    size="sm"
                    icon={t.icon}
                    onDismiss={() => setDismissed((d) => [...d, t.id])}
                  >
                    {t.label}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-[var(--text-muted)]">All tags dismissed</span>
              )}
            </div>
            {dismissed.length > 0 && (
              <button
                type="button"
                onClick={() => setDismissed([])}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Restore
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
