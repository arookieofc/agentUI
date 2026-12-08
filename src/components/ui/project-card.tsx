import React, { useState } from 'react';
import { Check, ChevronDown, Pin } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ProjectStatus = 'on-track' | 'at-risk' | 'paused' | 'complete';

export interface ProjectPerson {
  id: string;
  name: string;
  initials: string;
  color: string;
}

export interface ProjectSubtask {
  id: string;
  title: string;
  assigneeId: string;
  state: 'done' | 'active' | 'todo';
}

export interface ProjectCardProps {
  title?: string;
  subtitle?: string;
  dueLabel?: string;
  status?: ProjectStatus;
  people?: ProjectPerson[];
  subtasks?: ProjectSubtask[];
  defaultPinned?: boolean;
  className?: string;
}

const STATUS_META: Record<
  ProjectStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  'on-track': {
    label: 'On track',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
  },
  'at-risk': {
    label: 'At risk',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
  },
  paused: {
    label: 'Paused',
    dotClass: 'bg-neutral-400',
    badgeClass: 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]',
  },
  complete: {
    label: 'Complete',
    dotClass: 'bg-[var(--accent)]',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25',
  },
};

const DEFAULT_PEOPLE: ProjectPerson[] = [
  { id: 'claire', name: 'Claire Wu', initials: 'CW', color: '#1d93d2' },
  { id: 'marcus', name: 'Marcus Reed', initials: 'MR', color: '#7c3aed' },
  { id: 'hana', name: 'Hana Sato', initials: 'HS', color: '#059669' },
];

