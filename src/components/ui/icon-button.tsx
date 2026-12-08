import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Code2,
  Copy,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Pin,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type IconButtonVariant = 'ghost' | 'outlined' | 'solid';
export type IconButtonSize = 'sm' | 'md';

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  pressed?: boolean;
  tooltipSide?: 'top' | 'bottom';
}

const SIZE_STYLES: Record<IconButtonSize, string> = {
  sm: 'h-7 w-7 rounded-[7px]',
  md: 'h-9 w-9 rounded-[9px]',
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      icon,
      label,
      shortcut,
      variant = 'ghost',
      size = 'md',
      pressed,
      tooltipSide = 'top',
      className,
      disabled,
      type = 'button',
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) => {
    const [showTooltip, setShowTooltip] = useState(false);

    const variantClass = (() => {
      if (variant === 'solid') {
        return pressed
          ? 'bg-[var(--accent)] text-white shadow-[0_1px_2px_rgba(29,147,210,0.35)]'
          : 'aui-btn-primary';
      }
      if (variant === 'outlined') {
        return pressed
          ? 'border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] shadow-none'
          : 'border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] shadow-[var(--shadow-card)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]';
      }
      return pressed
        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
        : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]';
    })();

    return (
      <span className="relative inline-flex">
        <button
          ref={ref}
          type={type}
          disabled={disabled}
          aria-label={label}
          aria-pressed={pressed}
          onMouseEnter={(e) => {
            setShowTooltip(true);
            onMouseEnter?.(e);
          }}
          onMouseLeave={(e) => {
            setShowTooltip(false);
            onMouseLeave?.(e);
          }}
          onFocus={(e) => {
            setShowTooltip(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setShowTooltip(false);
            onBlur?.(e);
          }}
          className={cn(
            'inline-flex items-center justify-center shrink-0 transition-all duration-150 select-none cursor-pointer',
            'active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
            'disabled:pointer-events-none disabled:opacity-45',
            SIZE_STYLES[size],
            variantClass,
            className
          )}
          {...props}
        >
          {icon}
        </button>

        {/* Crisp tooltip */}
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-[7px] px-2 py-1 text-[11px] font-medium shadow-[var(--shadow-pop)] transition-all duration-150',
            'bg-neutral-900 text-neutral-50 dark:bg-neutral-100 dark:text-neutral-950',
            tooltipSide === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
            showTooltip && !disabled
              ? 'opacity-100 translate-y-0 scale-100'
              : tooltipSide === 'top'
                ? 'opacity-0 translate-y-1 scale-95'
                : 'opacity-0 -translate-y-1 scale-95'
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <span>{label}</span>
            {shortcut && (
              <span className="rounded bg-white/15 px-1 py-0.2 font-mono text-[10px] text-neutral-200 dark:bg-black/10 dark:text-neutral-700">
                {shortcut}
              </span>
            )}
          </span>
        </span>
      </span>
    );
  }
);

IconButton.displayName = 'IconButton';

export default function IconButtonDemo() {
  const [size, setSize] = useState<IconButtonSize>('md');
  const [bookmarked, setBookmarked] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [codeMode, setCodeMode] = useState(false);
  const [locked, setLocked] = useState(false);
  const [visible, setVisible] = useState(true);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = () => {
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
      {/* Header row */}
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--panel-stroke)] pb-3">
        <div>
          <div className="text-xs font-medium text-[var(--text)]">Hover any button for its label</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Toggle buttons carry pressed state &amp; aria-pressed
          </div>
        </div>
        <div className="inline-flex items-center rounded-[8px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
          {(['sm', 'md'] as IconButtonSize[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={cn(
                'rounded-[6px] px-2 py-0.5 text-xs font-medium uppercase cursor-pointer transition-all',
                size === s
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            Ghost toggles
          </span>
          <div className="flex items-center gap-1">
            <IconButton
              size={size}
              variant="ghost"
              label={bookmarked ? 'Remove bookmark' : 'Bookmark'}
              shortcut="B"
              pressed={bookmarked}
              onClick={() => setBookmarked((v) => !v)}
              icon={<Bookmark className={cn('h-4 w-4', bookmarked && 'fill-current')} />}
            />
            <IconButton
              size={size}
              variant="ghost"
              label={pinned ? 'Unpin thread' : 'Pin thread'}
              shortcut="P"
              pressed={pinned}
              onClick={() => setPinned((v) => !v)}
              icon={<Pin className={cn('h-4 w-4', pinned && 'fill-current')} />}
            />
            <IconButton
              size={size}
              variant="ghost"
              label={codeMode ? 'Exit code view' : 'Code view'}
              shortcut="C"
              pressed={codeMode}
              onClick={() => setCodeMode((v) => !v)}
              icon={<Code2 className="h-4 w-4" />}
            />
            <IconButton
              size={size}
              variant="ghost"
              label={visible ? 'Hide trace' : 'Show trace'}
              pressed={!visible}
              onClick={() => setVisible((v) => !v)}
              icon={visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            Outlined &amp; solid
          </span>
          <div className="flex items-center gap-1.5">
            <IconButton
              size={size}
              variant="outlined"
              label={copied ? 'Copied!' : 'Copy snippet'}
              onClick={handleCopy}
              pressed={copied}
              icon={
                copied ? (
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )
              }
            />
            <IconButton
              size={size}
              variant="outlined"
              label={locked ? 'Unlock edits' : 'Lock edits'}
              pressed={locked}
              onClick={() => setLocked((v) => !v)}
              icon={locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
            />
            <IconButton
              size={size}
              variant="outlined"
              label="Edit prompt"
              icon={<Edit3 className="h-4 w-4" />}
            />
            <IconButton
              size={size}
              variant="outlined"
              label="Refresh"
              icon={<RefreshCw className="h-4 w-4" />}
            />
            <IconButton
              size={size}
              variant="solid"
              label="Ask assistant"
              shortcut="⌘K"
              icon={<Sparkles className="h-4 w-4" />}
            />
            <IconButton
              size={size}
              variant="outlined"
              label="Settings"
              icon={<Settings className="h-4 w-4" />}
            />
            <IconButton
              size={size}
              variant="ghost"
              label="Delete"
              className="hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
              icon={<Trash2 className="h-4 w-4" />}
            />
          </div>
        </div>
      </div>

      {/* Live state strip */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
        <span>Active states:</span>
        {[
          bookmarked && 'Bookmarked',
          pinned && 'Pinned',
          codeMode && 'Code view',
          locked && 'Locked',
          !visible && 'Hidden',
        ]
          .filter(Boolean)
          .map((tag) => (
            <span
              key={String(tag)}
              className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]"
            >
              {tag}
            </span>
          ))}
        {!bookmarked && !pinned && !codeMode && !locked && visible && (
          <span className="text-[var(--text-subtle)]">None toggled</span>
        )}
      </div>
    </div>
  );
}
