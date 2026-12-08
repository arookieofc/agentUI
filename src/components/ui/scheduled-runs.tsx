import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface ScheduledTask {
  id: string;
  title: string;
  agent: string;
  variant: AgentMarkVariant;
  durationMin: number;
  color: string;
  priority?: 'normal' | 'high';
}

export interface SessionSlot {
  id: string;
  day: string;
  label: string;
  capacityMin: number;
}

export interface ScheduledRunsProps {
  initialTasks?: ScheduledTask[];
  defaultRange?: '5d' | '7d';
  slotCapacityMin?: number;
  className?: string;
}

interface PlacedSegment {
  task: ScheduledTask;
  slotIndex: number;
  startMin: number;
  durationMin: number;
  partIndex: number;
  totalParts: number;
}

const DEFAULT_TASKS: ScheduledTask[] = [
  {
    id: 't-1',
    title: 'Codebase audit',
    agent: 'Auditor',
    variant: 'shield',
    durationMin: 65,
    color: '#1d93d2',
    priority: 'high',
  },
  {
    id: 't-2',
    title: 'Docs sync',
    agent: 'Writer',
    variant: 'spark',
    durationMin: 25,
    color: '#10b981',
  },
  {
    id: 't-3',
    title: 'Migration planner',
    agent: 'Architect',
    variant: 'grid',
    durationMin: 135,
    color: '#7c3aed',
    priority: 'high',
  },
  {
    id: 't-4',
    title: 'PR triage',
    agent: 'Reviewer',
    variant: 'code',
    durationMin: 20,
    color: '#f59e0b',
  },
  {
    id: 't-5',
    title: 'Eval regression suite',
    agent: 'Verifier',
    variant: 'orbit',
    durationMin: 110,
    color: '#dd0674',
  },
  {
    id: 't-6',
    title: 'Changelog digest',
    agent: 'Writer',
    variant: 'bot',
    durationMin: 30,
    color: '#06b6d4',
  },
];

const DAYS_7: { id: string; day: string; label: string }[] = [
  { id: 'mon', day: 'Mon', label: '09:00' },
  { id: 'tue', day: 'Tue', label: '09:00' },
  { id: 'wed', day: 'Wed', label: '09:00' },
  { id: 'thu', day: 'Thu', label: '09:00' },
  { id: 'fri', day: 'Fri', label: '09:00' },
  { id: 'sat', day: 'Sat', label: '10:00' },
  { id: 'sun', day: 'Sun', label: '10:00' },
];

const PRESET_NEW_TASKS: Omit<ScheduledTask, 'id'>[] = [
  {
    title: 'Dependency scan',
    agent: 'Shield',
    variant: 'shield',
    durationMin: 25,
    color: '#10b981',
  },
  {
    title: 'Nightly benchmark',
    agent: 'Runner',
    variant: 'orbit',
    durationMin: 55,
    color: '#1d93d2',
  },
  {
    title: 'Full repo refactor',
    agent: 'Coder',
    variant: 'code',
    durationMin: 140,
    color: '#7c3aed',
    priority: 'high',
  },
];

function packTasksIntoSlots(
  tasks: ScheduledTask[],
  slots: SessionSlot[]
): {
  segmentsBySlot: PlacedSegment[][];
  usedBySlot: number[];
  unscheduled: ScheduledTask[];
} {
  const used = slots.map(() => 0);
  const segmentsBySlot: PlacedSegment[][] = slots.map(() => []);
  const unscheduled: ScheduledTask[] = [];

  for (const task of tasks) {
    // Small tasks pack greedily into the earliest gap where they fit whole
    let fittedWholeSlot = -1;
    for (let i = 0; i < slots.length; i++) {
      const remaining = slots[i].capacityMin - used[i];
      if (remaining >= task.durationMin) {
        fittedWholeSlot = i;
        break;
      }
    }

    if (fittedWholeSlot !== -1) {
      const startMin = used[fittedWholeSlot];
      segmentsBySlot[fittedWholeSlot].push({
        task,
        slotIndex: fittedWholeSlot,
        startMin,
        durationMin: task.durationMin,
        partIndex: 0,
        totalParts: 1,
      });
      used[fittedWholeSlot] += task.durationMin;
      continue;
    }

    // Larger tasks split across consecutive sessions with remaining capacity
    const totalFree = slots.reduce(
      (acc, s, idx) => acc + Math.max(0, s.capacityMin - used[idx]),
      0
    );
    if (totalFree < task.durationMin) {
      unscheduled.push(task);
      continue;
    }

    let remainingTask = task.durationMin;
    const parts: { slotIndex: number; startMin: number; durationMin: number }[] = [];

    for (let i = 0; i < slots.length && remainingTask > 0; i++) {
      const free = slots[i].capacityMin - used[i];
      if (free <= 0) continue;
      const take = Math.min(free, remainingTask);
      parts.push({ slotIndex: i, startMin: used[i], durationMin: take });
      used[i] += take;
      remainingTask -= take;
    }

    parts.forEach((p, idx) => {
      segmentsBySlot[p.slotIndex].push({
        task,
        slotIndex: p.slotIndex,
        startMin: p.startMin,
        durationMin: p.durationMin,
        partIndex: idx,
        totalParts: parts.length,
      });
    });
  }

  return { segmentsBySlot, usedBySlot: used, unscheduled };
}

