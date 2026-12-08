import React, { useMemo, useState } from 'react';
import {
  Database,
  Wrench,
  Sparkles,
  Play,
  Pause,
  Globe,
  FileText,
  MessageSquare,
  GitBranch,
  Terminal,
  Clock,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export type MemoryNodeKind = 'memory' | 'tool';

export interface RadialGraphNode {
  id: string;
  kind: MemoryNodeKind;
  title: string;
  source: string;
  angleDeg: number; // position around center
  active: boolean;
  confidence?: number; // 0..100 for memory
  latencyMs?: number; // ms for tool
  excerpt: string;
  updatedAt: string;
}

export interface MemoryGraphProps {
  agentName?: string;
  agentModel?: string;
  nodes: RadialGraphNode[];
  className?: string;
}

const DEMO_NODES: RadialGraphNode[] = [
  {
    id: 'm1',
    kind: 'memory',
    title: 'Billing Schema v4',
    source: 'Docs',
    angleDeg: -148,
    active: true,
    confidence: 97,
    excerpt: 'Invoices use composite key (tenant_id, idempotency_key) with 24h replay window.',
    updatedAt: '4m ago',
  },
  {
    id: 'm2',
    kind: 'memory',
    title: 'Tone Preference',
    source: 'Slack',
    angleDeg: -92,
    active: true,
    confidence: 92,
    excerpt: 'User prefers concise bullet summaries with exact SQL diffs before running migrations.',
    updatedAt: '1h ago',
  },
  {
    id: 'm3',
    kind: 'memory',
    title: 'PR #412 Context',
    source: 'GitHub',
    angleDeg: -34,
    active: false,
    confidence: 84,
    excerpt: 'Previous webhook worker refactor introduced exponential backoff with jitter.',
    updatedAt: '2d ago',
  },
  {
    id: 't1',
    kind: 'tool',
    title: 'Postgres MCP',
    source: 'Tool · Read',
    angleDeg: 24,
    active: true,
    latencyMs: 68,
    excerpt: 'Connected to staging-ro replica. Last query: EXPLAIN ANALYZE on webhook_events.',
    updatedAt: 'Live',
  },
  {
    id: 't2',
    kind: 'tool',
    title: 'Code Sandbox',
    source: 'Tool · Exec',
    angleDeg: 90,
    active: true,
    latencyMs: 210,
    excerpt: 'Ephemeral Node 22 container running vitest integration suite (48 specs).',
    updatedAt: 'Live',
  },
  {
    id: 't3',
    kind: 'tool',
    title: 'Web Search',
    source: 'Tool · Net',
    angleDeg: 148,
    active: false,
    latencyMs: 340,
    excerpt: 'Ready to query Stripe API changelog and Postgres 17 indexing notes.',
    updatedAt: 'Standby',
  },
];

export const MemoryGraph: React.FC<MemoryGraphProps> = ({
  agentName = 'Orchestrator',
  agentModel = 'Claude 3.7',
  nodes,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? 'm1');
  const [animating, setAnimating] = useState(true);
  const [pulsePhase, setPulsePhase] = useState(0);

  useAnimationFrame(
    (dtMs) => {
      setPulsePhase((p) => (p + dtMs * (2 / 45)) % 100);
    },
    animating
  );

  const width = 680;
  const height = 340;
  const cx = width / 2;
  const cy = height / 2;
  const rx = 228;
  const ry = 124;

  const positioned = useMemo(() => {
    return nodes.map((n, idx) => {
      const rad = (n.angleDeg * Math.PI) / 180;
      const x = cx + Math.cos(rad) * rx;
      const y = cy + Math.sin(rad) * ry;
      return { ...n, x, y, idx };
    });
  }, [nodes]);

  const selectedNode =
    positioned.find((n) => n.id === selectedId) ?? positioned[0];

  const activeCount = nodes.filter((n) => n.active).length;

  const renderSourceIcon = (node: RadialGraphNode) => {
    if (node.kind === 'tool') {
      if (node.title.includes('Postgres')) return <Database className="h-3 w-3" />;
      if (node.title.includes('Sandbox')) return <Terminal className="h-3 w-3" />;
      return <Globe className="h-3 w-3" />;
    }
    if (node.source === 'Slack') return <MessageSquare className="h-3 w-3" />;
    if (node.source === 'GitHub') return <GitBranch className="h-3 w-3" />;
    return <FileText className="h-3 w-3" />;
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={15} active={animating} />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              Radial Memory &amp; Tool Graph
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {activeCount} active links · Click any memory or tool node to inspect
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAnimating((a) => !a)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          {animating ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {animating ? 'Pause Pulses' : 'Resume Pulses'}
        </button>
      </div>

      {/* Radial SVG Canvas */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full select-none"
          role="img"
          aria-label="Agent radial memory and tool graph"
        >
          <defs>
            <radialGradient id="mg-center-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1d93d2" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1d93d2" stopOpacity="0" />
            </radialGradient>
            <filter id="mg-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle orbital reference ellipses */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="var(--border)"
            strokeDasharray="3 4"
            strokeOpacity={0.75}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx * 0.56}
            ry={ry * 0.56}
            fill="none"
            stroke="var(--border)"
            strokeOpacity={0.45}
          />

          {/* Ambient center glow */}
          <circle cx={cx} cy={cy} r={82} fill="url(#mg-center-glow)" />

          {/* Connecting edges + animated light pulses */}
          {positioned.map((node) => {
            const isSelected = selectedId === node.id;
            const color = node.kind === 'memory' ? '#1d93d2' : '#8b5cf6';
            const tRaw = ((pulsePhase + node.idx * 17) % 100) / 100;
            // Memories pulse inward to agent; tools pulse outward from agent
            const t = node.kind === 'memory' ? 1 - tRaw : tRaw;
            const px = cx + (node.x - cx) * t;
            const py = cy + (node.y - cy) * t;

            return (
              <g key={`edge-${node.id}`}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={node.x}
                  y2={node.y}
                  stroke={isSelected || node.active ? color : 'var(--border)'}
                  strokeWidth={isSelected ? 2 : node.active ? 1.4 : 1}
                  strokeOpacity={isSelected ? 0.9 : node.active ? 0.45 : 0.7}
                  strokeDasharray={node.active ? undefined : '3 3'}
                />

                {node.active && (
                  <>
                    <circle
                      cx={px}
                      cy={py}
                      r={5.5}
                      fill={color}
                      fillOpacity={0.22}
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={2.8}
                      fill={color}
                      filter="url(#mg-glow)"
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* Surrounding Memory & Tool Cards */}
          {positioned.map((node) => {
            const isSelected = selectedId === node.id;
            const cardW = 136;
            const cardH = 48;
            const x = node.x - cardW / 2;
            const y = node.y - cardH / 2;
            const accent = node.kind === 'memory' ? '#1d93d2' : '#8b5cf6';

            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${node.title} (${node.source})`}
              >
                {/* Glow ring on active/selected memories */}
                {(node.active || isSelected) && (
                  <rect
                    x={x - 2.5}
                    y={y - 2.5}
                    width={cardW + 5}
                    height={cardH + 5}
                    rx={13}
                    fill="none"
                    stroke={accent}
                    strokeWidth={isSelected ? 1.8 : 1}
                    strokeOpacity={isSelected ? 0.65 : 0.25}
                  />
                )}

                <rect
                  x={x}
                  y={y}
                  width={cardW}
                  height={cardH}
                  rx={11}
                  fill="var(--panel)"
                  stroke={isSelected ? accent : 'var(--border)'}
                  strokeWidth={isSelected ? 1.5 : 1}
                />

                {/* Top row: source badge + active indicator */}
                <rect
                  x={x + 8}
                  y={y + 7}
                  width={node.kind === 'memory' ? 46 : 62}
                  height={14}
                  rx={7}
                  fill={accent}
                  fillOpacity={0.12}
                />
                <text
                  x={x + 14}
                  y={y + 17}
                  fill={accent}
                  className="text-[8.5px] font-semibold"
                >
                  {node.source}
                </text>

                <circle
                  cx={x + cardW - 12}
                  cy={y + 14}
                  r={3}
                  fill={node.active ? '#10b981' : 'var(--text-subtle)'}
                  fillOpacity={node.active ? 0.95 : 0.35}
                />

                {/* Card title */}
                <text
                  x={x + 9}
                  y={y + 36}
                  className="fill-[var(--text)] text-[10.5px] font-semibold"
                >
                  {node.title}
                </text>
              </g>
            );
          })}

          {/* Center Agent Hub */}
          <g>
            <circle
              cx={cx}
              cy={cy}
              r={44}
              fill="var(--panel)"
              stroke="#1d93d2"
              strokeWidth={1.8}
            />
            <circle
              cx={cx}
              cy={cy}
              r={37}
              fill="var(--accent-soft)"
            />
            {/* Pixel mark embedded cleanly inside SVG center */}
            <g transform={`translate(${cx - 10}, ${cy - 18}) scale(4)`}>
              <rect x="1.08" y="0.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="2.08" y="0.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="3.08" y="0.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="0.08" y="1.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="2.08" y="1.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="4.08" y="1.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="0.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="1.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="2.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="3.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="4.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="1.08" y="3.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="3.08" y="3.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
            </g>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              className="fill-[var(--text)] text-[10px] font-semibold"
            >
              {agentName}
            </text>
            <text
              x={cx}
              y={cy + 25}
              textAnchor="middle"
              className="fill-[var(--text-muted)] font-mono text-[8.5px]"
            >
              {agentModel}
            </text>
          </g>
        </svg>
      </div>

      {/* Inspector Drawer for Selected Node */}
      {selectedNode && (
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <div
              className={cn(
                'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                selectedNode.kind === 'memory'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
              )}
            >
              {renderSourceIcon(selectedNode)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-[var(--text)]">
                  {selectedNode.title}
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-medium',
                    selectedNode.kind === 'memory'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
                  )}
                >
                  {selectedNode.source}
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] text-[var(--text-subtle)]">
                  <Clock className="h-3 w-3" />
                  {selectedNode.updatedAt}
                </span>
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
                {selectedNode.excerpt}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-right font-mono tabular-nums">
            {selectedNode.kind === 'memory' && selectedNode.confidence !== undefined ? (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1">
                <div className="text-[9px] uppercase text-[var(--text-subtle)]">Recall</div>
                <div className="text-[12px] font-semibold text-[#1d93d2]">
                  {selectedNode.confidence}%
                </div>
              </div>
            ) : selectedNode.latencyMs !== undefined ? (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1">
                <div className="text-[9px] uppercase text-[var(--text-subtle)]">Latency</div>
                <div className="text-[12px] font-semibold text-violet-600 dark:text-violet-400">
                  {selectedNode.latencyMs}ms
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-2 flex items-center justify-between px-1 text-[10.5px] text-[var(--text-muted)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#1d93d2]" /> Recalled Memory (inbound)
          </span>
          <span className="inline-flex items-center gap-1">
            <Wrench className="h-3 w-3 text-violet-500" /> Reachable Tool (outbound)
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Active in context
        </span>
      </div>
    </div>
  );
};

export default function MemoryGraphDemo() {
  return <MemoryGraph nodes={DEMO_NODES} />;
}
