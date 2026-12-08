import React, { useEffect, useId, useRef, useState } from 'react';
import { Sliders, X, Check, Share2, RotateCcw, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface PopoverProps {
  trigger: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode | ((helpers: { close: () => void }) => React.ReactNode);
  align?: 'start' | 'center' | 'end';
  side?: 'bottom' | 'top';
  defaultOpen?: boolean;
  widthClassName?: string;
  className?: string;
}

export const Popover: React.FC<PopoverProps> = ({
  trigger,
  title,
  description,
  children,
  align = 'start',
  side = 'bottom',
  defaultOpen = false,
  widthClassName = 'w-[300px]',
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const descId = useId();

  const closeAndRestoreFocus = () => {
    setOpen(false);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAndRestoreFocus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const alignClass =
    align === 'end'
      ? 'right-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'left-0';

  const sideClass = side === 'top' ? 'bottom-full mb-2.5' : 'top-full mt-2.5';

  return (
    <div ref={rootRef} className={cn('relative inline-block text-left', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-1.5',
          'text-[13px] font-medium text-[var(--text)] shadow-[var(--shadow-card)]',
          'hover:bg-[var(--hover-bg)] transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
          open && 'bg-[var(--hover-bg)]'
        )}
      >
        {trigger}
      </button>

      {open && (
        <div
          role="dialog"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          className={cn(
            'absolute z-50 rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-pop)] p-4',
            'animate-aui-fade-up max-w-[calc(100vw-2rem)]',
            widthClassName,
            alignClass,
            sideClass
          )}
        >
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <div className="min-w-0">
              <h3 id={titleId} className="text-[13.5px] font-semibold text-[var(--text)] leading-snug">
                {title}
              </h3>
              {description && (
                <p id={descId} className="mt-0.5 text-[12px] text-[var(--text-muted)] leading-snug">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={closeAndRestoreFocus}
              aria-label="Close popover"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-subtle)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="pt-3">
            {typeof children === 'function'
              ? children({ close: closeAndRestoreFocus })
              : children}
          </div>
        </div>
      )}
    </div>
  );
};

interface AgentConfig {
  model: string;
  temperature: number;
  maxSteps: number;
  strictCitations: boolean;
}

const DEFAULT_CONFIG: AgentConfig = {
  model: 'claude-sonnet-4.5',
  temperature: 0.2,
  maxSteps: 12,
  strictCitations: true,
};

export default function PopoverDemo() {
  const [config, setConfig] = useState<AgentConfig>(DEFAULT_CONFIG);
  const [draft, setDraft] = useState<AgentConfig>(DEFAULT_CONFIG);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Editor' | 'Viewer'>('Editor');
  const [statusMsg, setStatusMsg] = useState('Press Esc or click outside to dismiss and restore focus');

  return (
    <div className="w-full max-w-[600px] mx-auto rounded-[var(--radius-panel)] bg-[var(--panel)] border border-[var(--panel-stroke)] p-5 shadow-[var(--shadow-card)] min-h-[370px] flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Primary settings popover (open by default for immediate visual inspection) */}
          <Popover
            defaultOpen
            title="Runtime Parameters"
            description="Tune sampling and tool-step limits for this agent session."
            widthClassName="w-[310px]"
            trigger={
              <>
                <Sliders className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Configure Run</span>
              </>
            }
          >
            {({ close }) => (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setConfig(draft);
                  setStatusMsg(
                    `Saved ${draft.model} · temp ${draft.temperature.toFixed(1)} · ${draft.maxSteps} steps`
                  );
                  close();
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-[11.5px] font-medium text-[var(--text-muted)] mb-1">
                    Model
                  </label>
                  <select
                    value={draft.model}
                    onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                    className="w-full h-8 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[12.5px] font-mono text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                  >
                    <option value="claude-sonnet-4.5">claude-sonnet-4.5</option>
                    <option value="gpt-5-mini">gpt-5-mini</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11.5px] mb-1">
                    <span className="font-medium text-[var(--text-muted)]">Temperature</span>
                    <span className="font-mono text-[var(--text)] tabular-nums">
                      {draft.temperature.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={draft.temperature}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, temperature: Number(e.target.value) }))
                    }
                    className="w-full accent-[#1d93d2] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-medium text-[var(--text)]">Strict citations</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Require source links on claims
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.strictCitations}
                    onClick={() =>
                      setDraft((d) => ({ ...d, strictCitations: !d.strictCitations }))
                    }
                    className={cn(
                      'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer',
                      draft.strictCitations ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform',
                        draft.strictCitations ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setDraft(DEFAULT_CONFIG)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="submit"
                    className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply</span>
                  </button>
                </div>
              </form>
            )}
          </Popover>

          {/* Secondary quick invite popover */}
          <Popover
            align="end"
            title="Share Session"
            description="Invite a teammate to inspect this run live."
            widthClassName="w-[275px]"
            trigger={
              <>
                <Share2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Share</span>
              </>
            }
          >
            {({ close }) => (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const target = inviteEmail.trim() || 'alex@acme.dev';
                  setStatusMsg(`Invited ${target} as ${inviteRole}`);
                  setInviteEmail('');
                  close();
                }}
                className="space-y-2.5"
              >
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@acme.dev"
                  className="w-full h-8 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[12.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label="Member role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'Editor' | 'Viewer')}
                    className="h-8 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 text-[12px] text-[var(--text)] focus:outline-none"
                  >
                    <option value="Editor">Can edit</option>
                    <option value="Viewer">Can view</option>
                  </select>
                  <button
                    type="submit"
                    className="aui-btn-primary rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                  >
                    Send invite
                  </button>
                </div>
              </form>
            )}
          </Popover>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] px-2.5 py-1 text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
          <Sparkles className="w-3 h-3 text-[var(--accent)]" />
          {config.model} · t={config.temperature.toFixed(1)}
        </span>
      </div>

      <div className="mt-6 pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
        <span className="truncate">{statusMsg}</span>
        <span className="font-mono text-[10.5px] text-[var(--text-subtle)] shrink-0">
          citations:{config.strictCitations ? 'strict' : 'relaxed'}
        </span>
      </div>
    </div>
  );
}
