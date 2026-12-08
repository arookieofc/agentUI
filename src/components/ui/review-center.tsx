import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Shield,
  SkipForward,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type ReviewRisk = 'high' | 'medium' | 'low';
export type ReviewDecision = 'approved' | 'edited' | 'rejected' | 'skipped';

export interface UncertainSpan {
  text: string;
  reason: string;
  confidence: number;
}

export interface ReviewItem {
  id: string;
  title: string;
  agentName: string;
  agentVariant: AgentMarkVariant;
  target: string;
  risk: ReviewRisk;
  draftParts: Array<string | UncertainSpan>;
}

export interface ReviewCenterProps {
  items: ReviewItem[];
  className?: string;
}

const RISK_ORDER: Record<ReviewRisk, number> = { high: 0, medium: 1, low: 2 };

const DEFAULT_ITEMS: ReviewItem[] = [
  {
    id: 'rev-1',
    title: 'Issue prorated refund & credit memo',
    agentName: 'Billing Agent',
    agentVariant: 'shield',
    target: 'stripe.refunds.create(ch_91a8)',
    risk: 'high',
    draftParts: [
      'Refunding ',
      {
        text: '$1,420.00 (pro-rata 18 days)',
        reason: 'Calculated from Q3 seat count; contract renewal addendum was unindexed.',
        confidence: 0.61,
      },
      ' to Acme Corp and sending credit receipt to ',
      {
        text: 'ap-billing@acme.io',
        reason: 'Email inferred from prior thread rather than verified Stripe customer record.',
        confidence: 0.58,
      },
      '.',
    ],
  },
  {
    id: 'rev-2',
    title: 'Run SQL migration on prod-billing',
    agentName: 'DB Ops Agent',
    agentVariant: 'code',
    target: 'migrations/044_add_idx.sql',
    risk: 'high',
    draftParts: [
      'CREATE UNIQUE INDEX CONCURRENTLY idx_ledger_inv ON billing_events (tenant_id, invoice_id) WHERE ',
      {
        text: "status != 'voided'",
        reason: 'Uncertain if legacy status "cancelled" rows should also be excluded.',
        confidence: 0.67,
      },
      ';',
    ],
  },
  {
    id: 'rev-3',
    title: 'Send customer incident postmortem',
    agentName: 'Comms Agent',
    agentVariant: 'spark',
    target: 'statuspage.io · Incident #812',
    risk: 'medium',
    draftParts: [
      'Between 04:12 and 04:19 UTC, elevated checkout latency impacted ',
      {
        text: '~1.8% of EU requests',
        reason: 'Estimated from sampled edge logs; full aggregation still running.',
        confidence: 0.72,
      },
      '. Root cause has been mitigated with zero data loss.',
    ],
  },
  {
    id: 'rev-4',
    title: 'Archive stale feature flag',
    agentName: 'Cleanup Bot',
    agentVariant: 'grid',
    target: 'flags/use_legacy_retry_v1',
    risk: 'low',
    draftParts: [
      'Disabling and archiving flag use_legacy_retry_v1 after ',
      {
        text: '30 consecutive days',
        reason: 'Last evaluation event seen 29d 18h ago in staging.',
        confidence: 0.81,
      },
      ' with 0% production traffic.',
    ],
  },
];

function flattenDraft(parts: ReviewItem['draftParts']): string {
  return parts.map((p) => (typeof p === 'string' ? p : p.text)).join('');
}

