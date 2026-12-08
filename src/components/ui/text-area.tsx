import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, CornerDownLeft, Maximize2, Minimize2, Send } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface TextAreaProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  minRows?: number;
  className?: string;
}

export const TextArea: React.FC<TextAreaProps> = ({
  label,
  value,
  onChange,
  onSubmit,
  placeholder = 'Write instructions for the agent…',
  maxLength = 400,
  minRows = 3,
  className,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [submittedPulse, setSubmittedPulse] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<number | null>(null);

  const minHeight = expanded ? 200 : minRows * 22 + 16;
  const maxHeight = expanded ? 340 : 180;

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.max(minHeight, Math.min(el.scrollHeight, maxHeight));
    el.style.height = `${nextHeight}px`;
  }, [value, expanded, minHeight, maxHeight]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const charCount = value.length;
  const isOverLimit = maxLength !== undefined && charCount > maxLength;
  const isNearLimit =
    maxLength !== undefined && !isOverLimit && charCount >= maxLength * 0.85;
  const canSubmit = value.trim().length > 0 && !isOverLimit;

  const triggerSubmit = () => {
    if (!canSubmit) return;
    onSubmit?.(value);
    setSubmittedPulse(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSubmittedPulse(false), 1800);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerSubmit();
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-[var(--text)]">{label}</label>
          <span className="text-[11px] text-[var(--text-muted)]">Auto-growing</span>
        </div>
      )}

      <div
        className={cn(
          'rounded-[13px] border bg-[var(--card)] shadow-[var(--shadow-card)] transition-all duration-150 overflow-hidden',
          isOverLimit
            ? 'border-rose-500/70 focus-within:ring-[3px] focus-within:ring-rose-500/15'
            : 'border-[var(--border)] focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent-soft)]'
        )}
      >
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={minRows}
            className="block w-full resize-none bg-transparent px-3.5 pt-3 pb-2 pr-10 text-xs leading-[22px] text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none aui-scroll transition-[height] duration-150"
          />

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Collapse editor' : 'Expand for more room'}
            title={expanded ? 'Collapse' : 'Expand for more room'}
            className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Footer Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--preview)] px-3 py-2">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                'font-mono text-[11px] tabular-nums transition-colors',
                isOverLimit
                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                  : isNearLimit
                    ? 'font-medium text-amber-600 dark:text-amber-400'
                    : 'text-[var(--text-muted)]'
              )}
            >
              {charCount}
              {maxLength !== undefined ? ` / ${maxLength}` : ' chars'}
            </span>

            {submittedPulse && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 animate-aui-fade-up">
                <Check className="h-3 w-3" />
                Dispatched
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              <span>⌘</span>
              <CornerDownLeft className="h-2.5 w-2.5" />
              <span>Enter</span>
            </span>

            <button
              type="button"
              onClick={triggerSubmit}
              disabled={!canSubmit}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all',
                canSubmit
                  ? 'aui-btn-primary cursor-pointer'
                  : 'border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-subtle)] cursor-not-allowed'
              )}
            >
              <Send className="h-3 w-3" />
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function TextAreaDemo() {
  const [text, setText] = useState(
    'Refactor the webhook retry queue to use exponential backoff with jitter, and emit structured traces for each dead-letter event.'
  );
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);

  return (
    <div className="w-full max-w-lg mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-3">
      <TextArea
        label="System instruction"
        value={text}
        onChange={setText}
        maxLength={320}
        onSubmit={(submitted) => {
          setLastSubmitted(submitted);
        }}
      />

      {lastSubmitted && (
        <div className="rounded-[10px] border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-[11px] text-[var(--text)] animate-aui-fade-up">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              Last sent via ⌘ Enter
            </span>
            <button
              type="button"
              onClick={() => setLastSubmitted(null)}
              className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p className="truncate text-[var(--text-muted)]">{lastSubmitted}</p>
        </div>
      )}
    </div>
  );
}
