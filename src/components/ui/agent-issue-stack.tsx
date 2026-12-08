import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  GitPullRequest,
  Layers,
  Shield,
  Sparkles,
  Users,
  Zap,
  Check,
  Code2,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type IssueKind = 'Bug' | 'Performance' | 'Security' | 'Regression';
export type IssuePriority = 'P0' | 'P1' | 'P2';

export interface AgentIssueItem {
  id: string;
  kind: IssueKind;
  title: string;
  summary: string;
  prNumber: number;
  priority: IssuePriority;
  affectedUsers: number;
  filePath: string;
  diffStats: { added: number; removed: number };
  confidence: number;
  agent: {
    name: string;
    variant: AgentMarkVariant;
    color: string;
    state: 'Patch ready' | 'Investigating' | 'Running tests';
  };
}

export interface AgentIssueStackProps {
  issues?: AgentIssueItem[];
  defaultMode?: 'deck' | 'strip';
  onInspect?: (issue: AgentIssueItem) => void;
  className?: string;
}

const DEFAULT_ISSUES: AgentIssueItem[] = [
  {
    id: 'iss-1',
    kind: 'Security',
    title: 'JWT audience claim skipped on OAuth refresh fallback',
    summary: 'Detected tokens signed for staging accepted by prod refresh route when kid header is omitted.',
    prNumber: 1482,
    priority: 'P0',
    affectedUsers: 18_400,
    filePath: 'src/auth/verify-token.ts',
    diffStats: { added: 24, removed: 6 },
    confidence: 98,
    agent: {
      name: 'Sentinel',
      variant: 'shield',
      color: '#e11d48',
      state: 'Patch ready',
    },
  },
  {
    id: 'iss-2',
    kind: 'Performance',
    title: 'N+1 workspace permission query during bulk CSV export',
    summary: 'Collapsing 420 sequential queries into a single CTE drops export p95 from 4.8s to 190ms.',
    prNumber: 1479,
    priority: 'P1',
    affectedUsers: 6_250,
    filePath: 'src/api/exports/cursor.ts',
    diffStats: { added: 41, removed: 29 },
    confidence: 94,
    agent: {
      name: 'Perf Scout',
      variant: 'orbit',
      color: '#1d93d2',
      state: 'Running tests',
    },
  },
  {
    id: 'iss-3',
    kind: 'Bug',
    title: 'Duplicate webhook delivery when retry timer races ACK',
    summary: 'Added atomic Redis SETNX dedupe key with 24h TTL before enqueueing customer callback.',
    prNumber: 1474,
    priority: 'P1',
    affectedUsers: 3_120,
    filePath: 'src/workers/webhook-dispatch.ts',
    diffStats: { added: 19, removed: 4 },
    confidence: 96,
    agent: {
      name: 'Patcher',
      variant: 'code',
      color: '#7c3aed',
      state: 'Patch ready',
    },
  },
  {
    id: 'iss-4',
    kind: 'Regression',
    title: 'Dark mode tooltip border flickers on Safari 18 compositor',
    summary: 'Swapped backdrop blur layer onto GPU-promoted surface to eliminate subpixel repaint.',
    prNumber: 1468,
    priority: 'P2',
    affectedUsers: 1_480,
    filePath: 'src/components/tooltip.tsx',
    diffStats: { added: 8, removed: 5 },
    confidence: 91,
    agent: {
      name: 'UI Verifier',
      variant: 'spark',
      color: '#059669',
      state: 'Investigating',
    },
  },
];

const KIND_STYLES: Record<IssueKind, { className: string; icon: React.ReactNode }> = {
  Security: {
    className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    icon: <Shield className="h-3 w-3" />,
  },
  Performance: {
    className: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/20',
    icon: <Zap className="h-3 w-3" />,
  },
  Bug: {
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    icon: <AlertTriangle className="h-3 w-3" />,
  },
  Regression: {
    className: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    icon: <Code2 className="h-3 w-3" />,
  },
};

const PRIORITY_STYLES: Record<IssuePriority, string> = {
  P0: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
  P1: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25',
  P2: 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]',
};

