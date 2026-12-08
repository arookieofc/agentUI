import React, { useState } from 'react';
import {
  Copy,
  Edit3,
  Play,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
  Redo2,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical';
  label?: React.ReactNode;
  labelAlign?: 'center' | 'start' | 'end';
  decorative?: boolean;
  variant?: 'solid' | 'dashed';
  className?: string;
}

export const Separator: React.FC<SeparatorProps> = ({
  orientation = 'horizontal',
  label,
  labelAlign = 'center',
  decorative = false,
  variant = 'solid',
  className,
}) => {
  const ariaProps = decorative
    ? { 'aria-hidden': true as const, role: 'none' as const }
    : { role: 'separator' as const, 'aria-orientation': orientation };

  if (orientation === 'vertical') {
    return (
      <div
        {...ariaProps}
        className={cn(
          'inline-block shrink-0 self-stretch w-px min-h-[14px]',
          variant === 'dashed'
            ? 'border-l border-dashed border-[var(--border)] bg-transparent'
            : 'bg-[var(--border)]',
          className
        )}
      />
    );
  }

  if (label !== undefined && label !== null && label !== '') {
    const lineClass = cn(
      'h-px flex-1',
      variant === 'dashed'
        ? 'border-t border-dashed border-[var(--border)]'
        : 'bg-[var(--border)]'
    );

    return (
      <div
        {...ariaProps}
        className={cn('flex w-full items-center gap-3 select-none', className)}
      >
        {labelAlign !== 'start' && <span className={lineClass} />}
        <span className="shrink-0 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
          {label}
        </span>
        {labelAlign !== 'end' && <span className={lineClass} />}
      </div>
    );
  }

  return (
    <div
      {...ariaProps}
      className={cn(
        'w-full shrink-0 h-px',
        variant === 'dashed'
          ? 'border-t border-dashed border-[var(--border)] bg-transparent'
          : 'bg-[var(--border)]',
        className
      )}
    />
  );
};

export default function SeparatorDemo() {
  const [variant, setVariant] = useState<'solid' | 'dashed'>('solid');
  const [decorative, setDecorative] = useState(false);
  const [lastAction, setLastAction] = useState<string>('Run prompt');

  return (
    <div className="w-full space-y-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]">
      {/* Interactive Property Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
            {(['solid', 'dashed'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-all',
                  variant === v
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDecorative((d) => !d)}
            className={cn(
              'rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors',
              decorative
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            {decorative ? 'aria-hidden="true"' : 'role="separator"'}
          </button>
        </div>

        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          Last: {lastAction}
        </span>
      </div>

      {/* 1. Vertical Separators Inside Toolbar */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-[var(--text-muted)]">
          Vertical toolbar dividers
        </div>
        <div className="inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] p-1.5">
          <button
            type="button"
            onClick={() => setLastAction('Run prompt')}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors"
          >
            <Play className="h-3.5 w-3.5 text-[#1d93d2]" />
            Run
          </button>
          <button
            type="button"
            onClick={() => setLastAction('Auto-refine')}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-500" />
            Refine
          </button>

          <Separator
            orientation="vertical"
            variant={variant}
            decorative={decorative}
            className="mx-1 my-0.5 h-4"
          />

          <button
            type="button"
            onClick={() => setLastAction('Undo')}
            aria-label="Undo"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setLastAction('Redo')}
            aria-label="Redo"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <Separator
            orientation="vertical"
            variant={variant}
            decorative={decorative}
            className="mx-1 my-0.5 h-4"
          />

          <button
            type="button"
            onClick={() => setLastAction('Edit')}
            aria-label="Edit"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setLastAction('Duplicate')}
            aria-label="Duplicate"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setLastAction('Share')}
            aria-label="Share"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>

          <Separator
            orientation="vertical"
            variant={variant}
            decorative={decorative}
            className="mx-1 my-0.5 h-4"
          />

          <button
            type="button"
            onClick={() => setLastAction('Delete draft')}
            aria-label="Delete"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-rose-500 hover:bg-rose-500/10 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Plain Horizontal Hairline */}
      <Separator variant={variant} decorative={decorative} />

      {/* 3. Labeled Horizontal Separators in Timeline / Feed */}
      <div className="space-y-3">
        <Separator label="Earlier" variant={variant} decorative={decorative} />
        <div className="flex items-center justify-between rounded-lg bg-[var(--preview)] px-3 py-2 text-[12px]">
          <span className="text-[var(--text)]">Deployed eval-suite v2.4</span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">Yesterday</span>
        </div>

        <Separator label="Today" variant={variant} decorative={decorative} />
        <div className="flex items-center justify-between rounded-lg bg-[var(--preview)] px-3 py-2 text-[12px]">
          <span className="text-[var(--text)]">Agent sandbox latency dropped 18%</span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">11:40 AM</span>
        </div>

        <Separator label="or" variant={variant} decorative={decorative} />
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setLastAction('Continue with SSO')}
            className="aui-btn-primary rounded-lg px-3.5 py-1.5 text-[12px] font-medium"
          >
            Continue with Workspace SSO
          </button>
        </div>
      </div>
    </div>
  );
}
