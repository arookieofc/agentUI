import React, { useEffect, useRef, useState } from 'react';
import { Clock, RefreshCw, Zap } from 'lucide-react';
import { cn, formatCompactNumber, formatCost } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shape?: 'rect' | 'circle' | 'pill';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  shape = 'rect',
  className,
  style,
  ...rest
}) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-aui-shimmer bg-[var(--muted-bg)]',
        shape === 'circle' && 'rounded-full',
        shape === 'pill' && 'rounded-full',
        shape === 'rect' && 'rounded-md',
        className
      )}
      style={{
        backgroundImage:
          'linear-gradient(90deg, transparent 0%, var(--hover-bg) 45%, var(--border-soft) 50%, var(--hover-bg) 55%, transparent 100%)',
        ...style,
      }}
      {...rest}
    />
  );
};

export const SkeletonAvatar: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className,
}) => (
  <Skeleton
    shape="circle"
    className={cn('shrink-0', className)}
    style={{ width: size, height: size }}
  />
);

export const SkeletonText: React.FC<{ lines?: number; className?: string }> = ({
  lines = 2,
  className,
}) => {
  const widths = ['100%', '84%', '68%', '92%'];
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-3"
          style={{ width: widths[i % widths.length] }}
        />
      ))}
    </div>
  );
};

export const SkeletonChart: React.FC<{
  bars?: number[];
  className?: string;
}> = ({ bars = [44, 72, 58, 90, 64, 82, 48], className }) => (
  <div className={cn('flex h-20 items-end gap-2', className)}>
    {bars.map((pct, i) => (
      <Skeleton
        key={i}
        className="flex-1 rounded-t-md rounded-b-xs"
        style={{ height: `${pct}%` }}
      />
    ))}
  </div>
);

export interface LoadingProps {
  loading: boolean;
  delay?: number;
  fallback: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Delays showing the skeleton fallback so sub-threshold loads never flash.
 */
export const Loading: React.FC<LoadingProps> = ({
  loading,
  delay = 260,
  fallback,
  children,
  className,
}) => {
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    if (!loading) {
      setShowFallback(false);
      return;
    }
    if (delay <= 0) {
      setShowFallback(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowFallback(true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [loading, delay]);

  if (loading && showFallback) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading content"
        className={cn('animate-aui-fade-up', className)}
      >
        {fallback}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'transition-opacity duration-200',
        loading ? 'opacity-65' : 'opacity-100 animate-aui-fade-up',
        className
      )}
    >
      {children}
    </div>
  );
};

const BAR_VALUES = [38, 62, 51, 88, 70, 94, 64];
const BAR_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn(
      'rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] space-y-4',
      className
    )}
  >
    {/* Avatar + heading lines */}
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <SkeletonAvatar size={38} />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-2.5 w-52 max-w-full" />
        </div>
      </div>
      <Skeleton shape="pill" className="h-6 w-16 shrink-0" />
    </div>

    {/* Summary lines */}
    <SkeletonText lines={2} />

    {/* Metric cards row */}
    <div className="grid grid-cols-3 gap-2.5">
      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[var(--border)] bg-[var(--preview)] p-2.5 space-y-2"
        >
          <Skeleton className="h-2.5 w-14" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>

    {/* Chart bars */}
    <div className="rounded-xl border border-[var(--border)] bg-[var(--preview)] p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-2.5 w-28" />
        <Skeleton className="h-2.5 w-14" />
      </div>
      <SkeletonChart bars={BAR_VALUES} />
    </div>
  </div>
);

export default function SkeletonDemo() {
  const [isLoading, setIsLoading] = useState(false);
  const [simNote, setSimNote] = useState<string>('Delay threshold: 260ms');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const toggleManualLoading = () => {
    clearTimer();
    setIsLoading((prev) => {
      const next = !prev;
      setSimNote(
        next ? 'Manual loading on (fades in after 260ms)' : 'Loaded state'
      );
      return next;
    });
  };

  const simulateFastLoad = () => {
    clearTimer();
    setIsLoading(true);
    setSimNote('Fast load (120ms) — under 260ms delay, no skeleton flash');
    timerRef.current = window.setTimeout(() => {
      setIsLoading(false);
      timerRef.current = null;
    }, 120);
  };

  const simulateSlowLoad = () => {
    clearTimer();
    setIsLoading(true);
    setSimNote('Slow load (1.4s) — skeleton fades in after 260ms');
    timerRef.current = window.setTimeout(() => {
      setIsLoading(false);
      setSimNote('Loaded cleanly after 1.4s');
      timerRef.current = null;
    }, 1400);
  };

  return (
    <div className="w-full max-w-[560px] mx-auto space-y-3">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleManualLoading}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all cursor-pointer',
              isLoading
                ? 'border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'aui-btn-primary'
            )}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            {isLoading ? 'Stop loading' : 'Toggle loading'}
          </button>

          <button
            type="button"
            onClick={simulateFastLoad}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Fast (120ms)
          </button>

          <button
            type="button"
            onClick={simulateSlowLoad}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            Slow (1.4s)
          </button>
        </div>
      </div>

      {/* Loading wrapper */}
      <Loading loading={isLoading} delay={260} fallback={<SkeletonCard />}>
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] space-y-4">
          {/* Avatar + heading */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--preview)]">
                <AgentPixelMark variant="orbit" color="#1d93d2" size={18} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-[var(--text)]">
                  Triage Orchestrator
                </p>
                <p className="truncate text-[12px] text-[var(--text-muted)]">
                  Last 7 days · production workspace
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Healthy
            </span>
          </div>

          {/* Summary */}
          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
            Processed incoming customer tickets with automatic reproduction checks and zero escalated SLA misses across all seven days.
          </p>

          {/* Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--preview)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Runs</p>
              <p className="mt-0.5 text-[14.5px] font-semibold text-[var(--text)] tabular-nums">
                {formatCompactNumber(1480)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--preview)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Success</p>
              <p className="mt-0.5 text-[14.5px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                98.4%
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--preview)] p-2.5">
              <p className="text-[11px] text-[var(--text-muted)]">Spend</p>
              <p className="mt-0.5 text-[14.5px] font-semibold text-[var(--text)] tabular-nums">
                {formatCost(18.42)}
              </p>
            </div>
          </div>

          {/* Mini Bar Chart */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--preview)] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="font-medium text-[var(--text-muted)]">
                Daily completions
              </span>
              <span className="font-mono text-[var(--text-subtle)] tabular-nums">
                peak 284
              </span>
            </div>
            <div className="flex h-20 items-end gap-2">
              {BAR_VALUES.map((pct, i) => (
                <div
                  key={BAR_DAYS[i]}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                >
                  <div
                    className="w-full rounded-t-md rounded-b-xs bg-[var(--accent)]/80 transition-all duration-300"
                    style={{ height: `${pct}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Loading>

      <p className="px-0.5 font-mono text-[11px] text-[var(--text-subtle)] tabular-nums">
        {simNote}
      </p>
    </div>
  );
}
