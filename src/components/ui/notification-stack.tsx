import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type NotificationTone = 'info' | 'success' | 'warning';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  source: string;
  tone: NotificationTone;
  actionLabel?: string;
}

export interface NotificationStackProps {
  items: NotificationItem[];
  maxVisible?: number;
  onDismiss?: (item: NotificationItem) => void;
  onAction?: (item: NotificationItem) => void;
  className?: string;
}

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Nightly eval suite finished',
    message: 'Pass rate improved from 91.4% to 96.2% across 180 regression prompts.',
    timestamp: 'Just now',
    source: 'Eval Runner',
    tone: 'success',
    actionLabel: 'View report',
  },
  {
    id: 'notif-2',
    title: 'Rate limit approaching on anthropic-prod',
    message: 'Workspace reached 84% of hourly token quota. Burst fallback is armed.',
    timestamp: '6m ago',
    source: 'Quota Monitor',
    tone: 'warning',
    actionLabel: 'Inspect usage',
  },
  {
    id: 'notif-3',
    title: 'Knowledge index synced',
    message: 'Embedded 42 updated docs from Notion and refreshed semantic cache.',
    timestamp: '19m ago',
    source: 'Memory Sync',
    tone: 'info',
    actionLabel: 'Open index',
  },
  {
    id: 'notif-4',
    title: 'Pull request #509 ready for review',
    message: 'Agent resolved 3 lint warnings and attached updated snapshot diffs.',
    timestamp: '41m ago',
    source: 'Code Agent',
    tone: 'info',
    actionLabel: 'Review diff',
  },
];

function ToneIcon({ tone }: { tone: NotificationTone }) {
  if (tone === 'success') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-4 w-4" />
      </span>
    );
  }
  if (tone === 'warning') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
        <AlertTriangle className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
      <Sparkles className="h-4 w-4" />
    </span>
  );
}

