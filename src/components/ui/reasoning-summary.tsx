import React, { useState } from 'react';
import {
  Clock,
  Cpu,
  ExternalLink,
  Sparkles,
  X,
} from 'lucide-react';
import { cn, formatCompactNumber, formatCost } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo, resolveBrandKey } from '../../lib/brand-logos';

export type ReasoningPhaseKind = 'planning' | 'retrieval' | 'tool-calls' | 'synthesis';

export interface ReasoningPhase {
  kind: ReasoningPhaseKind;
  label: string;
  seconds: number;
  detail: string;
  color: string;
  dotClass: string;
}

export interface ReasoningModel {
  id: string;
  name: string;
  role: string;
  tokens: number;
  accent?: string;
  brand?: string;
}

export interface ReasoningSource {
  id: string;
  label: string;
  kind: 'code' | 'doc' | 'db' | 'web';
  relevance: number;
  snippet: string;
  path: string;
  brand?: string;
}

export interface ReasoningSummaryProps {
  agentName?: string;
  agentVariant?: AgentMarkVariant;
  query: string;
  phases: ReasoningPhase[];
  models: ReasoningModel[];
  sources: ReasoningSource[];
  costUsd?: number;
  className?: string;
}

const DEFAULT_PHASES: ReasoningPhase[] = [
  {
    kind: 'planning',
    label: 'Planning',
    seconds: 2.1,
    detail: 'Decomposed billing idempotency question into webhook replay + ledger check.',
    color: '#8b5cf6',
    dotClass: 'bg-violet-500',
  },
  {
    kind: 'retrieval',
    label: 'Retrieval',
    seconds: 3.4,
    detail: 'Queried vector index (top-12 chunks) and reranked down to 4 high-signal sources.',
    color: '#1d93d2',
    dotClass: 'bg-[#1d93d2]',
  },
  {
    kind: 'tool-calls',
    label: 'Tool Calls',
    seconds: 5.8,
    detail: 'Executed 2 read-only SQL checks and inspected Stripe webhook retry logs.',
    color: '#f59e0b',
    dotClass: 'bg-amber-500',
  },
  {
    kind: 'synthesis',
    label: 'Synthesis',
    seconds: 3.5,
    detail: 'Drafted concise root-cause explanation with inline file references and SQL diff.',
    color: '#10b981',
    dotClass: 'bg-emerald-500',
  },
];

const DEFAULT_MODELS: ReasoningModel[] = [
  { id: 'm1', name: 'claude-3.7-sonnet', role: 'Planner & Synth', tokens: 6420, accent: '#D97757', brand: 'claude' },
  { id: 'm2', name: 'gemini-2.5-flash', role: 'Reranker', tokens: 1980, accent: '#8b5cf6', brand: 'gemini' },
  { id: 'm3', name: 'text-embed-3-lg', role: 'Embeddings', tokens: 420, accent: '#10b981', brand: 'openai' },
];

const DEFAULT_SOURCES: ReasoningSource[] = [
  {
    id: 's1',
    label: 'webhooks/stripe.ts',
    kind: 'code',
    relevance: 0.96,
    path: 'src/billing/webhooks/stripe.ts:L142-L178',
    snippet:
      'Idempotency key derives from event.id rather than invoice.id, allowing duplicate ledger writes on manual replay.',
    brand: 'github',
  },
  {
    id: 's2',
    label: 'RFC-042 Ledger',
    kind: 'doc',
    relevance: 0.91,
    path: 'docs/rfcs/042-ledger-guarantees.md',
    snippet:
      'All settlement mutations must enforce a unique composite index on (tenant_id, invoice_id, charge_type).',
    brand: 'notion',
  },
  {
    id: 's3',
    label: 'pg_billing_events',
    kind: 'db',
    relevance: 0.88,
    path: 'postgres://prod-ro/billing_events (last 24h)',
    snippet:
      'Found 3 duplicate charge_succeeded rows between 04:12–04:19 UTC following Stripe retry burst.',
    brand: 'postgres',
  },
  {
    id: 's4',
    label: 'Stripe Retry Docs',
    kind: 'web',
    relevance: 0.79,
    path: 'docs.stripe.com/webhooks#handle-duplicate-events',
    snippet:
      'Webhook endpoints might occasionally receive the same event more than once; guard by logging processed IDs.',
    brand: 'stripe',
  },
];

function resolveSourceBrand(src: ReasoningSource): string {
  if (src.brand) return src.brand;
  const inferred = resolveBrandKey(`${src.label} ${src.path}`);
  if (inferred) return inferred;
  switch (src.kind) {
    case 'code':
      return 'github';
    case 'db':
      return 'postgres';
    case 'web':
      return 'browser';
    default:
      return 'notion';
  }
}

