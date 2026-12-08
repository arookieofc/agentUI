import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  FileText,
  GripHorizontal,
  Minus,
  Plus,
  Search,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';

export interface RerankChunk {
  id: string;
  source: string;
  section: string;
  excerpt: string;
  tokens: number;
  /** Initial vector similarity score (0..1) */
  similarity: number;
  /** Cross-encoder post-rerank relevance score (0..1) */
  relevance: number;
}

export interface RerankListProps {
  query: string;
  chunks: RerankChunk[];
  initialCutoff?: number;
  className?: string;
}

const DEFAULT_CHUNKS: RerankChunk[] = [
  {
    id: 'c1',
    source: 'billing/webhooks.ts',
    section: 'handleInvoicePaid()',
    excerpt:
      'Deduplicates incoming Stripe webhook events against processed_events before applying credit ledger entries.',
    tokens: 410,
    similarity: 0.78,
    relevance: 0.96,
  },
  {
    id: 'c2',
    source: 'docs/rfc-042.md',
    section: '§3 Idempotency Keys',
    excerpt:
      'Ledger writes must key on (tenant_id, invoice_id) rather than transport webhook IDs to survive manual replay.',
    tokens: 380,
    similarity: 0.74,
    relevance: 0.93,
  },
  {
    id: 'c3',
    source: 'db/migrations/019.sql',
    section: 'idx_ledger_unique',
    excerpt:
      'Adds a partial unique index covering posted invoices while excluding draft adjustments.',
    tokens: 290,
    similarity: 0.69,
    relevance: 0.87,
  },
  {
    id: 'c4',
    source: 'billing/retry-policy.ts',
    section: 'exponentialBackoff()',
    excerpt:
      'Configures retry windows up to 72h with jitter when downstream Stripe signature verification times out.',
    tokens: 340,
    similarity: 0.84,
    relevance: 0.79,
  },
  {
    id: 'c5',
    source: 'docs/stripe-setup.md',
    section: 'Local CLI Forwarding',
    excerpt:
      'Use stripe listen --forward-to localhost:3000/api/webhooks to test webhook signatures locally.',
    tokens: 310,
    similarity: 0.89,
    relevance: 0.44,
  },
  {
    id: 'c6',
    source: 'billing/emails.ts',
    section: 'sendReceiptEmail()',
    excerpt:
      'Sends a branded HTML receipt whenever an invoice transitions into paid state.',
    tokens: 270,
    similarity: 0.81,
    relevance: 0.31,
  },
  {
    id: 'c7',
    source: 'changelog/v2.4.md',
    section: 'Billing UI Polish',
    excerpt:
      'Updated invoice PDF download spinner and added currency formatting for Japanese Yen.',
    tokens: 220,
    similarity: 0.72,
    relevance: 0.16,
  },
];

