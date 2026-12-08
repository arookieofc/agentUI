import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X, Globe } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface DatePickerProps {
  value: Date | null;
  onChange: (date: Date | null) => void;
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (date: Date) => boolean;
  locale?: string;
  weekStartsOn?: 0 | 1; // 0 = Sunday, 1 = Monday
  label?: string;
  placeholder?: string;
  defaultOpen?: boolean;
  className?: string;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

function getWeekdayLabels(locale: string, weekStartsOn: 0 | 1): string[] {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  // 2024-01-07 is a Sunday
  const baseSunday = new Date(2024, 0, 7);
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(baseSunday, (weekStartsOn + i) % 7);
    labels.push(fmt.format(day).slice(0, 2));
  }
  return labels;
}

function buildMonthGrid(year: number, month: number, weekStartsOn: 0 | 1): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const firstWeekday = firstOfMonth.getDay();
  const offset = (firstWeekday - weekStartsOn + 7) % 7;
  const gridStart = addDays(firstOfMonth, -offset);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(gridStart, i));
  }
  return days;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  minDate,
  maxDate,
  isDateDisabled,
  locale = 'en-US',
  weekStartsOn = 0,
  label = 'Scheduled release date',
  placeholder = 'Select a date...',
  defaultOpen = true,
  className,
}) => {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [open, setOpen] = useState(defaultOpen);
  const [viewYear, setViewYear] = useState((value ?? today).getFullYear());
  const [viewMonth, setViewMonth] = useState((value ?? today).getMonth());
  const [focusedDate, setFocusedDate] = useState<Date>(startOfDay(value ?? today));
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const checkDisabled = (d: Date): boolean => {
    const day = startOfDay(d);
    if (minDate && day < startOfDay(minDate)) return true;
    if (maxDate && day > startOfDay(maxDate)) return true;
    if (isDateDisabled && isDateDisabled(day)) return true;
    return false;
  };

  const weekdayLabels = useMemo(
    () => getWeekdayLabels(locale, weekStartsOn),
    [locale, weekStartsOn]
  );

  const monthDays = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, weekStartsOn),
    [viewYear, viewMonth, weekStartsOn]
  );

  const monthTitle = useMemo(() => {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
      new Date(viewYear, viewMonth, 1)
    );
  }, [locale, viewYear, viewMonth]);

  const formattedValue = useMemo(() => {
    if (!value) return '';
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(value);
  }, [locale, value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const moveFocusTo = (target: Date) => {
    const normalized = startOfDay(target);
    setFocusedDate(normalized);
    if (normalized.getFullYear() !== viewYear || normalized.getMonth() !== viewMonth) {
      setViewYear(normalized.getFullYear());
      setViewMonth(normalized.getMonth());
    }
  };

  const handleGridKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        moveFocusTo(addDays(focusedDate, -1));
        break;
      case 'ArrowRight':
        e.preventDefault();
        moveFocusTo(addDays(focusedDate, 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveFocusTo(addDays(focusedDate, -7));
        break;
      case 'ArrowDown':
        e.preventDefault();
        moveFocusTo(addDays(focusedDate, 7));
        break;
      case 'PageUp':
        e.preventDefault();
        moveFocusTo(new Date(focusedDate.getFullYear(), focusedDate.getMonth() - 1, focusedDate.getDate()));
        break;
      case 'PageDown':
        e.preventDefault();
        moveFocusTo(new Date(focusedDate.getFullYear(), focusedDate.getMonth() + 1, focusedDate.getDate()));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!checkDisabled(focusedDate)) {
          onChange(focusedDate);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={containerRef} className={cn('w-full max-w-[310px]', className)}>
      {label && (
        <div className="mb-1.5 text-[12px] font-medium text-[var(--text)]">{label}</div>
      )}

      {/* Text Field shell */}
      <div
        className={cn(
          'flex items-center gap-2 rounded-xl border bg-[var(--card)] px-3 py-2 shadow-[var(--shadow-card)] transition',
          open
            ? 'border-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
            : 'border-[var(--border)] hover:border-[var(--focus-ring)]'
        )}
      >
        <Calendar className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="min-w-0 flex-1 text-left text-[12.5px] tabular-nums outline-none"
        >
          {formattedValue ? (
            <span className="font-medium text-[var(--text)]">{formattedValue}</span>
          ) : (
            <span className="text-[var(--text-subtle)]">{placeholder}</span>
          )}
        </button>
        {value && (
          <button
            type="button"
            aria-label="Clear selected date"
            onClick={() => onChange(null)}
            className="rounded-md p-0.5 text-[var(--text-subtle)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Compact Month Calendar Card */}
      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className="mt-2 animate-aui-fade-up rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3 shadow-[var(--shadow-pop)]"
        >
          {/* Month navigation */}
          <div className="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[12.5px] font-semibold capitalize text-[var(--text)]">
              {monthTitle}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Locale-aware weekday header */}
          <div className="mb-1 grid grid-cols-7 text-center">
            {weekdayLabels.map((wd, i) => (
              <div
                key={`${wd}-${i}`}
                className="py-1 text-[10.5px] font-medium uppercase tracking-wider text-[var(--text-subtle)]"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div
            ref={gridRef}
            role="grid"
            tabIndex={0}
            onKeyDown={handleGridKeyDown}
            className="grid grid-cols-7 gap-0.5 outline-none"
          >
            {monthDays.map((day) => {
              const inMonth = day.getMonth() === viewMonth;
              const disabled = checkDisabled(day);
              const selected = isSameDay(day, value);
              const isToday = isSameDay(day, today);
              const isFocused = isSameDay(day, focusedDate);

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  disabled={disabled}
                  tabIndex={-1}
                  aria-label={day.toDateString()}
                  aria-selected={selected}
                  onClick={() => {
                    if (!disabled) {
                      setFocusedDate(day);
                      onChange(day);
                    }
                  }}
                  className={cn(
                    'relative flex h-8 w-full items-center justify-center rounded-lg text-[12px] tabular-nums transition',
                    selected
                      ? 'bg-[var(--accent)] font-semibold text-white shadow-xs'
                      : disabled
                      ? 'cursor-not-allowed text-[var(--text-subtle)]/55 line-through decoration-[var(--text-subtle)]/40'
                      : inMonth
                      ? 'text-[var(--text)] hover:bg-[var(--hover-bg)]'
                      : 'text-[var(--text-subtle)] hover:bg-[var(--hover-bg)]',
                    isFocused && !selected && !disabled && 'ring-1 ring-[var(--accent)]',
                    isToday && !selected && 'font-semibold text-[var(--accent)]'
                  )}
                >
                  <span>{day.getDate()}</span>
                  {isToday && (
                    <span
                      className={cn(
                        'absolute bottom-1 h-1 w-1 rounded-full',
                        selected ? 'bg-white' : 'bg-[var(--accent)]'
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer actions */}
          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                if (!checkDisabled(today)) {
                  onChange(today);
                  moveFocusTo(today);
                } else {
                  moveFocusTo(today);
                }
              }}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Jump to today
            </button>
            <span className="text-[10px] text-[var(--text-subtle)]">
              Arrows + ↵ to pick
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default function DatePickerDemo() {
  const today = useMemo(() => startOfDay(new Date()), []);
  const minDate = useMemo(() => addDays(today, -3), [today]);
  const maxDate = useMemo(() => addDays(today, 28), [today]);

  const [selected, setSelected] = useState<Date | null>(() => {
    const target = addDays(today, 2);
    // Avoid picking weekend initially
    if (target.getDay() === 0) return addDays(target, 1);
    if (target.getDay() === 6) return addDays(target, 2);
    return target;
  });

  const [localeKey, setLocaleKey] = useState<'en-US' | 'de-DE' | 'ja-JP'>('en-US');
  const weekStartsOn: 0 | 1 = localeKey === 'de-DE' ? 1 : 0;

  return (
    <div className="w-full max-w-[340px] mx-auto space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <Globe className="h-3.5 w-3.5" />
          Locale headers
        </span>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--panel)] p-0.5 text-[11px]">
          {(['en-US', 'de-DE', 'ja-JP'] as const).map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setLocaleKey(loc)}
              className={cn(
                'rounded-md px-2 py-0.5 font-mono transition',
                localeKey === loc
                  ? 'bg-[var(--card)] font-semibold text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>

      <DatePicker
        value={selected}
        onChange={setSelected}
        minDate={minDate}
        maxDate={maxDate}
        isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
        locale={localeKey}
        weekStartsOn={weekStartsOn}
        label="Deployment window (weekdays only)"
        className="max-w-none"
      />
    </div>
  );
}
