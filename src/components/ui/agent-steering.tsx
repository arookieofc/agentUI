import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  CornerDownLeft,
  Loader2,
  OctagonAlert,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type SteeringStepStatus = 'done' | 'active' | 'pending' | 'interrupted';

export interface SteeringStep {
  id: string;
  title: string;
  detail: string;
  status: SteeringStepStatus;
  elapsedSec?: number;
  steeredNotes: string[];
  justPickedUp?: boolean;
}

export interface AgentSteeringProps {
  initialSteps?: SteeringStep[];
  className?: string;
}

const DEFAULT_STEPS: SteeringStep[] = [
  {
    id: 's1',
    title: 'Scan repository & lockfile',
    detail: 'Indexed 42 routes and 6 Prisma models',
    status: 'done',
    elapsedSec: 1.8,
    steeredNotes: [],
  },
  {
    id: 's2',
    title: 'Draft rate-limiter middleware',
    detail: 'Writing sliding-window bucket in src/middleware/rateLimit.ts',
    status: 'active',
    elapsedSec: 2.1,
    steeredNotes: [],
  },
  {
    id: 's3',
    title: 'Wire middleware to API endpoints',
    detail: 'Apply per-tenant quotas to /v1/chat and /v1/runs',
    status: 'pending',
    steeredNotes: [],
  },
  {
    id: 's4',
    title: 'Write integration tests & verify',
    detail: 'Simulate burst traffic and assert 429 Retry-After headers',
    status: 'pending',
    steeredNotes: [],
  },
];

const QUICK_NOTES = [
  'Use Redis instead of in-memory Map',
  'Skip /v1/health endpoint',
  'Add X-RateLimit-Remaining header',
];

