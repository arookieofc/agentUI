import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  GripVertical,
  Plus,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface BacklogTask {
  id: string;
  title: string;
  tag: string;
  durationMin: number;
  priority: 'high' | 'normal';
}

export interface DelegateAgent {
  id: string;
  name: string;
  role: string;
  variant: AgentMarkVariant;
  color: string;
  baseBusyMin: number; // minutes past 14:00
  assigned: BacklogTask[];
}

export interface DelegateBoardProps {
  initialTasks?: BacklogTask[];
  initialAgents?: DelegateAgent[];
  baseHour?: number;
  className?: string;
}

const DEFAULT_TASKS: BacklogTask[] = [
  { id: 't1', title: 'Audit Stripe webhook idempotency', tag: 'Backend', durationMin: 18, priority: 'high' },
  { id: 't2', title: 'Draft Q4 changelog release notes', tag: 'Docs', durationMin: 10, priority: 'normal' },
  { id: 't3', title: 'Benchmark pgvector HNSW recall', tag: 'SQL', durationMin: 25, priority: 'high' },
  { id: 't4', title: 'Triage 14 Dependabot PR alerts', tag: 'Sec', durationMin: 12, priority: 'normal' },
];

const EXTRA_INCOMING: BacklogTask[] = [
  { id: 't5', title: 'Verify EU-West failover runbook', tag: 'SRE', durationMin: 15, priority: 'high' },
  { id: 't6', title: 'Generate OpenAPI client diffs', tag: 'SDK', durationMin: 8, priority: 'normal' },
  { id: 't7', title: 'Profile cold-start bundle size', tag: 'Perf', durationMin: 14, priority: 'normal' },
];

const DEFAULT_AGENTS: DelegateAgent[] = [
  {
    id: 'scout',
    name: 'Scout',
    role: 'Research & Triage',
    variant: 'spark',
    color: '#1d93d2',
    baseBusyMin: 12,
    assigned: [
      { id: 'init-1', title: 'Index support tickets', tag: 'Ops', durationMin: 12, priority: 'normal' },
    ],
  },
  {
    id: 'forge',
    name: 'Forge',
    role: 'Code & Migrations',
    variant: 'code',
    color: '#8b5cf6',
    baseBusyMin: 28,
    assigned: [
      { id: 'init-2', title: 'Migrate auth tokens', tag: 'PR', durationMin: 28, priority: 'high' },
    ],
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    role: 'QA & Security',
    variant: 'shield',
    color: '#10b981',
    baseBusyMin: 6,
    assigned: [
      { id: 'init-3', title: 'Scan container CVEs', tag: 'Sec', durationMin: 6, priority: 'normal' },
    ],
  },
];

