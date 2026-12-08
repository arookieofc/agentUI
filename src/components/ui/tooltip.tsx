import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  Command,
  Copy,
  GitBranch,
  Play,
  Settings,
  Sliders,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

interface TooltipGroupContextValue {
  delayDuration: number;
  activeId: string | null;
  isWarm: boolean;
  openTooltip: (id: string) => void;
  closeTooltip: (id: string) => void;
}

const TooltipGroupContext = createContext<TooltipGroupContextValue | null>(null);

export interface TooltipProviderProps {
  delayDuration?: number;
  skipDelayDuration?: number;
  onWarmChange?: (warm: boolean) => void;
  children: React.ReactNode;
}

export const TooltipProvider: React.FC<TooltipProviderProps> = ({
  delayDuration = 380,
  skipDelayDuration = 450,
  onWarmChange,
  children,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isWarm, setIsWarm] = useState(false);
  const warmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (warmTimerRef.current !== null) {
        window.clearTimeout(warmTimerRef.current);
      }
    };
  }, []);

  const openTooltip = useCallback(
    (id: string) => {
      if (warmTimerRef.current !== null) {
        window.clearTimeout(warmTimerRef.current);
        warmTimerRef.current = null;
      }
      setActiveId(id);
      setIsWarm(true);
      onWarmChange?.(true);
    },
    [onWarmChange]
  );

  const closeTooltip = useCallback(
    (id: string) => {
      setActiveId((current) => (current === id ? null : current));
      if (warmTimerRef.current !== null) {
        window.clearTimeout(warmTimerRef.current);
      }
      warmTimerRef.current = window.setTimeout(() => {
        setIsWarm(false);
        onWarmChange?.(false);
        warmTimerRef.current = null;
      }, skipDelayDuration);
    },
    [skipDelayDuration, onWarmChange]
  );

  return (
    <TooltipGroupContext.Provider
      value={{ delayDuration, activeId, isWarm, openTooltip, closeTooltip }}
    >
      {children}
    </TooltipGroupContext.Provider>
  );
};

export interface TooltipProps {
  content: React.ReactNode;
  shortcut?: string | string[];
  side?: TooltipSide;
  delayDuration?: number;
  children: React.ReactNode;
  className?: string;
}

