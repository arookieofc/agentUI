import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  X,
  RotateCcw,
  FileText,
  MessageSquare,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export interface CursorAgent {
  id: string;
  name: string;
  color: string;
  variant: AgentMarkVariant;
  positions: { x: number; y: number }[];
}

export interface DocumentComment {
  id: string;
  agentId: string;
  quote: string;
  suggestion: string;
  rationale: string;
  status: 'pending' | 'accepted' | 'dismissed';
}

export interface AgentCursorsProps {
  docTitle: string;
  agents: CursorAgent[];
  comments: DocumentComment[];
  liveInsertion: string;
  className?: string;
}

export const AgentCursors: React.FC<AgentCursorsProps> = ({
  docTitle,
  agents,
  comments: initialComments,
  liveInsertion,
  className,
}) => {
  const [comments, setComments] = useState<DocumentComment[]>(initialComments);
  const [typedLen, setTypedLen] = useState<number>(0);
  const [cursorTick, setCursorTick] = useState<number>(0);
  const [acceptedInsertion, setAcceptedInsertion] = useState<boolean>(false);
  const typedProgressRef = useRef<number>(0);

  // Smooth frame-rate-independent letter-by-letter suggestion typing
  useAnimationFrame((dtMs) => {
    typedProgressRef.current += (dtMs / 1000) * 32;
    const nextLen = Math.min(liveInsertion.length, Math.floor(typedProgressRef.current));
    if (nextLen !== typedLen) {
      setTypedLen(nextLen);
    }
  }, typedLen < liveInsertion.length);

  // Smoothly glide floating cursors across anchor positions
  useEffect(() => {
    const id = window.setInterval(() => {
      setCursorTick((t) => t + 1);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const handleCommentAction = (id: string, nextStatus: 'accepted' | 'dismissed') => {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: nextStatus } : c))
    );
    if (id === 'c-1' && nextStatus === 'accepted') {
      setAcceptedInsertion(true);
    }
  };

  const handleReplay = () => {
    typedProgressRef.current = 0;
    setTypedLen(0);
    setAcceptedInsertion(false);
    setComments(initialComments);
  };

  const agentMap = new Map(agents.map((a) => [a.id, a]));
  const pendingCount = comments.filter((c) => c.status === 'pending').length;
  const c2Accepted = comments.find((c) => c.id === 'c-2')?.status === 'accepted';

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span className="text-[13px] font-semibold truncate">{docTitle}</span>
          <span className="text-[11px] text-[var(--text-subtle)] hidden sm:inline">
            Live draft
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Active presence pills */}
          <div className="flex items-center -space-x-1">
            {agents.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border bg-[var(--card)]"
                style={{ borderColor: a.color, color: a.color }}
              >
                <AgentPixelMark variant={a.variant} color={a.color} size={10} />
                {a.name}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            title="Replay typing & comments"
          >
            <RotateCcw className="w-3 h-3" />
            Replay
          </button>
        </div>
      </div>

      {/* Main split: Live Document + Margin Comments */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
        {/* Document Canvas with Floating Cursors */}
        <div className="relative p-5 bg-[var(--card)] min-h-[270px] overflow-hidden">
          <div className="text-[10.5px] uppercase tracking-wider font-mono text-[var(--text-subtle)] mb-2">
            RFC-042 · Rate Limiting Specification
          </div>

          <h4 className="text-[15px] font-semibold tracking-tight mb-2.5">
            1. Token Bucket Semantics for Webhook Delivery
          </h4>

          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)] mb-3">
            Each workspace receives an isolated token bucket keyed by{' '}
            <code className="px-1 py-0.5 rounded bg-[var(--muted-bg)] font-mono text-[11.5px] text-[var(--text)]">
              workspace_id
            </code>{' '}
            with a default burst ceiling of{' '}
            <span
              className={cn(
                'px-1 rounded transition-colors',
                c2Accepted
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium'
                  : 'bg-violet-500/15 text-violet-700 dark:text-violet-300 underline decoration-violet-500/60 decoration-dashed underline-offset-2'
              )}
            >
              {c2Accepted ? '250 req/sec (tiered by plan)' : '100 req/sec'}
            </span>
            . Excess deliveries are queued in dead-letter partitions rather than
            dropped silently.
          </p>

          <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
            When a downstream endpoint responds with{' '}
            <code className="px-1 py-0.5 rounded bg-[var(--muted-bg)] font-mono text-[11.5px] text-[var(--text)]">
              429 Too Many Requests
            </code>
            , the worker honors the{' '}
            <code className="px-1 py-0.5 rounded bg-[var(--muted-bg)] font-mono text-[11.5px] text-[var(--text)]">
              Retry-After
            </code>{' '}
            header.{' '}
            {/* Live inline letter-by-letter agent suggestion */}
            <span
              className={cn(
                'rounded px-1 py-0.5 transition-colors',
                acceptedInsertion
                  ? 'bg-emerald-500/15 text-[var(--text)]'
                  : 'bg-[#1d93d2]/12 text-[var(--text)] border-b border-[#1d93d2]/60'
              )}
            >
              {liveInsertion.slice(0, typedLen)}
              {typedLen < liveInsertion.length && (
                <span className="inline-block w-[2px] h-[13px] align-middle ml-0.5 bg-[#1d93d2] animate-pulse" />
              )}
            </span>
          </p>

          {/* Floating Multiplayer Agent Cursors */}
          {agents.map((agent) => {
            const pos = agent.positions[cursorTick % agent.positions.length];
            return (
              <div
                key={agent.id}
                className="pointer-events-none absolute z-10 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              >
                <div className="flex items-start">
                  <svg
                    width="18"
                    height="19"
                    viewBox="0 0 18 19"
                    fill="none"
                    className="shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 2l13 7.5-5.6 1.5L8 16.5 3 2Z"
                      fill={agent.color}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span
                    className="-ml-1 mt-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold text-white shadow-[0_2px_6px_rgba(0,0,0,0.22)] ring-1 ring-white/35 whitespace-nowrap"
                    style={{ backgroundColor: agent.color }}
                  >
                    {agent.name}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Comment Rail */}
        <div className="p-3.5 bg-[var(--panel)] flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              Suggestions
            </span>
            <span className="tabular-nums font-mono">
              {pendingCount} open
            </span>
          </div>

          {comments.map((comment) => {
            const author = agentMap.get(comment.agentId) ?? agents[0];
            return (
              <div
                key={comment.id}
                className={cn(
                  'rounded-xl border p-2.5 transition-all bg-[var(--card)]',
                  comment.status === 'accepted'
                    ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
                    : comment.status === 'dismissed'
                    ? 'border-[var(--border)] opacity-50'
                    : 'border-[var(--border)] shadow-[var(--shadow-card)]'
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <AgentPixelMark
                      variant={author.variant}
                      color={author.color}
                      size={12}
                    />
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: author.color }}
                    >
                      {author.name}
                    </span>
                  </div>
                  {comment.status === 'accepted' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      Applied
                    </span>
                  )}
                  {comment.status === 'dismissed' && (
                    <span className="text-[10px] text-[var(--text-subtle)]">
                      Dismissed
                    </span>
                  )}
                </div>

                <div className="text-[11.5px] font-medium text-[var(--text)] leading-snug">
                  {comment.suggestion}
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)] leading-snug">
                  {comment.rationale}
                </p>

                {comment.status === 'pending' && (
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCommentAction(comment.id, 'accepted')}
                      className="aui-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCommentAction(comment.id, 'dismissed')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border border-[var(--border)] bg-[var(--preview)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {pendingCount === 0 && (
            <div className="mt-auto rounded-lg border border-emerald-500/25 bg-emerald-500/[0.05] px-2.5 py-2 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              All agent suggestions resolved.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DEMO_AGENTS: CursorAgent[] = [
  {
    id: 'writer',
    name: 'Scribe',
    color: '#1d93d2',
    variant: 'spark',
    positions: [
      { x: 64, y: 74 },
      { x: 76, y: 78 },
      { x: 58, y: 72 },
    ],
  },
  {
    id: 'reviewer',
    name: 'PolicyBot',
    color: '#8b5cf6',
    variant: 'shield',
    positions: [
      { x: 52, y: 42 },
      { x: 34, y: 46 },
      { x: 62, y: 38 },
    ],
  },
];

const DEMO_COMMENTS: DocumentComment[] = [
  {
    id: 'c-1',
    agentId: 'writer',
    quote: 'Retry-After header',
    suggestion: 'Add exponential backoff with full jitter fallback',
    rationale: 'Prevents thundering-herd retries when partner endpoints omit Retry-After.',
    status: 'pending',
  },
  {
    id: 'c-2',
    agentId: 'reviewer',
    quote: '100 req/sec',
    suggestion: 'Raise default burst ceiling to 250 req/sec (tiered by plan)',
    rationale: 'Matches Q4 enterprise SLA committed in Billing v3 spec.',
    status: 'pending',
  },
];

export default function AgentCursorsDemo() {
  return (
    <AgentCursors
      docTitle="RFC-042 Webhook Rate Limiting.md"
      agents={DEMO_AGENTS}
      comments={DEMO_COMMENTS}
      liveInsertion="If the header is omitted, apply capped exponential backoff with full jitter (base 500ms, max 60s)."
    />
  );
}
