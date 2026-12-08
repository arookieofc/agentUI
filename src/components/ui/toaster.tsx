import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Loader2,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type ToastType = 'default' | 'success' | 'error' | 'loading';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
  className?: string;
}

export const ToastCard: React.FC<ToastCardProps> = ({
  toast,
  onDismiss,
  className,
}) => {
  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex w-full items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3.5 py-3 shadow-[var(--shadow-pop)]',
        className
      )}
    >
      {/* Morphing icon slot (spinner -> check transition) */}
      <div className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
        {toast.type === 'loading' && (
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
        )}
        {toast.type === 'success' && (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 animate-aui-fade-up">
            <Check className="h-3 w-3 stroke-[2.75]" />
          </span>
        )}
        {toast.type === 'error' && (
          <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 animate-aui-fade-up" />
        )}
        {toast.type === 'default' && (
          <Bell className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-medium leading-snug text-[var(--text)]">
          {toast.title}
        </p>
        {toast.description && (
          <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-muted)]">
            {toast.description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[var(--text-subtle)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export interface ToasterProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  maxVisible?: number;
  position?: 'contained' | 'fixed';
  className?: string;
}

export const Toaster: React.FC<ToasterProps> = ({
  toasts,
  onDismiss,
  maxVisible = 4,
  position = 'contained',
  className,
}) => {
  const [expanded, setExpanded] = useState(false);

  // Newest toast is index 0 (front / bottom-most visually)
  const visible = toasts.slice(0, maxVisible);
  const CARD_HEIGHT = 64;
  const GAP = 8;

  const containerHeight =
    visible.length === 0
      ? 0
      : expanded
        ? visible.length * CARD_HEIGHT + (visible.length - 1) * GAP
        : CARD_HEIGHT + (visible.length - 1) * 10;

  return (
    <div
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setExpanded(false);
        }
      }}
      style={{ height: Math.max(containerHeight, 0) }}
      className={cn(
        'w-[min(320px,calc(100%-24px))] transition-[height] duration-250 ease-[var(--ease-out)]',
        position === 'fixed'
          ? 'fixed right-4 bottom-4 z-50'
          : 'absolute right-3.5 bottom-3.5 z-20',
        className
      )}
    >
      {visible.map((toast, idx) => {
        // idx === 0 is newest (bottom-most front card)
        const offsetY = expanded ? idx * (CARD_HEIGHT + GAP) : idx * 10;
        const scale = expanded ? 1 : 1 - idx * 0.045;
        const opacity = expanded ? 1 : Math.max(0.55, 1 - idx * 0.16);

        return (
          <div
            key={toast.id}
            style={{
              transform: `translate3d(0, -${offsetY}px, 0) scale(${scale})`,
              opacity,
              zIndex: visible.length - idx,
              transformOrigin: 'bottom center',
              transition:
                'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
            }}
            className="absolute inset-x-0 bottom-0"
          >
            <ToastCard toast={toast} onDismiss={onDismiss} />
          </div>
        );
      })}
    </div>
  );
};

export default function ToasterDemo() {
  const idCounter = useRef(10);
  const timersRef = useRef<number[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([
    {
      id: 'seed-1',
      type: 'success',
      title: 'Evaluation snapshot saved',
      description: 'Baseline v4.2 pinned to main branch.',
    },
    {
      id: 'seed-2',
      type: 'default',
      title: 'Context window compacted',
      description: 'Freed 18.4k tokens from earlier tool output.',
    },
  ]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = (toast: Omit<ToastItem, 'id'>) => {
    idCounter.current += 1;
    const id = `toast-${idCounter.current}`;
    setToasts((prev) => [{ id, ...toast }, ...prev].slice(0, 6));
    return id;
  };

  const triggerDefault = () => {
    pushToast({
      type: 'default',
      title: 'Draft saved locally',
      description: 'Prompt changes synced at 10:42 AM.',
    });
  };

  const triggerSuccess = () => {
    pushToast({
      type: 'success',
      title: 'Agent policy published',
      description: 'Applied to 4 active workspace runners.',
    });
  };

  const triggerError = () => {
    pushToast({
      type: 'error',
      title: 'Webhook delivery failed',
      description: 'Endpoint returned HTTP 503 · retrying in 30s.',
    });
  };

  const triggerPromise = () => {
    const id = pushToast({
      type: 'loading',
      title: 'Deploying workflow…',
      description: 'Validating schema & warming sandbox.',
    });

    const t = window.setTimeout(() => {
      setToasts((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                type: 'success',
                title: 'Workflow deployed · v2.4.1',
                description: 'Live across 3 regions with 0 warnings.',
              }
            : item
        )
      );
    }, 1500);
    timersRef.current.push(t);
  };

  return (
    <div className="w-full max-w-[620px] mx-auto space-y-3">
      {/* Trigger controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={triggerDefault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Default
          </button>
          <button
            type="button"
            onClick={triggerSuccess}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Success
          </button>
          <button
            type="button"
            onClick={triggerError}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            Error
          </button>
          <button
            type="button"
            onClick={triggerPromise}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Promise
          </button>
        </div>

        <button
          type="button"
          onClick={() => setToasts([])}
          disabled={toasts.length === 0}
          className={cn(
            'inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-muted)] transition-colors',
            toasts.length > 0
              ? 'hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer'
              : 'opacity-40 cursor-not-allowed'
          )}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>

      {/* Preview stage with bottom-right stacked Toaster */}
      <div className="relative h-[270px] w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--preview)] shadow-[var(--shadow-card)]">
        {/* Subtle workspace background hint */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--panel)] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />
          </div>
          <span className="font-mono text-[11px] text-[var(--text-subtle)] tabular-nums">
            {toasts.length} active · hover stack to fan out
          </span>
        </div>

        <div className="flex h-[calc(100%-38px)] items-start justify-start p-4">
          <p className="max-w-[26ch] text-[12px] leading-relaxed text-[var(--text-subtle)]">
            Trigger toasts above or hover the bottom-right stack to inspect and dismiss cards.
          </p>
        </div>

        <Toaster toasts={toasts} onDismiss={dismiss} position="contained" />
      </div>
    </div>
  );
}