const IssueCardContent: React.FC<{
  issue: AgentIssueItem;
  approved: boolean;
  onApprove: () => void;
  onNext?: () => void;
  compact?: boolean;
}> = ({ issue, approved, onApprove, onNext, compact = false }) => {
  const kind = KIND_STYLES[issue.kind];
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div>
        {/* Top Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
                kind.className
              )}
            >
              {kind.icon}
              {issue.kind}
            </span>
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                PRIORITY_STYLES[issue.priority]
              )}
            >
              {issue.priority}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
            <GitPullRequest className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            PR #{issue.prNumber}
          </span>
        </div>

        {/* Title & Summary */}
        <h3
          className={cn(
            'mt-2.5 font-semibold text-[var(--text)] tracking-[-0.015em] leading-snug',
            compact ? 'text-[13px] line-clamp-2' : 'text-[14.5px]'
          )}
        >
          {issue.title}
        </h3>
        <p
          className={cn(
            'mt-1.5 text-[12px] text-[var(--text-muted)] leading-relaxed',
            compact && 'line-clamp-2'
          )}
        >
          {issue.summary}
        </p>

        {/* Code Path & Impact Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[11px]">
          <span className="font-mono text-[var(--text-muted)] truncate max-w-[60%]">
            {issue.filePath}
          </span>
          <div className="flex items-center gap-2 font-mono text-[10.5px] tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">+{issue.diffStats.added}</span>
            <span className="text-rose-600 dark:text-rose-400">-{issue.diffStats.removed}</span>
          </div>
        </div>
      </div>

      {/* Footer: Affected Users + Agent + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
              <AgentPixelMark
                variant={issue.agent.variant}
                color={issue.agent.color}
                size={13}
                active={issue.agent.state === 'Running tests'}
              />
            </div>
            <div className="leading-tight">
              <div className="text-[11.5px] font-medium text-[var(--text)]">{issue.agent.name}</div>
              <div className="text-[10px] text-[var(--text-subtle)]">{issue.agent.state}</div>
            </div>
          </div>
          <div className="h-5 w-px bg-[var(--border)]" />
          <div className="inline-flex items-center gap-1 text-[11.5px] text-[var(--text-muted)] tabular-nums">
            <Users className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
            <span className="font-medium text-[var(--text)]">
              {formatCompactNumber(issue.affectedUsers)}
            </span>
            <span className="text-[10.5px]">users</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onApprove();
            }}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-all cursor-pointer',
              approved
                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                : 'aui-btn-primary'
            )}
          >
            {approved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Queued
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3" />
                Review PR
              </>
            )}
          </button>
          {onNext && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNext();
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              title="Next issue"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const AgentIssueStack: React.FC<AgentIssueStackProps> = ({
  issues = DEFAULT_ISSUES,
  defaultMode = 'deck',
  onInspect,
  className,
}) => {
  const [mode, setMode] = useState<'deck' | 'strip'>(defaultMode);
  const [activeIndex, setActiveIndex] = useState(0);
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({});

  const total = issues.length;
  const goNext = () => setActiveIndex((i) => (i + 1) % total);
  const goPrev = () => setActiveIndex((i) => (i - 1 + total) % total);

  const toggleApprove = (issue: AgentIssueItem) => {
    setApprovedIds((prev) => ({ ...prev, [issue.id]: !prev[issue.id] }));
    onInspect?.(issue);
  };

  // Ordered stack for deck mode (active on top, next 2 layered behind)
  const deckCards = [0, 1, 2]
    .map((offset) => ({
      offset,
      index: (activeIndex + offset) % total,
      issue: issues[(activeIndex + offset) % total],
    }))
    .reverse();

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[var(--text)] tracking-[-0.01em]">
            Agent Issues
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            {activeIndex + 1} / {total}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Deck / Strip Segmented Switch */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
            <button
              type="button"
              onClick={() => setMode('deck')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                mode === 'deck'
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <Layers className="h-3 w-3" />
              Deck
            </button>
            <button
              type="button"
              onClick={() => setMode('strip')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                mode === 'strip'
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              Strip
            </button>
          </div>

          {/* Prev / Next Controls */}
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              aria-label="Previous issue"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              aria-label="Next issue"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Stacked Deck */}
      {mode === 'deck' ? (
        <div className="relative pt-1 pb-6">
          <div className="relative min-h-[228px]">
            {deckCards.map(({ offset, issue }) => {
              const isFront = offset === 0;
              const translateY = offset * 10;
              const scale = 1 - offset * 0.035;
              const opacity = isFront ? 1 : offset === 1 ? 0.72 : 0.42;
              return (
                <div
                  key={`${issue.id}-${offset}`}
                  onClick={() => {
                    if (!isFront) goNext();
                  }}
                  style={{
                    transform: `translateY(${translateY}px) scale(${scale})`,
                    opacity,
                    zIndex: 10 - offset,
                  }}
                  className={cn(
                    'rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 transition-all duration-300 ease-out',
                    isFront
                      ? 'relative shadow-[var(--shadow-pop)]'
                      : 'absolute inset-x-0 top-0 pointer-events-auto cursor-pointer shadow-[var(--shadow-card)]'
                  )}
                >
                  <IssueCardContent
                    issue={issue}
                    approved={Boolean(approvedIds[issue.id])}
                    onApprove={() => toggleApprove(issue)}
                    onNext={goNext}
                  />
                </div>
              );
            })}
          </div>

          {/* Progress Dots */}
          <div className="mt-6 flex items-center justify-center gap-1.5">
            {issues.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Jump to issue ${idx + 1}`}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-200 cursor-pointer',
                  idx === activeIndex
                    ? 'w-5 bg-[var(--text)]'
                    : 'w-1.5 bg-[var(--border)] hover:bg-[var(--text-subtle)]'
                )}
              />
            ))}
          </div>
        </div>
      ) : (
        /* Mode 2: Horizontal Cycling Strip */
        <div className="space-y-3">
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory aui-scroll">
            {issues.map((issue, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={issue.id}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    'w-[295px] shrink-0 snap-start rounded-[var(--radius-card)] border p-3.5 transition-all duration-200 cursor-pointer',
                    isActive
                      ? 'border-[var(--accent)]/50 bg-[var(--card)] shadow-[var(--shadow-pop)] ring-1 ring-[var(--accent)]/20'
                      : 'border-[var(--border)] bg-[var(--card)]/80 opacity-80 hover:opacity-100 hover:bg-[var(--card)]'
                  )}
                >
                  <IssueCardContent
                    issue={issue}
                    approved={Boolean(approvedIds[issue.id])}
                    onApprove={() => toggleApprove(issue)}
                    compact
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Click any card or use arrows to focus</span>
            <span className="font-mono tabular-nums">
              {Object.values(approvedIds).filter(Boolean).length} queued for review
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default function AgentIssueStackDemo() {
  return (
    <div className="w-full max-w-[660px] mx-auto">
      <AgentIssueStack />
    </div>
  );
}
