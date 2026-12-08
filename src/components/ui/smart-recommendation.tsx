import React, { useState } from 'react';
import { ArrowUpRight, Check, Sparkles, Undo2, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface RecommendationOption {
  id: string;
  label: string;
  title: string;
  rationale: string;
  impact: string;
  confidence: number; // 0 - 100
  detail: string;
}

export interface SmartRecommendationProps {
  options?: RecommendationOption[];
  onAccept?: (option: RecommendationOption) => void;
  onUndo?: (option: RecommendationOption) => void;
  className?: string;
}

const DEFAULT_OPTIONS: RecommendationOption[] = [
  {
    id: 'cache-route',
    label: 'Recommended',
    title: 'Enable prompt prefix caching on triage runs',
    rationale: '82% of your last 1,400 support triage calls share the same 3.2k-token system prompt.',
    impact: '-41% cost · -340ms p50',
    confidence: 94,
    detail: 'Applies to support-triage-v2 without changing output schema.',
  },
  {
    id: 'haiku-fallback',
    label: 'Fastest',
    title: 'Route simple FAQ intents to mini model',
    rationale: 'Low-entropy ticket lookups score 98.6% equivalence on the lighter tier.',
    impact: '-62% cost · -580ms p50',
    confidence: 86,
    detail: 'Keeps complex billing & refund intents on the frontier model.',
  },
  {
    id: 'batch-eval',
    label: 'Conservative',
    title: 'Shadow-test caching on 10% traffic first',
    rationale: 'Verify token savings and hit rate in production before full cutover.',
    impact: 'Zero risk · 24h soak',
    confidence: 78,
    detail: 'Auto-promotes to 100% once hit rate exceeds 75%.',
  },
];

const ConfidenceSignal: React.FC<{ value: number }> = ({ value }) => {
  const filledBars = value >= 90 ? 4 : value >= 80 ? 3 : value >= 65 ? 2 : 1;
  const tone =
    value >= 90
      ? {
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        }
      : value >= 80
        ? {
            bar: 'bg-[var(--accent)]',
            badge: 'bg-[var(--accent-soft)] text-[var(--accent)]',
          }
        : {
            bar: 'bg-amber-500',
            badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
          };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
        tone.badge
      )}
    >
      <span className="inline-flex items-end gap-[2px]" aria-hidden="true">
        {[5, 7, 9, 11].map((h, i) => (
          <span
            key={h}
            style={{ height: `${h}px` }}
            className={cn(
              'w-[2.5px] rounded-full transition-colors',
              i < filledBars ? tone.bar : 'bg-current opacity-20'
            )}
          />
        ))}
      </span>
      <span>{value}% confidence</span>
    </span>
  );
};

export const SmartRecommendation: React.FC<SmartRecommendationProps> = ({
  options = DEFAULT_OPTIONS,
  onAccept,
  onUndo,
  className,
}) => {
  const [activeId, setActiveId] = useState(options[0]?.id ?? '');
  const [acceptedOption, setAcceptedOption] = useState<RecommendationOption | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const active = options.find((o) => o.id === activeId) ?? options[0];

  const handleAccept = () => {
    setAcceptedOption(active);
    onAccept?.(active);
  };

  const handleUndo = () => {
    if (acceptedOption) onUndo?.(acceptedOption);
    setAcceptedOption(null);
    setDismissed(false);
  };

  if (acceptedOption || dismissed) {
    return (
      <div
        className={cn(
          'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-[var(--shadow-card)] animate-aui-fade-up',
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                acceptedOption
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
              )}
            >
              {acceptedOption ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-[var(--text)]">
                {acceptedOption ? `Applied: ${acceptedOption.title}` : 'Suggestion dismissed'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {acceptedOption ? acceptedOption.impact : 'We will surface fewer suggestions like this'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header with confidence signal */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <AgentPixelMark variant="orbit" size={16} />
          <span className="text-xs font-semibold text-[var(--text)]">Smart recommendation</span>
        </div>
        <ConfidenceSignal value={active.confidence} />
      </div>

      {/* Main suggestion body */}
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--text)]">
            {active.title}
          </h3>
          <span className="inline-flex items-center gap-1 rounded-[7px] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--accent)]">
            <ArrowUpRight className="h-3 w-3" />
            {active.impact}
          </span>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">{active.rationale}</p>

        <div className="mt-2.5 rounded-[9px] border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
          <Sparkles className="mr-1.5 inline h-3 w-3 text-[var(--accent)]" />
          {active.detail}
        </div>

        {/* Alternative options */}
        {options.length > 1 && (
          <div className="mt-3.5">
            <div className="mb-1.5 text-[11px] font-medium text-[var(--text-subtle)]">
              Alternatives
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {options.map((opt) => {
                const isSelected = opt.id === active.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setActiveId(opt.id)}
                    className={cn(
                      'flex flex-col items-start rounded-[9px] border px-2.5 py-2 text-left transition-all cursor-pointer',
                      isSelected
                        ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--preview)] hover:bg-[var(--hover-bg)]'
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={cn(
                          'text-[11px] font-semibold',
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--text)]'
                        )}
                      >
                        {opt.label}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-[var(--text-subtle)]">
                        {opt.confidence}%
                      </span>
                    </div>
                    <span className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                      {opt.impact}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-2.5">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
        >
          Dismiss
        </button>

        <button
          type="button"
          onClick={handleAccept}
          className="aui-btn-primary inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-medium cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" />
          Accept recommendation
        </button>
      </div>
    </div>
  );
};

export default function SmartRecommendationDemo() {
  return <SmartRecommendation />;
}
