import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  size?: SpinnerSize;
  /**
   * Optional accessible label. Only sets role="status" and aria-label when provided;
   * otherwise renders as aria-hidden="true" for decorative/paired contexts.
   */
  label?: string;
  className?: string;
}

const SIZE_MAP: Record<SpinnerSize, { px: number; stroke: number }> = {
  xs: { px: 12, stroke: 2.2 },
  sm: { px: 14, stroke: 2.1 },
  md: { px: 18, stroke: 2.0 },
  lg: { px: 24, stroke: 2.0 },
};

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  label,
  className,
}) => {
  const { px, stroke } = SIZE_MAP[size];
  const radius = (20 - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const hasLabel = Boolean(label && label.trim().length > 0);

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 20 20"
      fill="none"
      role={hasLabel ? 'status' : undefined}
      aria-label={hasLabel ? label : undefined}
      aria-hidden={hasLabel ? undefined : true}
      className={cn('inline-block shrink-0 animate-spin', className)}
      style={{ animationDuration: '720ms' }}
    >
      {/* Faint ring in current text color */}
      <circle
        cx="10"
        cy="10"
        r={radius}
        stroke="currentColor"
        strokeWidth={stroke}
        strokeOpacity={0.18}
      />
      {/* Turning arc */}
      <circle
        cx="10"
        cy="10"
        r={radius}
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${circumference * 0.28} ${circumference}`}
      />
    </svg>
  );
};

export default function SpinnerDemo() {
  const [buttonState, setButtonState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [inlineRunning, setInlineRunning] = useState(true);
  const [standaloneLabel, setStandaloneLabel] = useState('Syncing workspace embeddings');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerDeploy = () => {
    if (buttonState === 'loading') return;
    setButtonState('loading');
    const t1 = window.setTimeout(() => {
      setButtonState('done');
      const t2 = window.setTimeout(() => {
        setButtonState('idle');
      }, 1500);
      timersRef.current.push(t2);
    }, 1500);
    timersRef.current.push(t1);
  };

  const sizes: SpinnerSize[] = ['xs', 'sm', 'md', 'lg'];

  return (
    <div className="w-full max-w-[580px] mx-auto space-y-3">
      {/* 1. Size scale */}
      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-semibold text-[var(--text)]">
            Size scale &amp; color inheritance
          </span>
          <span className="font-mono text-[11px] text-[var(--text-subtle)]">
            currentColor
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-4 gap-2">
          {sizes.map((s) => (
            <div
              key={s}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--preview)] py-3.5"
            >
              <Spinner size={s} className="text-[var(--text)]" />
              <div className="text-center font-mono text-[11px] tabular-nums">
                <span className="font-medium text-[var(--text)]">{s}</span>
                <span className="ml-1 text-[var(--text-subtle)]">
                  {SIZE_MAP[s].px}px
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Semantic color swatches */}
        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-3 text-[12px]">
          <span className="inline-flex items-center gap-2 text-[var(--text)]">
            <Spinner size="sm" />
            Default
          </span>
          <span className="inline-flex items-center gap-2 text-[var(--accent)]">
            <Spinner size="sm" />
            Active AI
          </span>
          <span className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Spinner size="sm" />
            Verifying
          </span>
          <span className="inline-flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Spinner size="sm" />
            Retrying
          </span>
        </div>
      </div>

      {/* 2. Context grid: Button + Inline row + Standalone */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Inside a button */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[12.5px] font-semibold text-[var(--text)]">
              Inside a button
            </p>
            <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
              Unlabeled (<code className="font-mono">aria-hidden</code>) because button text describes state.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={triggerDeploy}
              disabled={buttonState === 'loading'}
              className={cn(
                'aui-btn-primary inline-flex min-w-[138px] items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] font-medium',
                buttonState === 'loading' ? 'opacity-90 cursor-wait' : 'cursor-pointer'
              )}
            >
              {buttonState === 'loading' && <Spinner size="sm" />}
              {buttonState === 'done' && (
                <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
              )}
              <span>
                {buttonState === 'loading'
                  ? 'Deploying…'
                  : buttonState === 'done'
                    ? 'Deployed'
                    : 'Deploy agent'}
              </span>
            </button>
          </div>
        </div>

        {/* Standalone with accessible aria-label */}
        <div className="flex flex-col justify-between rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[12.5px] font-semibold text-[var(--text)]">
              Standalone (labeled)
            </p>
            <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
              Adds <code className="font-mono">role=&quot;status&quot;</code> &amp;{' '}
              <code className="font-mono">aria-label</code> only when labeled.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3.5 py-2.5">
            <Spinner
              size="lg"
              label={standaloneLabel || undefined}
              className="text-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() =>
                setStandaloneLabel((prev) =>
                  prev ? '' : 'Syncing workspace embeddings'
                )
              }
              className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 font-mono text-[10.5px] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              {standaloneLabel ? 'aria-label: on' : 'aria-hidden: true'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Inline status row */}
      <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-[var(--shadow-card)]">
        <div className="flex min-w-0 items-center gap-2.5 text-[12.5px]">
          {inlineRunning ? (
            <Spinner size="xs" className="text-[var(--accent)]" />
          ) : (
            <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          )}
          <span className="truncate font-medium text-[var(--text)]">
            {inlineRunning
              ? 'Indexing 142 workspace files…'
              : 'Workspace index up to date (142 files)'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setInlineRunning((r) => !r)}
          className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
        >
          {inlineRunning ? 'Complete' : 'Re-run'}
        </button>
      </div>
    </div>
  );
}
