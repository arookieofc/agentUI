import React, { useState } from 'react';
import { ChevronDown, FileText, Quote, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface CitedSource {
  id: number;
  title: string;
  section: string;
  domain: string;
  quote: string;
  matchedTerms: string[];
  relevance: number;
  color: string;
}

export interface CitedSentence {
  id: string;
  text: string;
  sourceIds: number[];
}

export interface CitedAnswerProps {
  title?: string;
  sentences: CitedSentence[];
  sources: CitedSource[];
  className?: string;
}

const DEFAULT_SOURCES: CitedSource[] = [
  {
    id: 1,
    title: 'SOC 2 Type II Encryption Standard',
    section: '§ 4.2 · Data in Transit',
    domain: 'security.acme.internal',
    quote:
      'All customer payloads traversing service boundaries must enforce TLS 1.3 with forward-secret cipher suites and automatic 24-hour mTLS certificate rotation.',
    matchedTerms: ['TLS 1.3', 'mTLS certificate rotation', '24-hour'],
    relevance: 98,
    color: '#1d93d2',
  },
  {
    id: 2,
    title: 'Key Management Runbook',
    section: '§ 2.1 · Envelope Encryption',
    domain: 'infra.acme.internal',
    quote:
      'Tenant data at rest is protected via AES-256-GCM envelope encryption backed by HSM-resident root keys rotated every 90 days without downtime.',
    matchedTerms: ['AES-256-GCM', 'envelope encryption', '90 days'],
    relevance: 95,
    color: '#10b981',
  },
  {
    id: 3,
    title: 'Zero-Retention LLM Gateway Policy',
    section: '§ 1.4 · Inference Privacy',
    domain: 'ai-policy.acme.internal',
    quote:
      'Prompts and completions routed through the enterprise gateway carry a zero-data-retention header and are never persisted for model training.',
    matchedTerms: ['zero-data-retention', 'never persisted', 'model training'],
    relevance: 97,
    color: '#8b5cf6',
  },
];

const DEFAULT_SENTENCES: CitedSentence[] = [
  {
    id: 's1',
    text: 'Every API request across internal and external boundaries requires TLS 1.3 with automated 24-hour mTLS certificate rotation.',
    sourceIds: [1],
  },
  {
    id: 's2',
    text: 'Stored workspace records are encrypted at rest using AES-256-GCM envelope encryption, with root keys rotated every 90 days.',
    sourceIds: [2],
  },
  {
    id: 's3',
    text: 'For AI inference, requests enforce a strict zero-data-retention policy so prompts are never persisted or reused for model training.',
    sourceIds: [3],
  },
];

function renderHighlightedQuote(quote: string, terms: string[]): React.ReactNode {
  if (!terms.length) return quote;
  const escaped = terms
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) return quote;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = quote.split(regex);

  return parts.map((part, idx) => {
    const isMatch = terms.some((t) => t.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark
          key={idx}
          className="rounded bg-[var(--accent-soft)] px-1 py-0.5 font-medium text-[var(--accent)]"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const CitedAnswer: React.FC<CitedAnswerProps> = ({
  title = 'How is workspace data encrypted and isolated for AI inference?',
  sentences,
  sources,
  className,
}) => {
  const [hoveredSourceId, setHoveredSourceId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<number[]>([1]);

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
            <AgentPixelMark variant="shield" size={15} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-[var(--text)]">
              {title}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Hover any citation to trace · Click to inspect matched passage
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
          <Sparkles className="h-3 w-3 text-[var(--accent)]" />
          100% grounded
        </span>
      </div>

      {/* Prose wired to citations */}
      <div className="p-4">
        <p className="text-[13.5px] leading-[1.78] text-[var(--text)]">
          {sentences.map((sentence, idx) => {
            const isLinked =
              hoveredSourceId !== null &&
              sentence.sourceIds.includes(hoveredSourceId);
            const hasExpanded = sentence.sourceIds.some((id) =>
              expandedIds.includes(id)
            );

            return (
              <React.Fragment key={sentence.id}>
                <span
                  className={cn(
                    'rounded-[5px] px-0.5 py-0.5 transition-all duration-150',
                    isLinked
                      ? 'bg-[var(--accent-soft)] text-[var(--text)] ring-1 ring-[var(--accent)]/35'
                      : hasExpanded && hoveredSourceId === null
                        ? 'underline decoration-[var(--border)] underline-offset-4'
                        : ''
                  )}
                >
                  {sentence.text}
                </span>
                {sentence.sourceIds.map((sid) => {
                  const isHovered = hoveredSourceId === sid;
                  const isOpen = expandedIds.includes(sid);
                  return (
                    <button
                      key={sid}
                      type="button"
                      onMouseEnter={() => setHoveredSourceId(sid)}
                      onMouseLeave={() => setHoveredSourceId(null)}
                      onClick={() => toggleExpand(sid)}
                      aria-expanded={isOpen}
                      aria-label={`Source ${sid}`}
                      className={cn(
                        'mx-1 inline-flex h-[19px] min-w-[19px] -translate-y-[1px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums transition-all duration-150',
                        isHovered || isOpen
                          ? 'bg-[var(--accent)] text-white shadow-xs scale-105'
                          : 'bg-[var(--muted-bg)] text-[var(--text-muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
                      )}
                    >
                      {sid}
                    </button>
                  );
                })}
                {idx < sentences.length - 1 ? ' ' : ''}
              </React.Fragment>
            );
          })}
        </p>

        {/* Source Cards with Unfolding Matched Quotes */}
        <div className="mt-4 space-y-2 border-t border-[var(--panel-stroke)] pt-3.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-subtle)]">
            <span className="font-medium uppercase tracking-wider">
              Verified Sources ({sources.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setExpandedIds((prev) =>
                  prev.length === sources.length ? [] : sources.map((s) => s.id)
                )
              }
              className="font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              {expandedIds.length === sources.length ? 'Collapse all' : 'Expand all'}
            </button>
          </div>

          <div className="space-y-2">
            {sources.map((src) => {
              const isHighlighted = hoveredSourceId === src.id;
              const isExpanded = expandedIds.includes(src.id);

              return (
                <div
                  key={src.id}
                  onMouseEnter={() => setHoveredSourceId(src.id)}
                  onMouseLeave={() => setHoveredSourceId(null)}
                  className={cn(
                    'rounded-[11px] border transition-all duration-150 overflow-hidden',
                    isHighlighted
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 shadow-xs'
                      : 'border-[var(--border)] bg-[var(--preview)]'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(src.id)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-[var(--hover-bg)]/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold text-white tabular-nums"
                        style={{ backgroundColor: src.color }}
                      >
                        {src.id}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3 w-3 shrink-0 text-[var(--text-subtle)]" />
                          <span className="truncate text-[12.5px] font-medium text-[var(--text)]">
                            {src.title}
                          </span>
                        </div>
                        <p className="truncate text-[11px] font-mono text-[var(--text-muted)]">
                          {src.domain} · {src.section}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {src.relevance}% match
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 text-[var(--text-muted)] transition-transform duration-150',
                          isExpanded && 'rotate-180'
                        )}
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-[var(--panel-stroke)] bg-[var(--card)] px-3.5 py-2.5 animate-aui-fade-up">
                      <div className="flex items-start gap-2">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                          {renderHighlightedQuote(src.quote, src.matchedTerms)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function CitedAnswerDemo() {
  return (
    <div className="w-full max-w-[660px] mx-auto">
      <CitedAnswer sentences={DEFAULT_SENTENCES} sources={DEFAULT_SOURCES} />
    </div>
  );
}
