import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  ArrowUpRight,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export interface AiSource {
  id: number;
  title: string;
  domain: string;
  url: string;
  snippet: string;
  accentColor: string;
  updatedAt: string;
  brand?: string;
}

export interface AiAnswerSegment {
  text: string;
  citations?: number[];
}

export interface AiAnswerProps {
  question?: string;
  model?: string;
  sources: AiSource[];
  segments: AiAnswerSegment[];
  followUps?: string[];
  onFollowUp?: (prompt: string) => void;
  onRegenerate?: () => void;
  streamSpeedMs?: number;
  className?: string;
}

const DEFAULT_SOURCES: AiSource[] = [
  {
    id: 1,
    title: 'Prompt Caching & Prefix Reuse',
    domain: 'docs.anthropic.com',
    url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching',
    snippet:
      'Cached prompt prefixes reduce time-to-first-token by up to 85% and cut input token cost by 90% on repeated system instructions and tool definitions.',
    accentColor: '#D97757',
    updatedAt: 'Updated 3d ago',
    brand: 'claude',
  },
  {
    id: 2,
    title: 'Latency Budgets for Agent Loops',
    domain: 'github.com/acme/agent-loop',
    url: 'https://github.com/acme/agent-loop',
    snippet:
      'Parallelizing independent read-only tool calls trims median 4-step turn latency from 3.4s down to 1.6s without sacrificing grounding accuracy.',
    accentColor: '#10b981',
    updatedAt: 'Updated 1w ago',
    brand: 'github',
  },
  {
    id: 3,
    title: 'Streaming SSE UX Guidelines',
    domain: 'notion.so/acme/sse-ux',
    url: 'https://notion.so/acme/sse-ux',
    snippet:
      'Rendering structured tokens within 350ms of submission significantly increases perceived responsiveness compared to buffered full-response delivery.',
    accentColor: '#8b5cf6',
    updatedAt: 'Updated 2w ago',
    brand: 'notion',
  },
];

const DEFAULT_SEGMENTS: AiAnswerSegment[] = [
  {
    text: 'To cut agent response latency below 1.5s without hurting quality, start by enabling prompt caching on your static system prompt and tool schemas—this alone drops time-to-first-token by up to 85% and input spend by 90%.',
    citations: [1],
  },
  {
    text: ' Next, execute read-only retrieval calls in parallel rather than sequentially so multi-step turns collapse from ~3.4s to roughly 1.6s.',
    citations: [2],
  },
  {
    text: ' Finally, stream tokens over SSE as soon as the first reasoning delta arrives; showing structured progress within 350ms makes the interface feel instantaneous even on heavier tool runs.',
    citations: [3],
  },
];

const FOLLOWUP_DATA: Record<
  string,
  { question: string; segments: AiAnswerSegment[]; sources: AiSource[] }
> = {
  'Show a cache-control header snippet': {
    question: 'Show a cache-control header snippet for prompt caching',
    sources: [DEFAULT_SOURCES[0], DEFAULT_SOURCES[2]],
    segments: [
      {
        text: 'Attach an ephemeral cache breakpoint to the final block of your system prompt and tool catalog so every subsequent turn reuses the KV prefix automatically.',
        citations: [1],
      },
      {
        text: ' Keep volatile user metadata (timestamps, session IDs) after the breakpoint; placing dynamic fields ahead of it invalidates the cached prefix and reverts TTFT to cold-start speed.',
        citations: [1, 3],
      },
    ],
  },
  'How should we handle tool timeouts?': {
    question: 'How should we handle tool timeouts in parallel agent loops?',
    sources: [DEFAULT_SOURCES[1], DEFAULT_SOURCES[2]],
    segments: [
      {
        text: 'Set per-tool soft deadlines (e.g., 1,200ms for search, 800ms for SQL) and race them with an AbortController so a single slow integration never stalls the entire turn.',
        citations: [2],
      },
      {
        text: ' When a tool times out, return a structured partial-result envelope to the model and stream a calm inline fallback note rather than failing the response.',
        citations: [2, 3],
      },
    ],
  },
  'Compare streaming vs. buffered UX': {
    question: 'Compare streaming vs. buffered UX for structured AI answers',
    sources: [DEFAULT_SOURCES[2], DEFAULT_SOURCES[0]],
    segments: [
      {
        text: 'Streaming SSE answers cut perceived wait time by more than half when first tokens land under 350ms, letting users start scanning while citations resolve.',
        citations: [3],
      },
      {
        text: ' Reserve buffered rendering for short JSON extractions or classification calls under 400ms where progressive text movement would add unnecessary visual jitter.',
        citations: [3, 1],
      },
    ],
  },
};