export const ScheduledRuns: React.FC<ScheduledRunsProps> = ({
  initialTasks = DEFAULT_TASKS,
  defaultRange = '5d',
  slotCapacityMin = 100,
  className,
}) => {
  const [range, setRange] = useState<'5d' | '7d'>(defaultRange);
  const [tasks, setTasks] = useState<ScheduledTask[]>(initialTasks);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftMinutes, setDraftMinutes] = useState(40);
  const [draftColor, setDraftColor] = useState('#1d93d2');

  const slots: SessionSlot[] = useMemo(() => {
    const list = range === '5d' ? DAYS_7.slice(0, 5) : DAYS_7;
    return list.map((d) => ({ ...d, capacityMin: slotCapacityMin }));
  }, [range, slotCapacityMin]);

  const { segmentsBySlot, usedBySlot, unscheduled } = useMemo(
    () => packTasksIntoSlots(tasks, slots),
    [tasks, slots]
  );

  const activeTaskId = hoveredTaskId ?? selectedTaskId;
  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId]
  );

  const totalCapacity = slots.length * slotCapacityMin;
  const totalUsed = usedBySlot.reduce((a, b) => a + b, 0);
  const utilizationPct = Math.round((totalUsed / totalCapacity) * 100);

  const splitTaskCount = useMemo(() => {
    const seen = new Set<string>();
    segmentsBySlot.forEach((segs) =>
      segs.forEach((s) => {
        if (s.totalParts > 1) seen.add(s.task.id);
      })
    );
    return seen.size;
  }, [segmentsBySlot]);

  const handleAddTask = (preset?: Omit<ScheduledTask, 'id'>) => {
    const base = preset ?? {
      title: draftTitle.trim() || 'Custom agent run',
      agent: 'Agent',
      variant: 'bot' as AgentMarkVariant,
      durationMin: Math.max(10, Math.min(240, draftMinutes)),
      color: draftColor,
    };
    const next: ScheduledTask = {
      ...base,
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setTasks((prev) => [...prev, next]);
    setSelectedTaskId(next.id);
    setDraftTitle('');
    setAdding(false);
  };

  const handleRemoveTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (selectedTaskId === id) setSelectedTaskId(null);
    if (hoveredTaskId === id) setHoveredTaskId(null);
  };

  const handleReset = () => {
    setTasks(initialTasks);
    setSelectedTaskId(null);
    setHoveredTaskId(null);
    setAdding(false);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="grid" size={16} color="#1d93d2" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight truncate">
                Scheduled Runs
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
                {utilizationPct}% packed
              </span>
              {splitTaskCount > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-600 dark:text-violet-400 tabular-nums">
                  {splitTaskCount} split
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Small runs pack into gaps · oversized runs split across consecutive sessions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* 5d / 7d segmented toggle */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5 text-[11px]">
            {(['5d', '7d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  'rounded-md px-2 py-1 font-medium transition-colors cursor-pointer tabular-nums',
                  range === r
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {r === '5d' ? '5-Day' : '7-Day'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset schedule"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
          >
            {adding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Add Task Drawer */}
      {adding && (
        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3 animate-aui-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-medium text-[var(--text)]">
              Quick pack presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_NEW_TASKS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => handleAddTask(p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>{p.title}</span>
                  <span className="text-[var(--text-muted)] tabular-nums font-mono text-[10px]">
                    {p.durationMin}m
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Custom task name..."
              className="flex-1 min-w-[140px] rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-soft)]"
            />
            <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px]">
              <Clock className="h-3 w-3 text-[var(--text-muted)]" />
              <input
                type="range"
                min={15}
                max={180}
                step={5}
                value={draftMinutes}
                onChange={(e) => setDraftMinutes(Number(e.target.value))}
                className="w-20 accent-[#1d93d2]"
              />
              <span className="w-9 text-right font-mono tabular-nums text-[var(--text)]">
                {draftMinutes}m
              </span>
            </div>
            <div className="flex items-center gap-1">
              {['#1d93d2', '#7c3aed', '#10b981', '#f59e0b', '#dd0674'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDraftColor(c)}
                  className={cn(
                    'h-5 w-5 rounded-full transition-transform cursor-pointer',
                    draftColor === c && 'ring-2 ring-offset-1 ring-[var(--text)] scale-105'
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleAddTask()}
              className="aui-btn-primary rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              Schedule
            </button>
          </div>
        </div>
      )}

      {/* Session Grid */}
      <div
        className={cn(
          'mt-3 grid gap-2',
          range === '5d' ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-7'
        )}
      >
        {slots.map((slot, slotIdx) => {
          const segments = segmentsBySlot[slotIdx];
          const usedMin = usedBySlot[slotIdx];
          const pct = Math.min(100, Math.round((usedMin / slot.capacityMin) * 100));
          const freeMin = Math.max(0, slot.capacityMin - usedMin);

          return (
            <div
              key={slot.id}
              className="flex flex-col rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2 shadow-[var(--shadow-card)] min-w-0"
            >
              {/* Day header */}
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[12px] font-semibold text-[var(--text)]">
                    {slot.day}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-subtle)] tabular-nums">
                    {slot.label}
                  </span>
                </div>
                <span
                  className={cn(
                    'text-[10px] font-mono tabular-nums font-medium',
                    pct >= 95
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  {pct}%
                </span>
              </div>

              {/* Capacity meter bar */}
              <div className="h-1.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${pct}%`,
                    backgroundColor:
                      pct >= 95 ? '#f59e0b' : pct >= 70 ? '#1d93d2' : '#10b981',
                  }}
                />
              </div>

              {/* Vertical proportional session track */}
              <div className="relative flex flex-col gap-1 flex-1 min-h-[168px] rounded-lg bg-[var(--preview)] p-1 border border-[var(--border-soft)]">
                {segments.map((seg) => {
                  const isHighlighted = activeTaskId === seg.task.id;
                  const isDimmed = activeTaskId !== null && !isHighlighted;
                  const isSplit = seg.totalParts > 1;
                  const hasNext = seg.partIndex < seg.totalParts - 1;
                  const hasPrev = seg.partIndex > 0;
                  const heightPx = Math.max(30, Math.round((seg.durationMin / slot.capacityMin) * 150));

                  return (
                    <button
                      key={`${seg.task.id}-${seg.partIndex}`}
                      type="button"
                      onMouseEnter={() => setHoveredTaskId(seg.task.id)}
                      onMouseLeave={() => setHoveredTaskId(null)}
                      onClick={() =>
                        setSelectedTaskId((cur) => (cur === seg.task.id ? null : seg.task.id))
                      }
                      style={{
                        minHeight: `${heightPx}px`,
                        borderColor: isHighlighted ? seg.task.color : 'transparent',
                        backgroundColor: isHighlighted
                          ? `${seg.task.color}24`
                          : `${seg.task.color}14`,
                      }}
                      className={cn(
                        'group relative w-full text-left rounded-md px-1.5 py-1 transition-all duration-150 cursor-pointer border',
                        isHighlighted && 'ring-1 shadow-xs scale-[1.01]',
                        isDimmed && 'opacity-35',
                        isSplit && (hasNext || hasPrev) && 'border-dashed'
                      )}
                    >
                      {/* Left semantic accent bar */}
                      <span
                        className="absolute left-0 top-1 bottom-1 w-[3px] rounded-full"
                        style={{ backgroundColor: seg.task.color }}
                      />
                      <div className="pl-1.5 flex flex-col justify-between h-full">
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-[11px] font-medium text-[var(--text)] leading-tight line-clamp-2">
                            {seg.task.title}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                            {seg.durationMin}m
                          </span>
                          {isSplit && (
                            <span
                              className="rounded px-1 py-0.2 text-[9px] font-mono font-semibold tabular-nums"
                              style={{
                                backgroundColor: `${seg.task.color}26`,
                                color: seg.task.color,
                              }}
                            >
                              {seg.partIndex + 1}/{seg.totalParts}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Free gap indicator */}
                {freeMin > 0 && (
                  <div className="mt-auto flex items-center justify-center rounded-md border border-dashed border-[var(--border)] py-1.5 text-[10px] font-mono tabular-nums text-[var(--text-subtle)]">
                    +{freeMin}m gap
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer / Selected Task Inspector */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px]">
        {activeTask ? (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2 min-w-0">
              <AgentPixelMark
                variant={activeTask.variant}
                color={activeTask.color}
                size={15}
              />
              <span className="font-semibold text-[var(--text)] truncate">
                {activeTask.title}
              </span>
              <span className="text-[var(--text-muted)]">· {activeTask.agent}</span>
              <span className="rounded bg-[var(--card)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text)]">
                {formatDuration(activeTask.durationMin * 60_000)}
              </span>
              {(() => {
                const parts = segmentsBySlot
                  .flat()
                  .filter((s) => s.task.id === activeTask.id);
                if (parts.length > 1) {
                  const spanDays = parts.map((p) => slots[p.slotIndex].day).join(' → ');
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-600 dark:text-violet-400">
                      Split across {spanDays}
                    </span>
                  );
                }
                if (parts.length === 1) {
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      Packed in {slots[parts[0].slotIndex].day}
                    </span>
                  );
                }
                return null;
              })()}
            </div>
            <button
              type="button"
              onClick={() => handleRemoveTask(activeTask.id)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
              <span>
                Hover or click any scheduled block to highlight split continuations across days.
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
              <span>
                {totalUsed}m / {totalCapacity}m allocated
              </span>
              {unscheduled.length > 0 && (
                <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-rose-600 dark:text-rose-400 font-sans font-medium">
                  <Sparkles className="inline h-2.5 w-2.5 mr-0.5" />
                  {unscheduled.length} overflow (switch to 7-Day)
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default function ScheduledRunsDemo() {
  return <ScheduledRuns />;
}
