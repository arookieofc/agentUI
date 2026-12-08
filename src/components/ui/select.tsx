import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Cpu, Globe, Shield, Sparkles, Terminal, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

export interface SelectProps {
  label?: string;
  hint?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  hint,
  options,
  value,
  onChange,
  placeholder = 'Select an option…',
  disabled = false,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const [highlightStyle, setHighlightStyle] = useState<{
    top: number;
    height: number;
    opacity: number;
  }>({ top: 0, height: 0, opacity: 0 });
  const [typeAheadQuery, setTypeAheadQuery] = useState('');

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const typeAheadTimerRef = useRef<number | null>(null);

  const selectedOption = options.find((o) => o.value === value);

  // Smart positioning based on viewport space
  const computePlacement = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedMenuHeight = Math.min(options.length * 52 + 16, 280);
    if (spaceBelow < estimatedMenuHeight && rect.top > spaceBelow) {
      setPlacement('top');
    } else {
      setPlacement('bottom');
    }
  }, [options.length]);

  const openMenu = useCallback(() => {
    if (disabled) return;
    computePlacement();
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    setActiveIndex(idx >= 0 ? idx : options.findIndex((o) => !o.disabled));
    setOpen(true);
  }, [computePlacement, disabled, options, value]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setTypeAheadQuery('');
  }, []);

  // Measure gliding highlight pill
  const updateHighlight = useCallback(() => {
    if (!open || activeIndex < 0) {
      setHighlightStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const target = optionRefs.current[activeIndex];
    const list = listRef.current;
    if (!target || !list) return;
    setHighlightStyle({
      top: target.offsetTop,
      height: target.offsetHeight,
      opacity: 1,
    });
  }, [open, activeIndex]);

  useLayoutEffect(() => {
    updateHighlight();
  }, [updateHighlight]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    const handleScrollOrResize = () => computePlacement();
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, closeMenu, computePlacement]);

  useEffect(() => {
    return () => {
      if (typeAheadTimerRef.current) window.clearTimeout(typeAheadTimerRef.current);
    };
  }, []);

  const moveActive = (delta: number) => {
    const enabledIndices = options
      .map((o, i) => (o.disabled ? -1 : i))
      .filter((i) => i >= 0);
    if (enabledIndices.length === 0) return;
    const currentPos = enabledIndices.indexOf(activeIndex);
    const nextPos =
      currentPos === -1
        ? 0
        : (currentPos + delta + enabledIndices.length) % enabledIndices.length;
    const nextIdx = enabledIndices[nextPos];
    setActiveIndex(nextIdx);
    optionRefs.current[nextIdx]?.scrollIntoView({ block: 'nearest' });
  };

  const handleTypeAhead = (char: string) => {
    const nextQuery = (typeAheadQuery + char).toLowerCase();
    setTypeAheadQuery(nextQuery);
    if (typeAheadTimerRef.current) window.clearTimeout(typeAheadTimerRef.current);
    typeAheadTimerRef.current = window.setTimeout(() => setTypeAheadQuery(''), 650);

    const matchIdx = options.findIndex(
      (o) => !o.disabled && o.label.toLowerCase().startsWith(nextQuery)
    );
    const fallbackIdx =
      matchIdx >= 0
        ? matchIdx
        : options.findIndex(
            (o) => !o.disabled && o.label.toLowerCase().includes(nextQuery)
          );

    if (fallbackIdx >= 0) {
      if (open) {
        setActiveIndex(fallbackIdx);
        optionRefs.current[fallbackIdx]?.scrollIntoView({ block: 'nearest' });
      } else {
        onChange(options[fallbackIdx].value);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) openMenu();
      else moveActive(1);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) openMenu();
      else moveActive(-1);
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        openMenu();
      } else if (activeIndex >= 0 && !options[activeIndex]?.disabled) {
        onChange(options[activeIndex].value);
        closeMenu();
        triggerRef.current?.focus();
      }
      return;
    }

    if (e.key === 'Home' && open) {
      e.preventDefault();
      const first = options.findIndex((o) => !o.disabled);
      if (first >= 0) setActiveIndex(first);
      return;
    }

    if (e.key === 'End' && open) {
      e.preventDefault();
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i].disabled) {
          setActiveIndex(i);
          break;
        }
      }
      return;
    }

    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      handleTypeAhead(e.key);
    }
  };

  return (
    <div ref={rootRef} className={cn('relative w-full', className)} onKeyDown={handleKeyDown}>
      {label && (
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-[var(--text)]">{label}</label>
          {typeAheadQuery && open && (
            <span className="font-mono text-[10px] rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent)]">
              match: “{typeAheadQuery}”
            </span>
          )}
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => (open ? closeMenu() : openMenu())}
        className={cn(
          'flex w-full items-center justify-between gap-2.5 rounded-[11px] border bg-[var(--card)] px-3 py-2.5 text-left text-sm transition-all duration-150 shadow-[var(--shadow-card)] outline-none cursor-pointer',
          open
            ? 'border-[var(--accent)] ring-[3px] ring-[var(--accent-soft)]'
            : 'border-[var(--border)] hover:border-[var(--focus-ring)] focus-visible:border-[var(--accent)] focus-visible:ring-[3px] focus-visible:ring-[var(--accent-soft)]',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selectedOption?.icon && (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--muted-bg)] text-[var(--text)]">
              {selectedOption.icon}
            </span>
          )}
          <span className="min-w-0">
            <span
              className={cn(
                'block truncate text-xs font-medium leading-tight',
                selectedOption ? 'text-[var(--text)]' : 'text-[var(--text-subtle)]'
              )}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
            {selectedOption?.description && (
              <span className="block truncate text-[11px] text-[var(--text-muted)] mt-0.5 leading-tight">
                {selectedOption.description}
              </span>
            )}
          </span>
        </span>

        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200',
            open && 'rotate-180 text-[var(--text)]'
          )}
        />
      </button>

      {hint && !open && (
        <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{hint}</p>
      )}

      {/* Dropdown Popover */}
      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute left-0 right-0 z-40 rounded-[13px] border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-pop)] animate-aui-fade-up',
            placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          )}
        >
          <div
            ref={listRef}
            className="relative max-h-64 overflow-y-auto aui-scroll"
          >
            {/* Gliding Hover / Keyboard Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 rounded-[9px] bg-[var(--hover-bg)] transition-[transform,height,opacity] duration-150 ease-out"
              style={{
                transform: `translateY(${highlightStyle.top}px)`,
                height: `${highlightStyle.height}px`,
                opacity: highlightStyle.opacity,
              }}
            />

            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => {
                    if (!opt.disabled) setActiveIndex(idx);
                  }}
                  onClick={() => {
                    if (opt.disabled) return;
                    onChange(opt.value);
                    closeMenu();
                    triggerRef.current?.focus();
                  }}
                  className={cn(
                    'relative z-10 flex w-full items-center justify-between gap-2.5 rounded-[9px] px-2.5 py-2 text-left transition-colors cursor-pointer',
                    opt.disabled && 'opacity-45 cursor-not-allowed'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {opt.icon && (
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)]',
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        )}
                      >
                        {opt.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-medium text-[var(--text)]">
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span className="rounded-full bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <p className="truncate text-[11px] text-[var(--text-muted)] mt-0.5">
                          {opt.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const MODEL_OPTIONS: SelectOption[] = [
  {
    value: 'claude-sonnet',
    label: 'Sonnet 4.5',
    description: 'Balanced speed & deep reasoning for daily coding',
    badge: '200k',
    icon: <Sparkles className="h-3.5 w-3.5" />,
  },
  {
    value: 'opus-4',
    label: 'Opus 4.1',
    description: 'Maximum depth for architecture & hard refactors',
    badge: '200k',
    icon: <Cpu className="h-3.5 w-3.5" />,
  },
  {
    value: 'haiku-fast',
    label: 'Haiku Instant',
    description: 'Sub-second latency for routing & classification',
    badge: 'Fast',
    icon: <Zap className="h-3.5 w-3.5" />,
  },
  {
    value: 'local-sandbox',
    label: 'Local Sandbox',
    description: 'Zero-egress local weights on workstation GPU',
    badge: 'Offline',
    icon: <Shield className="h-3.5 w-3.5" />,
  },
];

const RUNTIME_OPTIONS: SelectOption[] = [
  {
    value: 'us-east',
    label: 'US East · Virginia',
    description: '18ms median edge RTT · auto-failover enabled',
    icon: <Globe className="h-3.5 w-3.5" />,
  },
  {
    value: 'eu-central',
    label: 'EU Central · Frankfurt',
    description: 'GDPR-isolated inference cluster · 24ms RTT',
    icon: <Shield className="h-3.5 w-3.5" />,
  },
  {
    value: 'local-cli',
    label: 'Local CLI Bridge',
    description: 'Direct terminal execution inside workspace',
    icon: <Terminal className="h-3.5 w-3.5" />,
  },
];

export default function SelectDemo() {
  const [model, setModel] = useState('claude-sonnet');
  const [runtime, setRuntime] = useState('us-east');

  return (
    <div className="w-full max-w-md mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-4">
      <Select
        label="Reasoning model"
        hint="Focus and type letters (e.g. “opus” or “haiku”) for type-ahead."
        options={MODEL_OPTIONS}
        value={model}
        onChange={setModel}
      />

      <Select
        label="Execution region"
        options={RUNTIME_OPTIONS}
        value={runtime}
        onChange={setRuntime}
      />
    </div>
  );
}
