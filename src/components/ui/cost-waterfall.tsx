import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Wrench,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { cn, formatCost, formatCompactNumber, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type CostEntryKind = 'llm' | 'subagent' | 'tool';

export interface CostWaterfallItem {
  id: string;
  label: string;
  kind: CostEntryKind;
  modelOrTool: string;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  durationMs: number;
  agentVariant?: AgentMarkVariant;
  agentColor?: string;
}

export interface CostWaterfallProps {
  runId?: string;
  items: CostWaterfallItem[];
  className?: string;
}

const DEMO_ITEMS: CostWaterfallItem[] = [
  {
    id: 'cw-1',
    label: 'Code Agent · PR diff synthesis',
    kind: 'subagent',
    modelOrTool: 'claude-sonnet-4',
    costUsd: 0.148,
    inputTokens: 28_400,
    outputTokens: 4_120,
    cachedTokens: 16_200,
    durationMs: 11_400,
    agentVariant: 'code',
    agentColor: '#1d93d2',
  },
  {
    id: 'cw-2',
    label: 'Primary planner · architecture pass',
    kind: 'llm',
    modelOrTool: 'claude-opus-4',
    costUsd: 0.112,
    inputTokens: 11_200,
    outputTokens: 2_380,
    cachedTokens: 4_800,
    durationMs: 7_850,
  },
  {
    id: 'cw-3',
    label: 'Security Auditor · static scan + triage',
    kind: 'subagent',
    modelOrTool: 'claude-sonnet-4',
    costUsd: 0.064,
    inputTokens: 19_600,
    outputTokens: 1_540,
    cachedTokens: 11_000,
    durationMs: 6_200,
    agentVariant: 'shield',
    agentColor: '#8b5cf6',
  },
  {
    id: 'cw-4',
    label: 'Test Runner · repair failing specs',
    kind: 'llm',
    modelOrTool: 'gpt-4.1-mini',
    costUsd: 0.031,
    inputTokens: 24_800,
    outputTokens: 1_890,
    cachedTokens: 14_400,
    durationMs: 4_100,
  },
  {
    id: 'cw-5',
    label: 'semantic_code_search (6 calls)',
    kind: 'tool',
    modelOrTool: 'text-embedding-3',
    costUsd: 0.012,
    inputTokens: 14_200,
    outputTokens: 0,
    cachedTokens: 0,
    durationMs: 1_450,
  },
  {
    id: 'cw-6',
    label: 'sandbox_exec · vitest + tsc',
    kind: 'tool',
    modelOrTool: 'e2b-microvm',
    costUsd: 0.008,
    inputTokens: 3_100,
    outputTokens: 820,
    cachedTokens: 0,
    durationMs: 5_300,
  },
];

const KIND_STYLE: Record<CostEntryKind, { badge: string; barColor: string; label: string }> = {
  llm: {
    badge: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25',
    barColor: '#1d93d2',
    label: 'LLM',
  },
  subagent: {
    badge: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
    barColor: '#8b5cf6',
    label: 'Sub-agent',
  },
  tool: {
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    barColor: '#d97706',
    label: 'Tool',
  },
};

export const CostWaterfall: React.FC<CostWaterfallProps> = ({
  runId = 'run_84f2a',
  items,
  className,
}) => {
  const [metric, setMetric] = useState<'cost' | 'tokens'>('cost');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const enriched = useMemo(() => {
    const getVal = (item: CostWaterfallItem) =>
      metric === 'cost' ? item.costUsd : item.inputTokens + item.outputTokens;

    const sorted = [...items].sort((a, b) => getVal(b) - getVal(a));
    const total = sorted.reduce((sum, i) => sum + getVal(i), 0) || 1;

    let cumulative = 0;
    const rows = sorted.map((item) => {
      const value = getVal(item);
      const offsetPct = (cumulative / total) * 100;
      const widthPct = (value / total) * 100;
      cumulative += value;
      return {
        item,
        value,
        offsetPct,
        widthPct,
        sharePct: (value / total) * 100,
      };
    });

    return { rows, total };
  }, [items, metric]);

  const totalCost = items.reduce((s, i) => s + i.costUsd, 0);
  const totalTokens = items.reduce((s, i) => s + i.inputTokens + i.outputTokens, 0);
  const totalCached = items.reduce((s, i) => s + i.cachedTokens, 0);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <BarChart3 className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
                Cost Waterfall
              </h3>
              <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">{runId}</span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              Sorted highest first · {formatCost(totalCost)} · {formatCompactNumber(totalTokens)} tok
            </p>
          </div>
        </div>

        {/* Cost / Tokens Segmented Toggle */}
        <div className="inline-flex items-center rounded-lg bg-[var(--muted-bg)] p-0.5 text-[11.5px]">
          <button
            type="button"
            onClick={() => setMetric('cost')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer',
              metric === 'cost'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            Cost ($)
          </button>
          <button
            type="button"
            onClick={() => setMetric('tokens')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer',
              metric === 'tokens'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            Tokens
          </button>
        </div>
      </div>

      {/* Summary KPI bar */}
      <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-b border-[var(--border)] bg-[var(--preview)] text-center">
        <div className="px-3 py-2">
          <div className="text-[10.5px] text-[var(--text-muted)]">Total Spend</div>
          <div className="font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
            {formatCost(totalCost)}
          </div>
        </div>
        <div className="px-3 py-2">
          <div className="text-[10.5px] text-[var(--text-muted)]">Total Tokens</div>
          <div className="font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
            {formatCompactNumber(totalTokens)}
          </div>
        </div>
        <div className="px-3 py-2">
          <div className="text-[10.5px] text-[var(--text-muted)]">Prompt Cache</div>
          <div className="font-mono text-[14px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatCompactNumber(totalCached)} hit
          </div>
        </div>
      </div>

      {/* Waterfall Rows */}
      <div className="p-3 space-y-1.5">
        {/* Scale header */}
        <div className="hidden sm:grid grid-cols-12 items-center px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-subtle)]">
          <div className="col-span-5">Step (most expensive first)</div>
          <div className="col-span-5 flex justify-between px-1 tabular-nums">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <div className="col-span-2 text-right">{metric === 'cost' ? 'USD' : 'Tokens'}</div>
        </div>

        {enriched.rows.map(({ item, value, offsetPct, widthPct, sharePct }) => {
          const style = KIND_STYLE[item.kind];
          const isOpen = expandedId === item.id;

          return (
            <div
              key={item.id}
              className={cn(
                'rounded-[var(--radius-preview)] border transition-colors',
                isOpen
                  ? 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
                  : 'border-transparent hover:bg-[var(--hover-bg)]'
              )}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : item.id)}
                className="w-full grid grid-cols-1 sm:grid-cols-12 items-center gap-2 px-2.5 py-2 text-left cursor-pointer"
              >
                {/* Label + kind icon */}
                <div className="sm:col-span-5 flex items-center gap-2 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
                  )}
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--preview)] border border-[var(--border)]">
                    {item.kind === 'subagent' ? (
                      <AgentPixelMark
                        variant={item.agentVariant ?? 'code'}
                        color={item.agentColor ?? '#8b5cf6'}
                        size={12}
                      />
                    ) : item.kind === 'tool' ? (
                      <Wrench className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-medium text-[var(--text)]">
                      {item.label}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-subtle)]">
                      <span
                        className={cn(
                          'rounded border px-1 py-0 text-[9.5px] font-medium',
                          style.badge
                        )}
                      >
                        {style.label}
                      </span>
                      <span className="truncate font-mono">{item.modelOrTool}</span>
                    </div>
                  </div>
                </div>

                {/* Offset proportional waterfall bar */}
                <div className="sm:col-span-5 relative h-5 flex items-center">
                  <div className="relative h-2.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden">
                    {/* subtle midpoint guide */}
                    <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px border-l border-dashed border-[var(--border)]" />
                    {/* offset waterfall bar */}
                    <div
                      style={{
                        left: `${offsetPct}%`,
                        width: `${Math.max(widthPct, 2)}%`,
                        backgroundColor: style.barColor,
                      }}
                      className="absolute top-0 bottom-0 rounded-full transition-all duration-500 ease-out"
                    />
                  </div>
                </div>

                {/* Numeric readout */}
                <div className="sm:col-span-2 flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-center font-mono tabular-nums">
                  <span className="text-[12px] font-semibold text-[var(--text)]">
                    {metric === 'cost' ? formatCost(value) : formatCompactNumber(value)}
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)]">
                    {sharePct.toFixed(1)}%
                  </span>
                </div>
              </button>

              {/* Expandable token & latency breakdown */}
              {isOpen && (
                <div className="mx-2.5 mb-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] p-2.5 text-[11px] font-mono tabular-nums animate-aui-fade-up">
                  <div>
                    <div className="text-[10px] font-sans text-[var(--text-subtle)]">Input</div>
                    <div className="font-medium text-[var(--text)]">
                      {formatCompactNumber(item.inputTokens)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-sans text-[var(--text-subtle)]">Output</div>
                    <div className="font-medium text-[var(--text)]">
                      {formatCompactNumber(item.outputTokens)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-sans text-[var(--text-subtle)]">Cached</div>
                    <div className="font-medium text-emerald-600 dark:text-emerald-400">
                      {formatCompactNumber(item.cachedTokens)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-sans text-[var(--text-subtle)]">Latency</div>
                    <div className="font-medium text-[var(--text)]">
                      {formatDuration(item.durationMs)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Total footer row */}
        <div className="mt-2 flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-muted)]">
            <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
            Cumulative Run Total ({items.length} calls)
          </span>
          <span className="font-mono font-semibold text-[var(--text)] tabular-nums">
            {metric === 'cost' ? formatCost(enriched.total) : `${formatCompactNumber(enriched.total)} tokens`}
          </span>
        </div>
      </div>
    </div>
  );
};

export default function CostWaterfallDemo() {
  return (
    <div className="w-full max-w-[720px] mx-auto">
      <CostWaterfall items={DEMO_ITEMS} />
    </div>
  );
}
