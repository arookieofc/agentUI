import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  Check,
  Loader2,
  RotateCcw,
  Globe,
  GitBranch,
  Database,
  FileText,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ThinkingSource {
  id: string;
  label: string;
  domain: string;
  kind: 'docs' | 'github' | 'db' | 'web';
  color: string;
  revealedAtStep: number;
}

export interface ThinkingStep {
  id: string;
  title: string;
  detail: string;
  durationMs: number;
}

export interface ThinkingStateProps {
  steps?: ThinkingStep[];
  sources?: ThinkingSource[];
  defaultExpanded?: boolean;
  className?: string;
}

const DEFAULT_SOURCES: ThinkingSource[] = [
  {
    id: 'src-1',
    label: 'docs.stripe.com',
    domain: 'docs.stripe.com/webhooks',
    kind: 'docs',
    color: '#635bff',
    revealedAtStep: 0,
  },
  {
    id: 'src-2',
    label: 'acme/billing-api',
    domain: 'github.com/acme/billing-api',
    kind: 'github',
    color: '#1d93d2',
    revealedAtStep: 1,
  },
  {
    id: 'src-3',
    label: 'pg · webhook_logs',
    domain: 'postgres/read-replica',
    kind: 'db',
    color: '#10b981',
    revealedAtStep: 2,
  },
  {
    id: 'src-4',
    label: 'status.stripe.com',
    domain: 'status.stripe.com',
    kind: 'web',
    color: '#f59e0b',
    revealedAtStep: 2,
  },
];

const DEFAULT_STEPS: ThinkingStep[] = [
  {
    id: 'st-1',
    title: 'Checked webhook signature verification docs',
    detail: 'Confirmed raw body buffer is required before JSON parsing for `Stripe-Signature`.',
    durationMs: 950,
  },
  {
    id: 'st-2',
    title: 'Inspected middleware chain in acme/billing-api',
    detail: 'Found global `express.json()` mounted ahead of `/webhooks/stripe` in `server.ts:44`.',
    durationMs: 1150,
  },
  {
    id: 'st-3',
    title: 'Cross-checked recent 400 spikes in webhook_logs',
    detail: '142 failed deliveries since deploy `v2.18.4` match invalid HMAC payload hash.',
    durationMs: 1100,
  },
  {
    id: 'st-4',
    title: 'Synthesizing targeted patch & rollback plan',
    detail: 'Prepared route-scoped `express.raw()` fix with zero impact on other JSON routes.',
    durationMs: 900,
  },
];

const SourceGlyph: React.FC<{ kind: ThinkingSource['kind'] }> = ({ kind }) => {
  if (kind === 'github') return <GitBranch className="h-3 w-3" />;
  if (kind === 'db') return <Database className="h-3 w-3" />;
  if (kind === 'docs') return <FileText className="h-3 w-3" />;
  return <Globe className="h-3 w-3" />;
};

export const ThinkingState: React.FC<ThinkingStateProps> = ({
  steps = DEFAULT_STEPS,
  sources = DEFAULT_SOURCES,
  defaultExpanded = true,
  className,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [runId, setRunId] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const isDone = completedSteps >= steps.length;

  useEffect(() => {
    setVisibleSteps(1);
    setCompletedSteps(0);
    setElapsedMs(0);

    const start = performance.now();
    const timers: number[] = [];
    let cumulative = 0;

    steps.forEach((step, idx) => {
      cumulative += step.durationMs;
      const doneTimer = window.setTimeout(() => {
        setCompletedSteps(idx + 1);
        if (idx + 1 < steps.length) {
          setVisibleSteps(idx + 2);
        } else {
          setElapsedMs(performance.now() - start);
        }
      }, cumulative);
      timers.push(doneTimer);
    });

    const clock = window.setInterval(() => {
      setElapsedMs((prev) => {
        const now = performance.now() - start;
        return now >= cumulative ? cumulative : Math.max(prev, now);
      });
    }, 100);

    const stopClock = window.setTimeout(() => {
      window.clearInterval(clock);
    }, cumulative + 120);
    timers.push(stopClock);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.clearInterval(clock);
    };
  }, [runId, steps]);

  const revealedSources = sources.filter((s) => s.revealedAtStep < visibleSteps);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Expandable Header */}
      <div className="flex items-center justify-between gap-2 bg-[var(--panel)] px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <div
            className={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
              isDone ? 'bg-emerald-500/10' : 'bg-[var(--accent-soft)]'
            )}
          >
            {isDone ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AgentPixelMark variant="grid" size={13} active />
            )}
          </div>

          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[12.5px] font-medium text-[var(--text)]">
              {isDone
                ? `Thought for ${(elapsedMs / 1000).toFixed(1)}s`
                : 'Thinking through webhook failure…'}
            </span>
            <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)] tabular-nums shrink-0">
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
          </div>

          <ChevronDown
            className={cn(
              'ml-auto h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200',
              expanded && 'rotate-180'
            )}
          />
        </button>

        <button
          type="button"
          onClick={() => setRunId((r) => r + 1)}
          aria-label="Replay reasoning sequence"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Replay</span>
        </button>
      </div>

      {/* Expandable Body */}
      {expanded && (
        <div className="border-t border-[var(--panel-stroke)] p-4 space-y-3.5 animate-aui-fade-up">
          {/* Searched Source Favicons / Pills */}
          <div className="space-y-1.5">
            <span className="text-[10.5px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
              Searched sources ({revealedSources.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {revealedSources.map((src) => (
                <span
                  key={src.id}
                  title={src.domain}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11.5px] text-[var(--text)] animate-aui-fade-up"
                >
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: src.color }}
                  >
                    <SourceGlyph kind={src.kind} />
                  </span>
                  <span className="font-mono text-[11px]">{src.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Reasoning Steps appearing one by one */}
          <div className="space-y-0">
            {steps.slice(0, visibleSteps).map((step, idx) => {
              const stepCompleted = idx < completedSteps;
              const isLastVisible = idx === visibleSteps - 1;

              return (
                <div
                  key={step.id}
                  className="relative flex gap-3 pb-3 last:pb-0 animate-aui-fade-up"
                >
                  {!isLastVisible && (
                    <div
                      className="absolute left-[9px] top-5 bottom-0 w-px bg-[var(--border)]"
                      aria-hidden="true"
                    />
                  )}

                  <div className="mt-0.5 shrink-0">
                    {stepCompleted ? (
                      <div className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[12.5px] font-medium text-[var(--text)]">
                        {step.title}
                      </p>
                      <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                        {stepCompleted ? `${(step.durationMs / 1000).toFixed(1)}s` : '…'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
                      {step.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ThinkingStateDemo() {
  return (
    <div className="w-full max-w-[600px] mx-auto">
      <ThinkingState defaultExpanded />
    </div>
  );
}
