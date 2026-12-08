import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { cn, formatCost, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';
import { useAnimationFrame } from '../../lib/use-raf';

export type SpanKind = 'orchestrator' | 'subagent' | 'llm' | 'tool';

export interface TraceSpan {
  id: string;
  parentId: string | null;
  name: string;
  kind: SpanKind;
  startMs: number;
  durationMs: number;
  costUsd: number;
  tokens?: number;
  meta?: string;
  brand?: string;
}

export interface TraceWaterfallProps {
  spans?: TraceSpan[];
  className?: string;
}

const DEFAULT_SPANS: TraceSpan[] = [
  {
    id: 'root',
    parentId: null,
    name: 'Orchestrator · Resolve Ticket #491',
    kind: 'orchestrator',
    startMs: 0,
    durationMs: 4600,
    costUsd: 0.0642,
    meta: 'root_trace_0x8f2',
  },
  {
    id: 'plan-llm',
    parentId: 'root',
    name: 'gpt-5-mini · intent_router',
    kind: 'llm',
    startMs: 60,
    durationMs: 420,
    costUsd: 0.0024,
    tokens: 1840,
    meta: 'routed -> research + sql',
  },
  {
    id: 'sub-research',
    parentId: 'root',
    name: 'Research Sub-agent',
    kind: 'subagent',
    startMs: 510,
    durationMs: 1740,
    costUsd: 0.0158,
    meta: '2 tool calls · 1 llm call',
  },
  {
    id: 'tool-vec',
    parentId: 'sub-research',
    name: 'vector_search · kb_docs',
    kind: 'tool',
    startMs: 560,
    durationMs: 390,
    costUsd: 0.0003,
    meta: 'topK=6 · 0.91 avg score',
  },
  {
    id: 'tool-rerank',
    parentId: 'sub-research',
    name: 'rerank_passages',
    kind: 'tool',
    startMs: 980,
    durationMs: 280,
    costUsd: 0.0005,
    meta: '3 passages kept',
    brand: 'notion',
  },
  {
    id: 'llm-summarize',
    parentId: 'sub-research',
    name: 'claude-3.7 · extract_facts',
    kind: 'llm',
    startMs: 1290,
    durationMs: 920,
    costUsd: 0.015,
    tokens: 3920,
    meta: 'json_schema validated',
  },
  {
    id: 'sub-sql',
    parentId: 'root',
    name: 'Billing SQL Sub-agent',
    kind: 'subagent',
    startMs: 540,
    durationMs: 880,
    costUsd: 0.0038,
    meta: 'parallel branch',
  },
  {
    id: 'tool-sql',
    parentId: 'sub-sql',
    name: 'postgres_query · invoice_ledger',
    kind: 'tool',
    startMs: 620,
    durationMs: 740,
    costUsd: 0.0002,
    meta: '4 rows · read-only',
  },
  {
    id: 'llm-final',
    parentId: 'root',
    name: 'claude-3.7-sonnet · final_synthesis',
    kind: 'llm',
    startMs: 2320,
    durationMs: 2180,
    costUsd: 0.0422,
    tokens: 7410,
    meta: 'slowest leaf call · 47% of wall time',
  },
];

const KIND_META: Record<SpanKind, { color: string; badge: string }> = {
  orchestrator: { color: '#1d93d2', badge: 'ORCH' },
  subagent: { color: '#06b6d4', badge: 'AGENT' },
  llm: { color: '#7c3aed', badge: 'LLM' },
  tool: { color: '#10b981', badge: 'TOOL' },
};

export const TraceWaterfall: React.FC<TraceWaterfallProps> = ({
  spans = DEFAULT_SPANS,
  className,
}) => {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string>('llm-final');
  const [playheadMs, setPlayheadMs] = useState<number>(4600);
  const [playing, setPlaying] = useState<boolean>(false);

  const totalDuration = useMemo(
    () => Math.max(...spans.map((s) => s.startMs + s.durationMs), 100),
    [spans]
  );

  // Identify slowest leaf call (llm or tool) as bottleneck
  const bottleneckId = useMemo(() => {
    const leaves = spans.filter((s) => s.kind === 'llm' || s.kind === 'tool');
    if (leaves.length === 0) return null;
    return leaves.reduce((best, cur) =>
      cur.durationMs > best.durationMs ? cur : best
    ).id;
  }, [spans]);

  // Build hierarchical visible rows
  const rows = useMemo(() => {
    const childrenMap = new Map<string | null, TraceSpan[]>();
    spans.forEach((s) => {
      const list = childrenMap.get(s.parentId) ?? [];
      list.push(s);
      childrenMap.set(s.parentId, list);
    });

    const out: { span: TraceSpan; depth: number; hasChildren: boolean }[] = [];
    const walk = (parentId: string | null, depth: number) => {
      const list = childrenMap.get(parentId) ?? [];
      list.forEach((span) => {
        const kids = childrenMap.get(span.id) ?? [];
        out.push({ span, depth, hasChildren: kids.length > 0 });
        if (kids.length > 0 && !collapsed[span.id]) {
          walk(span.id, depth + 1);
        }
      });
    };
    walk(null, 0);
    return out;
  }, [spans, collapsed]);

  // Replay timer (60/120fps rAF)
  useAnimationFrame(
    (dtMs) => {
      setPlayheadMs((prev) => {
        const next = prev + dtMs * (60 / 45);
        if (next >= totalDuration) {
          setPlaying(false);
          return totalDuration;
        }
        return next;
      });
    },
    playing
  );

  const handlePlayToggle = () => {
    if (!playing && playheadMs >= totalDuration) {
      setPlayheadMs(0);
      setPlaying(true);
    } else {
      setPlaying((v) => !v);
    }
  };

  const selectedSpan = spans.find((s) => s.id === selectedId) ?? spans[0];
  const rulerTicks = [0, 0.25, 0.5, 0.75, 1];
  const playheadPct = Math.min(100, (playheadMs / totalDuration) * 100);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header + Scrubber Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="orbit" size={16} color="#1d93d2" active={playing} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
                Trace Waterfall
              </h3>
              <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {formatDuration(totalDuration)} · {formatCost(spans[0]?.costUsd ?? 0)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Distributed spans with automatic bottleneck tagging &amp; replay scrubber
            </p>
          </div>
        </div>

        {/* Replay controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? 'Pause' : playheadMs >= totalDuration ? 'Replay' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setPlayheadMs(0);
            }}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
            title="Reset scrubber to 0ms"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Replay Scrubber Bar */}
      <div className="mt-2.5 flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[11px]">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1d93d2] shrink-0">
          Playhead
        </span>
        <input
          type="range"
          min={0}
          max={totalDuration}
          step={1}
          value={playheadMs}
          onChange={(e) => {
            setPlaying(false);
            setPlayheadMs(Number(e.target.value));
          }}
          className="flex-1 accent-[#1d93d2] cursor-pointer"
          aria-label="Trace replay timestamp"
        />
        <span className="w-[96px] text-right font-mono text-[10.5px] tabular-nums text-[var(--text)]">
          {Math.round(playheadMs)}ms / {totalDuration}ms
        </span>
      </div>

      {/* Waterfall Table */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        {/* Millisecond Ruler Header */}
        <div className="grid grid-cols-[minmax(160px,1.05fr)_minmax(150px,1.25fr)_58px] items-center border-b border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[10px] font-mono text-[var(--text-subtle)]">
          <span className="font-sans font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Span Hierarchy
          </span>
          <div className="relative h-4">
            {rulerTicks.map((t) => (
              <span
                key={t}
                className="absolute top-0 -translate-x-1/2 tabular-nums"
                style={{
                  left: `${t * 100}%`,
                  transform:
                    t === 0
                      ? 'translateX(0)'
                      : t === 1
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                }}
              >
                {Math.round(totalDuration * t)}ms
              </span>
            ))}
          </div>
          <span className="text-right font-sans font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Cost
          </span>
        </div>

        {/* Rows */}
        <div className="relative divide-y divide-[var(--border)]">
          {rows.map(({ span, depth, hasChildren }) => {
            const isBottleneck = span.id === bottleneckId;
            const isSelected = selectedId === span.id;
            const leftPct = (span.startMs / totalDuration) * 100;
            const widthPct = Math.max(2, (span.durationMs / totalDuration) * 100);

            // Live scrubber progress within this span
            const spanEnd = span.startMs + span.durationMs;
            const spanState =
              playheadMs < span.startMs
                ? 'pending'
                : playheadMs >= spanEnd
                  ? 'done'
                  : 'active';
            const fillRatio =
              spanState === 'done'
                ? 1
                : spanState === 'pending'
                  ? 0
                  : (playheadMs - span.startMs) / Math.max(span.durationMs, 1);

            const barColor = isBottleneck ? '#dd0674' : KIND_META[span.kind].color;

            return (
              <div
                key={span.id}
                onClick={() => setSelectedId(span.id)}
                className={cn(
                  'grid grid-cols-[minmax(160px,1.05fr)_minmax(150px,1.25fr)_58px] items-center px-3 py-2 text-[11.5px] transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-[var(--accent-soft)]'
                    : isBottleneck
                      ? 'bg-amber-500/[0.05] hover:bg-amber-500/[0.09]'
                      : 'hover:bg-[var(--hover-bg)]',
                  spanState === 'pending' && 'opacity-45'
                )}
              >
                {/* Tree Name */}
                <div
                  className="flex items-center gap-1 min-w-0 pr-2"
                  style={{ paddingLeft: `${depth * 14}px` }}
                >
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCollapsed((c) => ({ ...c, [span.id]: !c[span.id] }));
                      }}
                      className="inline-flex h-4 w-4 items-center justify-center rounded hover:bg-[var(--hover-bg)] text-[var(--text-subtle)] shrink-0 cursor-pointer"
                    >
                      {collapsed[span.id] ? (
                        <ChevronRight className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  ) : (
                    <span className="w-4 shrink-0" />
                  )}

                  <span
                    className="rounded px-1 py-0.5 font-mono text-[8.5px] font-bold shrink-0"
                    style={{
                      backgroundColor: `${barColor}1f`,
                      color: barColor,
                    }}
                  >
                    {KIND_META[span.kind].badge}
                  </span>

                  {(span.kind === 'llm' || span.kind === 'tool') && (
                    <BrandLogo name={span.brand ?? span.name} size={13} />
                  )}

                  <span className="truncate font-medium text-[var(--text)] text-[11px]">
                    {span.name}
                  </span>

                  {isBottleneck && (
                    <span className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-rose-500/14 px-1.5 py-0.5 text-[9px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      Bottleneck
                    </span>
                  )}
                </div>

                {/* Proportional Bar + Playhead */}
                <div className="relative h-5 flex items-center">
                  {/* Subtle grid ticks */}
                  {[0.25, 0.5, 0.75].map((t) => (
                    <span
                      key={t}
                      className="pointer-events-none absolute top-0 bottom-0 w-px bg-[var(--border)] opacity-50"
                      style={{ left: `${t * 100}%` }}
                    />
                  ))}

                  {/* Span track */}
                  <div
                    className="relative h-3.5 rounded-[4px] overflow-hidden"
                    style={{
                      marginLeft: `${leftPct}%`,
                      width: `${widthPct}%`,
                      backgroundColor: `${barColor}28`,
                      border: `1px solid ${barColor}55`,
                    }}
                  >
                    <div
                      className="h-full"
                      style={{
                        width: `${fillRatio * 100}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  {/* Duration readout next to bar */}
                  <span
                    className="ml-1.5 font-mono text-[9.5px] tabular-nums shrink-0"
                    style={{
                      color: isBottleneck ? '#dd0674' : 'var(--text-muted)',
                      fontWeight: isBottleneck ? 600 : 400,
                    }}
                  >
                    {formatDuration(span.durationMs)}
                  </span>

                  {/* Vertical playhead */}
                  <span
                    className="pointer-events-none absolute -top-2 -bottom-2 w-[1.5px] bg-[#1d93d2] z-10"
                    style={{ left: `${playheadPct}%` }}
                  />
                </div>

                {/* Cost */}
                <div className="text-right font-mono text-[10.5px] tabular-nums text-[var(--text-muted)]">
                  {formatCost(span.costUsd)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Span Details Footer */}
      {selectedSpan && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {(selectedSpan.kind === 'llm' || selectedSpan.kind === 'tool') && (
              <BrandLogo name={selectedSpan.brand ?? selectedSpan.name} size={13} />
            )}
            <span className="font-semibold text-[var(--text)] truncate">
              {selectedSpan.name}
            </span>
            {selectedSpan.id === bottleneckId && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3 w-3" />
                Slowest call
              </span>
            )}
            {selectedSpan.meta && (
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {selectedSpan.meta}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 font-mono text-[10.5px] tabular-nums text-[var(--text)]">
            <span>
              {selectedSpan.startMs}ms → {selectedSpan.startMs + selectedSpan.durationMs}ms
            </span>
            {selectedSpan.tokens && (
              <span className="text-[var(--text-muted)]">{selectedSpan.tokens} tok</span>
            )}
            <span className="font-semibold">{formatCost(selectedSpan.costUsd)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default function TraceWaterfallDemo() {
  return <TraceWaterfall />;
}
