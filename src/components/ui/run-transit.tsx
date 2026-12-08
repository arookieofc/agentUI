import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  Globe,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export interface RunTransitProps {
  jobCode?: string;
  originCode?: string;
  originLabel?: string;
  destinationCode?: string;
  destinationLabel?: string;
  totalRecords?: number;
  durationSeconds?: number;
  agentVariant?: AgentMarkVariant;
  className?: string;
}

const WAYPOINTS = [
  { pct: 0, label: 'Extract' },
  { pct: 34, label: 'Transform' },
  { pct: 68, label: 'Validate' },
  { pct: 100, label: 'Commit' },
];

function formatEta(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const RunTransit: React.FC<RunTransitProps> = ({
  jobCode = 'TR-409',
  originCode = 'S3-US',
  originLabel = 's3://events-us-east',
  destinationCode = 'PG-PROD',
  destinationLabel = 'postgres://prod-primary',
  totalRecords = 428_000,
  durationSeconds = 24,
  agentVariant = 'orbit',
  className,
}) => {
  const [progress, setProgress] = useState<number>(36);
  const [playing, setPlaying] = useState<boolean>(true);

  const arrived = progress >= 100;

  useAnimationFrame(
    (dtMs) => {
      setProgress((prev) => {
        const next = prev + dtMs * (1.25 / 150);
        if (next >= 100) {
          setPlaying(false);
          return 100;
        }
        return next;
      });
    },
    playing && !arrived
  );
  const remainingSec = ((100 - progress) / 100) * durationSeconds;
  const syncedRecords = Math.round((progress / 100) * totalRecords);

  const currentStage =
    progress >= 100
      ? 'Arrived · Verified'
      : progress >= 68
        ? 'Validating schema constraints'
        : progress >= 34
          ? 'Transforming parquet partitions'
          : 'Streaming objects from bucket';

  const handleTogglePlay = () => {
    if (arrived) {
      setProgress(0);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  const handleReplay = () => {
    setProgress(0);
    setPlaying(true);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Top Flight-Style Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text)]">
            JOB {jobCode}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium',
              arrived
                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : playing
                  ? 'bg-[var(--accent-soft)] text-[#1d93d2]'
                  : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
            )}
          >
            {arrived ? (
              <>
                <CheckCircle2 className="h-3 w-3" /> Landed
              </>
            ) : playing ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-[#1d93d2] animate-pulse" />
                In transit
              </>
            ) : (
              'Holding'
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text)] tabular-nums">
            <Clock className="h-3 w-3 text-[var(--text-muted)]" />
            {arrived ? '00:00' : `ETA ${formatEta(remainingSec)}`}
          </span>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            {arrived ? (
              <>
                <RotateCcw className="h-3 w-3" /> Replay
              </>
            ) : playing ? (
              <>
                <Pause className="h-3 w-3" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3 w-3" /> Play
              </>
            )}
          </button>

          {!arrived && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Restart flight"
              className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Main Airport-Board Route Panel */}
      <div className="p-4 space-y-4">
        {/* Origin & Destination Codes */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span className="font-mono text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--text)] leading-none">
                {originCode}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[var(--text-muted)]">
              {originLabel}
            </p>
          </div>

          <div className="text-center hidden sm:block pt-1">
            <div className="font-mono text-[11px] font-semibold text-[var(--text)] tabular-nums">
              {Math.round(progress)}%
            </div>
            <div className="text-[10px] text-[var(--text-subtle)] tabular-nums">
              {formatCompactNumber(syncedRecords)} / {formatCompactNumber(totalRecords)} rows
            </div>
          </div>

          <div className="space-y-0.5 text-right">
            <div className="flex items-center justify-end gap-1.5">
              <span className="font-mono text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--text)] leading-none">
                {destinationCode}
              </span>
              <Database
                className={cn(
                  'h-3.5 w-3.5',
                  arrived ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                )}
              />
            </div>
            <p className="font-mono text-[10.5px] text-[var(--text-muted)]">
              {destinationLabel}
            </p>
          </div>
        </div>

        {/* Flight Track + Riding Agent Pixel Mark */}
        <div className="relative pt-3 pb-5">
          {/* Base Dashed Track */}
          <div className="relative h-2 w-full rounded-full bg-[var(--muted-bg)]">
            {/* Dashed remaining line inside */}
            <div
              className="absolute inset-y-0 inset-x-1 my-auto h-[1.5px] border-t border-dashed border-[var(--text-subtle)]/50"
            />
            {/* Active Completed Bar */}
            <div
              className={cn(
                'absolute inset-y-0 left-0 rounded-full transition-colors duration-150',
                arrived ? 'bg-emerald-500' : 'bg-[#1d93d2]'
              )}
              style={{ width: `${progress}%` }}
            />

            {/* Waypoint Dots */}
            {WAYPOINTS.map((wp) => {
              const reached = progress >= wp.pct;
              return (
                <button
                  key={wp.label}
                  type="button"
                  onClick={() => setProgress(wp.pct)}
                  style={{ left: `${wp.pct}%` }}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
                  title={`Jump to ${wp.label}`}
                >
                  <span
                    className={cn(
                      'block h-2.5 w-2.5 rounded-full border-2 transition-colors',
                      reached
                        ? arrived
                          ? 'border-emerald-500 bg-[var(--card)]'
                          : 'border-[#1d93d2] bg-[var(--card)]'
                        : 'border-[var(--border)] bg-[var(--card)]'
                    )}
                  />
                  <span
                    className={cn(
                      'absolute top-4 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9.5px] transition-colors',
                      reached ? 'text-[var(--text)] font-medium' : 'text-[var(--text-subtle)]'
                    )}
                  >
                    {wp.label}
                  </span>
                </button>
              );
            })}

            {/* Riding Agent Pixel Mark Capsule */}
            <div
              style={{ left: `${progress}%` }}
              className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
            >
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full border bg-[var(--card)] shadow-md',
                  arrived ? 'border-emerald-500' : 'border-[#1d93d2]'
                )}
              >
                <AgentPixelMark
                  variant={agentVariant}
                  color={arrived ? '#10b981' : '#1d93d2'}
                  size={15}
                  active={playing && !arrived}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px]">
          <span className="text-[var(--text-muted)]">{currentStage}</span>
          <span className="font-mono text-[var(--text)] tabular-nums">
            {arrived ? '0 errors · 428k committed' : '18.4k rows/s · TLS 1.3'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default function RunTransitDemo() {
  return <RunTransit />;
}
