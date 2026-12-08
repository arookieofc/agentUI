import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export type TrailStepStatus = 'done' | 'active' | 'waiting-approval' | 'pending' | 'denied';

export interface TrailSubStep {
  id: string;
  label: string;
  status: 'done' | 'active' | 'pending';
  durationMs?: number;
}

export interface TrailStep {
  id: string;
  title: string;
  summary: string;
  status: TrailStepStatus;
  durationMs?: number;
  subSteps?: TrailSubStep[];
  approvalAction?: {
    command: string;
    scope: string;
  };
}

export interface AgentTrailProps {
  initialSteps?: TrailStep[];
  className?: string;
}

const DEFAULT_TRAIL: TrailStep[] = [
  {
    id: 't1',
    title: 'Read incident context & recent deploys',
    summary: 'Correlated spike in 502 responses to deploy #892 on us-east-1',
    status: 'done',
    durationMs: 1420,
  },
  {
    id: 't2',
    title: 'Isolate connection pool regression',
    summary: 'Found idleTimeoutMs reduced from 30s to 2s in db/pool.ts',
    status: 'done',
    durationMs: 2850,
  },
  {
    id: 't3',
    title: 'Verify fix across staging checks',
    summary: 'Branching into parallel test and typecheck assertions',
    status: 'active',
    durationMs: 3100,
    subSteps: [
      { id: 'st1', label: 'Patch db/pool.ts & add regression unit test', status: 'done', durationMs: 920 },
      { id: 'st2', label: 'Run vitest pool stress suite (64 concurrent)', status: 'active', durationMs: 1480 },
      { id: 'st3', label: 'Verify zero open handles on shutdown', status: 'pending' },
    ],
  },
  {
    id: 't4',
    title: 'Push hotfix & trigger canary rollout',
    summary: 'Requires approval before deploying to production canary (5%)',
    status: 'waiting-approval',
    approvalAction: {
      command: 'git push origin hotfix/pool-timeout && deploy --canary 5%',
      scope: 'prod-us-east-1',
    },
  },
];

