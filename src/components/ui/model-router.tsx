import React, { useState } from 'react';
import { Zap, Shield, DollarSign, Sparkles } from 'lucide-react';
import { cn, formatCost } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';
import { useAnimationFrame } from '../../lib/use-raf';

export type RouterPolicy = 'cost' | 'balanced' | 'quality';

export interface ModelRouteLane {
  id: string;
  name: string;
  tier: string;
  variant: AgentMarkVariant;
  color: string;
  avgLatencyMs: number;
  costPer1M: number; // USD
  shares: Record<RouterPolicy, number>; // percentage 0..100
}

export interface ModelRouterProps {
  policy?: RouterPolicy;
  onPolicyChange?: (policy: RouterPolicy) => void;
  rpm?: number;
  lanes?: ModelRouteLane[];
  className?: string;
}

const DEFAULT_LANES: ModelRouteLane[] = [
  {
    id: 'sonnet',
    name: 'Claude 3.7 Sonnet',
    tier: 'Frontier Reasoning',
    variant: 'spark',
    color: '#1d93d2',
    avgLatencyMs: 920,
    costPer1M: 9.0,
    shares: { cost: 12, balanced: 42, quality: 68 },
  },
  {
    id: 'o3mini',
    name: 'o3-mini',
    tier: 'Structured Code',
    variant: 'code',
    color: '#8b5cf6',
    avgLatencyMs: 740,
    costPer1M: 3.3,
    shares: { cost: 18, balanced: 24, quality: 22 },
  },
  {
    id: 'gpt4omini',
    name: 'GPT-4o mini',
    tier: 'Fast Generalist',
    variant: 'orbit',
    color: '#10b981',
    avgLatencyMs: 360,
    costPer1M: 0.45,
    shares: { cost: 44, balanced: 24, quality: 8 },
  },
  {
    id: 'llama',
    name: 'Llama 3.3 70B',
    tier: 'Low-Cost Batch',
    variant: 'grid',
    color: '#f59e0b',
    avgLatencyMs: 280,
    costPer1M: 0.22,
    shares: { cost: 26, balanced: 10, quality: 2 },
  },
];

const POLICY_META: Record<
  RouterPolicy,
  { label: string; icon: React.ReactNode; qualityScore: number }
> = {
  cost: {
    label: 'Cost',
    icon: <DollarSign className="h-3 w-3" />,
    qualityScore: 86.4,
  },
  balanced: {
    label: 'Balanced',
    icon: <Shield className="h-3 w-3" />,
    qualityScore: 93.2,
  },
  quality: {
    label: 'Quality',
    icon: <Sparkles className="h-3 w-3" />,
    qualityScore: 97.6,
  },
};

