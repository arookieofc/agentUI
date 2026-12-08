import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, ArrowRight, GitCompare } from 'lucide-react';
import { cn } from '../../lib/utils';

export type CompareMode = 'previous_period' | 'previous_year';

export interface DateRangeValue {
  start: Date;
  end: Date;
  compareEnabled: boolean;
  compareMode: CompareMode;
}

export interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  className?: string;
}

interface PresetDef {
  id: string;
  label: string;
  getRange: (today: Date) => { start: Date; end: Date };
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function diffDays(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86_400_000);
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatShort(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCompact(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function buildMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const offset = first.getDay();
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const PRESETS: PresetDef[] = [
  {
    id: 'last-7',
    label: 'Last 7 days',
    getRange: (today) => ({ start: addDays(today, -6), end: today }),
  },
  {
    id: 'last-30',
    label: 'Last 30 days',
    getRange: (today) => ({ start: addDays(today, -29), end: today }),
  },
  {
    id: 'this-quarter',
    label: 'This quarter',
    getRange: (today) => {
      const qMonth = Math.floor(today.getMonth() / 3) * 3;
      return { start: new Date(today.getFullYear(), qMonth, 1), end: today };
    },
  },
  {
    id: 'ytd',
    label: 'Year to date',
    getRange: (today) => ({ start: new Date(today.getFullYear(), 0, 1), end: today }),
  },
];

function computeCompareRange(start: Date, end: Date, mode: CompareMode): { start: Date; end: Date } {
  if (mode === 'previous_year') {
    return {
      start: new Date(start.getFullYear() - 1, start.getMonth(), start.getDate()),
      end: new Date(end.getFullYear() - 1, end.getMonth(), end.getDate()),
    };
  }
  const span = diffDays(start, end) + 1;
  return {
    start: addDays(start, -span),
    end: addDays(start, -1),
  };
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  className,
}) => {
  const today = useMemo(() => startOfDay(new Date()), []);
  // Left month defaults to month before end so two side-by-side months show recent context
  const [baseMonth, setBaseMonth] = useState(() => {
    const prev = new Date(value.end.getFullYear(), value.end.getMonth() - 1, 1);
    return { year: prev.getFullYear(), month: prev.getMonth() };
  });

  // Two-click range selection state
  const [draftStart, setDraftStart] = useState<Date | null>(null);
  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  const rightMonth = useMemo(() => {
    const next = new Date(baseMonth.year, baseMonth.month + 1, 1);
    return { year: next.getFullYear(), month: next.getMonth() };
  }, [baseMonth]);

  const previewRange = useMemo(() => {
    if (draftStart && hoverDate) {
      return hoverDate >= draftStart
        ? { start: draftStart, end: hoverDate }
        : { start: hoverDate, end: draftStart };
    }
    if (draftStart) {
      return { start: draftStart, end: draftStart };
    }
    return { start: value.start, end: value.end };
  }, [draftStart, hoverDate, value.start, value.end]);

  const compareRange = useMemo(
    () => computeCompareRange(previewRange.start, previewRange.end, value.compareMode),
    [previewRange.start, previewRange.end, value.compareMode]
  );

  const activePresetId = useMemo(() => {
    if (draftStart) return null;
    for (const p of PRESETS) {
      const r = p.getRange(today);
      if (isSameDay(r.start, value.start) && isSameDay(r.end, value.end)) {
        return p.id;
      }
    }
    return null;
  }, [draftStart, today, value.start, value.end]);

  const handleDayClick = (day: Date) => {
    if (!draftStart) {
      setDraftStart(day);
      setHoverDate(day);
    } else {
      const [start, end] = day >= draftStart ? [draftStart, day] : [day, draftStart];
      setDraftStart(null);
      setHoverDate(null);
      onChange({ ...value, start, end });
    }
  };

  const applyPreset = (preset: PresetDef) => {
    const { start, end } = preset.getRange(today);
    setDraftStart(null);
    setHoverDate(null);
    const left = new Date(end.getFullYear(), end.getMonth() - 1, 1);
    setBaseMonth({ year: left.getFullYear(), month: left.getMonth() });
    onChange({ ...value, start, end });
  };

  const shiftMonths = (delta: number) => {
    const next = new Date(baseMonth.year, baseMonth.month + delta, 1);
    setBaseMonth({ year: next.getFullYear(), month: next.getMonth() });
  };

  const spanDays = diffDays(previewRange.start, previewRange.end) + 1;

  const renderMonth = (year: number, month: number, showPrev: boolean, showNext: boolean) => {
    const days = buildMonthGrid(year, month);
    const title = new Date(year, month, 1).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });

    return (
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center justify-between px-0.5">
          {showPrev ? (
            <button
              type="button"
              onClick={() => shiftMonths(-1)}
              aria-label="Previous month"
              className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="h-6 w-6" />
          )}
          <span className="text-[12px] font-semibold text-[var(--text)]">{title}</span>
          {showNext ? (
            <button
              type="button"
              onClick={() => shiftMonths(1)}
              aria-label="Next month"
              className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="h-6 w-6" />
          )}
        </div>

        <div className="mb-1 grid grid-cols-7 text-center">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="py-0.5 text-[10px] font-medium text-[var(--text-subtle)]"
            >
              {wd}
            </div>
          ))}
        </div>

        <div
          className="grid grid-cols-7 gap-y-0.5"
          onMouseLeave={() => {
            if (draftStart) setHoverDate(null);
          }}
        >
          {days.map((day) => {
            const inMonth = day.getMonth() === month;
            const isStart = isSameDay(day, previewRange.start);
            const isEnd = isSameDay(day, previewRange.end);
            const inRange = day > previewRange.start && day < previewRange.end;
            const isCompare =
              value.compareEnabled &&
              day >= compareRange.start &&
              day <= compareRange.end &&
              !isStart &&
              !isEnd &&
              !inRange;
            const isToday = isSameDay(day, today);

            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => handleDayClick(day)}
                onMouseEnter={() => {
                  if (draftStart) setHoverDate(day);
                }}
                className={cn(
                  'relative flex h-7 w-full items-center justify-center text-[11.5px] tabular-nums transition',
                  !inMonth && 'opacity-35',
                  isStart && isEnd && 'rounded-md bg-[var(--accent)] font-semibold text-white',
                  isStart && !isEnd && 'rounded-l-md bg-[var(--accent)] font-semibold text-white',
                  isEnd && !isStart && 'rounded-r-md bg-[var(--accent)] font-semibold text-white',
                  inRange &&
                    (draftStart
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-y border-dashed border-[var(--accent)]/40'
                      : 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'),
                  isCompare && 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
                  !isStart && !isEnd && !inRange && !isCompare && 'rounded-md text-[var(--text)] hover:bg-[var(--hover-bg)]'
                )}
              >
                <span>{day.getDate()}</span>
                {isToday && !isStart && !isEnd && (
                  <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Top selected range summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-[12px]">
          <Calendar className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
          <span className="font-semibold text-[var(--text)] tabular-nums">
            {formatShort(previewRange.start)}
          </span>
          <ArrowRight className="h-3 w-3 text-[var(--text-subtle)]" />
          <span className="font-semibold text-[var(--text)] tabular-nums">
            {formatShort(previewRange.end)}
          </span>
        </div>
        <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)] tabular-nums">
          {draftStart ? 'Click end date' : `${spanDays} ${spanDays === 1 ? 'day' : 'days'}`}
        </span>
      </div>

      {/* Main layout: presets sidebar + dual month calendars */}
      <div className="flex flex-col sm:flex-row">
        {/* Quick presets sidebar */}
        <div className="flex sm:w-[136px] shrink-0 flex-row sm:flex-col gap-1 overflow-x-auto border-b sm:border-b-0 sm:border-r border-[var(--border)] bg-[var(--preview)] p-2">
          <div className="hidden sm:block px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Presets
          </div>
          {PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={cn(
                  'shrink-0 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium transition',
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Side-by-side calendars */}
        <div className="flex-1 p-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderMonth(baseMonth.year, baseMonth.month, true, false)}
            {renderMonth(rightMonth.year, rightMonth.month, false, true)}
          </div>
        </div>
      </div>

      {/* Compare footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--panel)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={value.compareEnabled}
            onClick={() =>
              onChange({ ...value, compareEnabled: !value.compareEnabled })
            }
            className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--text)]"
          >
            <span
              className={cn(
                'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
                value.compareEnabled ? 'bg-violet-500' : 'bg-[var(--border)]'
              )}
            >
              <span
                className={cn(
                  'h-3 w-3 rounded-full bg-white shadow-xs transition-transform',
                  value.compareEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                )}
              />
            </span>
            <span className="inline-flex items-center gap-1">
              <GitCompare className="h-3.5 w-3.5 text-violet-500" />
              Compare
            </span>
          </button>

          {value.compareEnabled && (
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5 text-[11px]">
              {(
                [
                  { id: 'previous_period', label: 'Previous period' },
                  { id: 'previous_year', label: 'Previous year' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...value, compareMode: opt.id })}
                  className={cn(
                    'rounded-md px-2 py-0.5 font-medium transition',
                    value.compareMode === opt.id
                      ? 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {value.compareEnabled && (
          <span className="text-[11px] text-violet-600 dark:text-violet-400 tabular-nums font-medium">
            vs {formatCompact(compareRange.start)} – {formatShort(compareRange.end)}
          </span>
        )}
      </div>
    </div>
  );
};

export default function DateRangePickerDemo() {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [range, setRange] = useState<DateRangeValue>({
    start: addDays(today, -6),
    end: today,
    compareEnabled: true,
    compareMode: 'previous_period',
  });

  return (
    <div className="w-full max-w-[660px] mx-auto">
      <DateRangePicker value={range} onChange={setRange} />
    </div>
  );
}