export const AiAnswer: React.FC<AiAnswerProps> = ({
  question = 'How do we reduce agent response latency below 1.5s?',
  model = 'Claude Sonnet 4',
  sources,
  segments,
  followUps = [
    'Show a cache-control header snippet',
    'How should we handle tool timeouts?',
    'Compare streaming vs. buffered UX',
  ],
  onFollowUp,
  onRegenerate,
  streamSpeedMs = 14,
  className,
}) => {
  const fullTextLength = segments.reduce((acc, s) => acc + s.text.length, 0);
  const [revealedChars, setRevealedChars] = useState(0);
  const [streamKey, setStreamKey] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [hoveredCitation, setHoveredCitation] = useState<number | null>(null);
  const [pinnedCitation, setPinnedCitation] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const isStreaming = revealedChars < fullTextLength;
  const activeCitationId = pinnedCitation ?? hoveredCitation;
  const activeSource = sources.find((s) => s.id === activeCitationId) ?? null;

  useEffect(() => {
    setRevealedChars(0);
    setElapsedMs(0);
    setPinnedCitation(null);
    setHoveredCitation(null);
    const start = performance.now();

    const interval = window.setInterval(() => {
      setRevealedChars((prev) => {
        const step = 3;
        const next = Math.min(fullTextLength, prev + step);
        setElapsedMs(performance.now() - start);
        if (next >= fullTextLength) {
          window.clearInterval(interval);
        }
        return next;
      });
    }, streamSpeedMs);

    return () => {
      window.clearInterval(interval);
    };
  }, [fullTextLength, streamKey, streamSpeedMs, segments]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    const plain = segments.map((s) => s.text).join('');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(plain).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRegenerate = () => {
    setFeedback(null);
    setStreamKey((k) => k + 1);
    onRegenerate?.();
  };

  let cursor = 0;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Top Question & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
            <AgentPixelMark variant="spark" size={15} active={isStreaming} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-[var(--text)]">
              {question}
            </p>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text)]">
                <BrandLogo name={model} size={14} />
                <span>{model}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {isStreaming
                  ? `Streaming… ${formatDuration(elapsedMs)}`
                  : `Answered in ${formatDuration(Math.max(420, elapsedMs))}`}
              </span>
            </div>
          </div>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums',
            isStreaming
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              isStreaming ? 'bg-[var(--accent)] animate-pulse' : 'bg-emerald-500'
            )}
          />
          {sources.length} sources
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Source Cards Row */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            <BookOpen className="h-3 w-3" />
            <span>Sources</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {sources.map((src) => {
              const isHighlighted = activeCitationId === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onMouseEnter={() => setHoveredCitation(src.id)}
                  onMouseLeave={() => setHoveredCitation(null)}
                  onClick={() =>
                    setPinnedCitation((prev) => (prev === src.id ? null : src.id))
                  }
                  className={cn(
                    'group flex flex-col items-start gap-1 rounded-[10px] border p-2.5 text-left transition-all duration-150',
                    isHighlighted
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs'
                      : 'border-[var(--border)] bg-[var(--preview)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-semibold text-white tabular-nums"
                        style={{ backgroundColor: src.accentColor }}
                      >
                        {src.id}
                      </span>
                      <BrandLogo name={src.brand ?? src.domain} size={14} />
                      <span className="truncate text-[11px] text-[var(--text-muted)] font-mono">
                        {src.domain}
                      </span>
                    </div>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-subtle)] opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <p className="line-clamp-1 text-[12px] font-medium text-[var(--text)]">
                    {src.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Streamed Answer Prose with Inline Citation Chips */}
        <div className="text-[13.5px] leading-[1.68] text-[var(--text)]">
          {segments.map((seg, idx) => {
            const start = cursor;
            const end = start + seg.text.length;
            cursor = end;

            if (revealedChars <= start) return null;
            const visibleSlice = seg.text.slice(0, Math.max(0, revealedChars - start));
            const segmentDone = revealedChars >= end;

            return (
              <span key={idx}>
                <span>{visibleSlice}</span>
                {segmentDone &&
                  seg.citations?.map((cid) => {
                    const isSelected = activeCitationId === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onMouseEnter={() => setHoveredCitation(cid)}
                        onMouseLeave={() => setHoveredCitation(null)}
                        onClick={() =>
                          setPinnedCitation((prev) => (prev === cid ? null : cid))
                        }
                        aria-label={`Inspect source ${cid}`}
                        className={cn(
                          'mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-[1px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums transition-all duration-150',
                          isSelected
                            ? 'bg-[var(--accent)] text-white shadow-xs scale-105'
                            : 'bg-[var(--muted-bg)] text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                        )}
                      >
                        {cid}
                      </button>
                    );
                  })}
              </span>
            );
          })}
          {isStreaming && (
            <span
              className="ml-0.5 inline-block h-[14px] w-[2px] translate-y-[2px] bg-[var(--accent)] animate-pulse"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Active Citation Preview Popover / Drawer */}
        {activeSource && (
          <div className="animate-aui-fade-up rounded-[10px] border border-[var(--accent)]/30 bg-[var(--preview)] p-3 shadow-[var(--shadow-card)]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10.5px] font-semibold text-white tabular-nums"
                  style={{ backgroundColor: activeSource.accentColor }}
                >
                  {activeSource.id}
                </span>
                <BrandLogo name={activeSource.brand ?? activeSource.domain} size={14} />
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-[var(--text)]">
                    {activeSource.title}
                  </p>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    {activeSource.domain} · {activeSource.updatedAt}
                  </p>
                </div>
              </div>
              {pinnedCitation !== null && (
                <button
                  type="button"
                  onClick={() => setPinnedCitation(null)}
                  className="rounded-md px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                >
                  Dismiss
                </button>
              )}
            </div>
            <p className="mt-2 border-l-2 border-[var(--accent)] pl-2.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
              “{activeSource.snippet}”
            </p>
          </div>
        )}

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--panel-stroke)] pt-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', isStreaming && 'animate-spin text-[var(--accent)]')}
              />
              <span>Regenerate</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            {feedback && (
              <span className="mr-1 text-[11px] text-[var(--text-muted)] animate-aui-fade-up">
                {feedback === 'up' ? 'Marked helpful' : 'Feedback noted'}
              </span>
            )}
            <button
              type="button"
              aria-label="Helpful"
              onClick={() => setFeedback((prev) => (prev === 'up' ? null : 'up'))}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                feedback === 'up'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Not helpful"
              onClick={() => setFeedback((prev) => (prev === 'down' ? null : 'down'))}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                feedback === 'down'
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Follow-up Suggestion Pills */}
        {followUps.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-subtle)]">
              <Sparkles className="h-3 w-3" />
              <span>Follow-ups</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {followUps.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onFollowUp?.(prompt)}
                  className="group inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[12px] text-[var(--text-muted)] transition-all hover:border-[var(--accent)]/40 hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
                >
                  <span>{prompt}</span>
                  <ArrowUpRight className="h-3 w-3 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default function AiAnswerDemo() {
  const [activeTopic, setActiveTopic] = useState<string | null>(null);

  const activeData = activeTopic ? FOLLOWUP_DATA[activeTopic] : null;
  const allFollowUps = Object.keys(FOLLOWUP_DATA);
  const visibleFollowUps = activeTopic
    ? [
        'Back to latency overview',
        ...allFollowUps.filter((k) => k !== activeTopic),
      ]
    : allFollowUps;

  return (
    <div className="w-full max-w-[680px] mx-auto">
      <AiAnswer
        question={
          activeData?.question ??
          'How do we reduce agent response latency below 1.5s?'
        }
        sources={activeData?.sources ?? DEFAULT_SOURCES}
        segments={activeData?.segments ?? DEFAULT_SEGMENTS}
        followUps={visibleFollowUps}
        onFollowUp={(prompt) => {
          if (prompt === 'Back to latency overview') {
            setActiveTopic(null);
          } else if (FOLLOWUP_DATA[prompt]) {
            setActiveTopic(prompt);
          }
        }}
      />
    </div>
  );
}