export const AgentSteering: React.FC<AgentSteeringProps> = ({
  initialSteps = DEFAULT_STEPS,
  className,
}) => {
  const [steps, setSteps] = useState<SteeringStep[]>(initialSteps);
  const [running, setRunning] = useState<boolean>(true);
  const [stepProgress, setStepProgress] = useState<number>(36);
  const [input, setInput] = useState<string>('');
  const [queuedNote, setQueuedNote] = useState<string | null>(null);
  const [glidingNote, setGlidingNote] = useState<string | null>(null);
  const [interruptedBanner, setInterruptedBanner] = useState<string | null>(null);

  const queuedRef = useRef<string | null>(queuedNote);
  queuedRef.current = queuedNote;
  const glideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
    };
  }, []);

  const activeIdx = steps.findIndex((s) => s.status === 'active');
  const allDone = steps.every((s) => s.status === 'done');

  useEffect(() => {
    if (!running || activeIdx === -1) return;

    const interval = window.setInterval(() => {
      setStepProgress((prev) => {
        if (prev >= 100) {
          // Advance to next step and glide any queued steering note into it
          const noteToInject = queuedRef.current;
          if (noteToInject) {
            setGlidingNote(noteToInject);
            setQueuedNote(null);
            if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
            glideTimerRef.current = window.setTimeout(() => setGlidingNote(null), 900);
          }

          setSteps((curr) => {
            const idx = curr.findIndex((s) => s.status === 'active');
            if (idx === -1) return curr;
            return curr.map((s, i) => {
              if (i === idx) {
                return {
                  ...s,
                  status: 'done',
                  elapsedSec: Number(((s.elapsedSec ?? 1.5) + 1.4).toFixed(1)),
                  justPickedUp: false,
                };
              }
              if (i === idx + 1) {
                return {
                  ...s,
                  status: 'active',
                  elapsedSec: 0.4,
                  steeredNotes: noteToInject ? [...s.steeredNotes, noteToInject] : s.steeredNotes,
                  justPickedUp: Boolean(noteToInject),
                };
              }
              return { ...s, justPickedUp: false };
            });
          });
          return 0;
        }
        return prev + 8;
      });
    }, 340);

    return () => window.clearInterval(interval);
  }, [running, activeIdx]);

  const handleQueueNote = (noteText?: string) => {
    const trimmed = (noteText ?? input).trim();
    if (!trimmed) return;

    // If currently interrupted, resume immediately with this steering instruction
    if (interruptedBanner) {
      setSteps((curr) =>
        curr.map((s) =>
          s.status === 'interrupted'
            ? {
                ...s,
                status: 'active',
                steeredNotes: [...s.steeredNotes, trimmed],
                justPickedUp: true,
              }
            : s
        )
      );
      setInterruptedBanner(null);
      setStepProgress(12);
      setRunning(true);
      setInput('');
      return;
    }

    setQueuedNote(trimmed);
    setInput('');
  };

  const handleInterruptNow = () => {
    setRunning(false);
    const note = input.trim() || queuedNote;
    setSteps((curr) => {
      const idx = curr.findIndex((s) => s.status === 'active');
      if (idx === -1) return curr;
      return curr.map((s, i) =>
        i === idx
          ? {
              ...s,
              status: 'interrupted',
              steeredNotes: note ? [...s.steeredNotes, note] : s.steeredNotes,
            }
          : s
      );
    });
    setQueuedNote(null);
    setInput('');
    setInterruptedBanner(
      note
        ? `Interrupted mid-step with: “${note}”`
        : 'Agent halted immediately. Send a redirect note or resume.'
    );
  };

  const handleResume = () => {
    setSteps((curr) =>
      curr.map((s) => (s.status === 'interrupted' ? { ...s, status: 'active' } : s))
    );
    setInterruptedBanner(null);
    setRunning(true);
  };

  const handleReset = () => {
    setSteps(initialSteps);
    setStepProgress(36);
    setQueuedNote(null);
    setGlidingNote(null);
    setInterruptedBanner(null);
    setRunning(true);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top Status Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark
              variant="spark"
              color={interruptedBanner ? '#f59e0b' : allDone ? '#10b981' : '#1d93d2'}
              size={15}
              active={running && !allDone}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Live Agent Steering
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                  interruptedBanner
                    ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                    : allDone
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : running
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    interruptedBanner
                      ? 'bg-amber-500'
                      : allDone
                      ? 'bg-emerald-500'
                      : running
                      ? 'animate-pulse bg-[var(--accent)]'
                      : 'bg-[var(--text-subtle)]'
                  )}
                />
                {interruptedBanner ? 'Interrupted' : allDone ? 'Completed' : running ? 'Running' : 'Paused'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Queue guidance for the next step or interrupt mid-flight
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!allDone && !interruptedBanner && (
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {running ? 'Pause' : 'Resume'}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            title="Restart run"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Live Plan Steps */}
      <div className="space-y-1.5">
        {steps.map((step, idx) => {
          const isNextUp = activeIdx >= 0 && idx === activeIdx + 1;
          return (
            <div
              key={step.id}
              className={cn(
                'relative overflow-hidden rounded-[var(--radius-card)] border px-3 py-2.5 transition-all duration-300',
                step.status === 'active'
                  ? 'border-[var(--accent)]/40 bg-[var(--card)] shadow-[var(--shadow-card)]'
                  : step.status === 'interrupted'
                  ? 'border-amber-500/45 bg-amber-500/[0.04]'
                  : step.status === 'done'
                  ? 'border-[var(--border)] bg-[var(--preview)] opacity-85'
                  : 'border-[var(--border)] bg-[var(--card)]/70'
              )}
            >
              {/* Subtle live progress bar along bottom of active step */}
              {step.status === 'active' && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)]/15"
                >
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${stepProgress}%` }}
                  />
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                    {step.status === 'done' ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : step.status === 'active' ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Loader2 className={cn('h-3 w-3', running && 'animate-spin')} />
                      </span>
                    ) : step.status === 'interrupted' ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <OctagonAlert className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border)] font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                        {idx + 1}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          'text-[12.5px] font-medium',
                          step.status === 'done'
                            ? 'text-[var(--text-muted)]'
                            : 'text-[var(--text)]'
                        )}
                      >
                        {step.title}
                      </span>
                      {isNextUp && queuedNote && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--accent)]/50 bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)] animate-aui-fade-up">
                          <Sparkles className="h-2.5 w-2.5" />
                          Steering queued
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">{step.detail}</p>

                    {/* Absorbed steering notes */}
                    {step.steeredNotes.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {step.steeredNotes.map((note, nIdx) => (
                          <span
                            key={`${step.id}-n-${nIdx}`}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)]',
                              step.justPickedUp && 'animate-aui-fade-up ring-2 ring-[var(--accent)]/25'
                            )}
                          >
                            <Zap className="h-2.5 w-2.5 shrink-0" />
                            Steered: “{note}”
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                  {step.status === 'active'
                    ? `${stepProgress}%`
                    : step.elapsedSec !== undefined
                    ? `${step.elapsedSec.toFixed(1)}s`
                    : 'next'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Queued Steering Note Preview Banner */}
      {(queuedNote || glidingNote) && (
        <div
          className={cn(
            'mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-2 text-[11.5px] text-[var(--accent)] transition-all duration-500',
            glidingNote ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100 animate-aui-fade-up'
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-medium">
              Queued for next step: “{queuedNote ?? glidingNote}”
            </span>
          </div>
          {queuedNote && (
            <button
              type="button"
              onClick={() => setQueuedNote(null)}
              className="shrink-0 text-[10.5px] underline-offset-2 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Interrupted Callout */}
      {interruptedBanner && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11.5px] text-amber-700 dark:text-amber-300 animate-aui-fade-up">
          <div className="flex items-center gap-2">
            <OctagonAlert className="h-3.5 w-3.5 shrink-0" />
            <span>{interruptedBanner}</span>
          </div>
          <button
            type="button"
            onClick={handleResume}
            className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold hover:bg-amber-500/30"
          >
            Resume step
          </button>
        </div>
      )}

      {/* Steering Input Bar + Immediate Interrupt */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleQueueNote();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              interruptedBanner
                ? 'Type redirect instruction & press Enter to resume…'
                : 'Queue a steering note for the upcoming step…'
            }
            className="min-w-[180px] flex-1 bg-transparent px-2 py-1 text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] disabled:opacity-40"
          >
            {interruptedBanner ? 'Redirect' : 'Queue next'}
            <CornerDownLeft className="h-3 w-3 opacity-60" />
          </button>
          <button
            type="button"
            onClick={handleInterruptNow}
            disabled={activeIdx === -1}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/18 disabled:opacity-40 dark:text-rose-400"
          >
            <OctagonAlert className="h-3.5 w-3.5" />
            Interrupt now
          </button>
        </form>

        {/* Quick suggestions */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-2">
          <span className="text-[10px] font-medium text-[var(--text-subtle)]">Quick steer:</span>
          {QUICK_NOTES.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleQueueNote(chip)}
              className="rounded-full border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 text-[10.5px] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--text)]"
            >
              + {chip}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function AgentSteeringDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentSteering />
    </div>
  );
}
