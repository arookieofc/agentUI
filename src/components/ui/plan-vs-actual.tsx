import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  RotateCcw,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export interface PlanStep {
  id: string;
  label: string;
  actor: string;
  plannedStart: number; // seconds
  plannedDuration: number; // seconds
  actualStart: number; // seconds
  actualDuration: number; // seconds
}

export interface PlanVsActualProps {
  title?: string;
  steps?: PlanStep[];
  className?: string;
}

const BASE_STEPS: PlanStep[] = [
  {
    id: 's1',
    label: 'Fetch repo & index AST',
    actor: 'Planner',
    plannedStart: 0,
    plannedDuration: 5.0,
    actualStart: 0,
    actualDuration: 4.4,
  },
  {
    id: 's2',
    label: 'Draft schema migration',
    actor: 'Coder',
    plannedStart: 5.0,
    plannedDuration: 7.0,
    actualStart: 4.4,
    actualDuration: 11.2,
  },
  {
    id: 's3',
    label: 'Run vitest suite (48)',
    actor: 'Sandbox',
    plannedStart: 12.0,
    plannedDuration: 8.0,
    actualStart: 15.6,
    actualDuration: 10.6,
  },
  {
    id: 's4',
    label: 'Static security scan',
    actor: 'Audit',
    plannedStart: 20.0,
    plannedDuration: 4.5,
    actualStart: 26.2,
    actualDuration: 3.8,
  },
  {
    id: 's5',
    label: 'Open PR & summary',
    actor: 'Release',
    plannedStart: 24.5,
    plannedDuration: 3.5,
    actualStart: 30.0,
    actualDuration: 3.2,
  },
];

