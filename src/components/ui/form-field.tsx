import React, { useId, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface FormFieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
}

export interface FormFieldProps {
  label: string;
  id?: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  error?: string;
  charCount?: number;
  maxLength?: number;
  children: React.ReactNode | ((controlProps: FormFieldControlProps) => React.ReactNode);
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  id: providedId,
  required = false,
  optional = false,
  hint,
  error,
  charCount,
  maxLength,
  children,
  className,
}) => {
  const generatedId = useId();
  const fieldId = providedId ?? generatedId;
  const messageId = error || hint ? `${fieldId}-msg` : undefined;
  const countId = maxLength !== undefined && charCount !== undefined ? `${fieldId}-count` : undefined;

  const describedBy = [messageId, countId].filter(Boolean).join(' ') || undefined;

  const controlProps: FormFieldControlProps = {
    id: fieldId,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    'aria-required': required ? true : undefined,
  };

  const ratio =
    maxLength !== undefined && charCount !== undefined && maxLength > 0
      ? charCount / maxLength
      : 0;
  const isOverLimit =
    maxLength !== undefined && charCount !== undefined && charCount > maxLength;
  const isNearLimit = !isOverLimit && ratio >= 0.85;

  const renderedControl =
    typeof children === 'function'
      ? children(controlProps)
      : React.isValidElement<Record<string, unknown>>(children)
      ? React.cloneElement(children, {
          ...controlProps,
          id: (children.props.id as string | undefined) ?? controlProps.id,
        })
      : children;

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {/* Label row */}
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={fieldId}
          className="text-[12.5px] font-medium text-[var(--text)] leading-none"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-rose-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {optional && !required && (
          <span className="text-[11px] font-normal text-[var(--text-subtle)]">
            Optional
          </span>
        )}
      </div>

      {/* Wrapped control */}
      <div>{renderedControl}</div>

      {/* Footer: Error (replaces hint) + live character count */}
      {(error || hint || (maxLength !== undefined && charCount !== undefined)) && (
        <div className="flex items-start justify-between gap-3 text-[11.5px] leading-snug">
          <div className="min-w-0 flex-1">
            {error ? (
              <p
                id={messageId}
                role="alert"
                className="flex items-start gap-1.5 text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            ) : hint ? (
              <p id={messageId} className="text-[var(--text-muted)]">
                {hint}
              </p>
            ) : null}
          </div>

          {maxLength !== undefined && charCount !== undefined && (
            <span
              id={countId}
              className={cn(
                'shrink-0 font-mono text-[11px] tabular-nums transition-colors',
                isOverLimit
                  ? 'font-semibold text-rose-600 dark:text-rose-400'
                  : isNearLimit
                  ? 'font-medium text-amber-600 dark:text-amber-400'
                  : 'text-[var(--text-subtle)]'
              )}
            >
              {charCount}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default function FormFieldDemo() {
  const [slug, setSlug] = useState('triage agent!');
  const [prompt, setPrompt] = useState(
    'Summarize incoming bug reports, classify severity, and link related PRs before assigning.'
  );
  const [fallbackEmail, setFallbackEmail] = useState('oncall@affectui.dev');

  const slugError =
    slug.trim().length === 0
      ? 'Agent handle is required.'
      : !/^[a-z0-9-]+$/.test(slug)
      ? 'Use lowercase letters, numbers, and hyphens only (no spaces or symbols).'
      : undefined;

  const promptMax = 120;
  const promptError =
    prompt.length > promptMax
      ? `Exceeds maximum length by ${prompt.length - promptMax} characters.`
      : undefined;

  return (
    <div className="w-full max-w-[480px] mx-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] space-y-4">
      {/* Required field with inline validation error */}
      <FormField
        label="Agent handle"
        required
        hint="Used in slash commands and webhook payloads."
        error={slugError}
        charCount={slug.length}
        maxLength={32}
      >
        {(controlProps) => (
          <div className="relative">
            <input
              {...controlProps}
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. triage-agent"
              className={cn(
                'w-full rounded-xl border bg-[var(--preview)] px-3 py-2 font-mono text-[12.5px] text-[var(--text)] outline-none transition',
                slugError
                  ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-[var(--border)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]'
              )}
            />
            {!slugError && slug.length > 0 && (
              <CheckCircle2 className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
            )}
          </div>
        )}
      </FormField>

      {/* Optional textarea with live character count */}
      <FormField
        label="Routing instructions"
        optional
        hint="Appended to the system prompt whenever this agent handles a queue item."
        error={promptError}
        charCount={prompt.length}
        maxLength={promptMax}
      >
        {(controlProps) => (
          <textarea
            {...controlProps}
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className={cn(
              'w-full resize-none rounded-xl border bg-[var(--preview)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--text)] outline-none transition',
              promptError
                ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
                : 'border-[var(--border)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]'
            )}
          />
        )}
      </FormField>

      {/* Clean valid optional field */}
      <FormField
        label="Escalation contact"
        optional
        hint="Receives a digest if confidence drops below 70%."
      >
        <input
          type="email"
          value={fallbackEmail}
          onChange={(e) => setFallbackEmail(e.target.value)}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[12.5px] text-[var(--text)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
        />
      </FormField>
    </div>
  );
}
