import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Clock } from 'lucide-react';
import { cn } from '../../lib/utils';

export type TimeFormat = '12h' | '24h';

export interface TimePickerProps {
  label?: string;
  /** Value stored as 24h "HH:MM" (e.g. "09:30", "21:30") */
  value: string;
  onChange: (hhmm: string) => void;
  format?: TimeFormat;
  onFormatChange?: (fmt: TimeFormat) => void;
  stepMinutes?: 15 | 30;
  /** Inclusive lower bound in 24h "HH:MM" */
  minTime?: string;
  /** Inclusive upper bound in 24h "HH:MM" */
  maxTime?: string;
  placeholder?: string;
  className?: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fromMinutes(total: number): string {
  const clamped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDisplay(hhmm: string, format: TimeFormat): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  if (format === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Smart parser that understands:
 *  - "930" -> "09:30"
 *  - "1430" -> "14:30"
 *  - "9:30 pm" / "9:30pm" / "9.30p" -> "21:30"
 *  - "21.30" / "21:30" -> "21:30"
 *  - "9" / "9a" / "9p" -> "09:00" / "21:00"
 *  - "noon" -> "12:00", "midnight" -> "00:00"
 */
export function parseSmartTime(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;
  if (cleaned === 'noon') return '12:00';
  if (cleaned === 'midnight') return '00:00';

  const meridiemMatch = cleaned.match(/\b(am?|pm?)$/);
  let meridiem: 'am' | 'pm' | null = null;
  let core = cleaned;
  if (meridiemMatch) {
    meridiem = meridiemMatch[1].startsWith('p') ? 'pm' : 'am';
    core = cleaned.slice(0, meridiemMatch.index).trim();
  } else if (/[ap]m?$/.test(cleaned)) {
    const suffix = cleaned.match(/([ap]m?)$/)?.[1] ?? '';
    meridiem = suffix.startsWith('p') ? 'pm' : 'am';
    core = cleaned.slice(0, cleaned.length - suffix.length).trim();
  }

  let hours = -1;
  let minutes = 0;

  if (/^\d{1,2}[:.]\d{1,2}$/.test(core)) {
    const [hStr, mStr] = core.split(/[:.]/);
    hours = Number(hStr);
    minutes = Number(mStr);
  } else if (/^\d{3,4}$/.test(core)) {
    const padded = core.padStart(4, '0');
    hours = Number(padded.slice(0, 2));
    minutes = Number(padded.slice(2, 4));
  } else if (/^\d{1,2}$/.test(core)) {
    hours = Number(core);
    minutes = 0;
  } else {
    return null;
  }

  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export const TimePicker: React.FC<TimePickerProps> = ({
  label,
  value,
  onChange,
  format = '12h',
  onFormatChange,
  stepMinutes = 15,
  minTime = '08:00',
  maxTime = '20:00',
  placeholder = 'Try 930, 9:30 pm, or 21.30',
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [inputText, setInputText] = useState(() => formatTimeDisplay(value, format));
  const [error, setError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number>(-1);
  const [highlightStyle, setHighlightStyle] = useState({ top: 0, height: 0, opacity: 0 });

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Sync displayed input text when value or format changes externally
  useEffect(() => {
    setInputText(formatTimeDisplay(value, format));
  }, [value, format]);

  const minMins = toMinutes(minTime);
  const maxMins = toMinutes(maxTime);

  const slots = useMemo(() => {
    const arr: Array<{ hhmm: string; disabled: boolean }> = [];
    for (let m = 0; m < 1440; m += stepMinutes) {
      const hhmm = fromMinutes(m);
      arr.push({
        hhmm,
        disabled: m < minMins || m > maxMins,
      });
    }
    return arr;
  }, [stepMinutes, minMins, maxMins]);

  const liveParsed = useMemo(() => {
    const parsed = parseSmartTime(inputText);
    if (!parsed) return null;
    if (formatTimeDisplay(parsed, format).toLowerCase() === inputText.trim().toLowerCase()) {
      return null;
    }
    return parsed;
  }, [inputText, format]);

  const updateHighlight = useCallback(() => {
    if (!open || hoveredIdx < 0) {
      setHighlightStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const target = itemRefs.current[hoveredIdx];
    if (!target) return;
    setHighlightStyle({
      top: target.offsetTop,
      height: target.offsetHeight,
      opacity: 1,
    });
  }, [open, hoveredIdx]);

  useLayoutEffect(() => {
    updateHighlight();
  }, [updateHighlight]);

  // Scroll selected slot into view when popover opens
  useEffect(() => {
    if (!open) return;
    const idx = slots.findIndex((s) => s.hhmm === value);
    const initialIdx = idx >= 0 ? idx : slots.findIndex((s) => !s.disabled);
    setHoveredIdx(initialIdx);
    if (initialIdx >= 0) {
      window.requestAnimationFrame(() => {
        itemRefs.current[initialIdx]?.scrollIntoView({ block: 'center' });
      });
    }
  }, [open, slots, value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const commitInput = () => {
    const parsed = parseSmartTime(inputText);
    if (!parsed) {
      setError('Unrecognized time. Try “930”, “9:30 pm”, or “21.30”.');
      return;
    }
    const mins = toMinutes(parsed);
    if (mins < minMins || mins > maxMins) {
      setError(
        `Outside allowed window (${formatTimeDisplay(minTime, format)} – ${formatTimeDisplay(maxTime, format)}).`
      );
      return;
    }
    setError(null);
    onChange(parsed);
    setInputText(formatTimeDisplay(parsed, format));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitInput();
      setOpen(false);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setInputText(formatTimeDisplay(value, format));
      setError(null);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        const next = slots.findIndex((s, i) => i > hoveredIdx && !s.disabled);
        if (next >= 0) {
          setHoveredIdx(next);
          itemRefs.current[next]?.scrollIntoView({ block: 'nearest' });
        }
      }
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      for (let i = hoveredIdx - 1; i >= 0; i--) {
        if (!slots[i].disabled) {
          setHoveredIdx(i);
          itemRefs.current[i]?.scrollIntoView({ block: 'nearest' });
          break;
        }
      }
    }
  };

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        {label ? (
          <label className="text-xs font-medium text-[var(--text)]">{label}</label>
        ) : (
          <span />
        )}

        {onFormatChange && (
          <div
            role="group"
            aria-label="Time format"
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--muted-bg)] p-0.5"
          >
            {(['12h', '24h'] as TimeFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onFormatChange(fmt)}
                className={cn(
                  'rounded-md px-2 py-0.5 font-mono text-[10px] font-medium transition-all cursor-pointer',
                  format === fmt
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {fmt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input Shell */}
      <div
        className={cn(
          'flex items-center gap-2 rounded-[11px] border bg-[var(--card)] px-3 py-2 shadow-[var(--shadow-card)] transition-all duration-150',
          error
            ? 'border-rose-500/70 focus-within:ring-[3px] focus-within:ring-rose-500/15'
            : 'border-[var(--border)] focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent-soft)]'
        )}
      >
        <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
        <input
          type="text"
          value={inputText}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setInputText(e.target.value);
            if (error) setError(null);
          }}
          onBlur={commitInput}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={label ?? 'Time of day'}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs tabular-nums text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none"
        />

        {liveParsed && (
          <span className="shrink-0 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[var(--accent)]">
            → {formatTimeDisplay(liveParsed, format)}
          </span>
        )}
      </div>

      {/* Bounds Hint or Inline Error */}
      <div className="mt-1.5 min-h-[16px]">
        {error ? (
          <p
            role="alert"
            className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 animate-aui-fade-up"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{error}</span>
          </p>
        ) : (
          <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
            Allowed window: {formatTimeDisplay(minTime, format)} – {formatTimeDisplay(maxTime, format)}
          </p>
        )}
      </div>

      {/* Scrollable Popover with Gliding Highlight */}
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-[13px] border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-pop)] animate-aui-fade-up"
        >
          <div
            ref={listRef}
            className="relative max-h-56 overflow-y-auto aui-scroll"
          >
            {/* Gliding Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 rounded-[8px] bg-[var(--hover-bg)] transition-[transform,height,opacity] duration-150 ease-out"
              style={{
                transform: `translateY(${highlightStyle.top}px)`,
                height: `${highlightStyle.height}px`,
                opacity: highlightStyle.opacity,
              }}
            />

            {slots.map((slot, idx) => {
              const isSelected = slot.hhmm === value;
              return (
                <button
                  key={slot.hhmm}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={slot.disabled}
                  onMouseEnter={() => {
                    if (!slot.disabled) setHoveredIdx(idx);
                  }}
                  onMouseDown={(e) => {
                    // Prevent input blur before click registers
                    e.preventDefault();
                  }}
                  onClick={() => {
                    if (slot.disabled) return;
                    setError(null);
                    onChange(slot.hhmm);
                    setInputText(formatTimeDisplay(slot.hhmm, format));
                    setOpen(false);
                  }}
                  className={cn(
                    'relative z-10 flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 font-mono text-xs tabular-nums transition-colors',
                    slot.disabled
                      ? 'text-[var(--text-subtle)] opacity-45 cursor-not-allowed'
                      : isSelected
                        ? 'font-semibold text-[var(--accent)] cursor-pointer'
                        : 'text-[var(--text)] cursor-pointer'
                  )}
                >
                  <span>{formatTimeDisplay(slot.hhmm, format)}</span>
                  {slot.disabled ? (
                    <span className="font-sans text-[10px]">Unavailable</span>
                  ) : isSelected ? (
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default function TimePickerDemo() {
  const [time, setTime] = useState('09:30');
  const [format, setFormat] = useState<TimeFormat>('12h');
  const [step, setStep] = useState<15 | 30>(15);

  const quickExamples = ['930', '9:30 pm', '21.30'];

  const applyQuick = (raw: string) => {
    const parsed = parseSmartTime(raw);
    if (!parsed) return;
    const mins = toMinutes(parsed);
    if (mins >= toMinutes('07:00') && mins <= toMinutes('22:00')) {
      setTime(parsed);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-4">
      <TimePicker
        label="Daily digest schedule"
        value={time}
        onChange={setTime}
        format={format}
        onFormatChange={setFormat}
        stepMinutes={step}
        minTime="07:00"
        maxTime="22:00"
      />

      <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[var(--text-muted)]">Try parsing:</span>
          {quickExamples.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => applyQuick(sample)}
              title={`Parse "${sample}"`}
              className="rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setStep((prev) => (prev === 15 ? 30 : 15))}
          className="rounded-md bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
        >
          Step: {step}m
        </button>
      </div>
    </div>
  );
}