const DEFAULT_SUBTASKS: ProjectSubtask[] = [
  { id: 't1', title: 'Streaming token parser & schema check', assigneeId: 'claire', state: 'done' },
  { id: 't2', title: 'Sandbox retry & timeout guardrails', assigneeId: 'marcus', state: 'done' },
  { id: 't3', title: 'Tool latency waterfall telemetry', assigneeId: 'hana', state: 'done' },
  { id: 't4', title: 'Approval gate keyboard shortcuts', assigneeId: 'claire', state: 'active' },
  { id: 't5', title: 'Multi-region failover dry run', assigneeId: 'marcus', state: 'todo' },
  { id: 't6', title: 'Customer rollout docs & changelog', assigneeId: 'hana', state: 'todo' },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  title = 'Agent Runtime v2.4',
  subtitle = 'Streaming compaction, approval gates & failover',
  dueLabel = 'Due Thu',
  status: initialStatus = 'on-track',
  people = DEFAULT_PEOPLE,
  subtasks: initialSubtasks = DEFAULT_SUBTASKS,
  defaultPinned = false,
  className,
}) => {
  const [hoveredCard, setHoveredCard] = useState(false);
  const [pinned, setPinned] = useState(defaultPinned);
  const [status, setStatus] = useState<ProjectStatus>(initialStatus);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [subtasks, setSubtasks] = useState<ProjectSubtask[]>(initialSubtasks);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [hoveredPersonId, setHoveredPersonId] = useState<string | null>(null);

  const isExpanded = hoveredCard || pinned || statusMenuOpen;
  const doneCount = subtasks.filter((t) => t.state === 'done').length;

  const activeHoveredTask = subtasks.find((t) => t.id === hoveredTaskId);
  const highlightedPersonId = hoveredPersonId ?? activeHoveredTask?.assigneeId ?? selectedPersonId;

  const toggleTask = (id: string) => {
    setSubtasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        return { ...task, state: task.state === 'done' ? 'todo' : 'done' };
      })
    );
  };

  const visibleSubtasks = selectedPersonId
    ? subtasks.filter((t) => t.assigneeId === selectedPersonId)
    : subtasks;

  const count = subtasks.length;
  const gapDeg = 9;
  const stepDeg = 360 / Math.max(count, 1);

  return (
    <div
      onMouseEnter={() => setHoveredCard(true)}
      onMouseLeave={() => {
        setHoveredCard(false);
        setHoveredTaskId(null);
        setHoveredPersonId(null);
      }}
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] transition-all duration-200',
        isExpanded && 'border-[var(--text)]/15 shadow-[var(--lift-shadow)]',
        className
      )}
    >
      {/* Two-line project summary */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        {/* Segmented SVG progress ring */}
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
          <svg viewBox="0 0 44 44" className="h-11 w-11 overflow-visible">
            {subtasks.map((task, index) => {
              const startAngle = index * stepDeg + gapDeg / 2;
              const endAngle = (index + 1) * stepDeg - gapDeg / 2;
              const isTaskHighlighted =
                hoveredTaskId === task.id ||
                (hoveredPersonId !== null && task.assigneeId === hoveredPersonId) ||
                (selectedPersonId !== null && hoveredTaskId === null && hoveredPersonId === null && task.assigneeId === selectedPersonId);
              const isDimmed =
                (hoveredTaskId !== null && hoveredTaskId !== task.id) ||
                (hoveredPersonId !== null && task.assigneeId !== hoveredPersonId);

              const stroke =
                task.state === 'done'
                  ? '#10b981'
                  : task.state === 'active'
                    ? '#1d93d2'
                    : 'var(--border)';

              return (
                <path
                  key={task.id}
                  d={describeArc(22, 22, 17, startAngle, endAngle)}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isTaskHighlighted ? 4.4 : 3.2}
                  strokeLinecap="round"
                  opacity={isDimmed ? 0.3 : 1}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredTaskId(task.id)}
                  onMouseLeave={() => setHoveredTaskId(null)}
                  onClick={() => toggleTask(task.id)}
                />
              );
            })}
          </svg>
          <span className="pointer-events-none absolute text-[10px] font-semibold tabular-nums text-[var(--text)]">
            {doneCount}/{count}
          </span>
        </div>

        {/* Two lines of copy */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--text)]">
              {title}
            </span>
            <span className="shrink-0 text-[11px] text-[var(--text-subtle)]">{dueLabel}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>

        {/* Right controls: Status badge + pin */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setStatusMenuOpen((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                STATUS_META[status].badgeClass
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_META[status].dotClass)} />
              <span>{STATUS_META[status].label}</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>

            {statusMenuOpen && (
              <div className="absolute right-0 top-full z-20 mt-1.5 w-36 rounded-[10px] border border-[var(--border)] bg-[var(--card)] p-1 shadow-[var(--shadow-pop)] animate-aui-fade-up">
                {(Object.keys(STATUS_META) as ProjectStatus[]).map((key) => {
                  const meta = STATUS_META[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setStatus(key);
                        setStatusMenuOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-[7px] px-2 py-1.5 text-xs transition-colors cursor-pointer',
                        status === key
                          ? 'bg-[var(--muted-bg)] font-medium text-[var(--text)]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
                        {meta.label}
                      </span>
                      {status === key && <Check className="h-3 w-3 text-[var(--text)]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={pinned ? 'Unpin details' : 'Pin details open'}
            aria-pressed={pinned}
            onClick={() => setPinned((p) => !p)}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-[7px] transition-colors cursor-pointer',
              pinned
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            <Pin className={cn('h-3.5 w-3.5', pinned && 'fill-current')} />
          </button>
        </div>
      </div>

      {/* Quietly unfolding details drawer */}
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-[var(--panel-stroke)] bg-[var(--preview)]/70 px-4 py-3">
            {/* People filter bar */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-[var(--text-subtle)]">People</span>
                <div className="flex items-center gap-1">
                  {people.map((person) => {
                    const isSelected = selectedPersonId === person.id;
                    const isLinked = highlightedPersonId === person.id;
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onMouseEnter={() => setHoveredPersonId(person.id)}
                        onMouseLeave={() => setHoveredPersonId(null)}
                        onClick={() =>
                          setSelectedPersonId((curr) => (curr === person.id ? null : person.id))
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 text-[11px] transition-all cursor-pointer',
                          isSelected
                            ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                            : isLinked
                              ? 'border-[var(--text)]/25 bg-[var(--card)] text-[var(--text)] shadow-xs'
                              : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
                        )}
                      >
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                          style={{ backgroundColor: person.color }}
                        >
                          {person.initials}
                        </span>
                        <span>{person.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedPersonId && (
                <button
                  type="button"
                  onClick={() => setSelectedPersonId(null)}
                  className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Show all
                </button>
              )}
            </div>

            {/* Linked subtasks */}
            <div className="space-y-1">
              {visibleSubtasks.map((task) => {
                const owner = people.find((p) => p.id === task.assigneeId);
                const isHighlighted =
                  hoveredTaskId === task.id ||
                  (hoveredPersonId !== null && task.assigneeId === hoveredPersonId);
                const isMuted =
                  (hoveredTaskId !== null && hoveredTaskId !== task.id) ||
                  (hoveredPersonId !== null && task.assigneeId !== hoveredPersonId);

                return (
                  <button
                    key={task.id}
                    type="button"
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                    onClick={() => toggleTask(task.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[8px] px-2 py-1.5 text-left text-xs transition-all cursor-pointer',
                      isHighlighted
                        ? 'bg-[var(--card)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border)]'
                        : 'hover:bg-[var(--hover-bg)]',
                      isMuted && 'opacity-45'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                          task.state === 'done'
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : task.state === 'active'
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border)] bg-[var(--card)]'
                        )}
                      >
                        {task.state === 'done' && <Check className="h-2.5 w-2.5" />}
                        {task.state === 'active' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                        )}
                      </span>
                      <span
                        className={cn(
                          'truncate',
                          task.state === 'done'
                            ? 'text-[var(--text-muted)] line-through decoration-[var(--text-subtle)]'
                            : 'text-[var(--text)]'
                        )}
                      >
                        {task.title}
                      </span>
                    </span>

                    {owner && (
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                        style={{ backgroundColor: owner.color }}
                        title={owner.name}
                      >
                        {owner.initials}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ProjectCardDemo() {
  return (
    <div className="w-full space-y-2">
      <ProjectCard defaultPinned />
      <div className="px-1 text-[11px] text-[var(--text-subtle)]">
        Hover any subtask, person chip, or ring segment to see linked highlights — click subtasks to toggle or unpin to test hover unfold.
      </div>
    </div>
  );
}
