import React, { useRef, useState } from 'react';
import { Code2, Database, FileText, Globe, Layers, Shield, Sparkles, Terminal } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ToggleGroupOption {
  value: string;
  label?: string;
  icon?: React.ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
}

export interface ToggleGroupProps {
  options: ToggleGroupOption[];
  type?: 'single' | 'multiple';
  value: string[];
  onChange: (next: string[]) => void;
  variant?: 'tray' | 'chips';
  size?: 'sm' | 'md';
  allowEmpty?: boolean;
  ariaLabel?: string;
  className?: string;
}

export const ToggleGroup: React.FC<ToggleGroupProps> = ({
  options,
  type = 'multiple',
  value,
  onChange,
  variant = 'tray',
  size = 'md',
  allowEmpty = true,
  ariaLabel = 'Toggle options',
  className,
}) => {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const firstActiveIndex = Math.max(
    0,
    options.findIndex((o) => !o.disabled && value.includes(o.value))
  );
  const [focusedIndex, setFocusedIndex] = useState<number>(firstActiveIndex);

  const toggleItem = (optValue: string) => {
    const isSelected = value.includes(optValue);
    if (type === 'single') {
      if (isSelected) {
        if (allowEmpty) onChange([]);
      } else {
        onChange([optValue]);
      }
      return;
    }

    if (isSelected) {
      if (!allowEmpty && value.length <= 1) return;
      onChange(value.filter((v) => v !== optValue));
    } else {
      onChange([...value, optValue]);
    }
  };

  const moveFocus = (startIdx: number, delta: number) => {
    const len = options.length;
    for (let step = 1; step <= len; step++) {
      const candidate = (startIdx + delta * step + len) % len;
      if (!options[candidate]?.disabled) {
        setFocusedIndex(candidate);
        buttonRefs.current[candidate]?.focus();
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(idx, 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      moveFocus(idx, -1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      const first = options.findIndex((o) => !o.disabled);
      if (first >= 0) {
        setFocusedIndex(first);
        buttonRefs.current[first]?.focus();
      }
    } else if (e.key === 'End') {
      e.preventDefault();
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i]?.disabled) {
          setFocusedIndex(i);
          buttonRefs.current[i]?.focus();
          break;
        }
      }
    }
  };

  const safeTabIndex = options[focusedIndex]?.disabled
    ? Math.max(0, options.findIndex((o) => !o.disabled))
    : focusedIndex;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-wrap items-center',
        variant === 'tray'
          ? 'rounded-[10px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5 gap-0.5'
          : 'gap-1.5',
        className
      )}
    >
      {options.map((opt, idx) => {
        const selected = value.includes(opt.value);
        const iconOnly = Boolean(opt.icon && !opt.label);

        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            disabled={opt.disabled}
            aria-pressed={selected}
            aria-label={opt.ariaLabel ?? opt.label ?? opt.value}
            tabIndex={idx === safeTabIndex ? 0 : -1}
            onFocus={() => setFocusedIndex(idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            onClick={() => toggleItem(opt.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 select-none cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
              'disabled:opacity-40 disabled:pointer-events-none',
              size === 'sm'
                ? iconOnly
                  ? 'h-7 w-7 text-xs'
                  : 'h-7 px-2.5 text-xs'
                : iconOnly
                  ? 'h-8 w-8 text-[13px]'
                  : 'h-8 px-3 text-xs',
              variant === 'tray'
                ? cn(
                    'rounded-[8px]',
                    selected
                      ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  )
                : cn(
                    'rounded-full border',
                    selected
                      ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                  )
            )}
          >
            {opt.icon && <span className="inline-flex shrink-0 items-center">{opt.icon}</span>}
            {opt.label && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
};

const TOOL_OPTIONS: ToggleGroupOption[] = [
  { value: 'web', label: 'Web', icon: <Globe className="h-3.5 w-3.5" /> },
  { value: 'code', label: 'Code', icon: <Code2 className="h-3.5 w-3.5" /> },
  { value: 'files', label: 'Files', icon: <FileText className="h-3.5 w-3.5" /> },
  { value: 'sql', label: 'SQL', icon: <Database className="h-3.5 w-3.5" /> },
];

const VIEW_OPTIONS: ToggleGroupOption[] = [
  { value: 'summary', label: 'Summary', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { value: 'layers', label: 'Traces', icon: <Layers className="h-3.5 w-3.5" /> },
  { value: 'shell', label: 'Shell', icon: <Terminal className="h-3.5 w-3.5" /> },
  { value: 'guard', label: 'Safety', icon: <Shield className="h-3.5 w-3.5" /> },
];

export default function ToggleGroupDemo() {
  const [tools, setTools] = useState<string[]>(['web', 'code']);
  const [focusView, setFocusView] = useState<string[]>(['summary']);
  const [iconOnlySelection, setIconOnlySelection] = useState<string[]>(['code', 'files']);

  return (
    <div className="w-full space-y-3.5 rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
      {/* Multi-select Tray */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--text)]">Agent tools (multi-select tray)</span>
          <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
            {tools.length} enabled
          </span>
        </div>
        <ToggleGroup
          type="multiple"
          variant="tray"
          options={TOOL_OPTIONS}
          value={tools}
          onChange={setTools}
          ariaLabel="Enabled agent tools"
        />
      </div>

      {/* Single-select Clearable Chips */}
      <div className="space-y-1.5 border-t border-[var(--panel-stroke)] pt-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--text)]">Inspector filter (single, clearable chips)</span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {focusView[0] ? `Active: ${focusView[0]}` : 'Cleared'}
          </span>
        </div>
        <ToggleGroup
          type="single"
          variant="chips"
          allowEmpty
          options={VIEW_OPTIONS}
          value={focusView}
          onChange={setFocusView}
          ariaLabel="Inspector filter"
        />
      </div>

      {/* Icon-only tray + keyboard tip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--panel-stroke)] pt-3">
        <ToggleGroup
          type="multiple"
          variant="tray"
          size="sm"
          options={TOOL_OPTIONS.map((o) => ({
            value: o.value,
            icon: o.icon,
            ariaLabel: o.label,
          }))}
          value={iconOnlySelection}
          onChange={setIconOnlySelection}
          ariaLabel="Compact tool icons"
        />
        <span className="text-[11px] text-[var(--text-subtle)]">
          Tab once, then use ← → arrows
        </span>
      </div>
    </div>
  );
}