function resolveSmartSide(
  preferred: TooltipSide,
  rect: DOMRect
): TooltipSide {
  const margin = 52;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (preferred === 'top' && rect.top < margin) return 'bottom';
  if (preferred === 'bottom' && vh - rect.bottom < margin) return 'top';
  if (preferred === 'left' && rect.left < 140) return 'right';
  if (preferred === 'right' && vw - rect.right < 140) return 'left';
  return preferred;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  shortcut,
  side = 'top',
  delayDuration,
  children,
  className,
}) => {
  const group = useContext(TooltipGroupContext);
  const id = useId();
  const [localOpen, setLocalOpen] = useState(false);
  const [computedSide, setComputedSide] = useState<TooltipSide>(side);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const openTimerRef = useRef<number | null>(null);

  const isOpen = group ? group.activeId === id : localOpen;
  const effectiveDelay = delayDuration ?? group?.delayDuration ?? 380;

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearOpenTimer();
  }, [clearOpenTimer]);

  const show = useCallback(
    (immediate: boolean) => {
      clearOpenTimer();
      const triggerOpen = () => {
        if (triggerRef.current) {
          setComputedSide(
            resolveSmartSide(side, triggerRef.current.getBoundingClientRect())
          );
        } else {
          setComputedSide(side);
        }
        if (group) {
          group.openTooltip(id);
        } else {
          setLocalOpen(true);
        }
      };

      if (immediate || group?.isWarm) {
        triggerOpen();
      } else {
        openTimerRef.current = window.setTimeout(triggerOpen, effectiveDelay);
      }
    },
    [clearOpenTimer, side, group, id, effectiveDelay]
  );

  const hide = useCallback(() => {
    clearOpenTimer();
    if (group) {
      group.closeTooltip(id);
    } else {
      setLocalOpen(false);
    }
  }, [clearOpenTimer, group, id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, hide]);

  const keys = Array.isArray(shortcut)
    ? shortcut
    : shortcut
      ? [shortcut]
      : [];

  const positionClass: Record<TooltipSide, string> = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <span
      ref={triggerRef}
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => show(false)}
      onMouseLeave={hide}
      onFocus={() => show(true)}
      onBlur={hide}
    >
      {children}

      {isOpen && (
        <span
          id={id}
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 inline-flex w-max max-w-[240px] items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium leading-none shadow-[var(--shadow-pop)] animate-aui-fade-up',
            'bg-[#171717] text-[#fafafa] dark:bg-[#ededed] dark:text-[#121213]',
            positionClass[computedSide]
          )}
        >
          <span>{content}</span>
          {keys.length > 0 && (
            <span className="inline-flex items-center gap-0.5 pl-0.5">
              {keys.map((k) => (
                <kbd
                  key={k}
                  className="inline-flex min-w-[18px] items-center justify-center rounded-[4px] border border-white/15 bg-white/12 px-1 py-0.5 font-mono text-[10px] leading-none text-white/90 dark:border-black/15 dark:bg-black/10 dark:text-black/80"
                >
                  {k}
                </kbd>
              ))}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

const TOOLBAR_ACTIONS = [
  { id: 'cmd', label: 'Command menu', shortcut: ['⌘', 'K'], icon: Command },
  { id: 'run', label: 'Run agent step', shortcut: ['⌘', '↵'], icon: Play },
  { id: 'fork', label: 'Fork conversation', shortcut: ['⇧', 'F'], icon: GitBranch },
  { id: 'copy', label: 'Copy trace link', shortcut: ['⌘', 'C'], icon: Copy },
  { id: 'tune', label: 'Model parameters', shortcut: 'M', icon: Sliders },
  { id: 'settings', label: 'Workspace settings', shortcut: ',', icon: Settings },
];

export default function TooltipDemo() {
  const [groupWarm, setGroupWarm] = useState(false);
  const [lastClicked, setLastClicked] = useState<string | null>(null);

  return (
    <div className="w-full max-w-[580px] mx-auto space-y-4">
      <TooltipProvider
        delayDuration={380}
        skipDelayDuration={450}
        onWarmChange={setGroupWarm}
      >
        {/* Shared-group toolbar */}
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-[var(--text)]">
                Shared tooltip group
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Hover waits 380ms on first control, then glides instantly across neighbors. Tab opens immediately.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors',
                groupWarm
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  groupWarm ? 'bg-[var(--accent)]' : 'bg-[var(--text-subtle)]'
                )}
              />
              {groupWarm ? 'instant · 0ms' : 'idle · 380ms'}
            </span>
          </div>

          {/* Icon toolbar */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--preview)] p-2">
            {TOOLBAR_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Tooltip
                  key={action.id}
                  content={action.label}
                  shortcut={action.shortcut}
                  side="top"
                >
                  <button
                    type="button"
                    aria-label={action.label}
                    onClick={() => setLastClicked(action.label)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[var(--text-muted)] transition-colors hover:border-[var(--border)] hover:bg-[var(--card)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] cursor-pointer"
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                </Tooltip>
              );
            })}
          </div>

          {/* Directional smart placement row */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-[var(--border)] pt-4">
            {(['top', 'bottom', 'left', 'right'] as TooltipSide[]).map((side) => (
              <Tooltip
                key={side}
                side={side}
                content={`Placed on ${side}`}
                shortcut={side[0].toUpperCase()}
              >
                <button
                  type="button"
                  onClick={() => setLastClicked(`Placement: ${side}`)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[12px] font-medium capitalize text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] cursor-pointer"
                >
                  {side}
                </button>
              </Tooltip>
            ))}
          </div>
        </div>
      </TooltipProvider>

      {lastClicked && (
        <p className="text-center font-mono text-[11px] text-[var(--text-subtle)]">
          Triggered: {lastClicked}
        </p>
      )}
    </div>
  );
}