export const PlanVsActual: React.FC<PlanVsActualProps> = ({
  title = 'Execution Plan vs Actual Timeline',
  steps = BASE_STEPS,
  className,
}) => {
  const [extraDelay, setExtraDelay] = useState(false);

  const effectiveSteps = useMemo(() => {
    if (!extraDelay) return steps;
    // Inject a realistic +4.5s retry delay into step 3 and ripple downstream starts
    let shift = 0;
    return steps.map((s, idx) => {
      const nextStart = Number((s.actualStart + shift).toFixed(1));
      if (idx === 2) {
        shift += 4.5;
        return {
          ...s,
          actualStart: nextStart,
          actualDuration: Number((s.actualDuration + 4.5).toFixed(1)),
        };
      }
      return { ...s, actualStart: nextStart };
    });
  }, [steps, extraDelay]);

  const plannedFinish = useMemo(
    () => Math.max(...effectiveSteps.map((s) => s.plannedStart + s.plannedDuration)),
    [effectiveSteps]
  );

  const finalActualFinish = useMemo(
    () => Math.max(...effectiveSteps.map((s) => s.actualStart + s.actualDuration)),
    [effectiveSteps]
  );

  const [simTime, setSimTime] = useState<number>(finalActualFinish);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) {
      setSimTime(finalActualFinish);
    }
  }, [finalActualFinish, playing]);

  useAnimationFrame(
    (dtMs) => {
      setSimTime((t) => {
        const next = t + dtMs * 0.01;
        if (next >= finalActualFinish) {
          setPlaying(false);
          return finalActualFinish;
        }
        return next;
      });
    },
    playing
  );

  // Dynamically compute projected finish based on observed overrun up to simTime
  const projectedFinish = useMemo(() => {
    let observedSlip = 0;
    for (const s of effectiveSteps) {
      if (simTime > s.actualStart) {
        const elapsedInStep = Math.min(s.actualDuration, simTime - s.actualStart);
        if (elapsedInStep > s.plannedDuration) {
          observedSlip += elapsedInStep - s.plannedDuration;
        } else if (simTime >= s.actualStart + s.actualDuration) {
          observedSlip += s.actualDuration - s.plannedDuration;
        }
      }
    }
    return Math.max(plannedFinish - 1, Number((plannedFinish + observedSlip).toFixed(1)));
  }, [effectiveSteps, simTime, plannedFinish]);

  const scaleMax = Math.ceil(Math.max(plannedFinish, finalActualFinish, projectedFinish) / 5) * 5 + 2;
  const pct = (sec: number) => `${Math.min(100, Math.max(0, (sec / scaleMax) * 100))}%`;
  const totalDelta = Number((projectedFinish - plannedFinish).toFixed(1));

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let s = 0; s <= scaleMax; s += 10) arr.push(s);
    return arr;
  }, [scaleMax]);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="bot" color="#1d93d2" size={15} active={playing} />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              {title}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              Solid actual progress overlaid on dashed planned ghost
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExtraDelay((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition',
              extraDelay
                ? 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            <Sliders className="h-3 w-3" />
            {extraDelay ? 'Retry Spike On' : 'Simulate Retry'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSimTime(0);
              setPlaying(true);
            }}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium"
          >
            {playing ? (
              <>
                <RotateCcw className="h-3 w-3 animate-spin" />
                Playing
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                Replay
              </>
            )}
          </button>
        </div>
      </div>

      {/* Timeline Body */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5">
        {/* Time Axis Header */}
        <div className="mb-2 grid grid-cols-[148px_1fr] items-end gap-3 sm:grid-cols-[176px_1fr]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Step
          </span>
          <div className="relative h-5">
            {ticks.map((t) => (
              <span
                key={t}
                style={{ left: pct(t) }}
                className="absolute -translate-x-1/2 font-mono text-[9.5px] text-[var(--text-subtle)] tabular-nums"
              >
                {t}s
              </span>
            ))}
          </div>
        </div>

        {/* Rows + Vertical Planned & Projected Finish Lines */}
        <div className="relative space-y-2.5">
          {/* Reference overlay lines aligned to the right track column */}
          <div className="pointer-events-none absolute inset-y-0 left-[160px] right-0 sm:left-[188px]">
            {/* Planned Finish dashed line */}
            <div
              style={{ left: pct(plannedFinish) }}
              className="absolute inset-y-0 border-l border-dashed border-[var(--text-subtle)]/70"
            />
            {/* Dynamic Projected Finish solid line */}
            <div
              style={{ left: pct(projectedFinish) }}
              className={cn(
                'absolute inset-y-0 border-l-2',
                !playing && 'transition-[left] duration-150',
                totalDelta > 0.2 ? 'border-amber-500' : 'border-emerald-500'
              )}
            />
          </div>

          {effectiveSteps.map((step) => {
            const elapsed = Math.max(
              0,
              Math.min(step.actualDuration, simTime - step.actualStart)
            );
            const overrun = Number((elapsed - step.plannedDuration).toFixed(1));
            const isOverrun = overrun > 0.05;
            const isComplete = simTime >= step.actualStart + step.actualDuration;
            const isAhead = isComplete && step.actualDuration < step.plannedDuration;

            return (
              <div
                key={step.id}
                className="grid grid-cols-[148px_1fr] items-center gap-3 sm:grid-cols-[176px_1fr]"
              >
                {/* Step Label */}
                <div className="min-w-0">
                  <div className="truncate text-[11.5px] font-medium text-[var(--text)]">
                    {step.label}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-subtle)] tabular-nums">
                    <span>{step.actor}</span>
                    <span>·</span>
                    <span className="font-mono">plan {step.plannedDuration.toFixed(1)}s</span>
                  </div>
                </div>

                {/* Track: Dashed Planned Ghost + Solid Actual Bar */}
                <div className="relative h-7 rounded-md bg-[var(--muted-bg)]/55">
                  {/* Dashed planned ghost outline */}
                  <div
                    style={{
                      left: pct(step.plannedStart),
                      width: pct(step.plannedDuration),
                    }}
                    className="absolute top-1 h-5 rounded-md border border-dashed border-[var(--text-subtle)]/65 bg-transparent"
                    title={`Planned: ${step.plannedStart}s – ${(step.plannedStart + step.plannedDuration).toFixed(1)}s`}
                  />

                  {/* Solid actual progress bar growing directly over ghost */}
                  {elapsed > 0 && (
                    <div
                      style={{
                        left: pct(step.actualStart),
                        width: pct(elapsed),
                      }}
                      className={cn(
                        'absolute top-1.5 h-4 rounded-[5px]',
                        !playing && 'transition-[width] duration-150',
                        isOverrun
                          ? 'bg-amber-500/85 dark:bg-amber-400/85'
                          : isAhead
                          ? 'bg-emerald-500/85'
                          : 'bg-[#1d93d2]/85'
                      )}
                    />
                  )}

                  {/* +Δs Overrun Pill */}
                  {isOverrun && (
                    <span
                      style={{
                        left: pct(step.actualStart + elapsed),
                      }}
                      className="absolute top-1/2 ml-1.5 -translate-y-1/2 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums"
                    >
                      +{overrun.toFixed(1)}s
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Finish Marker Callouts */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] tabular-nums">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
              <span className="inline-block h-2.5 w-4 rounded-sm border border-dashed border-[var(--text-subtle)]" />
              Planned finish:{' '}
              <strong className="font-mono text-[var(--text)]">
                {plannedFinish.toFixed(1)}s
              </strong>
            </span>

            <span
              className={cn(
                'inline-flex items-center gap-1 font-medium',
                totalDelta > 0.2
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              )}
            >
              {totalDelta > 0.2 ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Projected finish:{' '}
              <strong className="font-mono">{projectedFinish.toFixed(1)}s</strong>
              {totalDelta !== 0 && (
                <span className="rounded bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px]">
                  {totalDelta > 0 ? `+${totalDelta.toFixed(1)}s` : `${totalDelta.toFixed(1)}s`}
                </span>
              )}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-subtle)]">
            <Clock className="h-3 w-3" />
            t = {simTime.toFixed(1)}s
          </span>
        </div>
      </div>
    </div>
  );
};

export default function PlanVsActualDemo() {
  return <PlanVsActual />;
}