export const ReasoningSummary: React.FC<ReasoningSummaryProps> = ({
  agentName = 'Billing Investigator',
  agentVariant = 'spark',
  query,
  phases,
  models,
  sources,
  costUsd = 0.024,
  className,
}) => {
  const [activePhase, setActivePhase] = useState<ReasoningPhaseKind | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [activeModelId, setActiveModelId] = useState<string | null>(null);

  const totalSeconds = phases.reduce((acc, p) => acc + p.seconds, 0);
  const totalTokens = models.reduce((acc, m) => acc + m.tokens, 0);

  const inspectedPhase = phases.find((p) => p.kind === activePhase) ?? null;
  const selectedSource = sources.find((s) => s.id === selectedSourceId) ?? null;

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
            <AgentPixelMark variant={agentVariant} color="#1d93d2" size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[12.5px] font-semibold text-[var(--text)]">
                Reasoning Summary
              </span>
              <span className="text-[11px] text-[var(--text-subtle)]">·</span>
              <span className="truncate text-[11.5px] text-[var(--text-muted)]">
                {agentName}
              </span>
            </div>
            <p className="truncate text-[11px] text-[var(--text-muted)]">{query}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] tabular-nums">
            <Clock className="h-3 w-3 text-[var(--text-muted)]" />
            {totalSeconds.toFixed(1)}s
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--preview)] px-2 py-1 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
            {formatCompactNumber(totalTokens)} tok · {formatCost(costUsd)}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-4">
        {/* Segmented Proportional Time Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text)]">Time by phase</span>
            <span className="tabular-nums">Click a segment to inspect</span>
          </div>

          <div className="flex h-3 w-full gap-1 rounded-full bg-[var(--muted-bg)] p-0.5">
            {phases.map((phase) => {
              const pct = totalSeconds > 0 ? (phase.seconds / totalSeconds) * 100 : 0;
              const isSelected = activePhase === phase.kind;
              const isDimmed = activePhase !== null && !isSelected;
              return (
                <button
                  key={phase.kind}
                  type="button"
                  onClick={() =>
                    setActivePhase((cur) => (cur === phase.kind ? null : phase.kind))
                  }
                  onMouseEnter={() => setActivePhase(phase.kind)}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: phase.color,
                  }}
                  className={cn(
                    'h-full rounded-full transition-all duration-200 cursor-pointer',
                    isSelected && 'ring-2 ring-offset-1 ring-offset-[var(--card)] ring-[var(--text)]/25',
                    isDimmed && 'opacity-35'
                  )}
                  title={`${phase.label}: ${phase.seconds.toFixed(1)}s (${Math.round(pct)}%)`}
                />
              );
            })}
          </div>

          {/* Exact Seconds Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {phases.map((phase) => {
              const pct = totalSeconds > 0 ? Math.round((phase.seconds / totalSeconds) * 100) : 0;
              const isSelected = activePhase === phase.kind;
              return (
                <button
                  key={phase.kind}
                  type="button"
                  onClick={() =>
                    setActivePhase((cur) => (cur === phase.kind ? null : phase.kind))
                  }
                  className={cn(
                    'flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-[var(--text)]/25 bg-[var(--preview)] shadow-[var(--shadow-card)]'
                      : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <div className="flex items-center gap-1.5 w-full">
                    <span className={cn('h-2 w-2 rounded-full shrink-0', phase.dotClass)} />
                    <span className="truncate text-[11px] font-medium text-[var(--text-muted)]">
                      {phase.label}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-[14px] font-semibold text-[var(--text)]">
                      {phase.seconds.toFixed(1)}s
                    </span>
                    <span className="text-[10.5px] text-[var(--text-subtle)]">{pct}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Phase Detail Callout */}
          {inspectedPhase && (
            <div className="animate-aui-fade-up flex items-start justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11.5px]">
              <div className="flex items-start gap-2">
                <Sparkles
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  style={{ color: inspectedPhase.color }}
                />
                <div>
                  <span className="font-semibold text-[var(--text)]">
                    {inspectedPhase.label} ({inspectedPhase.seconds.toFixed(1)}s):{' '}
                  </span>
                  <span className="text-[var(--text-muted)]">{inspectedPhase.detail}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePhase(null)}
                className="text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                aria-label="Dismiss phase note"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Participating Models */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Cpu className="h-3.5 w-3.5" />
            <span>Participating models</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {models.map((m) => {
              const selected = activeModelId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveModelId((cur) => (cur === m.id ? null : m.id))}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-all cursor-pointer',
                    selected
                      ? 'border-[#1d93d2]/50 bg-[var(--accent-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <BrandLogo name={m.brand ?? m.name} size={14} />
                  <span className="font-mono font-medium">{m.name}</span>
                  <span className="text-[var(--text-muted)]">· {m.role}</span>
                  {selected && (
                    <span className="font-mono text-[10px] text-[#1d93d2] tabular-nums">
                      ({formatCompactNumber(m.tokens)} tok)
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Searched Source Badges */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="font-medium">Searched sources ({sources.length})</span>
            <span>Click a badge to preview excerpt</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sources.map((src) => {
              const isSelected = selectedSourceId === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() =>
                    setSelectedSourceId((cur) => (cur === src.id ? null : src.id))
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px] transition-all cursor-pointer',
                    isSelected
                      ? 'border-[#1d93d2] bg-[var(--accent-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <BrandLogo name={resolveSourceBrand(src)} size={14} />
                  <span className="font-medium">{src.label}</span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {Math.round(src.relevance * 100)}%
                  </span>
                </button>
              );
            })}
          </div>

          {selectedSource && (
            <div className="animate-aui-fade-up rounded-lg border border-[var(--border)] bg-[var(--preview)] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BrandLogo name={resolveSourceBrand(selectedSource)} size={14} />
                  <span className="truncate font-mono text-[11px] font-medium text-[var(--text)]">
                    {selectedSource.path}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Match {Math.round(selectedSource.relevance * 100)}%
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </span>
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
                “{selectedSource.snippet}”
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function ReasoningSummaryDemo() {
  return (
    <ReasoningSummary
      query="Why did invoice #INV-8841 double-post during last night's Stripe retry spike?"
      phases={DEFAULT_PHASES}
      models={DEFAULT_MODELS}
      sources={DEFAULT_SOURCES}
      costUsd={0.024}
    />
  );
}
