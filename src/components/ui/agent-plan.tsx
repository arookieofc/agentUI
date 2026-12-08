import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type PlanStepStatus = 'pending' | 'running' | 'done' | 'failed';

export interface PlanStep {
  id: string;
  title: string;
  tool: string;
  status: PlanStepStatus;
  elapsedMs: number;
  error?: string;
  simulateFailOnce?: boolean;
}

export interface AgentPlanProps {
  title?: string;
  initialSteps?: PlanStep[];
  className?: string;
}

const DEFAULT_STEPS: PlanStep[] = [
  {
    id: 'ps-1',
    title: 'Inspect webhook handler and extract retry state machine',
    tool: 'github.read',
    status: 'pending',
    elapsedMs: 0,
  },
  {
    id: 'ps-2',
    title: 'Add Redis SETNX idempotency guard & update ENG-419 spec',
    tool: 'linear.sync',
    status: 'pending',
    elapsedMs: 0,
  },
  {
    id: 'ps-3',
    title: 'Run integration test suite against ephemeral Postgres',
    tool: 'postgres.test',
    status: 'pending',
    elapsedMs: 0,
    simulateFailOnce: true,
  },
  {
    id: 'ps-4',
    title: 'Open draft PR with benchmark diff and migration notes',
    tool: 'github.pr',
    status: 'pending',
    elapsedMs: 0,
  },
];