export const NotificationStack: React.FC<NotificationStackProps> = ({
  items: initialItems,
  maxVisible = 3,
  onDismiss,
  onAction,
  className,
}) => {
  const [stack, setStack] = useState<NotificationItem[]>(initialItems);
  const [exitingId, setExitingId] = useState<string | null>(null);
  const [exitDirection, setExitDirection] = useState<1 | -1>(1);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [lastActionNote, setLastActionNote] = useState<string | null>(null);

  const dragStartRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const dismissFront = useCallback(
    (direction: 1 | -1 = 1, note?: string) => {
      if (stack.length === 0 || exitingId) return;
      const front = stack[0];
      setExitDirection(direction);
      setExitingId(front.id);
      setDragX(0);
      setIsDragging(false);
      if (note) setLastActionNote(note);

      timerRef.current = window.setTimeout(() => {
        setStack((prev) => prev.filter((item) => item.id !== front.id));
        setExitingId(null);
        onDismiss?.(front);
        timerRef.current = null;
      }, 240);
    },
    [stack, exitingId, onDismiss]
  );

  const restoreStack = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setExitingId(null);
    setDragX(0);
    setIsDragging(false);
    setLastActionNote(null);
    setStack(initialItems);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitingId) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    dragStartRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartRef.current === null) return;
    setDragX(e.clientX - dragStartRef.current);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    if (Math.abs(dragX) > 72) {
      dismissFront(dragX >= 0 ? 1 : -1);
    } else {
      setDragX(0);
    }
  };

  const visibleCards = stack.slice(0, maxVisible);
  const dismissedCount = initialItems.length - stack.length;

  return (
    <div className={cn('w-full space-y-3', className)}>
      {/* Top status bar */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text)]">
            <Bell className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Notifications
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            {stack.length} of {initialItems.length}
          </span>
        </div>

        <button
          type="button"
          onClick={restoreStack}
          disabled={dismissedCount === 0}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)] transition-colors',
            dismissedCount > 0
              ? 'hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer'
              : 'opacity-40 cursor-not-allowed'
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restore stack
        </button>
      </div>

      {/* Stacked Deck Stage */}
      {visibleCards.length > 0 ? (
        <div className="relative h-[174px] w-full select-none">
          {/* Render back-to-front so z-index & DOM order match naturally */}
          {[...visibleCards].reverse().map((item) => {
            const depth = visibleCards.findIndex((c) => c.id === item.id);
            const isFront = depth === 0;
            const isExiting = exitingId === item.id;
            const effectiveDepth = exitingId && !isFront ? Math.max(0, depth - 1) : depth;

            const translateY = effectiveDepth * 12;
            const scale = 1 - effectiveDepth * 0.045;
            const baseOpacity = Math.max(0.48, 1 - effectiveDepth * 0.2);

            let transform = `translate3d(0px, ${translateY}px, 0) scale(${scale})`;
            let opacity = baseOpacity;

            if (isFront && isDragging) {
              const rot = Math.max(-6, Math.min(6, dragX * 0.04));
              transform = `translate3d(${dragX}px, 0px, 0) rotate(${rot}deg)`;
              opacity = Math.max(0.45, 1 - Math.abs(dragX) / 260);
            } else if (isExiting) {
              transform = `translate3d(${exitDirection * 120}px, -8px, 0) rotate(${exitDirection * 4}deg) scale(0.96)`;
              opacity = 0;
            }

            return (
              <div
                key={item.id}
                onPointerDown={isFront ? handlePointerDown : undefined}
                onPointerMove={isFront ? handlePointerMove : undefined}
                onPointerUp={isFront ? handlePointerUp : undefined}
                onPointerCancel={isFront ? handlePointerUp : undefined}
                style={{
                  transform,
                  opacity,
                  zIndex: visibleCards.length - depth,
                  transition:
                    isFront && isDragging
                      ? 'none'
                      : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
                }}
                className={cn(
                  'absolute inset-x-0 top-0 rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]',
                  isFront
                    ? 'cursor-grab active:cursor-grabbing shadow-[var(--shadow-pop)]'
                    : 'pointer-events-none'
                )}
              >
                <div className="flex items-start gap-3">
                  <ToneIcon tone={item.tone} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="font-medium text-[var(--text)]">
                          {item.source}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">{item.timestamp}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => dismissFront(1)}
                        aria-label={`Dismiss ${item.title}`}
                        className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-subtle)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-1 text-[13.5px] font-semibold leading-snug text-[var(--text)]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-muted)] line-clamp-2">
                      {item.message}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--text-subtle)]">
                        Drag card or click dismiss
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.actionLabel && (
                          <button
                            type="button"
                            onClick={() => {
                              onAction?.(item);
                              dismissFront(1, `${item.actionLabel}: ${item.title}`);
                            }}
                            className="rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
                          >
                            {item.actionLabel}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => dismissFront(1)}
                          className="rounded-lg px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex h-[174px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--border)] bg-[var(--preview)] px-4 text-center animate-aui-fade-up">
          <p className="text-[13.5px] font-semibold text-[var(--text)]">
            All caught up
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            {initialItems.length} notifications dismissed from the stack.
          </p>
          <button
            type="button"
            onClick={restoreStack}
            className="aui-btn-primary mt-3.5 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore stack
          </button>
        </div>
      )}

      {/* Depth indicator dots + optional action echo */}
      <div className="flex items-center justify-between px-0.5 text-[11.5px] text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5">
          {initialItems.map((item) => {
            const isRemaining = stack.some((s) => s.id === item.id);
            const isCurrent = stack[0]?.id === item.id;
            return (
              <span
                key={item.id}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-200',
                  isCurrent
                    ? 'w-5 bg-[var(--accent)]'
                    : isRemaining
                      ? 'w-1.5 bg-[var(--text-subtle)]'
                      : 'w-1.5 bg-[var(--border)]'
                )}
              />
            );
          })}
        </div>
        {lastActionNote && (
          <span className="truncate pl-3 text-[11.5px] text-[var(--text-muted)]">
            {lastActionNote}
          </span>
        )}
      </div>
    </div>
  );
};

export default function NotificationStackDemo() {
  return (
    <div className="w-full max-w-[480px] mx-auto">
      <NotificationStack items={DEFAULT_NOTIFICATIONS} />
    </div>
  );
}
