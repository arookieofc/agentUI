import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type BackgroundTaskStatus = 'running' | 'paused' | 'waiting';

export interface RunningTaskItem {
  id: string;
  name: string;
  step: string;
  agentVariant: AgentMarkVariant;
  color: string;
  status: BackgroundTaskStatus;
  elapsedMs: number;
  promptNote?: string;
}

export interface RunningNowProps {
  initialTasks?: RunningTaskItem[];
  defaultOpen?: boolean;
  className?: string;
}

const DEFAULT_TASKS: RunningTaskItem[] = [
  {
    id: 't1',
    name: 'PR #482 Security Audit',
    step: 'Scanning 14 changed routes for auth bypasses…',
    agentVariant: 'shield',
    color: '#1d93d2',
    status: 'running',
    elapsedMs: 42_000,
  },
  {
    id: 't2',
    name: 'Prod Migration Planner',
    step: 'Needs approval to acquire concurrent index lock',
    agentVariant: 'code',
    color: '#f59e0b',
    status: 'waiting',
    elapsedMs: 118_000,
    promptNote: 'Confirm running CREATE INDEX CONCURRENTLY on prod-billing?',
  },
  {
    id: 't3',
    name: 'Customer Digest Sync',
    step: 'Summarizing 38 Zendesk escalations into Linear…',
    agentVariant: 'spark',
    color: '#8b5cf6',
    status: 'running',
    elapsedMs: 19_000,
  },
];

export const RunningNow: React.FC<RunningNowProps> = ({
  initialTasks = DEFAULT_TASKS,
  defaultOpen = true,
  className,
}) => {
  const [open, setOpen] = useState<boolean>(defaultOpen);
  const [tasks, setTasks] = useState<RunningTaskItem[]>(initialTasks);
  const [openedTaskId, setOpenedTaskId] = useState<string | null>(null);

  // Tick elapsed timers for active running tasks
  useEffect(() => {
    const id = window.setInterval(() => {
      setTasks((prev) =>
        prev.map((t) =>
          t.status === 'running' ? { ...t, elapsedMs: t.elapsedMs + 1000 } : t
        )
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const runningCount = tasks.filter((t) => t.status === 'running').length;
  const waitingCount = tasks.filter((t) => t.status === 'waiting').length;
  const activeCount = runningCount + waitingCount;

  const togglePause = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          status: t.status === 'paused' ? 'running' : 'paused',
        };
      })
    );
  };

  const approveWaitingTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: 'running',
              color: '#10b981',
              step: 'Approved · creating concurrent index on replica…',
            }
          : t
      )
    );
    setOpenedTaskId(null);
  };

  const handleReset = () => {
    setTasks(initialTasks);
    setOpenedTaskId(null);
  };

  return (
    <div className={cn('w-full', className)}>
      {/* Mock Header Bar Context */}
      <div className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--panel)] px-3.5 py-2 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-muted)]">
          <span className="h-2 w-2 rounded-full bg-[var(--border)]" />
          <span className="font-mono text-[11px] text-[var(--text)]">acme / workspace</span>
        </div>

        {/* Compact Status Pill Trigger */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11.5px] font-medium transition-all cursor-pointer',
            open
              ? 'border-[#1d93d2]/50 bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
              : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
          )}
        >
          <span className="relative flex h-2 w-2">
            {activeCount > 0 && (
              <span
                className={cn(
                  'absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping',
                  waitingCount > 0 ? 'bg-amber-500' : 'bg-[#1d93d2]'
                )}
              />
            )}
            <span
              className={cn(
                'relative inline-flex h-2 w-2 rounded-full',
                waitingCount > 0
                  ? 'bg-amber-500'
                  : runningCount > 0
                    ? 'bg-[#1d93d2]'
                    : 'bg-[var(--text-subtle)]'
              )}
            />
          </span>

          <span className="tabular-nums">
            {activeCount > 0
              ? `${activeCount} agent${activeCount === 1 ? '' : 's'} running`
              : 'All agents paused'}
          </span>

          {waitingCount > 0 && (
            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
              {waitingCount} input
            </span>
          )}

          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-200',
              open && 'rotate-180'
            )}
          />
        </button>
      </div>

      {/* Floating Popover Panel */}
      {open && (
        <div className="animate-aui-fade-up mt-2 ml-auto w-full sm:max-w-[440px] rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-pop)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-[var(--text)]">
                Background Activity
              </span>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {runningCount} live · {waitingCount} waiting
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              title="Reset demo tasks"
              className="text-[var(--text-subtle)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {tasks.map((task) => {
              const isWaiting = task.status === 'waiting';
              const isPaused = task.status === 'paused';
              const isExpanded = openedTaskId === task.id;

              return (
                <div
                  key={task.id}
                  className={cn(
                    'px-3.5 py-3 transition-colors',
                    isWaiting && 'bg-amber-500/[0.04]'
                  )}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div
                        className={cn(
                          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-[var(--preview)]',
                          isWaiting ? 'border-amber-500/40' : 'border-[var(--border)]'
                        )}
                      >
                        <AgentPixelMark
                          variant={task.agentVariant}
                          color={isPaused ? '#737373' : task.color}
                          size={14}
                          active={task.status === 'running'}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[12.5px] font-semibold text-[var(--text)]">
                            {task.name}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                            {formatDuration(task.elapsedMs)}
                          </span>
                        </div>
                        <p
                          className={cn(
                            'mt-0.5 text-[11.5px] leading-snug',
                            isWaiting
                              ? 'font-medium text-amber-700 dark:text-amber-300'
                              : 'text-[var(--text-muted)]'
                          )}
                        >
                          {isPaused ? 'Paused by user' : task.step}
                        </p>
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {isWaiting ? (
                        <button
                          type="button"
                          onClick={() =>
                            setOpenedTaskId((cur) => (cur === task.id ? null : task.id))
                          }
                          className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => togglePause(task.id)}
                          aria-label={isPaused ? `Resume ${task.name}` : `Pause ${task.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
                        >
                          {isPaused ? (
                            <>
                              <Play className="h-3 w-3" /> Resume
                            </>
                          ) : (
                            <>
                              <Pause className="h-3 w-3" /> Pause
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Human-Input Drawer when Open is clicked */}
                  {isWaiting && isExpanded && (
                    <div className="animate-aui-fade-up mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px]">
                      <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-200">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>{task.promptNote}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => approveWaitingTask(task.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-amber-500 transition-colors cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        Approve & resume
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default function RunningNowDemo() {
  return <RunningNow defaultOpen={true} />;
}