export const AgentPlan: React.FC<AgentPlanProps> = ({
  title = 'Execution Plan · PR #1492',
  initialSteps = DEFAULT_STEPS,
  className,
}) => {
  const [steps, setSteps] = useState<PlanStep[]>(initialSteps);
  const [mode, setMode] = useState<'draft' | 'running' | 'failed' | 'done'>('draft');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [newStepText, setNewStepText] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const hasFailedOnceRef = useRef<Record<string, boolean>>({});
  const stepTimerRef = useRef<number | null>(null);

  // Live timer for running step
  useEffect(() => {
    if (mode !== 'running' || activeIndex < 0) return;
    const tick = window.setInterval(() => {
      setSteps((prev) =>
        prev.map((s, idx) =>
          idx === activeIndex && s.status === 'running'
            ? { ...s, elapsedMs: s.elapsedMs + 100 }
            : s
        )
      );
    }, 100);
    return () => window.clearInterval(tick);
  }, [mode, activeIndex]);

  // Sequential step execution driver
  useEffect(() => {
    if (mode !== 'running' || activeIndex < 0) return;
    const current = steps[activeIndex];
    if (!current) {
      setMode('done');
      setActiveIndex(-1);
      return;
    }

    const duration = 1150 + (activeIndex % 2) * 350;
    stepTimerRef.current = window.setTimeout(() => {
      const shouldFail =
        Boolean(current.simulateFailOnce) && !hasFailedOnceRef.current[current.id];

      if (shouldFail) {
        hasFailedOnceRef.current[current.id] = true;
        setSteps((prev) =>
          prev.map((s, idx) =>
            idx === activeIndex
              ? {
                  ...s,
                  status: 'failed',
                  error: 'Transient Docker socket timeout on test container startup (exit 137)',
                }
              : s
          )
        );
        setMode('failed');
        return;
      }

      setSteps((prev) =>
        prev.map((s, idx) => {
          if (idx === activeIndex) return { ...s, status: 'done', error: undefined };
          if (idx === activeIndex + 1) return { ...s, status: 'running', error: undefined };
          return s;
        })
      );

      if (activeIndex + 1 >= steps.length) {
        setMode('done');
        setActiveIndex(-1);
      } else {
        setActiveIndex(activeIndex + 1);
      }
    }, duration);

    return () => {
      if (stepTimerRef.current !== null) {
        window.clearTimeout(stepTimerRef.current);
        stepTimerRef.current = null;
      }
    };
  }, [mode, activeIndex, steps.length]);

  const startEdit = (step: PlanStep) => {
    if (mode !== 'draft') return;
    setEditingId(step.id);
    setEditDraft(step.title);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = editDraft.trim();
    if (trimmed) {
      setSteps((prev) =>
        prev.map((s) => (s.id === editingId ? { ...s, title: trimmed } : s))
      );
    }
    setEditingId(null);
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    if (mode !== 'draft') return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const removeStep = (id: string) => {
    if (mode !== 'draft' || steps.length <= 1) return;
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const addStep = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStepText.trim();
    if (!trimmed || mode !== 'draft') return;
    setSteps((prev) => [
      ...prev,
      {
        id: `ps-${Date.now()}`,
        title: trimmed,
        tool: 'terminal.run',
        status: 'pending',
        elapsedMs: 0,
      },
    ]);
    setNewStepText('');
  };

  const runPlan = () => {
    if (steps.length === 0) return;
    setEditingId(null);
    setSteps((prev) =>
      prev.map((s, idx) => ({
        ...s,
        status: idx === 0 ? 'running' : 'pending',
        elapsedMs: 0,
        error: undefined,
      }))
    );
    setActiveIndex(0);
    setMode('running');
  };

  const retryFromFailed = () => {
    const failedIdx = steps.findIndex((s) => s.status === 'failed');
    if (failedIdx < 0) return;
    setSteps((prev) =>
      prev.map((s, idx) =>
        idx === failedIdx
          ? { ...s, status: 'running', elapsedMs: 0, error: undefined }
          : s
      )
    );
    setActiveIndex(failedIdx);
    setMode('running');
  };

  const resetToDraft = () => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    hasFailedOnceRef.current = {};
    setSteps(initialSteps);
    setActiveIndex(-1);
    setMode('draft');
    setEditingId(null);
  };

  const completedCount = steps.filter((s) => s.status === 'done').length;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark
              variant="orbit"
              color={
                mode === 'failed'
                  ? '#e11d48'
                  : mode === 'done'
                  ? '#059669'
                  : '#1d93d2'
              }
              size={14}
              active={mode === 'running'}
            />
          </div>
          <div>
            <div className="text-[13px] font-semibold text-[var(--text)] leading-tight">
              {title}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {mode === 'draft' && `${steps.length} editable steps · review before running`}
              {mode === 'running' && `Running step ${activeIndex + 1} of ${steps.length}...`}
              {mode === 'failed' && `Paused at failed step · ${completedCount}/${steps.length} completed`}
              {mode === 'done' && `All ${steps.length} steps completed cleanly`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {mode === 'draft' && (
            <button
              type="button"
              onClick={runPlan}
              className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-medium cursor-pointer"
            >
              <Play className="h-3 w-3" />
              Run plan
            </button>
          )}
          {mode === 'failed' && (
            <button
              type="button"
              onClick={retryFromFailed}
              className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Retry from failed step
            </button>
          )}
          {mode !== 'draft' && (
            <button
              type="button"
              onClick={resetToDraft}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Step List */}
      <div className="divide-y divide-[var(--border)]">
        {steps.map((step, idx) => {
          const isEditing = editingId === step.id;
          return (
            <div
              key={step.id}
              className={cn(
                'px-4 py-2.5 transition-colors',
                step.status === 'running' && 'bg-[var(--accent-soft)]/70',
                step.status === 'failed' && 'bg-rose-500/8'
              )}
            >
              <div className="flex items-center gap-2.5">
                {/* Step index / Status icon */}
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--preview)] font-mono text-[10.5px] font-semibold text-[var(--text-muted)] tabular-nums">
                  {step.status === 'pending' && idx + 1}
                  {step.status === 'running' && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                  )}
                  {step.status === 'done' && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {step.status === 'failed' && (
                    <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  )}
                </div>

                {/* Title or Inline Rename Input */}
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        className="w-full rounded-md border border-[var(--accent)] bg-[var(--card)] px-2 py-1 text-[12.5px] text-[var(--text)] outline-none"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          commitEdit();
                        }}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--accent)] text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(step)}
                        disabled={mode !== 'draft'}
                        className={cn(
                          'text-left text-[12.5px] font-medium text-[var(--text)] leading-snug truncate',
                          mode === 'draft' && 'hover:text-[var(--accent)] cursor-text'
                        )}
                        title={mode === 'draft' ? 'Click to rename step' : undefined}
                      >
                        {step.title}
                      </button>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        <BrandLogo name={step.tool} size={14} />
                        {step.tool}
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Controls (Draft) or Live Timer (Executing) */}
                {mode === 'draft' ? (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => startEdit(step)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
                      title="Rename step"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === steps.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={steps.length <= 1}
                      onClick={() => removeStep(step.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-subtle)] hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                      title="Remove step"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    <Clock className="h-3 w-3 text-[var(--text-subtle)]" />
                    {step.elapsedMs > 0 ? formatDuration(step.elapsedMs) : '—'}
                  </div>
                )}
              </div>

              {/* Error Detail on Failed Step */}
              {step.status === 'failed' && step.error && (
                <div className="mt-2 ml-8.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
                  {step.error}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Step Input Bar (Draft Mode) */}
      {mode === 'draft' && (
        <form
          onSubmit={addStep}
          className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2.5"
        >
          <input
            type="text"
            value={newStepText}
            onChange={(e) => setNewStepText(e.target.value)}
            placeholder="Add another step before running..."
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] outline-none"
          />
          <button
            type="submit"
            disabled={!newStepText.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add step
          </button>
        </form>
      )}
    </div>
  );
};

export default function AgentPlanDemo() {
  return (
    <div className="w-full max-w-[680px] mx-auto">
      <AgentPlan />
    </div>
  );
}
