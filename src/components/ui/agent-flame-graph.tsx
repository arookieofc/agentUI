import React, { useState } from 'react';
import {
  RotateCcw,
  Clock,
  Cpu,
  Layers,
  Sparkles,
  Maximize2,
} from 'lucide-react';
import {
  cn,
  formatDuration,
  formatCost,
  formatCompactNumber,
} from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type SpanKind = 'orchestrator' | 'subagent' | 'llm' | 'tool';

export interface FlameSpan {
  id: string;
  label: string;
  kind: SpanKind;
  depth: number; // 0 = orchestrator, 1 = sub-agent, 2 = llm, 3 = tool
  startMs: number;
  durationMs: number;
  tokens: number;
  costUsd: number;
  modelOrTool: string;
  note: string;
}

export interface AgentFlameGraphProps {
  runTitle: string;
  totalDurationMs: number;
  spans: FlameSpan[];
  className?: string;
}

const KIND_META: Record<
  SpanKind,
  { fill: string; soft: string; label: string }
> = {
  orchestrator: {
    fill: '#1d93d2',
    soft: 'rgba(29, 147, 210, 0.16)',
    label: 'Orchestrator',
  },
  subagent: {
    fill: '#8b5cf6',
    soft: 'rgba(139, 92, 246, 0.16)',
    label: 'Sub-agent',
  },
  llm: {
    fill: '#f59e0b',
    soft: 'rgba(245, 158, 11, 0.18)',
    label: 'LLM call',
  },
  tool: {
    fill: '#10b981',
    soft: 'rgba(16, 185, 129, 0.16)',
    label: 'Tool call',
  },
};

