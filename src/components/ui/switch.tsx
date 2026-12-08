import React, { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  layout?: 'leading' | 'row';
  badge?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  layout = 'leading',
  badge,
  disabled = false,
  className,
}) => {
  const id = useId();
  const [pressed, setPressed] = useState(false);

  const toggle = () => {
    if (disabled) return;
    onChange(!checked);
  };

  // Tactile thumb stretch on press: stretches horizontally toward direction of travel
  const thumbWidth = pressed ? 21 : 16;
  const thumbTranslateX = checked ? (pressed ? 13 : 18) : 2;

  const track = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        toggle();
      }}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          toggle();
        }
      }}
      className={cn(
        'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full border transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--accent-soft)] focus-visible:border-[var(--accent)] cursor-pointer',
        checked
          ? 'border-[var(--accent)] bg-[var(--accent)]'
          : 'border-[var(--border)] bg-[var(--muted-bg)]',
        disabled && 'opacity-45 cursor-not-allowed'
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none block h-4 rounded-full bg-white shadow-[0_1px_2.5px_rgba(0,0,0,0.22)] transition-[transform,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          width: `${thumbWidth}px`,
          transform: `translateX(${thumbTranslateX}px)`,
        }}
      />
    </button>
  );

  if (layout === 'row') {
    return (
      <div
        onClick={toggle}
        onPointerDown={() => !disabled && setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        className={cn(
          'group flex w-full items-center justify-between gap-4 rounded-[11px] px-3 py-2.5 transition-colors select-none',
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:bg-[var(--hover-bg)] cursor-pointer',
          className
        )}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <label
              htmlFor={id}
              onClick={(e) => e.preventDefault()}
              className="text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              {label}
            </label>
            {badge && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors',
                  checked
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                )}
              >
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
              {description}
            </p>
          )}
        </div>
        {track}
      </div>
    );
  }

  return (
    <div
      onClick={toggle}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={cn(
        'flex items-start gap-3 select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
    >
      <div className="pt-0.5">{track}</div>
      <div className="min-w-0">
        <label
          htmlFor={id}
          onClick={(e) => e.preventDefault()}
          className="block text-xs font-medium text-[var(--text)] cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
            {description}
          </p>
        )}
      </div>
    </div>
  );
};

export default function SwitchDemo() {
  const [autoStream, setAutoStream] = useState(true);
  const [strictSandbox, setStrictSandbox] = useState(false);
  const [telemetry, setTelemetry] = useState(true);
  const [zeroRetention, setZeroRetention] = useState(true);
  const [lastChanged, setLastChanged] = useState<string>('All changes auto-saved');

  const handleToggle = (
    name: string,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => (next: boolean) => {
    setter(next);
    setLastChanged(`${name} ${next ? 'enabled' : 'disabled'}`);
  };

  return (
    <div className="w-full max-w-lg mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-5">
      {/* Leading-switch layout */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            Leading switch
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
            <Check className="h-3 w-3" />
            {lastChanged}
          </span>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-[var(--shadow-card)] space-y-3.5">
          <Switch
            layout="leading"
            checked={autoStream}
            onChange={handleToggle('Token streaming', setAutoStream)}
            label="Stream reasoning tokens live"
            description="Render intermediate thought traces as soon as the model emits them."
          />
          <div className="border-t border-[var(--border)]" />
          <Switch
            layout="leading"
            checked={strictSandbox}
            onChange={handleToggle('Strict sandbox', setStrictSandbox)}
            label="Require approval for shell commands"
            description="Pause agent execution whenever a tool requests filesystem writes."
          />
        </div>
      </div>

      {/* Full-width settings-row layout */}
      <div>
        <span className="block text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)] mb-2">
          Settings rows
        </span>
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-card)] divide-y divide-[var(--border)]">
          <Switch
            layout="row"
            checked={telemetry}
            onChange={handleToggle('Latency telemetry', setTelemetry)}
            label="Record latency percentiles"
            description="Track p50/p99 time-to-first-token across model providers."
            badge={telemetry ? 'Active' : 'Paused'}
          />
          <div className="pt-1">
            <Switch
              layout="row"
              checked={zeroRetention}
              onChange={handleToggle('Zero data retention', setZeroRetention)}
              label="Zero data retention"
              description="Instruct inference endpoints not to store prompts or outputs."
              badge="SOC2"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
