import React, { useState, useRef, useEffect } from 'react';
import {
  CheckCircle2,
  Database,
  FileCode,
  GitPullRequest,
  Globe,
  Lock,
  Mail,
  Shield,
  Sliders,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type AutonomyStop = 'supervised' | 'balanced' | 'autonomous';

export interface AutonomyActionItem {
  id: string;
  label: string;
  detail: string;
  /** Minimum autonomy stop at which this action runs on its own; 'locked' never runs without asking */
  autoAt: AutonomyStop | 'locked';
  icon: 'code' | 'test' | 'pr' | 'deploy' | 'email' | 'delete' | 'wire';
}

export interface AutonomyDialProps {
  defaultStop?: AutonomyStop;
  actions?: AutonomyActionItem[];
  onChange?: (stop: AutonomyStop) => void;
  className?: string;
}

const STOP_ORDER: AutonomyStop[] = ['supervised', 'balanced', 'autonomous'];

const STOP_META: Record<
  AutonomyStop,
  { label: string; tagline: string; accent: string }
> = {
  supervised: {
    label: 'Supervised',
    tagline: 'Agent reads & tests locally; asks before any write or external action.',
    accent: '#f59e0b',
  },
  balanced: {
    label: 'Balanced',
    tagline: 'Routine code & PR steps run freely; deploys and external comms ask first.',
    accent: '#1d93d2',
  },
  autonomous: {
    label: 'Autonomous',
    tagline: 'End-to-end execution runs unblocked; critical guardrails remain locked.',
    accent: '#10b981',
  },
};

const DEFAULT_ACTIONS: AutonomyActionItem[] = [
  {
    id: 'read-files',
    label: 'Read repository & logs',
    detail: 'Inspect source files and trace output',
    autoAt: 'supervised',
    icon: 'code',
  },
  {
    id: 'run-tests',
    label: 'Run local test suite',
    detail: 'Execute sandboxed vitest & lint checks',
    autoAt: 'supervised',
    icon: 'test',
  },
  {
    id: 'open-pr',
    label: 'Edit code & open draft PR',
    detail: 'Commit to feature branch and push draft',
    autoAt: 'balanced',
    icon: 'pr',
  },
  {
    id: 'deploy-staging',
    label: 'Deploy to staging preview',
    detail: 'Publish ephemeral preview environment',
    autoAt: 'balanced',
    icon: 'deploy',
  },
  {
    id: 'send-email',
    label: 'Send customer status email',
    detail: 'Outbound reply to external recipients',
    autoAt: 'autonomous',
    icon: 'email',
  },
  {
    id: 'delete-db',
    label: 'Delete production database',
    detail: 'Irreversible destructive infrastructure action',
    autoAt: 'locked',
    icon: 'delete',
  },
  {
    id: 'send-wire',
    label: 'Send wire transfer',
    detail: 'Treasury & payout disbursement above $0',
    autoAt: 'locked',
    icon: 'wire',
  },
];

function isAutoAllowed(action: AutonomyActionItem, stop: AutonomyStop): boolean {
  if (action.autoAt === 'locked') return false;
  return STOP_ORDER.indexOf(stop) >= STOP_ORDER.indexOf(action.autoAt);
}

function actionIcon(icon: AutonomyActionItem['icon']) {
  switch (icon) {
    case 'code':
      return FileCode;
    case 'test':
      return Terminal;
    case 'pr':
      return GitPullRequest;
    case 'deploy':
      return Globe;
    case 'email':
      return Mail;
    case 'delete':
      return Trash2;
    case 'wire':
      return Database;
  }
}

export const AutonomyDial: React.FC<AutonomyDialProps> = ({
  defaultStop = 'balanced',
  actions = DEFAULT_ACTIONS,
  onChange,
  className,
}) => {
  const [stop, setStop] = useState<AutonomyStop>(defaultStop);
  const [recentlyMoved, setRecentlyMoved] = useState<Set<string>>(() => new Set());
  const [shakingId, setShakingId] = useState<string | null>(null);
  const moveTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const handleStopChange = (next: AutonomyStop) => {
    if (next === stop) return;
    const moved = new Set<string>();
    actions.forEach((a) => {
      if (isAutoAllowed(a, stop) !== isAutoAllowed(a, next)) {
        moved.add(a.id);
      }
    });
    setStop(next);
    setRecentlyMoved(moved);
    onChange?.(next);

    if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
    moveTimerRef.current = window.setTimeout(() => {
      setRecentlyMoved(new Set());
    }, 850);
  };

  const triggerLockedShake = (id: string) => {
    setShakingId(id);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(
      () => setShakingId((curr) => (curr === id ? null : curr)),
      400
    );
  };

  const autoList = actions.filter((a) => isAutoAllowed(a, stop));
  const askList = actions.filter((a) => !isAutoAllowed(a, stop));
  const activeIndex = STOP_ORDER.indexOf(stop);
  const meta = STOP_META[stop];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="shield" color={meta.accent} size={14} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Autonomy Dial
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: `${meta.accent}18`, color: meta.accent }}
              >
                <Sliders className="h-2.5 w-2.5" />
                {meta.label}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">{meta.tagline}</p>
          </div>
        </div>
      </div>

      {/* Three-stop Tactile Control */}
      <div className="mb-4 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-1.5">
        <div
          className="relative grid grid-cols-3 gap-1"
          role="radiogroup"
          aria-label="Agent autonomy level"
        >
          {/* Gliding Active Pill Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-[calc(33.333%-2.66px)] rounded-[10px] border border-[var(--border)] bg-[var(--preview)] shadow-[var(--shadow-card)] transition-transform duration-300 ease-out"
            style={{
              transform: `translateX(calc(${activeIndex * 100}% + ${activeIndex * 4}px))`,
            }}
          />

          {STOP_ORDER.map((id) => {
            const selected = id === stop;
            const sMeta = STOP_META[id];
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleStopChange(id)}
                className={cn(
                  'relative z-10 flex flex-col items-center justify-center rounded-[10px] px-2 py-2 text-center transition-colors',
                  selected
                    ? 'text-[var(--text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full transition-transform duration-200"
                    style={{
                      backgroundColor: selected ? sMeta.accent : 'var(--border)',
                      transform: selected ? 'scale(1.15)' : 'scale(0.9)',
                    }}
                  />
                  <span className="text-[12px] font-semibold">{sMeta.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two Action Lists: Runs on its own vs Asks you first */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Bucket 1: Runs on its own */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2.5">
          <div className="mb-2 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-[11.5px] font-semibold text-[var(--text)]">
                Runs on its own
              </span>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {autoList.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {autoList.map((item) => {
              const Icon = actionIcon(item.icon);
              const moved = recentlyMoved.has(item.id);
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border bg-[var(--card)] px-2.5 py-2 transition-all duration-300',
                    moved
                      ? 'border-emerald-500/45 ring-2 ring-emerald-500/15 animate-aui-fade-up'
                      : 'border-[var(--border)]'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] font-medium text-[var(--text)]">
                        {item.label}
                      </div>
                      <div className="truncate text-[10px] text-[var(--text-muted)]">
                        {item.detail}
                      </div>
                    </div>
                  </div>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500/80" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Bucket 2: Asks you first */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2.5">
          <div className="mb-2 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-amber-500" />
              <span className="text-[11.5px] font-semibold text-[var(--text)]">
                Asks you first
              </span>
            </div>
            <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              {askList.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {askList.map((item) => {
              const Icon = actionIcon(item.icon);
              const isLocked = item.autoAt === 'locked';
              const moved = recentlyMoved.has(item.id);
              const shaking = shakingId === item.id;

              return (
                <div
                  key={item.id}
                  onClick={isLocked ? () => triggerLockedShake(item.id) : undefined}
                  title={isLocked ? 'Critical policy guardrail — always requires human approval' : undefined}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-xl border bg-[var(--card)] px-2.5 py-2 transition-all duration-300',
                    isLocked
                      ? 'cursor-not-allowed border-rose-500/25 bg-rose-500/[0.02]'
                      : moved
                      ? 'border-amber-500/45 ring-2 ring-amber-500/15 animate-aui-fade-up'
                      : 'border-[var(--border)]',
                    shaking && 'animate-aui-shake'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                        isLocked
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] font-medium text-[var(--text)]">
                        {item.label}
                      </div>
                      <div className="truncate text-[10px] text-[var(--text-muted)]">
                        {item.detail}
                      </div>
                    </div>
                  </div>

                  {isLocked ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[9.5px] font-semibold text-rose-600 dark:text-rose-400">
                      <Lock className="h-2.5 w-2.5" />
                      Locked
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-amber-600 dark:text-amber-400">
                      Ask
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AutonomyDialDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AutonomyDial />
    </div>
  );
}
