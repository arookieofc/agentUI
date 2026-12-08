import React, { useState } from 'react';
import {
  Check,
  Plus,
  RotateCcw,
  Lock,
  Sparkles,
  User,
  CheckCircle2,
  Circle,
  Play,
  Shield,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type CaseTaskStatus = 'discretionary' | 'planned' | 'running' | 'completed';

export interface CaseTask {
  id: string;
  stageId: string;
  title: string;
  assigneeType: 'agent' | 'human';
  assigneeName: string;
  agentVariant?: AgentMarkVariant;
  agentColor?: string;
  status: CaseTaskStatus;
  discretionary?: boolean;
  requiredForSentry?: boolean;
  durationHint?: string;
}

export interface CaseMilestone {
  id: string;
  label: string;
  dependsOnStageId: string;
  requiredTaskIds: string[];
}

export interface CaseStage {
  id: string;
  title: string;
  subtitle: string;
  sentryLabel?: string;
  dependsOnTaskIds?: string[];
}

export interface CaseModelProps {
  caseId?: string;
  caseTitle?: string;
  stages: CaseStage[];
  tasks: CaseTask[];
  milestones: CaseMilestone[];
  onPlanTask?: (taskId: string) => void;
  onToggleComplete?: (taskId: string) => void;
  onReset?: () => void;
  className?: string;
}

const INITIAL_STAGES: CaseStage[] = [
  {
    id: 'stage-intake',
    title: 'Stage 1 · Evidence Intake',
    subtitle: 'Collect logs & verify scopes',
  },
  {
    id: 'stage-review',
    title: 'Stage 2 · Remediation & Sign-off',
    subtitle: 'Unlocks when required intake tasks pass',
    sentryLabel: 'Sentry: Intake verified',
    dependsOnTaskIds: ['t-1', 't-2'],
  },
];

const INITIAL_TASKS: CaseTask[] = [
  {
    id: 't-1',
    stageId: 'stage-intake',
    title: 'Pull IAM access logs (90d)',
    assigneeType: 'agent',
    assigneeName: 'AuditBot',
    agentVariant: 'shield',
    agentColor: '#1d93d2',
    status: 'completed',
    requiredForSentry: true,
    durationHint: '14s',
  },
  {
    id: 't-2',
    stageId: 'stage-intake',
    title: 'Verify key rotation compliance',
    assigneeType: 'agent',
    assigneeName: 'PolicyCheck',
    agentVariant: 'code',
    agentColor: '#8b5cf6',
    status: 'planned',
    requiredForSentry: true,
    durationHint: '22s',
  },
  {
    id: 't-3',
    stageId: 'stage-intake',
    title: 'Deep-scan legacy S3 bucket ACLs',
    assigneeType: 'agent',
    assigneeName: 'Scanner',
    agentVariant: 'orbit',
    agentColor: '#059669',
    status: 'discretionary',
    discretionary: true,
    durationHint: 'optional',
  },
  {
    id: 't-4',
    stageId: 'stage-review',
    title: 'Generate auditor evidence packet',
    assigneeType: 'agent',
    assigneeName: 'Scribe',
    agentVariant: 'spark',
    agentColor: '#1d93d2',
    status: 'planned',
    requiredForSentry: true,
    durationHint: '18s',
  },
  {
    id: 't-5',
    stageId: 'stage-review',
    title: 'Human security lead sign-off',
    assigneeType: 'human',
    assigneeName: 'Maya Chen',
    status: 'planned',
    requiredForSentry: true,
    durationHint: 'approval',
  },
  {
    id: 't-6',
    stageId: 'stage-review',
    title: 'Request legal counsel exception memo',
    assigneeType: 'human',
    assigneeName: 'Legal Ops',
    status: 'discretionary',
    discretionary: true,
    durationHint: 'optional',
  },
];

const INITIAL_MILESTONES: CaseMilestone[] = [
  {
    id: 'm-1',
    label: 'Evidence Verified',
    dependsOnStageId: 'stage-intake',
    requiredTaskIds: ['t-1', 't-2'],
  },
  {
    id: 'm-2',
    label: 'SOC-2 Ready',
    dependsOnStageId: 'stage-review',
    requiredTaskIds: ['t-1', 't-2', 't-4', 't-5'],
  },
];

const SentryDiamond: React.FC<{ satisfied: boolean; label?: string }> = ({
  satisfied,
  label,
}) => (
  <div className="inline-flex items-center gap-1.5" title={label}>
    <svg width="18" height="18" viewBox="0 0 18 18" className="shrink-0" aria-hidden="true">
      <polygon
        points="9,1.5 16.5,9 9,16.5 1.5,9"
        className={cn(
          'transition-colors duration-300',
          satisfied
            ? 'fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400'
            : 'fill-[var(--card)] stroke-amber-500'
        )}
        strokeWidth="1.5"
      />
      {satisfied && (
        <polygon points="9,5.2 12.8,9 9,12.8 5.2,9" className="fill-emerald-500" />
      )}
    </svg>
    {label && (
      <span
        className={cn(
          'text-[10.5px] font-medium',
          satisfied
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-amber-600 dark:text-amber-400'
        )}
      >
        {label}
      </span>
    )}
  </div>
);

export const CaseModel: React.FC<CaseModelProps> = ({
  caseId = 'CASE-4092',
  caseTitle = 'Q4 SOC-2 Evidence & Access Audit',
  stages,
  tasks,
  milestones,
  onPlanTask,
  onToggleComplete,
  onReset,
  className,
}) => {
  const completedSet = new Set(tasks.filter((t) => t.status === 'completed').map((t) => t.id));

  const isStageUnlocked = (stage: CaseStage) => {
    if (!stage.dependsOnTaskIds || stage.dependsOnTaskIds.length === 0) return true;
    return stage.dependsOnTaskIds.every((id) => completedSet.has(id));
  };

  const isMilestoneReached = (milestone: CaseMilestone) =>
    milestone.requiredTaskIds.every((id) => completedSet.has(id));

  const totalActive = tasks.filter((t) => t.status !== 'discretionary').length;
  const totalDone = completedSet.size;
  const caseComplete = milestones.every(isMilestoneReached);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* CMMN Case Plan Folder-tab Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-muted)]">
                {caseId}
              </span>
              <h3 className="truncate text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
                {caseTitle}
              </h3>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              CMMN Case Plan · Click tasks to complete or{' '}
              <span className="font-medium text-[var(--text)]">Plan</span> dashed discretionary items
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums',
              caseComplete
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)]'
            )}
          >
            {caseComplete ? (
              <>
                <Sparkles className="h-3 w-3" />
                Closed
              </>
            ) : (
              <>
                {totalDone}/{totalActive} tasks
              </>
            )}
          </span>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              title="Reset case"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Case Plan Body */}
      <div className="p-4 space-y-3">
        {/* Milestones Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Milestones
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {milestones.map((ms, idx) => {
              const reached = isMilestoneReached(ms);
              return (
                <React.Fragment key={ms.id}>
                  <div
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-all duration-300',
                      reached
                        ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                        : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)]'
                    )}
                  >
                    <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                      <polygon
                        points="6,0.8 11.2,6 6,11.2 0.8,6"
                        className={
                          reached
                            ? 'fill-emerald-500 stroke-emerald-600'
                            : 'fill-transparent stroke-current'
                        }
                        strokeWidth="1.3"
                      />
                    </svg>
                    <span>{ms.label}</span>
                    {reached && <Check className="h-3 w-3" />}
                  </div>
                  {idx < milestones.length - 1 && (
                    <svg width="18" height="10" viewBox="0 0 18 10" className="text-[var(--text-subtle)]">
                      <line
                        x1="1"
                        y1="5"
                        x2="13"
                        y2="5"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeDasharray="2 2"
                      />
                      <polyline
                        points="11,2.5 15,5 11,7.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                      />
                    </svg>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Stages + Sentry connector */}
        <div className="space-y-2">
          {stages.map((stage, stageIdx) => {
            const unlocked = isStageUnlocked(stage);
            const stageTasks = tasks.filter((t) => t.stageId === stage.id);

            return (
              <React.Fragment key={stage.id}>
                {/* Sentry Entry Criterion between stages */}
                {stageIdx > 0 && (
                  <div className="flex items-center justify-center py-0.5">
                    <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 shadow-[var(--shadow-card)]">
                      <SentryDiamond
                        satisfied={unlocked}
                        label={
                          unlocked
                            ? `${stage.sentryLabel ?? 'Sentry'} · Unlocked`
                            : `${stage.sentryLabel ?? 'Sentry'} · Waiting on intake`
                        }
                      />
                    </div>
                  </div>
                )}

                {/* CMMN Stage Box */}
                <div
                  className={cn(
                    'relative rounded-[var(--radius-card)] border p-3.5 transition-all duration-300',
                    unlocked
                      ? 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
                      : 'border-[var(--border)] bg-[var(--preview)]/70 opacity-75'
                  )}
                >
                  {/* Stage Header */}
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                      <div className="min-w-0">
                        <h4 className="text-[12.5px] font-semibold text-[var(--text)]">
                          {stage.title}
                        </h4>
                        <p className="text-[11px] text-[var(--text-muted)]">{stage.subtitle}</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                      {stageTasks.filter((t) => t.status === 'completed').length}/
                      {stageTasks.filter((t) => t.status !== 'discretionary').length} done
                    </span>
                  </div>

                  {/* Stage Tasks Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {stageTasks.map((task) => {
                      const isDiscretionary = task.status === 'discretionary';
                      const isDone = task.status === 'completed';

                      return (
                        <div
                          key={task.id}
                          className={cn(
                            'group relative flex items-start justify-between gap-2 rounded-[var(--radius-preview)] p-2.5 transition-all',
                            isDiscretionary
                              ? 'border border-dashed border-[var(--text-subtle)]/60 bg-[var(--preview)]/60 hover:border-[var(--accent)]/60'
                              : isDone
                                ? 'border border-emerald-500/30 bg-emerald-500/[0.05]'
                                : 'border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)]/40'
                          )}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            {isDiscretionary ? (
                              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--text-subtle)] text-[var(--text-subtle)]">
                                <Plus className="h-2.5 w-2.5" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!unlocked}
                                onClick={() => onToggleComplete?.(task.id)}
                                title={
                                  !unlocked
                                    ? 'Locked until sentry condition is met'
                                    : isDone
                                      ? 'Mark incomplete'
                                      : 'Complete task'
                                }
                                className={cn(
                                  'mt-0.5 shrink-0 transition-colors',
                                  unlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                                )}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Circle className="h-4 w-4 text-[var(--text-subtle)] hover:text-[var(--accent)]" />
                                )}
                              </button>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={cn(
                                    'text-[12px] font-medium leading-snug',
                                    isDone
                                      ? 'text-[var(--text-muted)] line-through decoration-emerald-500/50'
                                      : isDiscretionary
                                        ? 'text-[var(--text-muted)]'
                                        : 'text-[var(--text)]'
                                  )}
                                >
                                  {task.title}
                                </span>
                              </div>

                              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-muted)]">
                                  {task.assigneeType === 'agent' ? (
                                    <AgentPixelMark
                                      variant={task.agentVariant ?? 'bot'}
                                      color={task.agentColor ?? '#1d93d2'}
                                      size={11}
                                    />
                                  ) : (
                                    <User className="h-2.5 w-2.5 text-[var(--text-muted)]" />
                                  )}
                                  {task.assigneeName}
                                </span>

                                {task.requiredForSentry && !isDone && (
                                  <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[9.5px] font-medium text-amber-700 dark:text-amber-400">
                                    Required
                                  </span>
                                )}
                                {isDiscretionary && (
                                  <span className="text-[10px] italic text-[var(--text-subtle)]">
                                    Discretionary
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right inline action */}
                          <div className="shrink-0">
                            {isDiscretionary ? (
                              <button
                                type="button"
                                disabled={!unlocked}
                                onClick={() => onPlanTask?.(task.id)}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                                  unlocked
                                    ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white cursor-pointer'
                                    : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
                                )}
                              >
                                <Plus className="h-3 w-3" />
                                Plan
                              </button>
                            ) : !isDone && unlocked ? (
                              <button
                                type="button"
                                onClick={() => onToggleComplete?.(task.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--accent)]/40 hover:text-[var(--text)] transition-colors cursor-pointer"
                              >
                                <Play className="h-2.5 w-2.5" />
                                Run
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Legend footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 rounded-sm border border-[var(--border)] bg-[var(--card)]" />
              Planned task
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 rounded-sm border border-dashed border-[var(--text-subtle)]" />
              Discretionary
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                <polygon
                  points="6,1 11,6 6,11 1,6"
                  className="fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400"
                  strokeWidth="1.3"
                />
              </svg>
              Sentry criterion
            </span>
          </div>
          <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">CMMN 1.1</span>
        </div>
      </div>
    </div>
  );
};

export default function CaseModelDemo() {
  const [tasks, setTasks] = useState<CaseTask[]>(INITIAL_TASKS);

  const handlePlanTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: 'planned' } : t))
    );
  };

  const handleToggleComplete = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, status: t.status === 'completed' ? 'planned' : 'completed' }
          : t
      )
    );
  };

  const handleReset = () => {
    setTasks(INITIAL_TASKS);
  };

  return (
    <div className="w-full max-w-[700px] mx-auto">
      <CaseModel
        stages={INITIAL_STAGES}
        tasks={tasks}
        milestones={INITIAL_MILESTONES}
        onPlanTask={handlePlanTask}
        onToggleComplete={handleToggleComplete}
        onReset={handleReset}
      />
    </div>
  );
}