export const ReviewCenter: React.FC<ReviewCenterProps> = ({ items, className }) => {
  const sortedItems = useMemo(
    () => [...items].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]),
    [items]
  );

  const [cursor, setCursor] = useState(0);
  const [decisions, setDecisions] = useState<Record<string, ReviewDecision>>({});
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [activeSpan, setActiveSpan] = useState<UncertainSpan | null>(null);

  const currentItem = sortedItems[cursor] ?? null;
  const completedCount = Object.keys(decisions).length;
  const allDone = cursor >= sortedItems.length;

  const commitDecision = useCallback(
    (decision: ReviewDecision) => {
      if (!currentItem) return;
      setDecisions((prev) => ({ ...prev, [currentItem.id]: decision }));
      setEditing(false);
      setActiveSpan(null);
      setCursor((c) => c + 1);
    },
    [currentItem]
  );

  const startEdit = useCallback(() => {
    if (!currentItem) return;
    setEditValue(flattenDraft(currentItem.draftParts));
    setEditing(true);
    setActiveSpan(null);
  }, [currentItem]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (allDone || editing) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'a') {
        e.preventDefault();
        commitDecision('approved');
      } else if (key === 'e') {
        e.preventDefault();
        startEdit();
      } else if (key === 'r') {
        e.preventDefault();
        commitDecision('rejected');
      } else if (key === 's') {
        e.preventDefault();
        commitDecision('skipped');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allDone, editing, commitDecision, startEdit]);

  const resetQueue = () => {
    setCursor(0);
    setDecisions({});
    setEditing(false);
    setActiveSpan(null);
  };

  const riskBadgeStyle = (risk: ReviewRisk) => {
    if (risk === 'high') {
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25';
    }
    if (risk === 'medium') {
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25';
    }
    return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25';
  };

  const summaryCounts = useMemo(() => {
    const counts: Record<ReviewDecision, number> = {
      approved: 0,
      edited: 0,
      rejected: 0,
      skipped: 0,
    };
    Object.values(decisions).forEach((d) => {
      counts[d] += 1;
    });
    return counts;
  }, [decisions]);

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header + Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-amber-500" />
          <span className="text-[13px] font-semibold text-[var(--text)]">Review Center</span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
            Sorted by risk
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {completedCount}/{sortedItems.length} triaged
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--muted-bg)]">
            <div
              className="h-full rounded-full bg-[#1d93d2] transition-all duration-300"
              style={{ width: `${(completedCount / sortedItems.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Queue Mini-Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border)] bg-[var(--preview)] px-4 py-2 aui-scroll">
        {sortedItems.map((item, idx) => {
          const dec = decisions[item.id];
          const isCurrent = idx === cursor;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCursor(idx);
                setEditing(false);
                setActiveSpan(null);
              }}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer',
                isCurrent
                  ? 'border-[var(--text)]/35 bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:bg-[var(--hover-bg)]',
                dec && !isCurrent && 'opacity-60'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  item.risk === 'high' && 'bg-rose-500',
                  item.risk === 'medium' && 'bg-amber-500',
                  item.risk === 'low' && 'bg-emerald-500'
                )}
              />
              <span className="max-w-[110px] truncate">{item.title}</span>
              {dec && (
                <span className="font-mono text-[9.5px] uppercase text-[var(--text-subtle)]">
                  · {dec[0]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Single-Item Workspace */}
      {!allDone && currentItem ? (
        <div className="p-4 space-y-3.5">
          {/* Item Metadata */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
                <AgentPixelMark
                  variant={currentItem.agentVariant}
                  color={currentItem.risk === 'high' ? '#e11d48' : '#1d93d2'}
                  size={16}
                />
              </div>
              <div className="min-w-0">
                <h4 className="text-[13.5px] font-semibold text-[var(--text)] leading-snug">
                  {currentItem.title}
                </h4>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span>{currentItem.agentName}</span>
                  <span>·</span>
                  <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
                    {currentItem.target}
                  </span>
                </div>
              </div>
            </div>

            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide',
                riskBadgeStyle(currentItem.risk)
              )}
            >
              <AlertTriangle className="h-3 w-3" />
              {currentItem.risk} risk
            </span>
          </div>

          {/* Diff / Draft with Uncertain Amber Spans */}
          {!editing ? (
            <div className="space-y-2">
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--preview)] p-3.5 text-[13px] leading-relaxed text-[var(--text)]">
                {currentItem.draftParts.map((part, i) => {
                  if (typeof part === 'string') {
                    return <React.Fragment key={i}>{part}</React.Fragment>;
                  }
                  const isSelected = activeSpan?.text === part.text;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setActiveSpan((cur) => (cur?.text === part.text ? null : part))
                      }
                      className={cn(
                        'mx-0.5 inline rounded px-1 py-0.5 font-medium underline decoration-wavy decoration-amber-500/80 underline-offset-2 transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-amber-500/25 text-amber-800 dark:text-amber-200'
                          : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
                      )}
                      title="Click to inspect uncertainty"
                    >
                      {part.text}
                    </button>
                  );
                })}
              </div>

              {/* Amber Uncertainty Inspector */}
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[11.5px]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                {activeSpan ? (
                  <div className="flex-1 text-[var(--text)]">
                    <span className="font-mono text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                      {Math.round(activeSpan.confidence * 100)}% confidence ·{' '}
                    </span>
                    <span className="text-[var(--text-muted)]">{activeSpan.reason}</span>
                  </div>
                ) : (
                  <span className="text-[var(--text-muted)]">
                    Highlighted <span className="font-medium text-amber-700 dark:text-amber-300">amber spans</span> indicate low-confidence values — click any span to inspect why.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                rows={3}
                className="w-full rounded-[10px] border border-[#1d93d2] bg-[var(--preview)] p-3 text-[12.5px] leading-relaxed text-[var(--text)] focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => commitDecision('edited')}
                  className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11.5px] font-medium cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save & Approve
                </button>
              </div>
            </div>
          )}

          {/* Single-Key Triage Action Bar */}
          {!editing && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => commitDecision('approved')}
                  className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                  <kbd className="ml-0.5 rounded bg-white/15 px-1.5 py-0.2 font-mono text-[10px]">
                    A
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  Edit
                  <kbd className="rounded border border-[var(--border)] bg-[var(--card)] px-1 font-mono text-[10px] text-[var(--text-muted)]">
                    E
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() => commitDecision('rejected')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/8 px-2.5 py-1.5 text-[12px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                  <kbd className="rounded border border-rose-500/30 bg-[var(--card)]/70 px-1 font-mono text-[10px]">
                    R
                  </kbd>
                </button>
              </div>

              <button
                type="button"
                onClick={() => commitDecision('skipped')}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Skip
                <kbd className="rounded border border-[var(--border)] bg-[var(--preview)] px-1 font-mono text-[10px]">
                  S
                </kbd>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Queue Complete Summary */
        <div className="p-6 text-center space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-[14px] font-semibold text-[var(--text)]">
              Review queue cleared
            </h4>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)] tabular-nums">
              {summaryCounts.approved} approved · {summaryCounts.edited} edited ·{' '}
              {summaryCounts.rejected} rejected · {summaryCounts.skipped} skipped
            </p>
          </div>
          <button
            type="button"
            onClick={resetQueue}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Review queue again
          </button>
        </div>
      )}
    </div>
  );
};

export default function ReviewCenterDemo() {
  return <ReviewCenter items={DEFAULT_ITEMS} />;
}
