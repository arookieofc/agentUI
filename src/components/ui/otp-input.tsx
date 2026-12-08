import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, MessageSquare, RotateCcw, Shield, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface OtpInputProps {
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (code: string) => void;
  status?: 'idle' | 'error' | 'verified';
  errorMessage?: string;
  disabled?: boolean;
  shakeKey?: number;
  className?: string;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  length = 6,
  value: controlledValue,
  onChange,
  onComplete,
  status = 'idle',
  errorMessage,
  disabled = false,
  shakeKey = 0,
  className,
}) => {
  const [internalValue, setInternalValue] = useState('');
  const code = controlledValue !== undefined ? controlledValue : internalValue;
  const digits = Array.from({ length }, (_, i) => code[i] ?? '');

  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [ringStyle, setRingStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const [shaking, setShaking] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const updateCode = useCallback(
    (next: string) => {
      const cleaned = next.replace(/\D/g, '').slice(0, length);
      if (controlledValue === undefined) {
        setInternalValue(cleaned);
      }
      onChange?.(cleaned);
      if (cleaned.length === length) {
        onComplete?.(cleaned);
      }
    },
    [controlledValue, length, onChange, onComplete]
  );

  // Trigger shake animation when shakeKey increments
  useEffect(() => {
    if (shakeKey <= 0) return;
    setShaking(true);
    const t = window.setTimeout(() => setShaking(false), 400);
    return () => window.clearTimeout(t);
  }, [shakeKey]);

  // Measure active input slot for the gliding highlight ring
  const measureRing = useCallback(() => {
    if (focusedIndex === null || !containerRef.current) {
      setRingStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const target = inputRefs.current[focusedIndex];
    if (!target) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    setRingStyle({
      left: targetRect.left - containerRect.left,
      width: targetRect.width,
      opacity: 1,
    });
  }, [focusedIndex]);

  useLayoutEffect(() => {
    measureRing();
  }, [measureRing, code, status]);

  useEffect(() => {
    const handleResize = () => measureRing();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [measureRing]);

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleChange = (index: number, raw: string) => {
    if (disabled || status === 'verified') return;
    const onlyDigits = raw.replace(/\D/g, '');
    if (!onlyDigits) return;

    const chars = digits.slice();
    if (onlyDigits.length > 1) {
      // Multi-digit input (e.g., mobile OS autofill)
      for (let i = 0; i < onlyDigits.length && index + i < length; i++) {
        chars[index + i] = onlyDigits[i];
      }
      const next = chars.join('');
      updateCode(next);
      focusSlot(Math.min(index + onlyDigits.length, length - 1));
      return;
    }

    chars[index] = onlyDigits[0];
    const next = chars.join('');
    updateCode(next);
    if (index < length - 1) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || status === 'verified') return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      const chars = digits.slice();
      if (chars[index]) {
        chars[index] = '';
        updateCode(chars.join(''));
      } else if (index > 0) {
        chars[index - 1] = '';
        updateCode(chars.join(''));
        focusSlot(index - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (index > 0) focusSlot(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (index < length - 1) focusSlot(index + 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusSlot(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusSlot(length - 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled || status === 'verified') return;
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    updateCode(pasted);
    focusSlot(Math.min(pasted.length, length - 1));
  };

  const midpoint = Math.floor(length / 2);

  return (
    <div className={cn('w-full', className)}>
      <div
        ref={containerRef}
        className={cn(
          'relative flex items-center justify-center gap-2',
          shaking && 'animate-aui-shake'
        )}
      >
        {/* Gliding focus ring */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-0 bottom-0 rounded-[11px] transition-[transform,width,opacity,border-color,box-shadow] duration-200 ease-out',
            status === 'error'
              ? 'ring-2 ring-rose-500/45 border border-rose-500/70'
              : 'ring-[3px] ring-[var(--accent-soft)] border border-[var(--accent)]'
          )}
          style={{
            transform: `translateX(${ringStyle.left}px)`,
            width: `${ringStyle.width}px`,
            opacity: ringStyle.opacity,
          }}
        />

        {digits.map((digit, i) => (
          <React.Fragment key={i}>
            {length === 6 && i === midpoint && (
              <span
                aria-hidden="true"
                className="mx-0.5 h-0.5 w-2.5 rounded-full bg-[var(--border)] select-none"
              />
            )}
            <input
              ref={(el) => {
                inputRefs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={length}
              value={digit}
              disabled={disabled || status === 'verified'}
              aria-label={`Digit ${i + 1} of ${length}`}
              onFocus={() => setFocusedIndex(i)}
              onBlur={() => setFocusedIndex((prev) => (prev === i ? null : prev))}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              className={cn(
                'relative z-10 h-12 w-10 sm:w-11 rounded-[11px] border bg-[var(--card)] text-center font-mono text-lg font-semibold tabular-nums text-[var(--text)] outline-none transition-colors duration-150 shadow-[var(--shadow-card)]',
                status === 'error'
                  ? 'border-rose-500/60 bg-rose-500/[0.03] text-rose-600 dark:text-rose-400'
                  : digit
                    ? 'border-[var(--border)]'
                    : 'border-[var(--border)]',
                focusedIndex === i && 'border-transparent',
                'disabled:opacity-60 disabled:cursor-not-allowed'
              )}
            />
          </React.Fragment>
        ))}
      </div>

      {status === 'error' && errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 animate-aui-fade-up"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};

const VALID_DEMO_CODE = '424242';

export default function OtpInputDemo() {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'verified'>('idle');
  const [shakeKey, setShakeKey] = useState(0);
  const [autoFilling, setAutoFilling] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const verifyCode = useCallback((candidate: string) => {
    if (candidate === VALID_DEMO_CODE) {
      setStatus('verified');
    } else {
      setStatus('error');
      setShakeKey((k) => k + 1);
    }
  }, []);

  const handleChange = (next: string) => {
    setCode(next);
    if (status === 'error') {
      setStatus('idle');
    }
  };

  const handleSmsAutofill = () => {
    if (autoFilling || status === 'verified') return;
    clearTimers();
    setStatus('idle');
    setAutoFilling(true);
    setCode('');

    const chars = VALID_DEMO_CODE.split('');
    chars.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        const slice = VALID_DEMO_CODE.slice(0, idx + 1);
        setCode(slice);
        if (idx === chars.length - 1) {
          setAutoFilling(false);
          const verifyTimer = window.setTimeout(() => {
            verifyCode(VALID_DEMO_CODE);
          }, 140);
          timersRef.current.push(verifyTimer);
        }
      }, idx * 55);
      timersRef.current.push(t);
    });
  };

  const handleTryWrong = () => {
    clearTimers();
    setAutoFilling(false);
    setCode('198400');
    setStatus('error');
    setShakeKey((k) => k + 1);
  };

  const handleReset = () => {
    clearTimers();
    setAutoFilling(false);
    setCode('');
    setStatus('idle');
  };

  return (
    <div className="w-full max-w-md mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text)] leading-tight">
              Verify your identity
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Enter the 6-digit code sent to <span className="font-mono tabular-nums">+1 ••• 4829</span>
            </p>
          </div>
        </div>
        {(code.length > 0 || status !== 'idle') && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
            title="Reset code"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      {/* Smooth morph container: OTP slots <-> Verified pill */}
      <div className="min-h-[82px] flex flex-col items-center justify-center">
        {status === 'verified' ? (
          <div
            role="status"
            className="inline-flex items-center gap-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-emerald-600 dark:text-emerald-400 shadow-[var(--shadow-card)] animate-aui-fade-up"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="h-3 w-3 stroke-[2.75]" />
            </span>
            <span className="text-sm font-semibold tracking-tight">Verified</span>
            <span className="font-mono text-xs tabular-nums opacity-75">424 242</span>
          </div>
        ) : (
          <OtpInput
            length={6}
            value={code}
            onChange={handleChange}
            onComplete={verifyCode}
            status={status}
            shakeKey={shakeKey}
            errorMessage="Invalid code. Try 424242 or use SMS autofill."
          />
        )}
      </div>

      {/* Footer helpers */}
      <div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        {status === 'verified' ? (
          <div className="w-full flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Session trusted for 30 days</span>
            <button
              type="button"
              onClick={handleReset}
              className="font-medium text-[var(--text)] hover:underline"
            >
              Verify again
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleSmsAutofill}
              disabled={autoFilling}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-medium text-[var(--text)] shadow-[var(--shadow-card)] hover:bg-[var(--hover-bg)] transition-colors disabled:opacity-60"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>From Messages</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">424 242</span>
            </button>

            <button
              type="button"
              onClick={handleTryWrong}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
            >
              Test invalid
            </button>
          </>
        )}
      </div>
    </div>
  );
}
