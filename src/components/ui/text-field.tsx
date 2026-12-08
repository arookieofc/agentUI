import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Eye, EyeOff, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface TextFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  type?: 'text' | 'password' | 'email' | 'url';
  prefix?: string;
  suffix?: string;
  clearable?: boolean;
  copyable?: boolean;
  copyValue?: string;
  maxLength?: number;
  showCount?: boolean;
  disabled?: boolean;
  mono?: boolean;
  className?: string;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  type = 'text',
  prefix,
  suffix,
  clearable = false,
  copyable = false,
  copyValue,
  maxLength,
  showCount = false,
  disabled = false,
  mono = false,
  className,
}) => {
  const id = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const charCount = value.length;
  const overMax = maxLength !== undefined && charCount > maxLength;
  const hasError = Boolean(error) || overMax;

  const handleCopy = () => {
    const textToCopy = copyValue ?? `${prefix ?? ''}${value}${suffix ?? ''}`;
    if (!textToCopy) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className={cn('w-full', className)}>
      {(label || showCount) && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          {label ? (
            <label htmlFor={id} className="text-xs font-medium text-[var(--text)]">
              {label}
            </label>
          ) : (
            <span />
          )}
          {showCount && (
            <span
              className={cn(
                'font-mono text-[11px] tabular-nums',
                overMax
                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                  : 'text-[var(--text-muted)]'
              )}
            >
              {charCount}
              {maxLength !== undefined ? ` / ${maxLength}` : ''}
            </span>
          )}
        </div>
      )}

      <div
        className={cn(
          'flex items-stretch rounded-[11px] border bg-[var(--card)] overflow-hidden transition-all duration-150 shadow-[var(--shadow-card)]',
          hasError
            ? 'border-rose-500/70 focus-within:ring-[3px] focus-within:ring-rose-500/15'
            : 'border-[var(--border)] focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent-soft)]',
          disabled && 'opacity-55 cursor-not-allowed'
        )}
      >
        {prefix && (
          <span className="flex shrink-0 items-center border-r border-[var(--border)] bg-[var(--muted-bg)] px-2.5 font-mono text-[11px] text-[var(--text-muted)] select-none">
            {prefix}
          </span>
        )}

        <input
          ref={inputRef}
          id={id}
          type={resolvedType}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={hasError}
          className={cn(
            'min-w-0 flex-1 bg-transparent px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none',
            mono && 'font-mono'
          )}
        />

        {/* Inline Action Controls */}
        {(clearable || isPassword || copyable) && (
          <div className="flex shrink-0 items-center gap-0.5 pr-1.5">
            {clearable && value.length > 0 && !disabled && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear field"
                title="Clear"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {isPassword && (
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide' : 'Show'}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            {copyable && (
              <button
                type="button"
                onClick={handleCopy}
                disabled={!value}
                aria-label="Copy value"
                title={copied ? 'Copied' : 'Copy to clipboard'}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors disabled:opacity-40 cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        )}

        {suffix && (
          <span className="flex shrink-0 items-center border-l border-[var(--border)] bg-[var(--muted-bg)] px-2.5 font-mono text-[11px] text-[var(--text-muted)] select-none">
            {suffix}
          </span>
        )}
      </div>

      {/* Inline Error or Hint */}
      {hasError ? (
        <p
          role="alert"
          className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 animate-aui-fade-up"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error || `Exceeds ${maxLength} character limit.`}</span>
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
};

export default function TextFieldDemo() {
  const [subdomain, setSubdomain] = useState('studio-alpha');
  const [apiKey, setApiKey] = useState('aui_live_9f82c1d4a7e3b601');

  const slugInvalid =
    subdomain.length > 0 && !/^[a-z0-9-]+$/.test(subdomain);
  const slugError = slugInvalid
    ? 'Use lowercase letters, digits, and hyphens only (no spaces).'
    : subdomain.length === 0
      ? 'Subdomain is required to publish your workspace.'
      : undefined;

  return (
    <div className="w-full max-w-lg mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-4">
      <TextField
        label="Workspace endpoint"
        value={subdomain}
        onChange={setSubdomain}
        prefix="https://"
        suffix=".affectui.com"
        placeholder="your-team"
        mono
        clearable
        copyable
        showCount
        maxLength={24}
        error={slugError}
        hint="Try typing uppercase or spaces to see inline error validation."
      />

      <TextField
        label="Agent signing secret"
        type="password"
        value={apiKey}
        onChange={setApiKey}
        placeholder="aui_live_…"
        mono
        clearable
        copyable
        showCount
        maxLength={32}
        hint="Used to verify webhook signatures from autonomous runs."
      />
    </div>
  );
}
