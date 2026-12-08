import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  Terminal,
  FileCode,
  Shield,
  Sparkles,
  Layers,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  badge?: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'pill' | 'underline';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  variant = 'pill',
  size = 'md',
  fullWidth = false,
  ariaLabel = 'View selector',
  className,
}: SegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Map<T, HTMLButtonElement>>(new Map());
  const [indicator, setIndicator] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const activeBtn = buttonRefs.current.get(value);
    if (!activeBtn) return;
    setIndicator({
      x: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, options, variant, size]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure]);

  const enabledOptions = options.filter((o) => !o.disabled);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (enabledOptions.length === 0) return;
    const currentIdx = enabledOptions.findIndex((o) => o.value === value);
    let nextOption: SegmentedOption<T> | undefined;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextOption = enabledOptions[(currentIdx + 1) % enabledOptions.length];
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextOption =
        enabledOptions[(currentIdx - 1 + enabledOptions.length) % enabledOptions.length];
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextOption = enabledOptions[0];
    } else if (e.key === 'End') {
      e.preventDefault();
      nextOption = enabledOptions[enabledOptions.length - 1];
    }

    if (nextOption) {
      onChange(nextOption.value);
      buttonRefs.current.get(nextOption.value)?.focus();
    }
  };

  const isPill = variant === 'pill';

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative inline-flex items-center max-w-full overflow-x-auto aui-scroll',
        fullWidth && 'w-full',
        isPill
          ? 'rounded-xl bg-[var(--muted-bg)] p-1 border border-[var(--border)]/70'
          : 'border-b border-[var(--border)] gap-1',
        className
      )}
    >
      {/* Smooth gliding CSS transform indicator */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute left-0 transition-transform duration-200',
          isPill
            ? 'top-1 bottom-1 rounded-[9px] bg-[var(--card)] border border-[var(--border)]/80 shadow-[var(--shadow-card)]'
            : 'bottom-0 h-[2px] rounded-full bg-[var(--text)]',
          indicator.ready ? 'opacity-100' : 'opacity-0'
        )}
        style={{
          width: `${indicator.width}px`,
          transform: `translateX(${indicator.x}px)`,
          transitionProperty: 'transform, width, opacity',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              if (el) buttonRefs.current.set(opt.value, el);
              else buttonRefs.current.delete(opt.value);
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-colors cursor-pointer select-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg',
              fullWidth && 'flex-1',
              size === 'sm' ? 'text-[12px] px-2.5' : 'text-[12.5px] px-3',
              isPill
                ? size === 'sm'
                  ? 'py-1'
                  : 'py-1.5'
                : size === 'sm'
                  ? 'py-2'
                  : 'py-2.5',
              isActive
                ? 'text-[var(--text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]',
              opt.disabled && 'opacity-40 pointer-events-none'
            )}
          >
            {opt.icon && (
              <span
                className={cn(
                  'shrink-0 transition-colors',
                  isActive ? 'text-[var(--text)]' : 'text-[var(--text-subtle)]'
                )}
              >
                {opt.icon}
              </span>
            )}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  'inline-flex items-center justify-center rounded-full px-1.5 py-0.25 font-mono text-[10.5px] tabular-nums leading-tight',
                  isActive
                    ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                    : 'bg-[var(--muted-bg)]/70 text-[var(--text-subtle)]'
                )}
              >
                {opt.count}
              </span>
            )}
            {opt.badge && (
              <span className="inline-flex items-center rounded-full bg-[var(--accent-soft)] px-1.5 py-0.25 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--accent)] leading-tight">
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

type RunTab = 'overview' | 'traces' | 'diffs' | 'checks';
type TimeWindow = '1h' | '24h' | '7d' | '30d';

const TAB_DETAILS: Record<
  RunTab,
  { title: string; metric: string; note: string }
> = {
  overview: {
    title: 'Execution Overview',
    metric: '99.2% success',
    note: 'All 4 autonomous workers are operating within latency and token budgets.',
  },
  traces: {
    title: 'Tool & LLM Traces',
    metric: '18 spans captured',
    note: 'Inspect structured tool calls, prompt caching hit rates, and retry boundaries.',
  },
  diffs: {
    title: 'Workspace Patch Diffs',
    metric: '+142 / -38 lines',
    note: 'Review staged file edits across 5 TypeScript modules before committing.',
  },
  checks: {
    title: 'Guardrail & Policy Checks',
    metric: '6 / 6 passed',
    note: 'Zero secret exposures, sandbox egress clean, strict schema validation passing.',
  },
};

export default function SegmentedControlDemo() {
  const [pillTab, setPillTab] = useState<RunTab>('traces');
  const [underlineTab, setUnderlineTab] = useState<RunTab>('overview');
  const [windowVal, setWindowVal] = useState<TimeWindow>('24h');

  const pillOptions: SegmentedOption<RunTab>[] = [
    { value: 'overview', label: 'Overview', icon: <Activity className="w-3.5 h-3.5" /> },
    { value: 'traces', label: 'Traces', icon: <Terminal className="w-3.5 h-3.5" />, count: 18 },
    { value: 'diffs', label: 'Diffs', icon: <FileCode className="w-3.5 h-3.5" />, count: 5 },
    { value: 'checks', label: 'Checks', icon: <Shield className="w-3.5 h-3.5" />, badge: 'Pass' },
  ];

  const underlineOptions: SegmentedOption<RunTab>[] = [
    { value: 'overview', label: 'Summary', icon: <Layers className="w-3.5 h-3.5" /> },
    { value: 'traces', label: 'Live Stream', icon: <Sparkles className="w-3.5 h-3.5" />, badge: 'New' },
    { value: 'diffs', label: 'Artifacts', count: 12 },
    { value: 'checks', label: 'Audit', icon: <CheckCircle2 className="w-3.5 h-3.5" />, count: 6 },
  ];

  const windowOptions: SegmentedOption<TimeWindow>[] = [
    { value: '1h', label: '1h', icon: <Clock className="w-3 h-3" /> },
    { value: '24h', label: '24h' },
    { value: '7d', label: '7d' },
    { value: '30d', label: '30d' },
  ];

  const activeInfo = TAB_DETAILS[pillTab];

  return (
    <div className="w-full max-w-[660px] mx-auto rounded-[var(--radius-panel)] bg-[var(--panel)] border border-[var(--panel-stroke)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-5">
      {/* Raised Pill Variant */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-[var(--text-muted)]">
            Raised Pill Variant
          </span>
          <SegmentedControl
            variant="pill"
            size="sm"
            options={windowOptions}
            value={windowVal}
            onChange={setWindowVal}
            ariaLabel="Time window"
          />
        </div>

        <div>
          <SegmentedControl
            variant="pill"
            options={pillOptions}
            value={pillTab}
            onChange={setPillTab}
            ariaLabel="Run inspector sections"
          />
        </div>

        <div className="rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] px-3.5 py-3 shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--text)]">{activeInfo.title}</p>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">{activeInfo.note}</p>
          </div>
          <span className="inline-flex items-center rounded-full bg-[var(--muted-bg)] border border-[var(--border)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text)] tabular-nums shrink-0">
            {activeInfo.metric} · {windowVal}
          </span>
        </div>
      </div>

      {/* Underline Variant */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-[var(--text-muted)]">
            Underline Variant
          </span>
          <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
            ← → Arrow keys supported
          </span>
        </div>

        <div className="rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] px-3.5 pt-1 pb-3 shadow-[var(--shadow-card)]">
          <SegmentedControl
            variant="underline"
            options={underlineOptions}
            value={underlineTab}
            onChange={setUnderlineTab}
            ariaLabel="Underline view tabs"
            className="w-full"
          />
          <div className="pt-3 flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>
              Viewing <strong className="font-medium text-[var(--text)]">{TAB_DETAILS[underlineTab].title}</strong>
            </span>
            <span className="font-mono text-[11px] text-[var(--accent)] tabular-nums">
              {TAB_DETAILS[underlineTab].metric}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
