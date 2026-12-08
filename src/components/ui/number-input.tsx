import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface NumberInputProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  unit?: string;
  label?: string;
  description?: string;
  locale?: string;
  precision?: number;
  disabled?: boolean;
  className?: string;
}

function roundToPrecision(n: number, precision: number): number {
  const factor = Math.pow(10, precision);
  return Math.round(n * factor) / factor;
}

function inferPrecision(step: number): number {
  const s = String(step);
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : s.length - dot - 1;
}

export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  largeStep,
  unit,
  label,
  description,
  locale = 'en-US',
  precision: providedPrecision,
  disabled = false,
  className,
}) => {
  const id = useId();
  const precision = providedPrecision ?? inferPrecision(step);
  const pageStep = largeStep ?? step * 10;

  const [focused, setFocused] = useState(false);
  const [draftText, setDraftText] = useState(String(value));

  const valueRef = useRef(value);
  valueRef.current = value;

  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const clampValue = useCallback(
    (raw: number) => {
      const clamped = Math.min(max, Math.max(min, raw));
      return roundToPrecision(clamped, precision);
    },
    [min, max, precision]
  );

  const stopHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  useEffect(() => stopHold, [stopHold]);

  useEffect(() => {
    if (!focused) {
      setDraftText(String(value));
    }
  }, [value, focused]);

  const applyDelta = useCallback(
    (delta: number) => {
      const next = clampValue(valueRef.current + delta);
      valueRef.current = next;
      onChange(next);
      setDraftText(String(next));
    },
    [clampValue, onChange]
  );

  const startHold = (direction: 1 | -1) => {
    if (disabled) return;
    stopHold();
    applyDelta(direction * step);
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        applyDelta(direction * step);
      }, 65);
    }, 360);
  };

  const commitDraft = () => {
    const cleaned = draftText.replace(/,/g, '').trim();
    if (cleaned === '' || cleaned === '-' || cleaned === '.') {
      setDraftText(String(value));
      return;
    }
    const parsed = Number(cleaned);
    if (Number.isNaN(parsed)) {
      setDraftText(String(value));
      return;
    }
    const clamped = clampValue(parsed);
    onChange(clamped);
    setDraftText(String(clamped));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      applyDelta(e.shiftKey ? pageStep : step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      applyDelta(-(e.shiftKey ? pageStep : step));
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      applyDelta(pageStep);
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      applyDelta(-pageStep);
    } else if (e.key === 'Home' && Number.isFinite(min)) {
      e.preventDefault();
      onChange(clampValue(min));
      setDraftText(String(clampValue(min)));
    } else if (e.key === 'End' && Number.isFinite(max)) {
      e.preventDefault();
      onChange(clampValue(max));
      setDraftText(String(clampValue(max)));
    } else if (e.key === 'Enter') {
      commitDraft();
    }
  };

  const formattedDisplay = new Intl.NumberFormat(locale, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  }).format(value);

  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {(label || (Number.isFinite(min) && Number.isFinite(max))) && (
        <div className="flex items-baseline justify-between gap-2">
          {label && (
            <label htmlFor={id} className="text-[12px] font-medium text-[var(--text)]">
              {label}
            </label>
          )}
          {Number.isFinite(min) && Number.isFinite(max) && (
            <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
              {new Intl.NumberFormat(locale).format(min)}–{new Intl.NumberFormat(locale).format(max)}
            </span>
          )}
        </div>
      )}

      <div
        className={cn(
          'flex items-center overflow-hidden rounded-xl border bg-[var(--card)] shadow-[var(--shadow-card)] transition',
          focused
            ? 'border-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
            : 'border-[var(--border)] hover:border-[var(--focus-ring)]',
          disabled && 'opacity-50'
        )}
      >
        {/* Decrement button */}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMin}
          aria-label={`Decrease ${label ?? 'value'} by ${step}`}
          onPointerDown={(e) => {
            e.preventDefault();
            startHold(-1);
          }}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className="flex h-9 w-9 shrink-0 select-none items-center justify-center border-r border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)] active:bg-[var(--muted-bg)] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        {/* Numeric input + unit suffix */}
        <div className="flex min-w-0 flex-1 items-center px-3">
          <input
            id={id}
            type="text"
            inputMode="decimal"
            role="spinbutton"
            aria-valuenow={value}
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            disabled={disabled}
            value={focused ? draftText : formattedDisplay}
            onFocus={() => {
              setFocused(true);
              setDraftText(String(value));
            }}
            onBlur={() => {
              setFocused(false);
              commitDraft();
            }}
            onChange={(e) => setDraftText(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full min-w-0 bg-transparent text-right font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums outline-none"
          />
          {unit && (
            <span className="ml-1.5 shrink-0 select-none text-[11.5px] font-medium text-[var(--text-subtle)]">
              {unit}
            </span>
          )}
        </div>

        {/* Increment button */}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMax}
          aria-label={`Increase ${label ?? 'value'} by ${step}`}
          onPointerDown={(e) => {
            e.preventDefault();
            startHold(1);
          }}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className="flex h-9 w-9 shrink-0 select-none items-center justify-center border-l border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)] active:bg-[var(--muted-bg)] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {description && (
        <p className="text-[11px] text-[var(--text-muted)]">{description}</p>
      )}
    </div>
  );
};

export default function NumberInputDemo() {
  const [maxTokens, setMaxTokens] = useState(128_000);
  const [confidence, setConfidence] = useState(85);
  const [backoffMs, setBackoffMs] = useState(250);

  return (
    <div className="w-full max-w-[440px] mx-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] space-y-4">
      <NumberInput
        label="Max context budget"
        value={maxTokens}
        onChange={setMaxTokens}
        min={4_000}
        max={256_000}
        step={4_000}
        largeStep={32_000}
        unit="tokens"
        description="Hold −/+ to repeat, or use ↑↓ and PageUp/PageDown."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NumberInput
          label="Auto-approve threshold"
          value={confidence}
          onChange={setConfidence}
          min={50}
          max={100}
          step={1}
          largeStep={10}
          unit="%"
        />

        <NumberInput
          label="Retry backoff"
          value={backoffMs}
          onChange={setBackoffMs}
          min={50}
          max={5_000}
          step={25}
          largeStep={250}
          unit="ms"
        />
      </div>
    </div>
  );
}
