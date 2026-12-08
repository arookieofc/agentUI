import React, { useId, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  error?: string;
  disabled?: boolean;
  variant?: 'default' | 'card';
  badge?: string;
  id?: string;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  indeterminate = false,
  onChange,
  label,
  description,
  error,
  disabled = false,
  variant = 'default',
  badge,
  id: providedId,
  className,
}) => {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const descId = description ? `${id}-desc` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const isActive = checked || indeterminate;

  return (
    <div className={cn('w-full', className)}>
      <label
        htmlFor={id}
        className={cn(
          'group relative flex items-start gap-3 select-none transition',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          variant === 'card' &&
            cn(
              'rounded-xl border px-3.5 py-2.5',
              error
                ? 'border-rose-500/50 bg-rose-500/[0.04]'
                : isActive
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)]'
            )
        )}
      >
        {/* Native accessible input */}
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-checked={indeterminate ? 'mixed' : checked}
          aria-invalid={Boolean(error)}
          aria-describedby={[descId, errId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => onChange(e.target.checked)}
          ref={(el) => {
            if (el) el.indeterminate = indeterminate;
          }}
          className="peer sr-only"
        />

        {/* Custom animated checkbox box */}
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-all duration-150',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)] peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-[var(--card)]',
            error && !isActive
              ? 'border-rose-500 bg-rose-500/5'
              : isActive
              ? error
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-[0_1px_2px_rgba(29,147,210,0.3)]'
              : 'border-[var(--border)] bg-[var(--card)] group-hover:border-[var(--focus-ring)]'
          )}
        >
          <svg
            viewBox="0 0 14 14"
            fill="none"
            className="h-3 w-3 overflow-visible"
          >
            {/* Indeterminate dash */}
            <line
              x1="3"
              y1="7"
              x2="11"
              y2="7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              style={{
                strokeDasharray: 10,
                strokeDashoffset: indeterminate ? 0 : 10,
                opacity: indeterminate ? 1 : 0,
                transition: 'stroke-dashoffset 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms ease',
              }}
            />
            {/* Checkmark path with stroke-dashoffset draw animation */}
            <path
              d="M2.5 7.4L5.6 10.4L11.5 3.8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                strokeDasharray: 16,
                strokeDashoffset: checked && !indeterminate ? 0 : 16,
                opacity: checked && !indeterminate ? 1 : 0,
                transition: 'stroke-dashoffset 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms ease',
              }}
            />
          </svg>
        </span>

        {/* Label & description */}
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium leading-snug text-[var(--text)]">
              {label}
            </span>
            {badge && (
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
                {badge}
              </span>
            )}
          </span>
          {description && (
            <span
              id={descId}
              className="mt-0.5 block text-[11.5px] leading-relaxed text-[var(--text-muted)]"
            >
              {description}
            </span>
          )}
        </span>
      </label>

      {error && (
        <p
          id={errId}
          role="alert"
          className={cn(
            'mt-1.5 flex items-center gap-1.5 text-[11.5px] text-rose-600 dark:text-rose-400',
            variant === 'default' && 'pl-[30px]'
          )}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

interface PermissionItem {
  id: string;
  label: string;
  description: string;
  checked: boolean;
}

const INITIAL_PERMISSIONS: PermissionItem[] = [
  {
    id: 'read-repo',
    label: 'Read repository & git history',
    description: 'Allows agents to inspect files, diffs, and recent commits.',
    checked: true,
  },
  {
    id: 'run-tests',
    label: 'Execute sandboxed test suites',
    description: 'Run unit and type-check commands inside isolated containers.',
    checked: true,
  },
  {
    id: 'open-pr',
    label: 'Open draft pull requests',
    description: 'Push feature branches and request reviewer assignment.',
    checked: false,
  },
];

export default function CheckboxDemo() {
  const [permissions, setPermissions] = useState<PermissionItem[]>(INITIAL_PERMISSIONS);
  const [channels, setChannels] = useState<Record<string, boolean>>({
    slack: true,
    webhook: false,
  });
  const [auditAck, setAuditAck] = useState(false);

  const selectedCount = permissions.filter((p) => p.checked).length;
  const allChecked = selectedCount === permissions.length;
  const someChecked = selectedCount > 0 && !allChecked;

  const toggleAll = (next: boolean) => {
    setPermissions((prev) => prev.map((item) => ({ ...item, checked: next })));
  };

  const toggleOne = (id: string, next: boolean) => {
    setPermissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: next } : item))
    );
  };

  return (
    <div className="w-full max-w-[520px] mx-auto space-y-4">
      {/* Parent Select-All with Indeterminate State */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
        <div className="border-b border-[var(--border)] pb-3">
          <Checkbox
            checked={allChecked}
            indeterminate={someChecked}
            onChange={toggleAll}
            label="Agent workspace permissions"
            description="Select which capabilities autonomous runs can invoke without approval."
            badge={`${selectedCount}/${permissions.length}`}
          />
        </div>
        <div className="mt-3 space-y-3 pl-5">
          {permissions.map((item) => (
            <Checkbox
              key={item.id}
              checked={item.checked}
              onChange={(next) => toggleOne(item.id, next)}
              label={item.label}
              description={item.description}
            />
          ))}
        </div>
      </div>

      {/* Card-row variant */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1">
          Card-row variant
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Checkbox
            variant="card"
            checked={channels.slack}
            onChange={(next) => setChannels((prev) => ({ ...prev, slack: next }))}
            label="Slack digest"
            description="Post run summaries to #ai-ops"
          />
          <Checkbox
            variant="card"
            checked={channels.webhook}
            onChange={(next) => setChannels((prev) => ({ ...prev, webhook: next }))}
            label="Signed webhook"
            description="Emit HMAC JSON payloads"
          />
        </div>
      </div>

      {/* Error state */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--panel)] p-3.5">
        <Checkbox
          checked={auditAck}
          onChange={setAuditAck}
          label="Enable immutable audit logging"
          description="Required before granting write access to production branches."
          error={!auditAck ? 'Audit logging must be acknowledged to continue.' : undefined}
        />
      </div>
    </div>
  );
}
