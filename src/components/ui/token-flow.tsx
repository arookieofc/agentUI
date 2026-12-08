import React, { useMemo, useState } from 'react';
import { Coins, Layers } from 'lucide-react';
import { cn, formatCompactNumber, formatCost } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo, resolveBrandKey } from '../../lib/brand-logos';

export type MetricMode = 'tokens' | 'cost';

export interface FlowNode {
  id: string;
  label: string;
  column: 0 | 1 | 2;
  color: string;
  subtitle?: string;
}

export interface FlowLink {
  id: string;
  source: string;
  target: string;
  tokens: number;
  costUsd: number;
}

export interface TokenFlowProps {
  nodes?: FlowNode[];
  links?: FlowLink[];
  defaultMetric?: MetricMode;
  className?: string;
}

const DEFAULT_NODES: FlowNode[] = [
  // Left: Input sources
  { id: 'system', label: 'System prompt', column: 0, color: '#1d93d2', subtitle: 'Policy + tools' },
  { id: 'tools', label: 'Tool results', column: 0, color: '#7c3aed', subtitle: 'JSON payloads' },
  { id: 'memory', label: 'Memory', column: 0, color: '#06b6d4', subtitle: 'Retrieved chunks' },
  // Middle: Models
  { id: 'claude', label: 'Claude', column: 1, color: '#1d93d2', subtitle: 'Sonnet 3.7' },
  { id: 'gpt5', label: 'GPT-5', column: 1, color: '#7c3aed', subtitle: 'Reasoning' },
  { id: 'mini', label: 'Gemini Mini', column: 1, color: '#10b981', subtitle: 'Fast router' },
  // Right: Outcomes
  { id: 'answered', label: 'Answered', column: 2, color: '#10b981', subtitle: 'Completed' },
  { id: 'retried', label: 'Retried', column: 2, color: '#f59e0b', subtitle: 'Tool/schema retry' },
  { id: 'cancelled', label: 'Cancelled', column: 2, color: '#dd0674', subtitle: 'Budget/user stop' },
];

const DEFAULT_LINKS: FlowLink[] = [
  // Source -> Model
  { id: 's-c', source: 'system', target: 'claude', tokens: 180_000, costUsd: 0.54 },
  { id: 's-g', source: 'system', target: 'gpt5', tokens: 120_000, costUsd: 0.48 },
  { id: 's-m', source: 'system', target: 'mini', tokens: 95_000, costUsd: 0.05 },

  { id: 't-c', source: 'tools', target: 'claude', tokens: 240_000, costUsd: 0.72 },
  { id: 't-g', source: 'tools', target: 'gpt5', tokens: 190_000, costUsd: 0.76 },
  { id: 't-m', source: 'tools', target: 'mini', tokens: 85_000, costUsd: 0.04 },

  { id: 'm-c', source: 'memory', target: 'claude', tokens: 110_000, costUsd: 0.33 },
  { id: 'm-g', source: 'memory', target: 'gpt5', tokens: 70_000, costUsd: 0.28 },
  { id: 'm-m', source: 'memory', target: 'mini', tokens: 140_000, costUsd: 0.07 },

  // Model -> Outcome (balanced with incoming per model)
  { id: 'c-a', source: 'claude', target: 'answered', tokens: 430_000, costUsd: 1.29 },
  { id: 'c-r', source: 'claude', target: 'retried', tokens: 75_000, costUsd: 0.225 },
  { id: 'c-x', source: 'claude', target: 'cancelled', tokens: 25_000, costUsd: 0.075 },

  { id: 'g-a', source: 'gpt5', target: 'answered', tokens: 285_000, costUsd: 1.14 },
  { id: 'g-r', source: 'gpt5', target: 'retried', tokens: 65_000, costUsd: 0.26 },
  { id: 'g-x', source: 'gpt5', target: 'cancelled', tokens: 30_000, costUsd: 0.12 },

  { id: 'm-a', source: 'mini', target: 'answered', tokens: 270_000, costUsd: 0.135 },
  { id: 'm-r', source: 'mini', target: 'retried', tokens: 35_000, costUsd: 0.0175 },
  { id: 'm-x', source: 'mini', target: 'cancelled', tokens: 15_000, costUsd: 0.0075 },
];

interface PositionedNode extends FlowNode {
  x: number;
  y: number;
  w: number;
  h: number;
  value: number;
}