export const ModelRouter: React.FC<ModelRouterProps> = ({
  policy: controlledPolicy,
  onPolicyChange,
  rpm = 1480,
  lanes = DEFAULT_LANES,
  className,
}) => {
  const [internalPolicy, setInternalPolicy] = useState<RouterPolicy>('balanced');
  const [hoveredLaneId, setHoveredLaneId] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const policy = controlledPolicy ?? internalPolicy;
  const setPolicy = (next: RouterPolicy) => {
    setInternalPolicy(next);
    onPolicyChange?.(next);
  };

  useAnimationFrame((dtMs) => {
    setTick((t) => (t + dtMs / 40) % 120);
  }, true);

  // Aggregate weighted latency & monthly spend (assuming 1.6k avg tokens/req)
  const weightedLatency = Math.round(
    lanes.reduce((acc, l) => acc + (l.shares[policy] / 100) * l.avgLatencyMs, 0)
  );
  const monthlyTokensM = (rpm * 60 * 24 * 30 * 1400) / 1_000_000_000; // scaled realistic workspace volume (~90M tokens/mo -> *10)
  const estMonthlySpend = lanes.reduce(
    (acc, l) => acc + (l.shares[policy] / 100) * l.costPer1M * (monthlyTokensM * 5.2),
    0
  );

  // SVG Layout
  const svgW = 680;
  const svgH = 264;
  const srcX = 114;
  const srcY = svgH / 2;
  const dstX = 434;
  const laneSpacing = 58;
  const firstY = 44;

  // Evaluate point on cubic Bezier for animated light streak particles
  const evalBezier = (
    t: number,
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number]
  ): [number, number] => {
    const u = 1 - t;
    const x =
      u * u * u * p0[0] +
      3 * u * u * t * p1[0] +
      3 * u * t * t * p2[0] +
      t * t * t * p3[0];
    const y =
      u * u * u * p0[1] +
      3 * u * u * t * p1[1] +
      3 * u * t * t * p2[1] +
      t * t * t * p3[1];
    return [x, y];
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header + Policy Switch */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <Zap className="h-3.5 w-3.5 text-[#1d93d2]" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              AI Gateway Model Router
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {rpm.toLocaleString()} req/min · Dynamic stroke width by traffic share
            </p>
          </div>
        </div>

        {/* Policy Segmented Control */}
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-0.5">
          {(['cost', 'balanced', 'quality'] as const).map((p) => {
            const active = policy === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPolicy(p)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
                  active
                    ? 'bg-[var(--text)] text-[var(--card)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {POLICY_META[p].icon}
                {POLICY_META[p].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Router Flow SVG */}
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="block h-auto w-full min-w-[520px] select-none"
          role="img"
          aria-label="Model traffic routing diagram"
        >
          <defs>
            <filter id="mr-streak-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Curved traffic lanes */}
          {lanes.map((lane, idx) => {
            const share = lane.shares[policy];
            const dstY = firstY + idx * laneSpacing;
            const p0: [number, number] = [srcX + 6, srcY];
            const p1: [number, number] = [srcX + 120, srcY];
            const p2: [number, number] = [dstX - 110, dstY];
            const p3: [number, number] = [dstX - 4, dstY];
            const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;

            const strokeWidth = Math.max(2, (share / 100) * 20);
            const isHovered = hoveredLaneId === lane.id;
            const dimmed = hoveredLaneId !== null && !isHovered;

            // Multiple light streaks for high-share lanes
            const streakCount = share >= 40 ? 3 : share >= 15 ? 2 : 1;

            return (
              <g
                key={lane.id}
                onMouseEnter={() => setHoveredLaneId(lane.id)}
                onMouseLeave={() => setHoveredLaneId(null)}
                className="cursor-pointer"
              >
                {/* Base flow ribbon */}
                <path
                  d={d}
                  fill="none"
                  stroke={lane.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeOpacity={dimmed ? 0.1 : isHovered ? 0.36 : 0.22}
                  style={{ transition: 'stroke-width 360ms cubic-bezier(0.22, 1, 0.36, 1), stroke-opacity 180ms' }}
                />

                {/* Crisp center guide */}
                <path
                  d={d}
                  fill="none"
                  stroke={lane.color}
                  strokeWidth={isHovered ? 1.8 : 1.1}
                  strokeOpacity={dimmed ? 0.15 : 0.65}
                />

                {/* Animated light streaks traveling along the curve */}
                {!dimmed &&
                  Array.from({ length: streakCount }).map((_, sIdx) => {
                    const phase = ((tick + idx * 19 + sIdx * Math.floor(120 / streakCount)) % 120) / 120;
                    const [sx, sy] = evalBezier(phase, p0, p1, p2, p3);
                    const [tx, ty] = evalBezier(Math.max(0, phase - 0.055), p0, p1, p2, p3);
                    return (
                      <g key={sIdx}>
                        <line
                          x1={tx}
                          y1={ty}
                          x2={sx}
                          y2={sy}
                          stroke={lane.color}
                          strokeWidth={Math.min(4.5, Math.max(2, strokeWidth * 0.35))}
                          strokeLinecap="round"
                          filter="url(#mr-streak-glow)"
                        />
                        <circle
                          cx={sx}
                          cy={sy}
                          r={Math.min(3.5, Math.max(2, strokeWidth * 0.24))}
                          fill="#ffffff"
                        />
                      </g>
                    );
                  })}

                {/* Destination Model Card */}
                <g transform={`translate(${dstX}, ${dstY - 22})`}>
                  <rect
                    x={0}
                    y={0}
                    width={234}
                    height={44}
                    rx={10}
                    fill="var(--panel)"
                    stroke={isHovered ? lane.color : 'var(--border)'}
                    strokeWidth={isHovered ? 1.5 : 1}
                    opacity={dimmed ? 0.55 : 1}
                  />
                  {/* Brand logo badge */}
                  <rect
                    x={8}
                    y={9}
                    width={26}
                    height={26}
                    rx={7}
                    fill="var(--card)"
                    stroke="var(--border)"
                    strokeWidth={0.9}
                    opacity={dimmed ? 0.55 : 1}
                  />
                  <g transform="translate(12, 13)" className="text-[var(--text)]" opacity={dimmed ? 0.55 : 1}>
                    <BrandLogo name={lane.name} size={18} />
                  </g>
                  <text
                    x={42}
                    y={19}
                    className="fill-[var(--text)] text-[11px] font-semibold"
                  >
                    {lane.name}
                  </text>
                  <text
                    x={42}
                    y={32}
                    className="fill-[var(--text-muted)] text-[9.5px] font-mono tabular-nums"
                  >
                    {lane.avgLatencyMs}ms · ${lane.costPer1M.toFixed(2)}/1M
                  </text>

                  {/* Traffic Share Pill */}
                  <rect
                    x={180}
                    y={10}
                    width={46}
                    height={24}
                    rx={7}
                    fill={lane.color}
                    fillOpacity={0.13}
                  />
                  <text
                    x={203}
                    y={26}
                    textAnchor="middle"
                    fill={lane.color}
                    className="font-mono text-[11.5px] font-semibold tabular-nums"
                  >
                    {share}%
                  </text>
                </g>
              </g>
            );
          })}

          {/* Incoming Requests Gateway Hub (Left) */}
          <g transform={`translate(18, ${srcY - 40})`}>
            <rect
              x={0}
              y={0}
              width={98}
              height={80}
              rx={13}
              fill="var(--panel)"
              stroke="var(--border)"
              strokeWidth={1.2}
            />
            <circle cx={16} cy={17} r={3.5} fill="#10b981" />
            <text
              x={25}
              y={20}
              className="fill-[var(--text-muted)] font-mono text-[9px] uppercase"
            >
              Ingress
            </text>
            <text
              x={12}
              y={44}
              className="fill-[var(--text)] font-mono text-[16px] font-semibold tabular-nums"
            >
              {rpm.toLocaleString()}
            </text>
            <text
              x={12}
              y={59}
              className="fill-[var(--text-subtle)] text-[9.5px]"
            >
              requests / min
            </text>
          </g>
        </svg>
      </div>

      {/* Policy Impact Metrics Strip */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            Est. Monthly Spend
          </div>
          <div className="mt-0.5 font-mono text-[15px] font-semibold text-[var(--text)] tabular-nums">
            {formatCost(estMonthlySpend)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            Weighted p50 Latency
          </div>
          <div className="mt-0.5 font-mono text-[15px] font-semibold text-[#1d93d2] tabular-nums">
            {weightedLatency}ms
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
            Eval Quality Index
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[15px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            <AgentPixelMark variant="spark" color="#10b981" size={12} />
            {POLICY_META[policy].qualityScore.toFixed(1)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ModelRouterDemo() {
  return <ModelRouter />;
}