export const RerankList: React.FC<RerankListProps> = ({
  query,
  chunks,
  initialCutoff = 4,
  className,
}) => {
  const [sortMode, setSortMode] = useState<'after' | 'before'>('after');
  const [cutoff, setCutoff] = useState<number>(
    Math.max(1, Math.min(chunks.length, initialCutoff))
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const beforeOrderMap = useMemo(() => {
    const sorted = [...chunks].sort((a, b) => b.similarity - a.similarity);
    const map = new Map<string, number>();
    sorted.forEach((c, idx) => map.set(c.id, idx + 1));
    return map;
  }, [chunks]);

  const afterOrderMap = useMemo(() => {
    const sorted = [...chunks].sort((a, b) => b.relevance - a.relevance);
    const map = new Map<string, number>();
    sorted.forEach((c, idx) => map.set(c.id, idx + 1));
    return map;
  }, [chunks]);

  const orderedChunks = useMemo(() => {
    return [...chunks].sort((a, b) =>
      sortMode === 'after' ? b.relevance - a.relevance : b.similarity - a.similarity
    );
  }, [chunks, sortMode]);

  const includedChunks = orderedChunks.slice(0, cutoff);
  const excludedChunks = orderedChunks.slice(cutoff);
  const includedTokens = includedChunks.reduce((acc, c) => acc + c.tokens, 0);

  const moveCutoff = (delta: number) => {
    setCutoff((prev) => Math.max(1, Math.min(chunks.length, prev + delta)));
  };

  const renderChunkRow = (chunk: RerankChunk, index: number, excluded: boolean) => {
    const rank = index + 1;
    const beforeRank = beforeOrderMap.get(chunk.id) ?? rank;
    const afterRank = afterOrderMap.get(chunk.id) ?? rank;
    const rankDelta = beforeRank - afterRank; // positive means promoted by reranker
    const isExpanded = expandedId === chunk.id;

    return (
      <div
        key={chunk.id}
        className={cn(
          'group relative border-b border-[var(--border)] last:border-b-0 px-3.5 py-2.5 transition-all',
          excluded
            ? 'opacity-50 bg-[var(--preview)]/50 hover:opacity-80'
            : 'bg-[var(--card)] hover:bg-[var(--hover-bg)]/50'
        )}
      >
        <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
          {/* Left: Rank + Source */}
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="flex flex-col items-center gap-0.5 pt-0.5">
              <span
                className={cn(
                  'flex h-5 w-5 items-center justify-center rounded-md font-mono text-[10.5px] font-semibold tabular-nums',
                  excluded
                    ? 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                    : 'bg-[var(--accent-soft)] text-[#1d93d2]'
                )}
              >
                {rank}
              </span>
              {sortMode === 'after' && rankDelta !== 0 && (
                <span
                  title={`Moved from #${beforeRank} to #${afterRank}`}
                  className={cn(
                    'inline-flex items-center font-mono text-[9.5px] font-semibold tabular-nums',
                    rankDelta > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  {rankDelta > 0 ? (
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  ) : (
                    <ArrowDownRight className="h-2.5 w-2.5" />
                  )}
                  {Math.abs(rankDelta)}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setExpandedId((cur) => (cur === chunk.id ? null : chunk.id))}
                className="flex items-center gap-1.5 text-left cursor-pointer w-full"
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate font-mono text-[12px] font-medium text-[var(--text)]">
                  {chunk.source}
                </span>
                <span className="hidden sm:inline truncate text-[11px] text-[var(--text-subtle)]">
                  · {chunk.section}
                </span>
                <span className="ml-auto shrink-0 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  {chunk.tokens}t
                </span>
              </button>
              <p
                className={cn(
                  'mt-1 text-[11.5px] leading-relaxed text-[var(--text-muted)]',
                  !isExpanded && 'line-clamp-1'
                )}
              >
                {chunk.excerpt}
              </p>
            </div>
          </div>

          {/* Right: Dual Score Bars (Similarity vs Relevance) */}
          <div className="w-full sm:w-[168px] shrink-0 space-y-1.5 pt-0.5">
            {/* Vector Similarity */}
            <div className="flex items-center gap-2 text-[10.5px] tabular-nums">
              <span
                className={cn(
                  'w-[54px] shrink-0 text-right',
                  sortMode === 'before'
                    ? 'font-semibold text-[var(--text)]'
                    : 'text-[var(--text-muted)]'
                )}
              >
                Sim
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted-bg)]">
                <div
                  className="h-full rounded-full bg-violet-500/75 transition-all duration-300"
                  style={{ width: `${Math.round(chunk.similarity * 100)}%` }}
                />
              </div>
              <span className="w-8 font-mono text-[10.5px] text-[var(--text-muted)] text-right">
                {chunk.similarity.toFixed(2)}
              </span>
            </div>

            {/* Post-Rerank Relevance */}
            <div className="flex items-center gap-2 text-[10.5px] tabular-nums">
              <span
                className={cn(
                  'w-[54px] shrink-0 text-right',
                  sortMode === 'after'
                    ? 'font-semibold text-[var(--text)]'
                    : 'text-[var(--text-muted)]'
                )}
              >
                Rerank
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted-bg)]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    chunk.relevance >= 0.75
                      ? 'bg-[#1d93d2]'
                      : chunk.relevance >= 0.4
                        ? 'bg-amber-500'
                        : 'bg-rose-500/70'
                  )}
                  style={{ width: `${Math.round(chunk.relevance * 100)}%` }}
                />
              </div>
              <span
                className={cn(
                  'w-8 font-mono text-[10.5px] font-semibold text-right',
                  excluded ? 'text-[var(--text-muted)]' : 'text-[var(--text)]'
                )}
              >
                {chunk.relevance.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Hover quick-set cutoff button */}
        {rank < chunks.length && rank !== cutoff && (
          <button
            type="button"
            onClick={() => setCutoff(rank)}
            className="opacity-0 group-hover:opacity-100 absolute right-3 -bottom-2.5 z-10 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--text-muted)] shadow-sm hover:text-[#1d93d2] hover:border-[#1d93d2]/50 transition-all cursor-pointer"
          >
            Set cutoff here
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">Rerank Inspector</h3>
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#1d93d2] tabular-nums">
              {cutoff}/{chunks.length} kept · {formatCompactNumber(includedTokens)} tok
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Search className="h-3 w-3 shrink-0" />
            <span className="truncate font-mono">“{query}”</span>
          </div>
        </div>

        {/* Before vs After Rerank Sort Toggle */}
        <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setSortMode('before')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer',
              sortMode === 'before'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            Before rerank
          </button>
          <button
            type="button"
            onClick={() => setSortMode('after')}
            className={cn(
              'rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer',
              sortMode === 'after'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            After rerank
          </button>
        </div>
      </div>

      {/* Included Chunks */}
      <div>
        {includedChunks.map((chunk, i) => renderChunkRow(chunk, i, false))}
      </div>

      {/* Interactive Cutoff Divider */}
      <div className="relative flex items-center justify-between gap-2 border-y border-dashed border-[#1d93d2]/60 bg-[var(--accent-soft)]/70 px-3.5 py-1.5 select-none">
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#1d93d2]">
          <GripHorizontal className="h-3.5 w-3.5" />
          <span className="tabular-nums">
            Prompt cutoff · Top {cutoff} included
          </span>
          <span className="hidden sm:inline text-[10.5px] text-[var(--text-muted)] font-normal">
            (below excluded from context)
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Move cutoff up (fewer chunks)"
            disabled={cutoff <= 1}
            onClick={() => moveCutoff(-1)}
            className="flex h-5 w-5 items-center justify-center rounded border border-[#1d93d2]/30 bg-[var(--card)] text-[#1d93d2] hover:bg-[var(--hover-bg)] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move cutoff down (more chunks)"
            disabled={cutoff >= chunks.length}
            onClick={() => moveCutoff(1)}
            className="flex h-5 w-5 items-center justify-center rounded border border-[#1d93d2]/30 bg-[var(--card)] text-[#1d93d2] hover:bg-[var(--hover-bg)] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Excluded Chunks */}
      {excludedChunks.length > 0 ? (
        <div>
          {excludedChunks.map((chunk, i) => renderChunkRow(chunk, cutoff + i, true))}
        </div>
      ) : (
        <div className="flex items-center justify-between px-4 py-2.5 text-[11px] text-[var(--text-muted)] bg-[var(--preview)]">
          <span>All {chunks.length} retrieved chunks are included in the prompt.</span>
          <button
            type="button"
            onClick={() => setCutoff(Math.max(1, chunks.length - 2))}
            className="inline-flex items-center gap-1 text-[#1d93d2] font-medium hover:underline cursor-pointer"
          >
            <Minus className="h-3 w-3" /> Trim bottom 2
          </button>
        </div>
      )}

      {/* Footer quick cutoff slider */}
      <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
        <span className="shrink-0">Cutoff rank</span>
        <input
          type="range"
          min={1}
          max={chunks.length}
          value={cutoff}
          onChange={(e) => setCutoff(Number(e.target.value))}
          className="h-1 flex-1 accent-[#1d93d2] cursor-pointer"
          aria-label="Adjust rerank cutoff"
        />
        <span className="font-mono text-[11px] text-[var(--text)] tabular-nums shrink-0">
          top-{cutoff}
        </span>
      </div>
    </div>
  );
};

export default function RerankListDemo() {
  return (
    <RerankList
      query="duplicate ledger write during Stripe webhook retry"
      chunks={DEFAULT_CHUNKS}
      initialCutoff={4}
    />
  );
}
