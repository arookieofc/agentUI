import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Check,
  RotateCcw,
  Eye,
  EyeOff,
  Loader2,
  ChevronRight,
  Sparkles,
  FileCode,
  Shield,
  Terminal,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type AwayItemGroup = 'needs_you' | 'failed' | 'done';

export interface AwaySummaryItem {
  id: string;
  group: AwayItemGroup;
  title: string;
  subtitle: string;
  sourceTool?: string;
  agentName: string;
  agentVariant: AgentMarkVariant;
  agentColor: string;
  timestamp: string;
  actionLabel: string;
  detailTitle?: string;
  detailLines?: string[];
  resolvedNote?: string;
}

export interface AwaySummaryProps {
  awayDuration?: string;
  timeRange?: string;
  items: AwaySummaryItem[];
  onApprove?: (id: string) => void;
  onRetry?: (id: string) => void;
  onView?: (id: string) => void;
  onReset?: () => void;
  className?: string;
}

const INITIAL_ITEMS: AwaySummaryItem[] = [
  {
    id: 'away-1',
    group: 'needs_you',
    title: 'Promote auth-service v2.14 to production',
    subtitle: 'Canary passed 0.00% error rate across 48k requests',
    sourceTool: 'Vercel',
    agentName: 'Deployer',
    agentVariant: 'shield',
    agentColor: '#d97706',
    timestamp: '14m ago',
    actionLabel: 'Approve',
    detailTitle: 'Release manifest · prod-us-east',
    detailLines: [
      'image: ghcr.io/acme/auth-service@sha256:8f31c9a',
      'canary_p99: 38ms (-6ms vs baseline)',
      'rollback_ready: true · window 15m',
    ],
    resolvedNote: 'Approved — rolling out to 100% traffic',
  },
  {
    id: 'away-2',
    group: 'needs_you',
    title: 'Add read:billing scope to Analytics MCP',
    subtitle: 'Requested to generate Q4 churn cohort report',
    sourceTool: 'Stripe',
    agentName: 'Analyst',
    agentVariant: 'spark',
    agentColor: '#8b5cf6',
    timestamp: '48m ago',
    actionLabel: 'Approve',
    detailTitle: 'Permission diff · mcp-analytics',
    detailLines: [
      '+ scope: stripe.invoices.read (read-only)',
      '+ scope: stripe.subscriptions.read (read-only)',
      'expires: 24h · audit_log: enabled',
    ],
    resolvedNote: 'Scope granted for 24h · report resumed',
  },
  {
    id: 'away-3',
    group: 'failed',
    title: 'E2E checkout webhook suite timed out',
    subtitle: 'Stripe sandbox returned 504 after 30s on retry 2/2',
    sourceTool: 'Stripe',
    agentName: 'QA Runner',
    agentVariant: 'grid',
    agentColor: '#e11d48',
    timestamp: '1h 12m ago',
    actionLabel: 'Retry',
    detailTitle: 'Last test log · tests/e2e/checkout.spec.ts',
    detailLines: [
      '✓ creates checkout session (412ms)',
      '✓ verifies idempotency header (188ms)',
      '✕ waits for invoice.paid webhook (30,000ms timeout)',
    ],
    resolvedNote: 'Retried — 14/14 webhook specs passed in 6.4s',
  },
  {
    id: 'away-4',
    group: 'failed',
    title: 'Sync vector index for docs/v4 migration',
    subtitle: 'Rate limit exceeded (429) on batch 18 of 22',
    sourceTool: 'Postgres',
    agentName: 'Indexer',
    agentVariant: 'orbit',
    agentColor: '#1d93d2',
    timestamp: '2h 05m ago',
    actionLabel: 'Retry',
    detailTitle: 'Embedding worker · docs-v4',
    detailLines: [
      'embedded: 3,420 / 4,180 chunks (81.8%)',
      'checkpoint saved at batch #18',
      'backoff: 12s recommended',
    ],
    resolvedNote: 'Resumed from batch #18 — 4,180/4,180 chunks synced',
  },
  {
    id: 'away-5',
    group: 'done',
    title: 'Refactored session cookie parser & added 18 unit tests',
    subtitle: 'PR #418 merged cleanly · +214 -89 across 4 files',
    sourceTool: 'GitHub',
    agentName: 'Coder',
    agentVariant: 'code',
    agentColor: '#1d93d2',
    timestamp: '2h 41m ago',
    actionLabel: 'View',
    detailTitle: 'PR #418 · feat/cookie-parser-strict',
    detailLines: [
      'src/auth/cookie.ts        +112 -74',
      'src/auth/cookie.test.ts   +102 -15',
      'checks: typecheck ✓ · vitest (18/18) ✓ · lint ✓',
    ],
  },
  {
    id: 'away-6',
    group: 'done',
    title: 'Triaged 9 incoming support tickets & drafted replies',
    subtitle: '6 auto-resolved from docs, 3 tagged for engineering',
    sourceTool: 'Linear',
    agentName: 'Triage',
    agentVariant: 'bot',
    agentColor: '#059669',
    timestamp: '3h 18m ago',
    actionLabel: 'View',
    detailTitle: 'Triage batch · #SUP-881 to #SUP-889',
    detailLines: [
      '6 resolved with KB citations (avg confidence 0.96)',
      '2 routed to #eng-billing (duplicate tax ID edge case)',
      '1 routed to #eng-mobile (iOS 18 biometric prompt)',
    ],
  },
];