function formatClockTime(baseHour: number, offsetMinutes: number): string {
  const totalMin = baseHour * 60 + offsetMinutes;
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getAgentBusyMin(agent: DelegateAgent): number {
  return agent.assigned.reduce((sum, t) => sum + t.durationMin, 0);
}

export function DelegateBoard({
  initialTasks = DEFAULT_TASKS,
  initialAgents = DEFAULT_AGENTS,
  baseHour = 14,
  className,
}: DelegateBoardProps) {
  const [backlog, setBacklog] = useState<BacklogTask[]>(initialTasks);
  const [agents, setAgents] = useState<DelegateAgent[]>(initialAgents);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(initialTasks[0]?.id ?? null);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [hoveredAgentId, setHoveredAgentId] = useState<string | null>(null);
  const [autoMode, setAutoMode] = useState(false);
  const [lastAutoAgentId, setLastAutoAgentId] = useState<string | null>(null);
  const [extraIdx, setExtraIdx] = useState(0);

  const activeTaskId = draggingTaskId ?? selectedTaskId;
  const activeTask = backlog.find((t) => t.id === activeTaskId) ?? null;

  const assignTaskToAgent = (taskId: string, agentId: string, viaAuto = false) => {
    const task = backlog.find((t) => t.id === taskId);
    if (!task) return;
    setBacklog((prev) => {
      const next = prev.filter((t) => t.id !== taskId);
      setSelectedTaskId((curr) => (curr === taskId ? next[0]?.id ?? null : curr));
      return next;
    });
    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, assigned: [...a.assigned, task] } : a))
    );
    if (viaAuto) {
      setLastAutoAgentId(agentId);
    }
  };

  // Auto mode dispatches backlog tasks one by one to the agent free earliest
  useEffect(() => {
    if (!autoMode || backlog.length === 0) return;
    const timer = window.setTimeout(() => {
      const nextTask = backlog[0];
      const earliestAgent = [...agents].sort(
        (a, b) => getAgentBusyMin(a) - getAgentBusyMin(b)
      )[0];
      if (nextTask && earliestAgent) {
        assignTaskToAgent(nextTask.id, earliestAgent.id, true);
      }
    }, 680);
    return () => window.clearTimeout(timer);
  }, [autoMode, backlog, agents]);

  useEffect(() => {
    if (!lastAutoAgentId) return;
    const timer = window.setTimeout(() => setLastAutoAgentId(null), 900);
    return () => window.clearTimeout(timer);
  }, [lastAutoAgentId]);

  const handleAddIncoming = () => {
    const template = EXTRA_INCOMING[extraIdx % EXTRA_INCOMING.length];
    const newTask: BacklogTask = {
      ...template,
      id: `${template.id}-${extraIdx + 1}`,
    };
    setExtraIdx((i) => i + 1);
    setBacklog((prev) => [...prev, newTask]);
    setSelectedTaskId(newTask.id);
  };

  const handleReset = () => {
    setAutoMode(false);
    setBacklog(initialTasks);
    setAgents(initialAgents);
    setSelectedTaskId(initialTasks[0]?.id ?? null);
    setDraggingTaskId(null);
    setHoveredAgentId(null);
    setLastAutoAgentId(null);
  };

  const earliestFreeId = [...agents].sort(
    (a, b) => getAgentBusyMin(a) - getAgentBusyMin(b)
  )[0]?.id;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="bot" active={autoMode && backlog.length > 0} size={15} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Delegate Board
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                Now {formatClockTime(baseHour, 0)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Drag or click a backlog task onto an agent column to preview finish time
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Auto Mode Toggle */}
          <button
            type="button"
            onClick={() => setAutoMode((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all cursor-pointer',
              autoMode
                ? 'border-[#1d93d2]/50 bg-[var(--accent-soft)] text-[#1d93d2]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            <Zap className={cn('h-3 w-3', autoMode && 'animate-pulse')} />
            <span>Auto</span>
            <span
              className={cn(
                'inline-flex h-3.5 w-6 items-center rounded-full p-0.5 transition-colors',
                autoMode ? 'bg-[#1d93d2] justify-end' : 'bg-[var(--muted-bg)] justify-start'
              )}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white shadow-xs" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleAddIncoming}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Task</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset board"
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Backlog Strip */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2.5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Incoming Backlog ({backlog.length})
          </span>
          {autoMode ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#1d93d2]">
              <Sparkles className="h-2.5 w-2.5" />
              Auto-routing to earliest free agent
            </span>
          ) : activeTask ? (
            <span className="text-[10px] text-[var(--text-muted)]">
              Hover or click an agent column below to assign{' '}
              <strong className="text-[var(--text)]">+{activeTask.durationMin}m</strong>
            </span>
          ) : null}
        </div>

        {backlog.length === 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-dashed border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
            <span>Backlog clear — all tasks delegated across agents.</span>
            <button
              type="button"
              onClick={handleAddIncoming}
              className="text-[11px] font-medium text-[#1d93d2] hover:underline cursor-pointer"
            >
              + Queue incoming task
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {backlog.map((task) => {
              const isSelected = activeTaskId === task.id;
              return (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => {
                    setDraggingTaskId(task.id);
                    setSelectedTaskId(task.id);
                  }}
                  onDragEnd={() => {
                    setDraggingTaskId(null);
                    setHoveredAgentId(null);
                  }}
                  onClick={() => setSelectedTaskId(task.id)}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-all cursor-grab active:cursor-grabbing select-none',
                    isSelected
                      ? 'border-[#1d93d2]/60 bg-[var(--card)] ring-1 ring-[#1d93d2]/20 shadow-[var(--shadow-card)]'
                      : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--text-subtle)]'
                  )}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
                    <span className="text-[11px] font-medium text-[var(--text)] truncate">
                      {task.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--text-muted)]">
                      {task.tag}
                    </span>
                    <span className="font-mono text-[10px] font-medium text-[var(--text)] tabular-nums">
                      {task.durationMin}m
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Agent Columns */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {agents.map((agent) => {
          const busyMin = getAgentBusyMin(agent);
          const currentUntil = formatClockTime(baseHour, busyMin);
          const isDropTarget = hoveredAgentId === agent.id && Boolean(activeTask);
          const projectedUntil = activeTask
            ? formatClockTime(baseHour, busyMin + activeTask.durationMin)
            : currentUntil;
          const isEarliest = agent.id === earliestFreeId;
          const justAutoAssigned = lastAutoAgentId === agent.id;

          return (
            <div
              key={agent.id}
              onDragOver={(e) => {
                e.preventDefault();
                setHoveredAgentId(agent.id);
              }}
              onDragLeave={() => {
                setHoveredAgentId((prev) => (prev === agent.id ? null : prev));
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (activeTask) {
                  assignTaskToAgent(activeTask.id, agent.id);
                }
                setDraggingTaskId(null);
                setHoveredAgentId(null);
              }}
              onMouseEnter={() => {
                if (activeTask && !autoMode) setHoveredAgentId(agent.id);
              }}
              onMouseLeave={() => {
                setHoveredAgentId((prev) => (prev === agent.id ? null : prev));
              }}
              onClick={() => {
                if (activeTask && !autoMode) {
                  assignTaskToAgent(activeTask.id, agent.id);
                }
              }}
              className={cn(
                'flex flex-col rounded-[var(--radius-card)] border p-3 transition-all',
                activeTask && !autoMode && 'cursor-pointer',
                isDropTarget
                  ? 'border-[#1d93d2] bg-[var(--accent-soft)] ring-1 ring-[#1d93d2]/25'
                  : justAutoAssigned
                    ? 'border-emerald-500/60 bg-emerald-500/[0.05] ring-1 ring-emerald-500/20'
                    : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              {/* Agent Column Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
                    <AgentPixelMark
                      variant={agent.variant}
                      color={agent.color}
                      size={14}
                      active={justAutoAssigned}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-[var(--text)]">
                        {agent.name}
                      </span>
                      {isEarliest && (
                        <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
                          Free 1st
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {agent.role}
                    </div>
                  </div>
                </div>
              </div>

              {/* Busy Until Badge (with live hover/drop preview) */}
              <div className="mt-2.5 flex items-center justify-between gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <Clock className="h-3 w-3" />
                  <span>Busy until</span>
                </span>
                <div className="flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums">
                  <span
                    className={cn(
                      isDropTarget
                        ? 'text-[var(--text-muted)] line-through opacity-70'
                        : 'text-[var(--text)]'
                    )}
                  >
                    {currentUntil}
                  </span>
                  {isDropTarget && (
                    <>
                      <ArrowRight className="h-2.5 w-2.5 text-[#1d93d2]" />
                      <span className="text-[#1d93d2]">{projectedUntil}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Assigned Queue */}
              <div className="mt-2.5 flex-1 space-y-1.5">
                {agent.assigned.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 py-1.5 text-[11px]"
                  >
                    <span className="truncate text-[var(--text)]">{item.title}</span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                      {item.durationMin}m
                    </span>
                  </div>
                ))}

                {isDropTarget && activeTask && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[#1d93d2] bg-[var(--card)] px-2 py-1.5 text-[11px] text-[#1d93d2] animate-aui-fade-up">
                    <span className="truncate font-medium">+ {activeTask.title}</span>
                    <span className="font-mono text-[10px] tabular-nums shrink-0">
                      +{activeTask.durationMin}m
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function DelegateBoardDemo() {
  return <DelegateBoard />;
}
