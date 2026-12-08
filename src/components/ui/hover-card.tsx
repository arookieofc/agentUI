import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Activity,
  Check,
  ExternalLink,
  GitPullRequest,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface HoverCardProps {
  trigger: React.ReactNode;
  content: React.ReactNode;
  openDelay?: number;
  closeDelay?: number;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom';
  className?: string;
}

export const HoverCard: React.FC<HoverCardProps> = ({
  trigger,
  content,
  openDelay = 220,
  closeDelay = 160,
  align = 'start',
  side = 'bottom',
  className,
}) => {
  const [open, setOpen] = useState(false);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const cardId = useId();

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearTimers();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, clearTimers]);

  const scheduleOpen = () => {
    clearTimers();
    if (open) return;
    openTimerRef.current = window.setTimeout(() => setOpen(true), openDelay);
  };

  const scheduleClose = () => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => setOpen(false), closeDelay);
  };

  const handleFocus = () => {
    clearTimers();
    setOpen(true);
  };

  const handleBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (wrapperRef.current && !wrapperRef.current.contains(e.relatedTarget as Node | null)) {
      clearTimers();
      setOpen(false);
    }
  };

  const alignClass =
    align === 'center'
      ? 'left-1/2 -translate-x-1/2'
      : align === 'end'
        ? 'right-0'
        : 'left-0';

  const sideClass = side === 'top' ? 'bottom-full pb-2' : 'top-full pt-2';

  return (
    <span
      ref={wrapperRef}
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={cn('relative inline-flex items-baseline', className)}
    >
      <span aria-describedby={open ? cardId : undefined} className="inline-flex">
        {trigger}
      </span>

      {open && (
        <div
          id={cardId}
          role="dialog"
          onMouseEnter={clearTimers}
          onMouseLeave={scheduleClose}
          className={cn('absolute z-40 w-72', sideClass, alignClass)}
        >
          <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5 text-left shadow-[var(--shadow-pop)] animate-aui-fade-up">
            {content}
          </div>
        </div>
      )}
    </span>
  );
};

export default function HoverCardDemo() {
  const [followingElena, setFollowingElena] = useState(false);
  const [watchedBot, setWatchedBot] = useState(true);

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text)]">Activity Feed Mentions</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Hover or Tab-focus any highlighted mention — pointer stays active inside the card
          </p>
        </div>
        <span className="hidden rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-subtle)] sm:inline">
          Esc to close
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)] p-4 text-sm leading-relaxed text-[var(--text)]">
        <HoverCard
          align="start"
          trigger={
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 font-medium text-[var(--accent)] transition-colors hover:bg-[#1d93d2]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              @elena
            </button>
          }
          content={
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-sky-500/25 bg-sky-500/12 text-xs font-semibold text-sky-700 dark:text-sky-300">
                    ER
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--card)]" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-[var(--text)]">Elena Rostova</div>
                    <div className="text-[11px] text-[var(--text-muted)]">Staff Agent Engineer</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFollowingElena((f) => !f)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                    followingElena
                      ? 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text)]'
                      : 'aui-btn-primary'
                  )}
                >
                  {followingElena ? <Check className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
                  {followingElena ? 'Following' : 'Follow'}
                </button>
              </div>
              <p className="mt-2.5 text-xs leading-snug text-[var(--text-muted)]">
                Owns runtime sandboxing, tool approval policies, and eval harness reliability.
              </p>
              <div className="mt-3 flex items-center gap-4 border-t border-[var(--border)] pt-2.5 text-[11px] tabular-nums">
                <span>
                  <strong className="font-semibold text-[var(--text)]">142</strong>{' '}
                  <span className="text-[var(--text-muted)]">evals</span>
                </span>
                <span>
                  <strong className="font-semibold text-[var(--text)]">99.2%</strong>{' '}
                  <span className="text-[var(--text-muted)]">pass rate</span>
                </span>
                <span className="ml-auto text-[10px] text-emerald-600 dark:text-emerald-400">
                  Active now
                </span>
              </div>
            </div>
          }
        />{' '}
        approved the staged rollout prepared by{' '}
        <HoverCard
          align="center"
          trigger={
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md bg-violet-500/10 px-1.5 py-0.5 font-medium text-violet-700 transition-colors hover:bg-violet-500/20 dark:text-violet-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <AgentPixelMark variant="spark" color="#7c3aed" size={12} />
              @triage-bot
            </button>
          }
          content={
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/10">
                    <AgentPixelMark variant="spark" color="#7c3aed" size={20} active />
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                      Triage Agent
                      <Sparkles className="h-3 w-3 text-violet-500" />
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">
                      claude-3.7 · v2.4
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWatchedBot((w) => !w)}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors',
                    watchedBot
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)]'
                  )}
                >
                  {watchedBot ? 'Watching' : 'Watch'}
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-[var(--panel-stroke)] bg-[var(--preview)] p-2 text-center tabular-nums">
                <div>
                  <div className="text-xs font-semibold text-[var(--text)]">98.4%</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Accuracy</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--text)]">1.1s</div>
                  <div className="text-[10px] text-[var(--text-muted)]">p50</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--text)]">$0.03</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Avg cost</div>
                </div>
              </div>
            </div>
          }
        />{' '}
        for pull request{' '}
        <HoverCard
          align="end"
          trigger={
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <GitPullRequest className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              #4821
            </button>
          }
          content={
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <GitPullRequest className="h-2.5 w-2.5" />
                  Checks passing
                </span>
                <span className="font-mono text-[10px] text-[var(--text-subtle)]">#4821</span>
              </div>
              <div className="mt-2 text-xs font-semibold text-[var(--text)]">
                Guard destructive SQL tools behind approval gate
              </div>
              <div className="mt-2 flex items-center gap-3 font-mono text-[11px] tabular-nums">
                <span className="text-emerald-600 dark:text-emerald-400">+184</span>
                <span className="text-rose-600 dark:text-rose-400">-42</span>
                <span className="text-[var(--text-muted)]">6 files</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                  <Activity className="h-3 w-3 text-[var(--accent)]" />
                  14/14 eval suites green
                </span>
                <span className="inline-flex items-center gap-0.5 font-medium text-[var(--accent)]">
                  Diff <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
          }
        />{' '}
        after all 14 verification suites passed.
      </div>
    </div>
  );
}