const GROUP_META: Record<
  AwayItemGroup,
  {
    label: string;
    dotClass: string;
    badgeClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  needs_you: {
    label: 'Needs you',
    dotClass: 'bg-amber-500',
    badgeClass: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
    icon: AlertTriangle,
  },
  failed: {
    label: 'Failed',
    dotClass: 'bg-rose-500',
    badgeClass: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/20',
    icon: XCircle,
  },
  done: {
    label: 'Done',
    dotClass: 'bg-emerald-500',
    badgeClass: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    icon: CheckCircle2,
  },
};

function resolveAwayTool(item: AwaySummaryItem): string {
  if (item.sourceTool) return item.sourceTool;
  const hay = `${item.title} ${item.subtitle} ${item.detailTitle ?? ''}`.toLowerCase();
  if (hay.includes('stripe') || hay.includes('billing')) return 'Stripe';
  if (hay.includes('pr #') || hay.includes('github') || hay.includes('cookie')) return 'GitHub';
  if (hay.includes('postgres') || hay.includes('vector') || hay.includes('sql')) return 'Postgres';
  if (hay.includes('linear') || hay.includes('ticket')) return 'Linear';
  if (hay.includes('slack')) return 'Slack';
  return 'Vercel';
}

export const AwaySummary: React.FC<AwaySummaryProps> = ({
  awayDuration = 'Away 3h 42m',
  timeRange = '10:18 AM – 2:00 PM',
  items,
  onApprove,
  onRetry,
  onView,
  onReset,
  className,
}) => {
  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [recentlyResolved, setRecentlyResolved] = useState<Record<string, boolean>>({});
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const needsYou = items.filter((i) => i.group === 'needs_you');
  const failed = items.filter((i) => i.group === 'failed');
  const done = items.filter((i) => i.group === 'done');

  const handleAction = (item: AwaySummaryItem) => {
    if (item.group === 'needs_you') {
      setRecentlyResolved((prev) => ({ ...prev, [item.id]: true }));
      onApprove?.(item.id);
      return;
    }
    if (item.group === 'failed') {
      if (retryingIds[item.id]) return;
      setRetryingIds((prev) => ({ ...prev, [item.id]: true }));
      const tid = window.setTimeout(() => {
        setRetryingIds((prev) => {
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
        setRecentlyResolved((prev) => ({ ...prev, [item.id]: true }));
        onRetry?.(item.id);
      }, 950);
      timersRef.current.push(tid);
      return;
    }
    setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
    onView?.(item.id);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const groups: Array<{ key: AwayItemGroup; rows: AwaySummaryItem[] }> = [
    { key: 'needs_you', rows: needsYou },
    { key: 'failed', rows: failed },
    { key: 'done', rows: done },
  ];

  const allCaughtUp = needsYou.length === 0 && failed.length === 0;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Thread card header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
                While you were away
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                <Clock className="h-3 w-3 text-[var(--accent)]" />
                {awayDuration}
              </span>
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
              {timeRange} · {items.length} agent updates
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {needsYou.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {needsYou.length}
            </span>
          )}
          {failed.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-400 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              {failed.length}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {done.length}
          </span>
          {onReset && (
            <button
              type="button"
              onClick={() => {
                setExpandedIds({});
                setRecentlyResolved({});
                onReset();
              }}
              title="Reset demo state"
              className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Caught-up banner */}
      {allCaughtUp && (
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-emerald-500/8 px-4 py-2 text-[12px] text-emerald-700 dark:text-emerald-400 animate-aui-fade-up">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="font-medium">All caught up — no approvals or failures remaining.</span>
          </div>
          {onReset && (
            <button
              type="button"
              onClick={() => {
                setExpandedIds({});
                setRecentlyResolved({});
                onReset();
              }}
              className="text-[11px] font-medium underline underline-offset-2 hover:opacity-80 cursor-pointer"
            >
              Replay
            </button>
          )}
        </div>
      )}

      {/* Grouped rows */}
      <div className="divide-y divide-[var(--border)]">
        {groups.map(({ key, rows }) => {
          if (rows.length === 0) return null;
          const meta = GROUP_META[key];
          const GroupIcon = meta.icon;

          return (
            <div key={key} className="py-2">
              <div className="flex items-center justify-between px-4 py-1">
                <div className="flex items-center gap-1.5">
                  <GroupIcon
                    className={cn(
                      'h-3.5 w-3.5',
                      key === 'needs_you' && 'text-amber-600 dark:text-amber-400',
                      key === 'failed' && 'text-rose-600 dark:text-rose-400',
                      key === 'done' && 'text-emerald-600 dark:text-emerald-400'
                    )}
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {meta.label}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--text-subtle)] tabular-nums">
                  {rows.length}
                </span>
              </div>

              <div className="mt-0.5 space-y-0.5 px-2">
                {rows.map((item) => {
                  const isRetrying = Boolean(retryingIds[item.id]);
                  const isExpanded = Boolean(expandedIds[item.id]);
                  const wasJustResolved = Boolean(recentlyResolved[item.id]);

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'rounded-[var(--radius-preview)] transition-colors',
                        isExpanded
                          ? 'bg-[var(--card)] border border-[var(--border)] shadow-[var(--shadow-card)] my-1'
                          : 'hover:bg-[var(--hover-bg)] border border-transparent'
                      )}
                    >
                      <div className="flex items-center gap-2.5 px-2.5 py-2">
                        {/* Expand toggle */}
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          aria-label={`Toggle details for ${item.title}`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--preview)] border border-[var(--border)] hover:border-[var(--text-subtle)] transition-colors cursor-pointer"
                        >
                          <AgentPixelMark
                            variant={item.agentVariant}
                            color={item.agentColor}
                            size={14}
                            active={isRetrying}
                          />
                        </button>

                        {/* Main content */}
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="truncate text-[13px] font-medium text-[var(--text)]">
                              {item.title}
                            </span>
                            {wasJustResolved && item.group === 'done' && (
                              <span className="shrink-0 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                Just updated
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--text)]">
                              <BrandLogo name={resolveAwayTool(item)} size={14} />
                              <span className="hidden sm:inline">{resolveAwayTool(item)}</span>
                            </span>
                            <span className="truncate">
                              {wasJustResolved && item.resolvedNote ? item.resolvedNote : item.subtitle}
                            </span>
                            <span className="shrink-0 text-[var(--text-subtle)]">·</span>
                            <span className="shrink-0 tabular-nums text-[var(--text-subtle)]">
                              {item.timestamp}
                            </span>
                          </div>
                        </button>

                        {/* Crisp inline action */}
                        <div className="shrink-0">
                          {item.group === 'needs_you' && (
                            <button
                              type="button"
                              onClick={() => handleAction(item)}
                              className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] font-medium cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              {item.actionLabel}
                            </button>
                          )}

                          {item.group === 'failed' && (
                            <button
                              type="button"
                              disabled={isRetrying}
                              onClick={() => handleAction(item)}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                                isRetrying
                                  ? 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] cursor-wait'
                                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/15'
                              )}
                            >
                              {isRetrying ? (
                                <>
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Retrying
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-3 w-3" />
                                  {item.actionLabel}
                                </>
                              )}
                            </button>
                          )}

                          {item.group === 'done' && (
                            <button
                              type="button"
                              onClick={() => handleAction(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                            >
                              {isExpanded ? (
                                <>
                                  <EyeOff className="h-3 w-3" />
                                  Hide
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3 w-3" />
                                  View
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expandable inline preview */}
                      {isExpanded && item.detailLines && (
                        <div className="mx-2.5 mb-2.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] p-2.5 animate-aui-fade-up">
                          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text)]">
                              {item.group === 'needs_you' ? (
                                <Shield className="h-3 w-3 text-amber-500" />
                              ) : item.group === 'failed' ? (
                                <Terminal className="h-3 w-3 text-rose-500" />
                              ) : (
                                <FileCode className="h-3 w-3 text-emerald-500" />
                              )}
                              {item.detailTitle}
                            </span>
                            <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
                              {item.agentName}
                            </span>
                          </div>
                          <div className="space-y-0.5 font-mono text-[11px] leading-relaxed text-[var(--text-muted)]">
                            {item.detailLines.map((line, idx) => (
                              <div key={idx} className="truncate">
                                {line}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle thread footer */}
      <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <ChevronRight className="h-3 w-3 text-[var(--text-subtle)]" />
          Click any row to inspect artifacts or take action inline
        </span>
        <span className="font-mono tabular-nums text-[var(--text-subtle)]">
          {done.length}/{items.length} done
        </span>
      </div>
    </div>
  );
};

export default function AwaySummaryDemo() {
  const [items, setItems] = useState<AwaySummaryItem[]>(INITIAL_ITEMS);

  const handleApprove = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, group: 'done', actionLabel: 'View', timestamp: 'just now' }
          : item
      )
    );
  };

  const handleRetry = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, group: 'done', actionLabel: 'View', timestamp: 'just now' }
          : item
      )
    );
  };

  const handleReset = () => {
    setItems(INITIAL_ITEMS);
  };

  return (
    <div className="w-full max-w-[660px] mx-auto">
      <AwaySummary
        items={items}
        onApprove={handleApprove}
        onRetry={handleRetry}
        onReset={handleReset}
      />
    </div>
  );
}