export const AgentTrail: React.FC<AgentTrailProps> = ({
  initialSteps = DEFAULT_TRAIL,
  className,
}) => {
  const [steps, setSteps] = useState<TrailStep[]>(initialSteps);
  const [expandedId, setExpandedId] = useState<string | null>('t2');
  const [liveTickMs, setLiveTickMs] = useState<number>(0);

  const hasActive = steps.some((s) => s.status === 'active');

  useAnimationFrame((dtMs) => {
    setLiveTickMs((t) => t + dtMs);
  }, hasActive);

  const handleApprove = (stepId: string) => {
    setSteps((prev) =>
      prev.map((step) => {
        if (step.status === 'active') {
          return {
            ...step,
            status: 'done',
            durationMs: (step.durationMs ?? 2000) + Math.round(liveTickMs),
            subSteps: step.subSteps?.map((sub) => ({
              ...sub,
              status: 'done',
              durationMs: sub.durationMs ?? 640,
            })),
          };
        }
        if (step.id === stepId) {
          return {
            ...step,
            status: 'done',
            durationMs: 1180,
            summary: 'Approved by you — canary 5% deployed cleanly with 0 errors.',
          };
        }
        return step;
      })
    );
  };

  const handleDeny = (stepId: string) => {
    setSteps((prev) =>
      prev.map((step) =>
        step.id === stepId
          ? {
              ...step,
              status: 'denied',
              summary: 'Rollout cancelled by you — patch remains staged locally.',
            }
          : step
      )
    );
  };

  const handleReset = () => {
    setSteps(initialSteps);
    setLiveTickMs(0);
  };

  const completedCount = steps.filter((s) => s.status === 'done').length;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="bot" color="#1d93d2" size={14} active={hasActive} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Execution Trail
              </span>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {completedCount}/{steps.length} done
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Quiet step log with live nested sub-steps and approval ring
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Vertical Trail */}
      <div className="relative pl-1">
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          const isWaiting = step.status === 'waiting-approval';
          const isActive = step.status === 'active';
          const isDone = step.status === 'done';
          const isDenied = step.status === 'denied';
          const isExpanded = expandedId === step.id;

          return (
            <div key={step.id} className={cn('relative flex gap-3', !isLast && 'pb-3.5')}>
              {/* Vertical Rail */}
              {!isLast && (
                <div
                  className={cn(
                    'absolute left-[11px] top-6 bottom-0 w-px',
                    isDone ? 'bg-emerald-500/35' : 'bg-[var(--border)]'
                  )}
                />
              )}

              {/* Step Status Node */}
              <div className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
                {isDone && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                {isActive && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                  </span>
                )}
                {isWaiting && (
                  <span className="relative flex h-6 w-6 items-center justify-center">
                    <svg className="absolute inset-0 h-6 w-6" viewBox="0 0 24 24">
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="1.5"
                        strokeDasharray="3.5 3"
                        className="animate-aui-dash"
                      />
                    </svg>
                    <ShieldAlert className="h-3 w-3 text-amber-500" />
                  </span>
                )}
                {isDenied && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/12 text-rose-500">
                    <X className="h-3 w-3" />
                  </span>
                )}
              </div>

              {/* Step Content */}
              <div className="min-w-0 flex-1">
                {isWaiting ? (
                  /* Waiting Approval Card with Subtle Animated Dashed Amber Border */
                  <div className="relative rounded-[var(--radius-card)] bg-amber-500/[0.04] p-3">
                    <svg
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      preserveAspectRatio="none"
                    >
                      <rect
                        x="1"
                        y="1"
                        width="calc(100% - 2px)"
                        height="calc(100% - 2px)"
                        rx="13"
                        ry="13"
                        fill="none"
                        stroke="#f59e0b"
                        strokeOpacity="0.65"
                        strokeWidth="1.4"
                        strokeDasharray="6 4"
                        className="animate-aui-dash"
                      />
                    </svg>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12.5px] font-semibold text-[var(--text)]">
                            {step.title}
                          </span>
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            Waiting approval
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {step.summary}
                        </p>
                      </div>
                    </div>

                    {step.approvalAction && (
                      <div className="mt-2 rounded-lg border border-amber-500/20 bg-[var(--card)] px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                        <span className="mr-1.5 text-amber-600 dark:text-amber-400">$</span>
                        {step.approvalAction.command}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(step.id)}
                        className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[11.5px] font-medium"
                      >
                        <Check className="h-3 w-3" />
                        Approve & continue
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeny(step.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                      >
                        Deny
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : step.id)}
                      className="group flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-[var(--hover-bg)]"
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        {!isActive && (
                          <span className="text-[var(--text-subtle)]">
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                          </span>
                        )}
                        <span
                          className={cn(
                            'truncate text-[12.5px] font-medium',
                            isActive
                              ? 'text-[var(--text)]'
                              : isDenied
                              ? 'text-rose-600 line-through dark:text-rose-400'
                              : 'text-[var(--text)]'
                          )}
                        >
                          {step.title}
                        </span>
                      </div>

                      {/* Elapsed time chip */}
                      {step.durationMs !== undefined && (
                        <span
                          className={cn(
                            'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums',
                            isActive
                              ? 'border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)]'
                          )}
                        >
                          <Clock className="h-2.5 w-2.5" />
                          {formatDuration(step.durationMs + (isActive ? liveTickMs : 0))}
                        </span>
                      )}
                    </button>

                    {(isExpanded || isActive || isDenied) && (
                      <p className="mt-0.5 pl-6 text-[11.5px] text-[var(--text-muted)]">
                        {step.summary}
                      </p>
                    )}

                    {/* Branching Live Nested Sub-steps */}
                    {step.subSteps && step.subSteps.length > 0 && (
                      <div className="mt-2 ml-2.5 space-y-1.5 border-l border-[var(--border)] pl-3.5">
                        {step.subSteps.map((sub) => (
                          <div
                            key={sub.id}
                            className="relative flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5"
                          >
                            {/* Curved branch elbow */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -left-[15px] top-1/2 h-3 w-3.5 -translate-y-full rounded-bl-lg border-b border-l border-[var(--border)]"
                            />
                            <div className="flex min-w-0 items-center gap-2">
                              {sub.status === 'done' ? (
                                <Check className="h-3 w-3 shrink-0 text-emerald-500" />
                              ) : sub.status === 'active' ? (
                                <span className="relative flex h-2 w-2 shrink-0">
                                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                                </span>
                              ) : (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--border)]" />
                              )}
                              <span
                                className={cn(
                                  'truncate text-[11.5px]',
                                  sub.status === 'pending'
                                    ? 'text-[var(--text-subtle)]'
                                    : 'text-[var(--text)]'
                                )}
                              >
                                {sub.label}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                              {sub.status === 'active'
                                ? formatDuration((sub.durationMs ?? 800) + liveTickMs)
                                : sub.durationMs
                                ? formatDuration(sub.durationMs)
                                : 'queued'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function AgentTrailDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <AgentTrail />
    </div>
  );
}
