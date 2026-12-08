import React, { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { useAnimationFrame } from '../../lib/use-raf';

export interface ThinkingPhase {
  label: string;
  durationMs: number;
}

export interface ThinkingLoaderProps {
  phases?: ThinkingPhase[];
  doneLabel?: string;
  autoPlay?: boolean;
  showReplay?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const DEFAULT_PHASES: ThinkingPhase[] = [
  { label: 'Searching docs…', durationMs: 1350 },
  { label: 'Reading traces…', durationMs: 1450 },
  { label: 'Drafting reply…', durationMs: 1300 },
];

const EightRaySpinner: React.FC<{ active: boolean; size?: number }> = ({
  active,
  size = 15,
}) => {
  const rays = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className="shrink-0"
      aria-hidden="true"
    >
      {rays.map((i) => {
        const angle = i * 45;
        return (
          <line
            key={i}
            x1="8"
            y1="2.2"
            x2="8"
            y2="4.9"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            className={active ? 'animate-aui-ray' : undefined}
            style={
              active
                ? { animationDelay: `${-((8 - i) * 0.1).toFixed(2)}s` }
                : { opacity: 0.35 }
            }
            transform={`rotate(${angle} 8 8)`}
          />
        );
      })}
    </svg>
  );
};

export const ThinkingLoader: React.FC<ThinkingLoaderProps> = ({
  phases = DEFAULT_PHASES,
  doneLabel = 'Ready',
  autoPlay = true,
  showReplay = true,
  size = 'md',
  className,
}) => {
  const [runId, setRunId] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [done, setDone] = useState(!autoPlay);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!autoPlay && runId === 0) return;

    setDone(false);
    setPhaseIdx(0);
    setElapsedMs(0);

    const start = performance.now();
    const timers: number[] = [];
    let cumulative = 0;

    phases.forEach((phase, idx) => {
      if (idx > 0) {
        const t = window.setTimeout(() => {
          setPhaseIdx(idx);
        }, cumulative);
        timers.push(t);
      }
      cumulative += phase.durationMs;
    });

    const endTimer = window.setTimeout(() => {
      setDone(true);
      setElapsedMs(performance.now() - start);
    }, cumulative);
    timers.push(endTimer);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [runId, autoPlay, phases]);

  const isRunning = !done && (autoPlay || runId > 0);
  useAnimationFrame((dtMs) => {
    setElapsedMs((prev) => prev + dtMs);
  }, isRunning);

  const currentPhase = phases[Math.min(phaseIdx, phases.length - 1)];

  return (
    <div className={cn('inline-flex flex-wrap items-center gap-2', className)}>
      {/* Compact Working Pill */}
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'inline-flex items-center gap-2 rounded-full border transition-all duration-200 shadow-[var(--shadow-card)]',
          size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[12.5px]',
          done
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)]'
        )}
      >
        {done ? (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white animate-aui-fade-up">
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
        ) : (
          <span className="text-[var(--accent)]">
            <EightRaySpinner active={!done} size={size === 'sm' ? 14 : 15} />
          </span>
        )}

        {done ? (
          <span className="font-medium animate-aui-fade-up">{doneLabel}</span>
        ) : (
          <span
            key={phaseIdx}
            className="animate-aui-shimmer bg-clip-text font-medium text-transparent"
            style={{
              backgroundImage:
                'linear-gradient(90deg, var(--text-muted) 0%, var(--text) 45%, var(--accent) 55%, var(--text-muted) 100%)',
            }}
          >
            {currentPhase?.label}
          </span>
        )}

        <span className="font-mono text-[11px] opacity-65 tabular-nums">
          {formatDuration(elapsedMs)}
        </span>
      </div>

      {/* Phase progress dots */}
      <div className="flex items-center gap-1" aria-hidden="true">
        {phases.map((_, i) => {
          const completed = done || i < phaseIdx;
          const active = !done && i === phaseIdx;
          return (
            <span
              key={i}
              className={cn(
                'h-1.5 rounded-full transition-all duration-200',
                completed
                  ? 'w-1.5 bg-emerald-500'
                  : active
                    ? 'w-4 bg-[var(--accent)]'
                    : 'w-1.5 bg-[var(--border)]'
              )}
            />
          );
        })}
      </div>

      {showReplay && (
        <button
          type="button"
          onClick={() => setRunId((r) => r + 1)}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Replay</span>
        </button>
      )}
    </div>
  );
};

export default function ThinkingLoaderDemo() {
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 0.6>(1);

  const scaledPhases = DEFAULT_PHASES.map((p) => ({
    ...p,
    durationMs: Math.round(p.durationMs * speedMultiplier),
  }));

  return (
    <div className="w-full max-w-[540px] mx-auto">
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[13px] font-semibold text-[var(--text)]">
              AI Reply Status Pill
            </p>
            <p className="text-[11.5px] text-[var(--text-muted)]">
              Rolls through retrieval phases and settles on a green check
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSpeedMultiplier((s) => (s === 1 ? 0.6 : 1))}
            className="rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 font-mono text-[11px] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] tabular-nums"
          >
            {speedMultiplier === 1 ? '1.0x' : '1.6x'}
          </button>
        </div>

        <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[var(--panel-stroke)] bg-[var(--preview)] p-4">
          <ThinkingLoader phases={scaledPhases} doneLabel="Answer ready" />
        </div>
      </div>
    </div>
  );
}
