import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  Plus,
  Check,
  Layers,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface RelayStage {
  id: string;
  name: string;
  role: string;
  color: string;
  variant: AgentMarkVariant;
  tokensOut: number;
}

export interface HandoffItem {
  id: string;
  label: string;
  detail: string;
  tokens: number;
  kind?: 'artifact' | 'constraint' | 'log' | 'context';
}

export interface HandoffSeam {
  id: string;
  fromStageId: string;
  toStageId: string;
  retentionPct: number;
  tokensIn: number;
  tokensOut: number;
  passed: HandoffItem[];
  dropped: HandoffItem[];
}

export interface AgentHandoffProps {
  taskTitle: string;
  stages: RelayStage[];
  seams: HandoffSeam[];
  className?: string;
}

export const AgentHandoff: React.FC<AgentHandoffProps> = ({
  taskTitle,
  stages,
  seams,
  className,
}) => {
  const [activeSeamId, setActiveSeamId] = useState<string>(seams[1]?.id ?? seams[0]?.id ?? '');
  const [rescuedIds, setRescuedIds] = useState<Record<string, boolean>>({});

  const activeSeam = seams.find((s) => s.id === activeSeamId) ?? seams[0];
  const fromStage = stages.find((s) => s.id === activeSeam.fromStageId);
  const toStage = stages.find((s) => s.id === activeSeam.toStageId);

  const toggleRescue = (itemId: string) => {
    setRescuedIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  // Compute live adjusted retention when user rescues dropped items
  const rescuedForSeam = activeSeam.dropped.filter((d) => rescuedIds[d.id]);
  const effectivePassed = [...activeSeam.passed, ...rescuedForSeam];
  const effectiveDropped = activeSeam.dropped.filter((d) => !rescuedIds[d.id]);

  const rescuedTokens = rescuedForSeam.reduce((sum, i) => sum + i.tokens, 0);
  const effectiveRetention = Math.min(
    100,
    Math.round(
      ((activeSeam.tokensOut + rescuedTokens) / Math.max(activeSeam.tokensIn, 1)) *
        100
    )
  );

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <h3 className="text-[13px] font-semibold truncate">{taskTitle}</h3>
        </div>
        <span className="text-[11px] text-[var(--text-muted)]">
          Click any handoff seam to inspect context loss
        </span>
      </div>

      {/* Horizontal Relay Chain */}
      <div className="px-4 py-4 border-b border-[var(--border)] bg-[var(--card)] overflow-x-auto aui-scroll">
        <div className="flex items-center justify-between gap-1.5 min-w-[520px]">
          {stages.map((stage, idx) => {
            const seam = seams[idx];
            const isFrom = activeSeam.fromStageId === stage.id;
            const isTo = activeSeam.toStageId === stage.id;
            const seamActive = seam?.id === activeSeam.id;
            const seamWarn = seam && seam.retentionPct < 70;

            return (
              <React.Fragment key={stage.id}>
                {/* Stage Card */}
                <div
                  className={cn(
                    'flex-1 rounded-xl border px-2.5 py-2 transition-all bg-[var(--preview)] min-w-[105px]',
                    isFrom || isTo
                      ? 'border-[var(--accent)] bg-[var(--card)] shadow-[var(--shadow-card)]'
                      : 'border-[var(--border)] opacity-75'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <AgentPixelMark
                      variant={stage.variant}
                      color={stage.color}
                      size={13}
                    />
                    <span className="text-[12px] font-semibold truncate">
                      {stage.name}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span className="truncate">{stage.role}</span>
                    <span className="font-mono tabular-nums text-[var(--text-subtle)]">
                      {formatCompactNumber(stage.tokensOut)}
                    </span>
                  </div>
                </div>

                {/* Clickable Handoff Seam Pill */}
                {seam && (
                  <button
                    type="button"
                    onClick={() => setActiveSeamId(seam.id)}
                    className={cn(
                      'group flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl border transition-all cursor-pointer shrink-0',
                      seamActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs'
                        : seamWarn
                        ? 'border-amber-500/35 bg-amber-500/[0.06] hover:border-amber-500/60'
                        : 'border-[var(--border)] bg-[var(--panel)] hover:border-[var(--focus-ring)]'
                    )}
                    title={`Inspect handoff #${idx + 1}`}
                  >
                    <div className="flex items-center gap-1">
                      <ArrowRight
                        className={cn(
                          'w-3 h-3',
                          seamActive
                            ? 'text-[var(--accent)]'
                            : seamWarn
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-[var(--text-muted)]'
                        )}
                      />
                      <span
                        className={cn(
                          'font-mono text-[10.5px] font-semibold tabular-nums',
                          seamActive
                            ? 'text-[var(--accent)]'
                            : seamWarn
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-[var(--text)]'
                        )}
                      >
                        {seam.id === activeSeam.id
                          ? effectiveRetention
                          : seam.retentionPct}
                        %
                      </span>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider text-[var(--text-subtle)]">
                      seam {idx + 1}
                    </span>
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Seam Summary Sub-bar */}
      <div className="px-4 py-2 border-b border-[var(--border)] bg-[var(--panel)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-1.5 font-medium">
          <span style={{ color: fromStage?.color }}>{fromStage?.name}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
          <span style={{ color: toStage?.color }}>{toStage?.name}</span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
          <span>
            {formatCompactNumber(activeSeam.tokensIn)} →{' '}
            {formatCompactNumber(activeSeam.tokensOut + rescuedTokens)} tok
          </span>
          <span
            className={cn(
              'px-1.5 py-0.5 rounded-full font-sans text-[10.5px] font-medium',
              effectiveRetention >= 75
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
            )}
          >
            {effectiveRetention}% context retained
          </span>
        </div>
      </div>

      {/* Two-Column Diff: Passed Along vs Dropped / Compressed */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] bg-[var(--card)]">
        {/* Left: Passed Along */}
        <div className="p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Passed along
            </span>
            <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-subtle)]">
              {effectivePassed.length} items
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {effectivePassed.map((item) => {
              const wasRescued = Boolean(rescuedIds[item.id]);
              return (
                <div
                  key={item.id}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left transition-all animate-aui-fade-up',
                    wasRescued
                      ? 'border-emerald-500/45 bg-emerald-500/[0.08]'
                      : 'border-emerald-500/20 bg-emerald-500/[0.03]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[var(--text)]">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                        {formatCompactNumber(item.tokens)} tok
                      </span>
                      {wasRescued && (
                        <button
                          type="button"
                          onClick={() => toggleRescue(item.id)}
                          className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                          title="Remove from handoff"
                        >
                          <Check className="w-2.5 h-2.5" />
                          Pinned
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Dropped / Compressed */}
        <div className="p-3.5 bg-[var(--preview)]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
              <Scissors className="w-3.5 h-3.5" />
              Dropped / compressed
            </span>
            <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-subtle)]">
              {effectiveDropped.length} items
            </span>
          </div>

          {effectiveDropped.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] px-3 py-6 text-center text-[11.5px] text-emerald-700 dark:text-emerald-300">
              All dropped context items pinned back into this handoff.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {effectiveDropped.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-rose-500/25 bg-rose-500/[0.04] px-3 py-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                        <span className="text-[12px] font-medium text-[var(--text)]">
                          {item.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug">
                        {item.detail}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleRescue(item.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-medium border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text)] shrink-0 cursor-pointer"
                      title="Pin back into handoff packet"
                    >
                      <Plus className="w-3 h-3" />
                      Pin
                    </button>
                  </div>
                  <div className="mt-1 font-mono text-[10px] tabular-nums text-rose-600/80 dark:text-rose-400/80">
                    −{formatCompactNumber(item.tokens)} tokens pruned
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DEMO_STAGES: RelayStage[] = [
  {
    id: 'st-plan',
    name: 'Planner',
    role: 'Spec',
    color: '#1d93d2',
    variant: 'bot',
    tokensOut: 6400,
  },
  {
    id: 'st-res',
    name: 'Researcher',
    role: 'Audit',
    color: '#8b5cf6',
    variant: 'orbit',
    tokensOut: 14200,
  },
  {
    id: 'st-code',
    name: 'Coder',
    role: 'Patch',
    color: '#10b981',
    variant: 'code',
    tokensOut: 8900,
  },
  {
    id: 'st-ver',
    name: 'Verifier',
    role: 'QA',
    color: '#f59e0b',
    variant: 'shield',
    tokensOut: 4100,
  },
];

const DEMO_SEAMS: HandoffSeam[] = [
  {
    id: 'seam-1',
    fromStageId: 'st-plan',
    toStageId: 'st-res',
    retentionPct: 88,
    tokensIn: 6400,
    tokensOut: 5630,
    passed: [
      {
        id: 'p1-1',
        label: 'Acceptance criteria & SLO targets',
        detail: 'p99 webhook ingest < 40ms; zero duplicate billing debits.',
        tokens: 2100,
      },
      {
        id: 'p1-2',
        label: 'Target file manifest (7 files)',
        detail: 'Scoped to src/webhooks/* and migrations/2026*.sql.',
        tokens: 3530,
      },
    ],
    dropped: [
      {
        id: 'd1-1',
        label: 'Early brainstorming alternatives',
        detail: 'Summarized 3 rejected queue architectures into 2 bullet lines.',
        tokens: 770,
      },
    ],
  },
  {
    id: 'seam-2',
    fromStageId: 'st-res',
    toStageId: 'st-code',
    retentionPct: 62,
    tokensIn: 14200,
    tokensOut: 8800,
    passed: [
      {
        id: 'p2-1',
        label: 'EXPLAIN ANALYZE bottleneck summary',
        detail: 'Confirmed missing (customer_id, created_at DESC) index on invoice_events.',
        tokens: 3400,
      },
      {
        id: 'p2-2',
        label: 'Exact SQL migration template',
        detail: 'CREATE INDEX CONCURRENTLY syntax verified against Postgres 16.',
        tokens: 5400,
      },
    ],
    dropped: [
      {
        id: 'd2-1',
        label: 'Legacy Rails reader edge case',
        detail: 'Note that legacy worker reads replica with 2s lag was pruned during compression.',
        tokens: 1850,
      },
      {
        id: 'd2-2',
        label: 'Raw 120-line pg_stat_activity dump',
        detail: 'Replaced full lock table snapshot with 1-sentence digest.',
        tokens: 3550,
      },
    ],
  },
  {
    id: 'seam-3',
    fromStageId: 'st-code',
    toStageId: 'st-ver',
    retentionPct: 81,
    tokensIn: 8900,
    tokensOut: 7210,
    passed: [
      {
        id: 'p3-1',
        label: 'Unified git diff (+84 −19 lines)',
        detail: 'Full patch across webhook handler and migration file preserved verbatim.',
        tokens: 4900,
      },
      {
        id: 'p3-2',
        label: 'New regression fixtures',
        detail: '6 replay payloads covering duplicate delivery and out-of-order timestamps.',
        tokens: 2310,
      },
    ],
    dropped: [
      {
        id: 'd3-1',
        label: 'Intermediate TypeScript compiler retries',
        detail: 'Dropped 2 earlier failed tsc error logs after patch compiled cleanly.',
        tokens: 1690,
      },
    ],
  },
];

export default function AgentHandoffDemo() {
  return (
    <AgentHandoff
      taskTitle="Relay Handoff · Webhook Index & Patch"
      stages={DEMO_STAGES}
      seams={DEMO_SEAMS}
    />
  );
}