interface PositionedRibbon extends FlowLink {
  value: number;
  path: string;
  sourceColor: string;
  targetColor: string;
}

function resolveFlowNodeBrand(node: FlowNode): string | null {
  const combined = `${node.id} ${node.label} ${node.subtitle ?? ''}`;
  if (resolveBrandKey(combined)) return combined;
  const lower = combined.toLowerCase();
  if (node.column === 1 && lower.includes('mini')) return 'gemini';
  if (node.column === 0) {
    if (lower.includes('tool')) return 'terminal';
    if (lower.includes('memory')) return 'postgres';
    if (lower.includes('system')) return 'browser';
  }
  return null;
}

const TOOL_SOURCE_PILLS = ['GitHub', 'Postgres', 'Slack', 'Stripe'] as const;

export const TokenFlow: React.FC<TokenFlowProps> = ({
  nodes = DEFAULT_NODES,
  links = DEFAULT_LINKS,
  defaultMetric = 'tokens',
  className,
}) => {
  const [metric, setMetric] = useState<MetricMode>(defaultMetric);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);

  const W = 720;
  const H = 290;
  const colX: Record<0 | 1 | 2, number> = { 0: 12, 1: 286, 2: 560 };
  const cardW = 148;
  const topPad = 28;
  const usableH = H - topPad - 16;
  const gap = 14;

  const { positionedNodes, positionedRibbons, totalValue } = useMemo(() => {
    const getVal = (l: FlowLink) => (metric === 'tokens' ? l.tokens : l.costUsd);

    const nodeValues: Record<string, number> = {};
    nodes.forEach((n) => {
      const outgoing = links
        .filter((l) => l.source === n.id)
        .reduce((a, l) => a + getVal(l), 0);
      const incoming = links
        .filter((l) => l.target === n.id)
        .reduce((a, l) => a + getVal(l), 0);
      nodeValues[n.id] = Math.max(outgoing, incoming, 0.0001);
    });

    const cols: Record<0 | 1 | 2, FlowNode[]> = { 0: [], 1: [], 2: [] };
    nodes.forEach((n) => cols[n.column].push(n));

    const totalCol0 = cols[0].reduce((a, n) => a + nodeValues[n.id], 0);
    const posMap: Record<string, PositionedNode> = {};

    ([0, 1, 2] as const).forEach((col) => {
      const list = cols[col];
      const colTotal = list.reduce((a, n) => a + nodeValues[n.id], 0);
      const minCardH = 40;
      const available = usableH - gap * (list.length - 1);
      const rawHeights = list.map((n) =>
        Math.max(minCardH, (nodeValues[n.id] / colTotal) * available)
      );
      const rawSum = rawHeights.reduce((a, b) => a + b, 0);
      const scale = available / rawSum;

      let cursorY = topPad;
      list.forEach((n, idx) => {
        const h = rawHeights[idx] * scale;
        posMap[n.id] = {
          ...n,
          x: colX[col],
          y: cursorY,
          w: cardW,
          h,
          value: nodeValues[n.id],
        };
        cursorY += h + gap;
      });
    });

    const outOffset: Record<string, number> = {};
    const inOffset: Record<string, number> = {};
    nodes.forEach((n) => {
      outOffset[n.id] = 0;
      inOffset[n.id] = 0;
    });

    const ribbons: PositionedRibbon[] = links.map((l) => {
      const src = posMap[l.source];
      const dst = posMap[l.target];
      const val = getVal(l);

      const srcOutTotal = links
        .filter((x) => x.source === l.source)
        .reduce((a, x) => a + getVal(x), 0);
      const dstInTotal = links
        .filter((x) => x.target === l.target)
        .reduce((a, x) => a + getVal(x), 0);

      const hSrc = Math.max(2.2, (val / srcOutTotal) * (src.h - 10));
      const hDst = Math.max(2.2, (val / dstInTotal) * (dst.h - 10));

      const sy0 = src.y + 5 + outOffset[src.id];
      const sy1 = sy0 + hSrc;
      outOffset[src.id] += hSrc;

      const ty0 = dst.y + 5 + inOffset[dst.id];
      const ty1 = ty0 + hDst;
      inOffset[dst.id] += hDst;

      const x0 = src.x + src.w;
      const x1 = dst.x;
      const mx = (x0 + x1) / 2;

      const path = [
        `M ${x0.toFixed(1)} ${sy0.toFixed(1)}`,
        `C ${mx.toFixed(1)} ${sy0.toFixed(1)}, ${mx.toFixed(1)} ${ty0.toFixed(1)}, ${x1.toFixed(1)} ${ty0.toFixed(1)}`,
        `L ${x1.toFixed(1)} ${ty1.toFixed(1)}`,
        `C ${mx.toFixed(1)} ${ty1.toFixed(1)}, ${mx.toFixed(1)} ${sy1.toFixed(1)}, ${x0.toFixed(1)} ${sy1.toFixed(1)}`,
        'Z',
      ].join(' ');

      return {
        ...l,
        value: val,
        path,
        sourceColor: src.color,
        targetColor: dst.color,
      };
    });

    return {
      positionedNodes: Object.values(posMap),
      positionedRibbons: ribbons,
      totalValue: totalCol0,
    };
  }, [nodes, links, metric]);

  const highlightedLinks = useMemo(() => {
    if (hoveredLinkId) return new Set([hoveredLinkId]);
    if (!hoveredNodeId) return null;
    const set = new Set<string>();
    links.forEach((l) => {
      if (l.source === hoveredNodeId || l.target === hoveredNodeId) {
        set.add(l.id);
      }
    });
    return set;
  }, [hoveredNodeId, hoveredLinkId, links]);

  const formatMetric = (val: number) =>
    metric === 'tokens' ? `${formatCompactNumber(val)} tok` : formatCost(val);

  const activeLink = hoveredLinkId
    ? positionedRibbons.find((r) => r.id === hoveredLinkId) ?? null
    : null;
  const activeNode = hoveredNodeId
    ? positionedNodes.find((n) => n.id === hoveredNodeId) ?? null
    : null;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="orbit" size={16} color="#1d93d2" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
                Token Flow
              </h3>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text)] tabular-nums">
                {formatMetric(totalValue)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Context inputs → models → run outcomes
            </p>
          </div>
        </div>

        {/* Tokens / Cost toggle */}
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMetric('tokens')}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer',
              metric === 'tokens'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            <Layers className="h-3 w-3" />
            Tokens
          </button>
          <button
            type="button"
            onClick={() => setMetric('cost')}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer',
              metric === 'cost'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            <Coins className="h-3 w-3" />
            Cost
          </button>
        </div>
      </div>

      {/* SVG Sankey Diagram */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Sankey flow diagram of token and cost attribution"
        >
          <defs>
            {positionedRibbons.map((r) => (
              <linearGradient
                key={`grad-${r.id}`}
                id={`tf-grad-${r.id}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor={r.sourceColor} />
                <stop offset="100%" stopColor={r.targetColor} />
              </linearGradient>
            ))}
          </defs>

          {/* Column titles */}
          <text x={colX[0] + 4} y={16} fill="var(--text-subtle)" fontSize="9.5" fontWeight="600" letterSpacing="0.06em">
            CONTEXT INPUTS
          </text>
          <text x={colX[1] + 4} y={16} fill="var(--text-subtle)" fontSize="9.5" fontWeight="600" letterSpacing="0.06em">
            MODELS
          </text>
          <text x={colX[2] + 4} y={16} fill="var(--text-subtle)" fontSize="9.5" fontWeight="600" letterSpacing="0.06em">
            OUTCOMES
          </text>

          {/* Ribbons */}
          {positionedRibbons.map((r) => {
            const isHighlighted =
              highlightedLinks === null ? false : highlightedLinks.has(r.id);
            const isDimmed = highlightedLinks !== null && !isHighlighted;
            return (
              <path
                key={r.id}
                d={r.path}
                fill={`url(#tf-grad-${r.id})`}
                fillOpacity={isHighlighted ? 0.52 : isDimmed ? 0.07 : 0.24}
                stroke={isHighlighted ? r.sourceColor : 'none'}
                strokeOpacity={0.5}
                strokeWidth={0.8}
                className="cursor-pointer transition-opacity duration-150"
                onMouseEnter={() => setHoveredLinkId(r.id)}
                onMouseLeave={() => setHoveredLinkId(null)}
              />
            );
          })}

          {/* Node Cards */}
          {positionedNodes.map((n) => {
            const isHovered = hoveredNodeId === n.id;
            const pct = Math.round((n.value / totalValue) * 100);
            const brandName = resolveFlowNodeBrand(n);
            const labelY = n.y + Math.min(20, n.h * 0.44);
            const textX = brandName ? n.x + 28 : n.x + 12;
            return (
              <g
                key={n.id}
                onMouseEnter={() => setHoveredNodeId(n.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                className="cursor-pointer"
              >
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx="10"
                  fill="var(--preview)"
                  stroke={isHovered ? n.color : 'var(--border)'}
                  strokeWidth={isHovered ? 1.8 : 1.1}
                />
                {/* Left color bar */}
                <rect
                  x={n.x + 1}
                  y={n.y + 6}
                  width="3.5"
                  height={Math.max(10, n.h - 12)}
                  rx="2"
                  fill={n.color}
                />
                {brandName && (
                  <g
                    transform={`translate(${n.x + 10}, ${labelY - 11})`}
                    className="text-[var(--text)]"
                  >
                    <BrandLogo name={brandName} size={14} />
                  </g>
                )}
                <text
                  x={textX}
                  y={labelY}
                  fill="var(--text)"
                  fontSize="11"
                  fontWeight="600"
                >
                  {n.label}
                </text>
                <text
                  x={textX}
                  y={n.y + Math.min(35, n.h * 0.44 + 14)}
                  fill="var(--text-muted)"
                  fontSize="9.8"
                  fontFamily="var(--font-mono)"
                >
                  {formatMetric(n.value)}
                </text>
                <text
                  x={n.x + n.w - 9}
                  y={labelY}
                  textAnchor="end"
                  fill={n.color}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {pct}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Footer Readout */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px]">
        {activeLink ? (
          (() => {
            const srcNode = nodes.find((n) => n.id === activeLink.source);
            const dstNode = nodes.find((n) => n.id === activeLink.target);
            const srcBrand = srcNode ? resolveFlowNodeBrand(srcNode) : null;
            const dstBrand = dstNode ? resolveFlowNodeBrand(dstNode) : null;
            return (
              <>
                <div className="flex items-center gap-1.5">
                  {srcBrand ? (
                    <BrandLogo name={srcBrand} size={14} className="text-[var(--text)]" />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: activeLink.sourceColor }}
                    />
                  )}
                  <span className="font-semibold text-[var(--text)]">{srcNode?.label}</span>
                  <span className="text-[var(--text-subtle)]">→</span>
                  {dstBrand && (
                    <BrandLogo name={dstBrand} size={14} className="text-[var(--text)]" />
                  )}
                  <span className="font-semibold text-[var(--text)]">{dstNode?.label}</span>
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums text-[var(--text)]">
                  <span>{formatCompactNumber(activeLink.tokens)} tok</span>
                  <span className="text-[var(--text-muted)]">{formatCost(activeLink.costUsd)}</span>
                  <span className="rounded-full bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 text-[10px]">
                    {Math.round((activeLink.value / totalValue) * 100)}% of total
                  </span>
                </div>
              </>
            );
          })()
        ) : activeNode ? (
          (() => {
            const nodeBrand = resolveFlowNodeBrand(activeNode);
            return (
              <>
                <div className="flex items-center gap-2">
                  {nodeBrand ? (
                    <BrandLogo name={nodeBrand} size={14} className="text-[var(--text)]" />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: activeNode.color }}
                    />
                  )}
                  <span className="font-semibold text-[var(--text)]">{activeNode.label}</span>
                  {activeNode.subtitle && (
                    <span className="text-[var(--text-muted)]">· {activeNode.subtitle}</span>
                  )}
                </div>
                <span className="font-mono tabular-nums font-semibold text-[var(--text)]">
                  {formatMetric(activeNode.value)} ({Math.round((activeNode.value / totalValue) * 100)}%)
                </span>
              </>
            );
          })()
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] text-[var(--text-subtle)]">Tool sources:</span>
              {TOOL_SOURCE_PILLS.map((tool) => (
                <button
                  key={tool}
                  type="button"
                  onMouseEnter={() => setHoveredNodeId('tools')}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text)] hover:border-[var(--text-subtle)] transition-colors cursor-pointer"
                >
                  <BrandLogo name={tool} size={14} className="text-[var(--text)]" />
                  <span>{tool}</span>
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] tabular-nums">
              {metric === 'tokens'
                ? '1.23M total tokens'
                : `${formatCost(3.27)} total spend`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default function TokenFlowDemo() {
  return <TokenFlow />;
}
