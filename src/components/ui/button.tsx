import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  loading?: boolean;
  loadingText?: string;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-xs gap-1.5 rounded-[8px]',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-[9px]',
  lg: 'h-10 px-4.5 text-sm gap-2 rounded-[10px]',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'aui-btn-primary font-medium',
  secondary:
    'bg-[var(--card)] text-[var(--text)] border border-[var(--border)] shadow-[var(--shadow-card)] hover:bg-[var(--hover-bg)] active:translate-y-[0.5px] font-medium',
  ghost:
    'bg-transparent text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] active:bg-[var(--muted-bg)] font-medium',
  destructive:
    'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 shadow-[0_1px_2px_rgba(225,29,72,0.28),inset_0_1px_0_rgba(255,255,255,0.16)] active:translate-y-[0.5px] font-medium',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      leadingIcon,
      trailingIcon,
      loading = false,
      loadingText,
      disabled,
      className,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'relative inline-flex items-center justify-center whitespace-nowrap select-none overflow-hidden transition-all duration-150 cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)]',
          'disabled:pointer-events-none disabled:opacity-65',
          SIZE_CLASSES[size],
          VARIANT_CLASSES[variant],
          loading && 'opacity-95',
          className
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 animate-aui-shimmer',
              variant === 'primary' || variant === 'destructive'
                ? 'bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_50%,transparent_75%)] dark:bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.32)_50%,transparent_75%)]'
                : 'bg-[linear-gradient(110deg,transparent_25%,rgba(128,128,128,0.16)_50%,transparent_75%)]'
            )}
          />
        )}

        <span
          className={cn(
            'relative z-10 inline-flex items-center justify-center',
            size === 'sm' ? 'gap-1.5' : 'gap-2'
          )}
        >
          {loading ? (
            <Loader2 className={cn('shrink-0 animate-spin', size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4')} />
          ) : (
            leadingIcon && <span className="inline-flex shrink-0 items-center">{leadingIcon}</span>
          )}
          <span>{loading && loadingText ? loadingText : children}</span>
          {!loading && trailingIcon && (
            <span className="inline-flex shrink-0 items-center">{trailingIcon}</span>
          )}
        </span>
      </button>
    );
  }
);

Button.displayName = 'Button';

export default function ButtonDemo() {
  const [size, setSize] = useState<ButtonSize>('md');
  const [allLoading, setAllLoading] = useState(false);
  const [deployState, setDeployState] = useState<'idle' | 'loading' | 'done'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerDeploy = () => {
    if (deployState === 'loading') return;
    setDeployState('loading');
    timerRef.current = window.setTimeout(() => {
      setDeployState('done');
      timerRef.current = window.setTimeout(() => {
        setDeployState('idle');
      }, 1800);
    }, 1500);
  };

  return (
    <div className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
      {/* Controls Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] pb-3">
        <div className="inline-flex items-center rounded-[9px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
          {(['sm', 'md', 'lg'] as ButtonSize[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={cn(
                'rounded-[7px] px-2.5 py-1 text-xs font-medium uppercase tracking-wide transition-all cursor-pointer',
                size === s
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAllLoading((prev) => !prev)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
            allLoading
              ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:text-[var(--text)]'
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {allLoading ? 'Loading on' : 'Toggle loading'}
        </button>
      </div>

      {/* Variants showcase */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="primary"
          size={size}
          loading={allLoading}
          loadingText="Running..."
          leadingIcon={<Plus className="h-3.5 w-3.5" />}
        >
          New agent
        </Button>

        <Button
          variant="secondary"
          size={size}
          loading={allLoading}
          loadingText="Exporting..."
          trailingIcon={<ArrowRight className="h-3.5 w-3.5" />}
        >
          Inspect trace
        </Button>

        <Button
          variant="ghost"
          size={size}
          loading={allLoading}
          leadingIcon={<RotateCcw className="h-3.5 w-3.5" />}
        >
          Reset
        </Button>

        <Button
          variant="destructive"
          size={size}
          loading={allLoading}
          loadingText="Deleting..."
          leadingIcon={<Trash2 className="h-3.5 w-3.5" />}
        >
          Revoke key
        </Button>
      </div>

      {/* Live async interaction row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--text)]">Live shimmer state</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Click to run a 1.5s deployment transition
          </div>
        </div>
        <Button
          variant={deployState === 'done' ? 'secondary' : 'primary'}
          size="sm"
          loading={deployState === 'loading'}
          loadingText="Deploying..."
          onClick={triggerDeploy}
          leadingIcon={
            deployState === 'done' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )
          }
          className={cn(
            deployState === 'done' &&
              'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          )}
        >
          {deployState === 'done' ? 'Deployed' : 'Deploy run'}
        </Button>
      </div>
    </div>
  );
}
