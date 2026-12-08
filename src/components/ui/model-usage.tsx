import React, { useMemo, useState } from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import { cn, formatCompactNumber, formatCost } from '../../lib/utils';
import { BrandLogo } from '../../lib/brand-logos';

export type UsageMetric = 'tokens' | 'cost' | 'requests';

export interface ModelSegment {
  id: string;
  name: string;
  color: string;
  tokens: number;
  cost: number;
  requests: number;
}

export interface TaskBreakdown {
  task: string;
  share: number; // 0..100
  tokens: number;
  cost: number;
  requests: number;
}

export interface ProviderUsage {
  id: string;
  provider: string;
  badgeColor: string;
  models: ModelSegment[];
  tasks: TaskBreakdown[];
}

export interface ModelUsageProps {
  providers: ProviderUsage[];
  metric?: UsageMetric;
  onMetricChange?: (metric: UsageMetric) => void;
  title?: string;
  className?: string;
}

function formatMetric(value: number, metric: UsageMetric): string {
  if (metric === 'cost') return formatCost(value);
  if (metric === 'tokens') return `${formatCompactNumber(value)} tok`;
  return formatCompactNumber(value);
}

export const ModelUsage: React.FC<ModelUsageProps> = ({
  providers,
  metric: controlledMetric,
  onMetricChange,
  title = 'Model Usage by Provider',
  className,
}) => {
  const [internalMetric, setInternalMetric] = useState<UsageMetric>('tokens');
  const metric = controlledMetric ?? internalMetric;
  const setMetric = (m: UsageMetric) => {
    setInternalMetric(m);
    onMetricChange?.(m);
  };

  const [selectedProviderId, setSelectedProviderId] = useState<string>(providers[0]?.id ?? '');
  const [hoveredSegment, setHoveredSegment] = useState<{
    providerId: string;
    model: ModelSegment;
    pct: number;
  } | null>(null);

  const totals = useMemo(() => {
    const providerTotals = providers.map((p) => {
      const sum = p.models.reduce((acc, m) => acc + m[metric], 0);
      return { id: p.id, sum };
    });
    const maxSum = Math.max(...providerTotals.map((t) => t.sum), 1);
    const grandTotal = providerTotals.reduce((acc, t) => acc + t.sum, 0);
    return { providerTotals, maxSum, grandTotal };
  }, [providers, metric]);

  const selectedProvider =
    providers.find((p) => p.id === selectedProviderId) ?? providers[0];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header & Metric Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
            {title}
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)] tabular-nums">
            Total across {providers.length} providers:{' '}
            <span className="font-medium text-[var(--text)]">
              {formatMetric(totals.grandTotal, metric)}
            </span>
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5"
          role="tablist"
          aria-label="Usage metric"
        >
          {(
            [
              { key: 'tokens', label: 'Tokens' },
              { key: 'cost', label: 'Cost' },
              { key: 'requests', label: 'Requests' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={metric === tab.key}
              onClick={() => setMetric(tab.key)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-all',
                metric === tab.key
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stacked Bars Per Provider */}
      <div className="mt-4 space-y-2.5">
        {providers.map((p) => {
          const sum = p.models.reduce((acc, m) => acc + m[metric], 0);
          const barWidthPct = (sum / totals.maxSum) * 100;
          const shareOfGrand = totals.grandTotal > 0 ? (sum / totals.grandTotal) * 100 : 0;
          const isSelected = selectedProvider?.id === p.id;

          return (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedProviderId(p.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedProviderId(p.id);
                }
              }}
              className={cn(
                'group rounded-[var(--radius-preview)] border p-2.5 transition-all cursor-pointer',
                isSelected
                  ? 'border-[#1d93d2]/40 bg-[var(--preview)] shadow-xs'
                  : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--preview)]/60'
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <div className="flex items-center gap-2 min-w-0">
                  <BrandLogo
                    name={p.provider}
                    size={18}
                    className="text-[var(--text)]"
                  />
                  <span className="font-medium text-[var(--text)] truncate">{p.provider}</span>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {shareOfGrand.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[12px] font-medium text-[var(--text)] tabular-nums">
                    {formatMetric(sum, metric)}
                  </span>
                  <ChevronRight
                    className={cn(
                      'h-3.5 w-3.5 text-[var(--text-subtle)] transition-transform',
                      isSelected && 'rotate-90 text-[#1d93d2]'
                    )}
                  />
                </div>
              </div>

              {/* Horizontal Stacked Bar */}
              <div className="mt-2 h-2.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden">
                <div
                  className="flex h-full gap-[1.5px] transition-all duration-500 ease-out"
                  style={{ width: `${Math.max(4, barWidthPct)}%` }}
                >
                  {p.models.map((m, idx) => {
                    const segPct = sum > 0 ? (m[metric] / sum) * 100 : 0;
                    const isHovered =
                      hoveredSegment?.providerId === p.id && hoveredSegment?.model.id === m.id;
                    return (
                      <div
                        key={m.id}
                        onMouseEnter={() =>
                          setHoveredSegment({ providerId: p.id, model: m, pct: segPct })
                        }
                        onMouseLeave={() => setHoveredSegment(null)}
                        style={{
                          width: `${segPct}%`,
                          backgroundColor: m.color,
                        }}
                        className={cn(
                          'h-full transition-all duration-300',
                          idx === 0 && 'rounded-l-full',
                          idx === p.models.length - 1 && 'rounded-r-full',
                          hoveredSegment &&
                            hoveredSegment.providerId === p.id &&
                            !isHovered &&
                            'opacity-40'
                        )}
                        title={`${m.name}: ${formatMetric(m[metric], metric)}`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Inline Model Legend Pills */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                {p.models.map((m) => {
                  const segPct = sum > 0 ? (m[metric] / sum) * 100 : 0;
                  const isHighlighted =
                    hoveredSegment?.providerId === p.id && hoveredSegment?.model.id === m.id;
                  return (
                    <span
                      key={m.id}
                      onMouseEnter={() =>
                        setHoveredSegment({ providerId: p.id, model: m, pct: segPct })
                      }
                      onMouseLeave={() => setHoveredSegment(null)}
                      className={cn(
                        'inline-flex items-center gap-1.5 transition-colors',
                        isHighlighted && 'text-[var(--text)] font-medium'
                      )}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-xs shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span>{m.name}</span>
                      <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                        {formatMetric(m[metric], metric)}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Task Breakdown Drawer for Selected Provider */}
      {selectedProvider && (
        <div className="mt-4 rounded-[var(--radius-preview)] border border-[var(--panel-stroke)] bg-[var(--preview)] p-3.5 animate-aui-fade-up">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text)]">
              <BrandLogo
                name={selectedProvider.provider}
                size={16}
                className="text-[var(--text)]"
              />
              <span>What {selectedProvider.provider} went into</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <Sparkles className="h-3 w-3" />
              Task attribution
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {selectedProvider.tasks.map((t) => (
              <div key={t.task} className="space-y-1">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-[var(--text)]">{t.task}</span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-mono text-[var(--text-muted)]">
                      {formatMetric(t[metric], metric)}
                    </span>
                    <span className="w-8 text-right font-medium text-[var(--text)]">
                      {t.share}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${t.share}%`,
                      backgroundColor: selectedProvider.badgeColor,
                      opacity: 0.85,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const DEMO_PROVIDERS: ProviderUsage[] = [
  {
    id: 'anthropic',
    provider: 'Anthropic',
    badgeColor: '#d97706',
    models: [
      { id: 'c37-sonnet', name: 'Claude 3.7 Sonnet', color: '#f59e0b', tokens: 6_420_000, cost: 48.15, requests: 14_200 },
      { id: 'c35-haiku', name: 'Claude 3.5 Haiku', color: '#fbbf24', tokens: 3_180_000, cost: 6.36, requests: 21_400 },
      { id: 'c-opus', name: 'Claude Opus', color: '#b45309', tokens: 890_000, cost: 26.7, requests: 1_850 },
    ],
    tasks: [
      { task: 'Autonomous Coding & Refactoring', share: 48, tokens: 5_035_000, cost: 38.98, requests: 14_800 },
      { task: 'Multi-step Agent Planning', share: 31, tokens: 3_252_000, cost: 25.17, requests: 11_200 },
      { task: 'PR Review & Diff Summaries', share: 21, tokens: 2_203_000, cost: 17.06, requests: 11_450 },
    ],
  },
  {
    id: 'openai',
    provider: 'OpenAI',
    badgeColor: '#10b981',
    models: [
      { id: 'gpt4o', name: 'GPT-4o', color: '#10b981', tokens: 4_850_000, cost: 31.52, requests: 12_900 },
      { id: 'o3-mini', name: 'o3-mini', color: '#059669', tokens: 2_120_000, cost: 14.84, requests: 4_600 },
      { id: 'gpt4o-mini', name: 'GPT-4o mini', color: '#6ee7b7', tokens: 2_640_000, cost: 1.58, requests: 26_100 },
    ],
    tasks: [
      { task: 'Tool Routing & Function Calls', share: 44, tokens: 4_228_000, cost: 21.09, requests: 20_800 },
      { task: 'Structured JSON Extraction', share: 34, tokens: 3_267_000, cost: 16.3, requests: 14_900 },
      { task: 'Eval Grading & Classification', share: 22, tokens: 2_115_000, cost: 10.55, requests: 7_900 },
    ],
  },
  {
    id: 'google',
    provider: 'Google',
    badgeColor: '#1d93d2',
    models: [
      { id: 'g25-pro', name: 'Gemini 2.5 Pro', color: '#1d93d2', tokens: 3_410_000, cost: 15.35, requests: 5_400 },
      { id: 'g20-flash', name: 'Gemini 2.0 Flash', color: '#7dd3fc', tokens: 3_890_000, cost: 2.33, requests: 18_700 },
    ],
    tasks: [
      { task: 'Long-Context Repo Indexing', share: 56, tokens: 4_088_000, cost: 9.9, requests: 11_200 },
      { task: 'Multimodal UI Inspection', share: 27, tokens: 1_971_000, cost: 4.77, requests: 6_800 },
      { task: 'Fast Document Grounding', share: 17, tokens: 1_241_000, cost: 3.01, requests: 6_100 },
    ],
  },
  {
    id: 'meta',
    provider: 'Meta',
    badgeColor: '#8b5cf6',
    models: [
      { id: 'llama-70b', name: 'Llama 3.3 70B', color: '#8b5cf6', tokens: 2_340_000, cost: 2.81, requests: 9_100 },
      { id: 'llama-8b', name: 'Llama 3.1 8B', color: '#c4b5fd', tokens: 1_820_000, cost: 0.45, requests: 19_400 },
    ],
    tasks: [
      { task: 'PII Guardrails & Moderation', share: 52, tokens: 2_163_000, cost: 1.7, requests: 15_600 },
      { task: 'Local Batch Summarization', share: 31, tokens: 1_290_000, cost: 1.01, requests: 8_400 },
      { task: 'Query Rewriting', share: 17, tokens: 707_000, cost: 0.55, requests: 4_500 },
    ],
  },
];

export default function ModelUsageDemo() {
  return <ModelUsage providers={DEMO_PROVIDERS} />;
}