export const AgentFlameGraph: React.FC<AgentFlameGraphProps> = ({
  runTitle,
  totalDurationMs,
  spans,
  className,
}) => {
  const [zoomSpanId, setZoomSpanId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(spans[0]?.id ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const spanMap = new Map(spans.map((s) => [s.id, s]));
  const zoomSpan = zoomSpanId ? spanMap.get(zoomSpanId) ?? null : null;

  const viewStart = zoomSpan ? zoomSpan.startMs : 0;
  const viewDuration = zoomSpan ? zoomSpan.durationMs : totalDurationMs;
  const viewEnd = viewStart + viewDuration;

  const inspected =
    (hoveredId ? spanMap.get(hoveredId) : null) ??
    spanMap.get(selectedId) ??
    spans[0];

  const maxDepth = Math.max(...spans.map((s) => s.depth), 0);
  const rowHeight = 30;
  const rowGap = 6;
  const topAxis = 22;
  const svgHeight = topAxis + (maxDepth + 1) * (rowHeight + rowGap) + 8;
  const svgWidth = 680;

  const totalTokens = spans.reduce((acc, s) => acc + s.tokens, 0);
  const totalCost = spans.reduce((acc, s) => acc + s.costUsd, 0);

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2 min-w-0">
          <AgentPixelMark variant="grid" color="#1d93d2" size={15} />
          <h3 className="text-[13px] font-semibold truncate">{runTitle}</h3>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            {formatDuration(totalDurationMs)} · {formatCompactNumber(totalTokens)} tok ·{' '}
            {formatCost(totalCost)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {zoomSpan && (
            <button
              type="button"
              onClick={() => setZoomSpanId(null)}
              className="aui-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset zoom
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-[var(--border)] bg-[var(--preview)] text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          {(['orchestrator', 'subagent', 'llm', 'tool'] as SpanKind[]).map(
            (kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[3px]"
                  style={{ backgroundColor: KIND_META[kind].fill }}
                />
                <span className="text-[var(--text-muted)]">
                  {KIND_META[kind].label}
                </span>
              </span>
            )
          )}
        </div>
        <span className="text-[10.5px] text-[var(--text-subtle)]">
          Click any span to zoom &amp; inspect
        </span>
      </div>

      {/* Interactive Proportional Flame Graph SVG */}
      <div className="px-3 py-3 bg-[var(--card)] overflow-x-auto aui-scroll">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[500px] h-auto select-none"
          role="img"
          aria-label="Agent call stack flame graph"
        >
          {/* Time axis ticks & vertical gridlines */}
          {ticks.map((pct, i) => {
            const x = 8 + pct * (svgWidth - 16);
            const t = viewStart + pct * viewDuration;
            return (
              <g key={i}>
                <line
                  x1={x}
                  y1={topAxis - 4}
                  x2={x}
                  y2={svgHeight - 4}
                  stroke="var(--border)"
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
                <text
                  x={i === ticks.length - 1 ? x - 2 : x + 2}
                  y={12}
                  textAnchor={i === ticks.length - 1 ? 'end' : 'start'}
                  className="font-mono text-[9.5px] tabular-nums"
                  fill="var(--text-subtle)"
                >
                  {formatDuration(t)}
                </text>
              </g>
            );
          })}

          {/* Flame Spans */}
          {spans.map((span) => {
            const sStart = Math.max(span.startMs, viewStart);
            const sEnd = Math.min(span.startMs + span.durationMs, viewEnd);
            if (sEnd <= sStart) return null;

            const x = 8 + ((sStart - viewStart) / viewDuration) * (svgWidth - 16);
            const w = Math.max(
              6,
              ((sEnd - sStart) / viewDuration) * (svgWidth - 16) - 2
            );
            const y = topAxis + span.depth * (rowHeight + rowGap);
            const meta = KIND_META[span.kind];
            const isSelected = selectedId === span.id;
            const isHovered = hoveredId === span.id;
            const isZoomTarget = zoomSpanId === span.id;
            const pctOfTotal = Math.round(
              (span.durationMs / totalDurationMs) * 100
            );

            return (
              <g
                key={span.id}
                onMouseEnter={() => setHoveredId(span.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  setSelectedId(span.id);
                  setZoomSpanId((prev) =>
                    prev === span.id ? null : span.id
                  );
                }}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={rowHeight}
                  rx={6}
                  fill={meta.fill}
                  fillOpacity={
                    isHovered || isSelected || isZoomTarget ? 0.94 : 0.78
                  }
                  stroke={
                    isSelected || isZoomTarget ? 'var(--text)' : 'var(--card)'
                  }
                  strokeWidth={isSelected || isZoomTarget ? 1.6 : 1}
                />
                {w > 46 && (
                  <clipPath id={`clip-${span.id}`}>
                    <rect x={x + 6} y={y} width={w - 12} height={rowHeight} />
                  </clipPath>
                )}
                {w > 46 && (
                  <text
                    x={x + 8}
                    y={y + 18}
                    clipPath={`url(#clip-${span.id})`}
                    className="text-[11px] font-medium"
                    fill="#ffffff"
                  >
                    {span.label}
                    {w > 120 ? ` · ${formatDuration(span.durationMs)} (${pctOfTotal}%)` : ''}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Inspected Span Readout */}
      {inspected && (
        <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--panel)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: KIND_META[inspected.kind].fill }}
              />
              <span className="text-[12.5px] font-semibold">
                {inspected.label}
              </span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--muted-bg)] text-[var(--text-muted)]">
                {inspected.modelOrTool}
              </span>
              <span className="text-[10.5px] text-[var(--text-subtle)] font-mono tabular-nums">
                +{formatDuration(inspected.startMs)} →{' '}
                {formatDuration(inspected.startMs + inspected.durationMs)}
              </span>
            </div>
            <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)] truncate">
              {inspected.note}
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11.5px] font-mono tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1 text-[var(--text)]">
              <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              {formatDuration(inspected.durationMs)}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--text)]">
              <Cpu className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              {formatCompactNumber(inspected.tokens)}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--text)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              {formatCost(inspected.costUsd)}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10.5px] text-[var(--text-subtle)]">
              <Layers className="w-3 h-3" />
              L{inspected.depth}
            </span>
            <button
              type="button"
              onClick={() =>
                setZoomSpanId((prev) =>
                  prev === inspected.id ? null : inspected.id
                )
              }
              className="p-1 rounded-md border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              title="Toggle zoom on this span"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const DEMO_SPANS: FlameSpan[] = [
  {
    id: 'root',
    label: 'Orchestrator · Resolve Incident #409',
    kind: 'orchestrator',
    depth: 0,
    startMs: 0,
    durationMs: 12400,
    tokens: 1840,
    costUsd: 0.018,
    modelOrTool: 'claude-sonnet-4.5',
    note: 'End-to-end root span coordinating triage, patch authoring, and regression suite.',
  },
  {
    id: 'sub-triage',
    label: 'TriageAgent',
    kind: 'subagent',
    depth: 1,
    startMs: 400,
    durationMs: 4200,
    tokens: 1120,
    costUsd: 0.011,
    modelOrTool: 'sub-agent',
    note: 'Isolated failing stack trace from production worker logs.',
  },
  {
    id: 'sub-patch',
    label: 'PatchAgent',
    kind: 'subagent',
    depth: 1,
    startMs: 4700,
    durationMs: 4600,
    tokens: 1640,
    costUsd: 0.016,
    modelOrTool: 'sub-agent',
    note: 'Drafted null-safe header parser and added typed fallback.',
  },
  {
    id: 'sub-test',
    label: 'VerifyAgent',
    kind: 'subagent',
    depth: 1,
    startMs: 9400,
    durationMs: 2800,
    tokens: 680,
    costUsd: 0.006,
    modelOrTool: 'sub-agent',
    note: 'Ran targeted vitest suite and verified zero regressions.',
  },
  {
    id: 'llm-1',
    label: 'LLM · Plan log query',
    kind: 'llm',
    depth: 2,
    startMs: 550,
    durationMs: 1700,
    tokens: 2420,
    costUsd: 0.024,
    modelOrTool: 'claude-sonnet-4.5',
    note: 'Generated Datadog query filter for 502 spike in eu-central-1.',
  },
  {
    id: 'llm-2',
    label: 'LLM · Root cause synthesis',
    kind: 'llm',
    depth: 2,
    startMs: 2450,
    durationMs: 1950,
    tokens: 3180,
    costUsd: 0.031,
    modelOrTool: 'claude-sonnet-4.5',
    note: 'Pinpointed uncaught TypeError when x-forwarded-proto header is array.',
  },
  {
    id: 'llm-3',
    label: 'LLM · Author diff',
    kind: 'llm',
    depth: 2,
    startMs: 4900,
    durationMs: 2650,
    tokens: 4120,
    costUsd: 0.041,
    modelOrTool: 'claude-sonnet-4.5',
    note: 'Produced minimal 9-line patch in src/http/normalize-headers.ts.',
  },
  {
    id: 'llm-4',
    label: 'LLM · Review test output',
    kind: 'llm',
    depth: 2,
    startMs: 10950,
    durationMs: 1150,
    tokens: 1290,
    costUsd: 0.012,
    modelOrTool: 'claude-haiku-4.5',
    note: 'Confirmed 18/18 specs green and drafted PR summary.',
  },
  {
    id: 'tool-1',
    label: 'logs.query',
    kind: 'tool',
    depth: 3,
    startMs: 1300,
    durationMs: 1100,
    tokens: 920,
    costUsd: 0.0,
    modelOrTool: 'datadog.logs',
    note: 'Fetched 42 matching error traces from edge-gateway.',
  },
  {
    id: 'tool-2',
    label: 'fs.read_file',
    kind: 'tool',
    depth: 3,
    startMs: 3100,
    durationMs: 650,
    tokens: 480,
    costUsd: 0.0,
    modelOrTool: 'workspace.fs',
    note: 'Read src/http/normalize-headers.ts (118 lines).',
  },
  {
    id: 'tool-3',
    label: 'fs.apply_patch',
    kind: 'tool',
    depth: 3,
    startMs: 7600,
    durationMs: 850,
    tokens: 210,
    costUsd: 0.0,
    modelOrTool: 'workspace.fs',
    note: 'Applied clean hunk to src/http/normalize-headers.ts.',
  },
  {
    id: 'tool-4',
    label: 'tsc.check',
    kind: 'tool',
    depth: 3,
    startMs: 8520,
    durationMs: 720,
    tokens: 140,
    costUsd: 0.0,
    modelOrTool: 'shell.tsc',
    note: '0 TypeScript diagnostics across workspace.',
  },
  {
    id: 'tool-5',
    label: 'vitest.run',
    kind: 'tool',
    depth: 3,
    startMs: 9550,
    durationMs: 1350,
    tokens: 310,
    costUsd: 0.0,
    modelOrTool: 'shell.vitest',
    note: '18 passed, 0 failed in tests/http/headers.spec.ts.',
  },
];

export default function AgentFlameGraphDemo() {
  return (
    <AgentFlameGraph
      runTitle="Incident #409 Call Stack"
      totalDurationMs={12400}
      spans={DEMO_SPANS}
    />
  );
}
