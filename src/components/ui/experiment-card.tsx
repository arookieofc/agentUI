import React, { useState } from 'react';
import { Check, ChevronDown, Pin, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ExperimentMetricKey = 'conversion' | 'latency' | 'retention';

export interface ExperimentVariant {
  id: string;
  name: string;
  tag: string;
  color: string;
  metrics: Record<
    ExperimentMetricKey,
    {
      display: string;
      delta?: string;
      positive?: boolean;
      series: number[];
    }
  >;
}

export interface ExperimentCardProps {
  title: string;
  hypothesis: string;
  sampleSize: string;
  confidence: string;
  variants: ExperimentVariant[];
  defaultPinned?: boolean;
  className?: string;
}

const METRIC_META: Record<ExperimentMetricKey, { label: string; unitHint: string }> = {
  conversion: { label: 'Conversion', unitHint: 'task resolved on 1st pass' },
  latency: { label: 'Latency', unitHint: 'p50 end-to-end' },
  retention: { label: 'Retention', unitHint: '7-day active return' },
};

export const ExperimentCard: React.FC<ExperimentCardProps> = ({
  title,
  hypothesis,
  sampleSize,
  confidence,
  variants,
  defaultPinned = false,
  className,
}) => {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(defaultPinned);
  const [metric, setMetric] = useState<ExperimentMetricKey>('conversion');
  const [hoveredVariantId, setHoveredVariantId] = useState<string | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const isExpanded = hovered || pinned;

  const leader = variants[1] ?? variants[0];
  const leaderMetric = leader.metrics[metric];
  const winner = variants.find((v) => v.id === winnerId) ?? null;

  // Mini SVG chart coordinates
  const W = 230;
  const H = 86;
  const padX = 10;
  const padY = 12;

  const allValues = variants.flatMap((v) => v.metrics[metric].series);
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const span = maxVal - minVal || 1;

  const buildPath = (series: number[]) => {
    const pts = series.map((val, i) => {
      const x = padX + (i / Math.max(series.length - 1, 1)) * (W - padX * 2);
      const y = H - padY - ((val - minVal) / span) * (H - padY * 2);
      return { x, y };
    });
    const d = pts
      .map((p, i) => {
        if (i === 0) return `M${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        const prev = pts[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `C${cx.toFixed(1)},${prev.y.toFixed(1)} ${cx.toFixed(1)},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
    return { d, last: pts[pts.length - 1] };
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setHoveredVariantId(null);
      }}
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] transition-shadow duration-200',
        isExpanded && 'shadow-[var(--lift-shadow)]',
        className
      )}
    >
      {/* Compact Two-Line Header */}
      <div className="px-4 py-3.5 sm:px-5">
        {/* Line 1 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-semibold text-[var(--text)]">{title}</span>
            {winner ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                <Trophy className="h-2.5 w-2.5" />
                {winner.tag} shipped
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1d93d2]/25 bg-[#1d93d2]/10 px-2 py-0.5 text-[10px] font-medium text-[#0f6fa3] dark:text-[#5cc2f5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1d93d2]" />
                Running
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              aria-pressed={pinned}
              title={pinned ? 'Unpin card' : 'Pin open'}
              className={cn(
                'inline-flex h-6 w-6 items-center justify-center rounded-md border text-[var(--text-muted)] transition-colors',
                pinned
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-transparent hover:border-[var(--border)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              <Pin className="h-3 w-3" />
            </button>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 text-[var(--text-subtle)] transition-transform duration-200',
                isExpanded && 'rotate-180 text-[var(--text-muted)]'
              )}
            />
          </div>
        </div>

        {/* Line 2 */}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">{hypothesis}</span>
          <div className="flex shrink-0 items-center gap-2 tabular-nums">
            <span className="text-[11px] text-[var(--text-subtle)]">{sampleSize}</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                leaderMetric.positive !== false
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
              )}
            >
              {leaderMetric.delta ?? leaderMetric.display}
            </span>
          </div>
        </div>
      </div>

      {/* Quietly Unfolding Body */}
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-250 ease-out',
          isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-[var(--border)] bg-[var(--preview)] px-4 py-3.5 sm:px-5">
            {/* Metric switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
                {(['conversion', 'latency', 'retention'] as ExperimentMetricKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMetric(key)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                      metric === key
                        ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    )}
                  >
                    {METRIC_META[key].label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                {confidence} confidence · {METRIC_META[metric].unitHint}
              </span>
            </div>

            {/* Variants + Mini SVG Chart */}
            <div className="mt-3.5 grid items-center gap-4 sm:grid-cols-[1fr_230px]">
              <div className="space-y-1.5">
                {variants.map((v) => {
                  const m = v.metrics[metric];
                  const isHov = hoveredVariantId === v.id;
                  const isWin = winnerId === v.id;
                  return (
                    <div
                      key={v.id}
                      onMouseEnter={() => setHoveredVariantId(v.id)}
                      onMouseLeave={() => setHoveredVariantId(null)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors',
                        isWin
                          ? 'border-emerald-500/35 bg-emerald-500/8'
                          : isHov
                            ? 'border-[var(--border)] bg-[var(--card)]'
                            : 'border-[var(--panel-stroke)] bg-[var(--card)]/70'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: v.color }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-[var(--text)]">
                              {v.name}
                            </span>
                            <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[var(--text-muted)]">
                              {v.tag}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 tabular-nums">
                        <span className="font-mono text-xs font-semibold text-[var(--text)]">
                          {m.display}
                        </span>
                        {m.delta && (
                          <span
                            className={cn(
                              'text-[11px] font-semibold',
                              m.positive !== false
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            )}
                          >
                            {m.delta}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Linked Mini SVG Chart */}
              <div className="rounded-xl border border-[var(--panel-stroke)] bg-[var(--card)] p-2.5">
                <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" aria-hidden="true">
                  {[0.25, 0.5, 0.75].map((t) => (
                    <line
                      key={t}
                      x1={padX}
                      y1={padY + (H - padY * 2) * t}
                      x2={W - padX}
                      y2={padY + (H - padY * 2) * t}
                      stroke="var(--border)"
                      strokeDasharray="2 3"
                      strokeWidth={1}
                    />
                  ))}
                  {variants.map((v) => {
                    const { d, last } = buildPath(v.metrics[metric].series);
                    const dimmed = Boolean(hoveredVariantId && hoveredVariantId !== v.id);
                    const isControl = v.id === variants[0]?.id;
                    return (
                      <g
                        key={v.id}
                        opacity={dimmed ? 0.25 : 1}
                        style={{ transition: 'opacity 160ms ease' }}
                        onMouseEnter={() => setHoveredVariantId(v.id)}
                        onMouseLeave={() => setHoveredVariantId(null)}
                      >
                        <path
                          d={d}
                          fill="none"
                          stroke={v.color}
                          strokeWidth={hoveredVariantId === v.id ? 2.4 : 1.9}
                          strokeDasharray={isControl ? '4 3' : undefined}
                          strokeLinecap="round"
                        />
                        {last && (
                          <circle
                            cx={last.x}
                            cy={last.y}
                            r={3.2}
                            fill={v.color}
                            stroke="var(--card)"
                            strokeWidth={1.5}
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
                <div className="mt-1 flex items-center justify-between px-1 font-mono text-[9px] text-[var(--text-subtle)]">
                  <span>Day 1</span>
                  <span>Day 7</span>
                  <span>Today</span>
                </div>
              </div>
            </div>

            {/* Pick Winner Action Row */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
              {winner ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    Rolled out <strong className="font-semibold">{winner.name}</strong> to 100% traffic
                  </span>
                  <button
                    type="button"
                    onClick={() => setWinnerId(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reopen test
                  </button>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                    Recommended: <strong className="font-medium text-[var(--text)]">{leader.name}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWinnerId(variants[0].id)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                    >
                      Keep {variants[0].tag}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWinnerId(leader.id)}
                      className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                    >
                      <Trophy className="h-3 w-3" />
                      Pick winner
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DEMO_VARIANTS: ExperimentVariant[] = [
  {
    id: 'control',
    name: 'Prompt v3 (Baseline)',
    tag: 'Control',
    color: '#8f8f8f',
    metrics: {
      conversion: { display: '64.2%', series: [62.1, 63.0, 63.4, 63.8, 64.0, 64.1, 64.2] },
      latency: { display: '1.46s', series: [1.51, 1.49, 1.48, 1.47, 1.46, 1.47, 1.46] },
      retention: { display: '51.8%', series: [50.4, 50.9, 51.2, 51.4, 51.5, 51.7, 51.8] },
    },
  },
  {
    id: 'treatment',
    name: 'Structured Tool Plan v4',
    tag: 'Variant B',
    color: '#1d93d2',
    metrics: {
      conversion: {
        display: '72.6%',
        delta: '+8.4%',
        positive: true,
        series: [64.5, 66.8, 68.4, 70.1, 71.2, 72.0, 72.6],
      },
      latency: {
        display: '1.19s',
        delta: '-18.5%',
        positive: true,
        series: [1.44, 1.38, 1.32, 1.27, 1.23, 1.21, 1.19],
      },
      retention: {
        display: '58.9%',
        delta: '+7.1%',
        positive: true,
        series: [51.6, 53.0, 54.8, 56.2, 57.5, 58.3, 58.9],
      },
    },
  },
];

export default function ExperimentCardDemo() {
  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-subtle)]">
        <span>Hover the card to unfold quietly, or click the pin icon to keep it open</span>
      </div>
      <ExperimentCard
        title="Tool-Call Planner v4"
        hypothesis="Pre-validating arguments reduces retry loops on multi-step edits"
        sampleSize="n = 18,420"
        confidence="98.4%"
        variants={DEMO_VARIANTS}
        defaultPinned={false}
      />
    </div>
  );
}
