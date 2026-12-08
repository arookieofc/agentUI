import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ProgressTask {
  id: string;
  label: string;
  detail: string;
  completed?: boolean;
}

export interface ProgressTrackerProps {
  title?: string;
  subtitle?: string;
  tasks: ProgressTask[];
  autoPlayStepMs?: number;
  onChange?: (tasks: ProgressTask[]) => void;
  className?: string;
}

export const AnimatedCheckmark: React.FC<{
  checked: boolean;
  className?: string;
}> = ({ checked, className }) => {
  return (
    <span
      className={cn(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-250',
        checked
          ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs'
          : 'border-[var(--border)] bg-[var(--card)] text-transparent',
        className
      )}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.75 7.25L5.6 10.1L11.25 4.15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: 16,
            strokeDashoffset: checked ? 0 : 16,
            transition: 'stroke-dashoffset 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>
    </span>
  );
};

const DEFAULT_TASKS: ProgressTask[] = [
  {
    id: 'step-1',
    label: 'Connect Git repository',
    detail: 'Read-only webhook installed on main workspace',
    completed: true,
  },
  {
    id: 'step-2',
    label: 'Select default reasoning model',
    detail: 'Configured low-latency fallback and cost cap',
    completed: true,
  },
  {
    id: 'step-3',
    label: 'Add human approval gate',
    detail: 'Require sign-off before deploys or external emails',
    completed: false,
  },
  {
    id: 'step-4',
    label: 'Run sandbox verification trace',
    detail: 'Validate tool bindings against sample fixtures',
    completed: false,
  },
  {
    id: 'step-5',
    label: 'Invite team reviewers',
    detail: 'Share decision inbox link with workspace maintainers',
    completed: false,
  },
];

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  title = 'Agent onboarding',
  subtitle = 'Complete these steps to launch your workspace',
  tasks: initialTasks,
  autoPlayStepMs = 680,
  onChange,
  className,
}) => {
  const [tasks, setTasks] = useState<ProgressTask[]>(() =>
    initialTasks.map((t) => ({ ...t, completed: Boolean(t.completed) }))
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopAutoPlay = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setActiveIndex(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;

    const nextIncomplete = tasks.findIndex((t) => !t.completed);
    if (nextIncomplete === -1) {
      stopAutoPlay();
      return;
    }

    setActiveIndex(nextIncomplete);
    timerRef.current = window.setTimeout(() => {
      setTasks((prev) => {
        const idx = prev.findIndex((t) => !t.completed);
        if (idx === -1) return prev;
        const updated = prev.map((t, i) =>
          i === idx ? { ...t, completed: true } : t
        );
        onChange?.(updated);
        return updated;
      });
    }, autoPlayStepMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, tasks, autoPlayStepMs, stopAutoPlay, onChange]);

  const completedCount = tasks.filter((t) => t.completed).length;
  const percent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const isComplete = completedCount === tasks.length && tasks.length > 0;

  const toggleTask = (id: string) => {
    stopAutoPlay();
    setTasks((prev) => {
      const updated = prev.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      );
      onChange?.(updated);
      return updated;
    });
  };

  const handleAutoPlayToggle = () => {
    if (isPlaying) {
      stopAutoPlay();
      return;
    }
    if (isComplete) {
      const reset = tasks.map((t) => ({ ...t, completed: false }));
      setTasks(reset);
      onChange?.(reset);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    stopAutoPlay();
    const reset = tasks.map((t) => ({ ...t, completed: false }));
    setTasks(reset);
    onChange?.(reset);
  };

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header + Animated Progress Bar */}
      <div className="border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
                {title}
              </h3>
              {isComplete && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 animate-aui-fade-up">
                  <Sparkles className="h-3 w-3" />
                  Complete
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              {subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAutoPlayToggle}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-all cursor-pointer',
                isPlaying
                  ? 'border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'aui-btn-primary'
              )}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {isComplete ? 'Replay' : 'Auto-play'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={completedCount === 0 && !isPlaying}
              aria-label="Reset progress"
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] transition-colors',
                completedCount > 0 || isPlaying
                  ? 'hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer'
                  : 'opacity-40 cursor-not-allowed'
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px] tabular-nums">
            <span className="font-medium text-[var(--text-muted)]">
              {completedCount} of {tasks.length} completed
            </span>
            <span
              className={cn(
                'font-mono font-medium',
                isComplete
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--text)]'
              )}
            >
              {percent}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]"
          >
            <div
              className={cn(
                'h-full rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-out)]',
                isComplete ? 'bg-emerald-500' : 'bg-[var(--accent)]'
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checklist items */}
      <div className="divide-y divide-[var(--border)]">
        {tasks.map((task, idx) => {
          const isStepping = isPlaying && activeIndex === idx;
          return (
            <button
              key={task.id}
              type="button"
              onClick={() => toggleTask(task.id)}
              aria-pressed={Boolean(task.completed)}
              className={cn(
                'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer',
                isStepping
                  ? 'bg-[var(--accent-soft)]'
                  : 'hover:bg-[var(--hover-bg)]'
              )}
            >
              <AnimatedCheckmark
                checked={Boolean(task.completed)}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'text-[13px] font-medium transition-colors',
                      task.completed
                        ? 'text-[var(--text-muted)] line-through decoration-[var(--text-subtle)]'
                        : 'text-[var(--text)]'
                    )}
                  >
                    {task.label}
                  </span>
                  {isStepping && (
                    <span className="shrink-0 font-mono text-[10.5px] font-medium text-[var(--accent)]">
                      running…
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  {task.detail}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default function ProgressTrackerDemo() {
  return (
    <div className="w-full max-w-[560px] mx-auto">
      <ProgressTracker tasks={DEFAULT_TASKS} />
    </div>
  );
}
