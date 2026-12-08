import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn, formatCost, formatCompactNumber } from '../../lib/utils';

export type BreakdownMeasure = 'cost' | 'tokens' | 'requests';
export type BreakdownSlice = 'day' | 'week';
export type BreakdownSegmentBy = 'model' | 'workspace';

export interface BreakdownSeriesMeta {
  id: string;
  label: string;
  color: string;
  deltaPct: number;
}

export interface BreakdownBucket {
  label: string;
  values: Record<string, number>;
}

export interface BreakdownChartProps {
  title?: string;
  measure?: BreakdownMeasure;
  slice?: BreakdownSlice;
  segmentBy?: BreakdownSegmentBy;
  onMeasureChange?: (m: BreakdownMeasure) => void;
  onSliceChange?: (s: BreakdownSlice) => void;
  onSegmentByChange?: (g: BreakdownSegmentBy) => void;
  series: BreakdownSeriesMeta[];
  buckets: BreakdownBucket[];
  className?: string;
}

function formatMeasure(measure: BreakdownMeasure, value: number): string {
  if (measure === 'cost') return formatCost(value);
  return formatCompactNumber(Math.round(value));
}

export const BreakdownChart: React.FC<BreakdownChartProps> = ({
  title = 'Usage Breakdown',
  measure = 'cost',
  slice = 'day',
  segmentBy = 'model',
  onMeasureChange,
  onSliceChange,
  onSegmentByChange,
  series,
  buckets,
  className,
}) => {
  const [hoveredSeries, setHoveredSeries] = useState<string | null>(null);
  const [isolatedSeries, setIsolatedSeries] = useState<string | null>(null);
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);

  const activeHighlight = hoveredSeries ?? isolatedSeries;

  const totals = useMemo(() => {
    const perSeries: Record<string, number> = {};
    for (const s of series) perSeries[s.id] = 0;

    let grandTotal = 0;
    let maxBucket = 0;

    for (const b of buckets) {
      let bucketSum = 0;
      for (const s of series) {
        const v = b.values[s.id] ?? 0;
        if (!isolatedSeries || isolatedSeries === s.id) {
          bucketSum += v;
        }
        perSeries[s.id] += v;
        grandTotal += v;
      }
      if (bucketSum > maxBucket) maxBucket = bucketSum;
    }

    return { perSeries, grandTotal, maxBucket: Math.max(maxBucket, 1) };
  }, [series, buckets, isolatedSeries]);

  const W = 620;
  const H = 200;
  const padL = 48;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const slotW = chartW / Math.max(buckets.length, 1);
  const barW = Math.min(34, slotW * 0.56);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const hoveredBucket = hoveredBucketIdx !== null ? buckets[hoveredBucketIdx] : null;
  const hoveredBucketTotal = hoveredBucket
    ? series.reduce((acc, s) => acc + (hoveredBucket.values[s.id] ?? 0), 0)
    : 0;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="text-sm font-semibold text-[var(--text)]">{title}</div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="text-xl font-semibold tracking-tight text-[var(--text)] tabular-nums">
              {formatMeasure(measure, totals.grandTotal)}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              total across {buckets.length} {slice === 'day' ? 'days' : 'weeks'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Measure picker */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
            {(['cost', 'tokens', 'requests'] as BreakdownMeasure[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onMeasureChange?.(m)}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors',
                  measure === m
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Slice picker */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
            {(['day', 'week'] as BreakdownSlice[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSliceChange?.(s)}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors',
                  slice === s
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Segment picker */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
            {(['model', 'workspace'] as BreakdownSegmentBy[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setIsolatedSeries(null);
                  setHoveredSeries(null);
                  onSegmentByChange?.(g);
                }}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors',
                  segmentBy === g
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stacked SVG Chart */}
      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full select-none overflow-visible"
          role="img"
          aria-label="Stacked breakdown bar chart"
          onMouseLeave={() => {
            setHoveredBucketIdx(null);
            setHoveredSeries(null);
          }}
        >
          {/* Horizontal gridlines */}
          {ticks.map((t) => {
            const y = padT + chartH * (1 - t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray={t === 0 ? undefined : '2 3'}
                  strokeWidth={1}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--text-subtle)"
                  fontSize="10"
                  className="tabular-nums"
                >
                  {formatMeasure(measure, totals.maxBucket * t)}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {buckets.map((bucket, idx) => {
            const xCenter = padL + slotW * idx + slotW / 2;
            const xBar = xCenter - barW / 2;
            const isBucketHovered = hoveredBucketIdx === idx;
            let yCursor = padT + chartH;

            const visibleSeries = series.filter(
              (s) => !isolatedSeries || isolatedSeries === s.id
            );

            return (
              <g
                key={bucket.label}
                onMouseEnter={() => setHoveredBucketIdx(idx)}
                className="cursor-pointer"
              >
                {/* Invisible hit column + subtle hover band */}
                <rect
                  x={padL + slotW * idx + 2}
                  y={padT}
                  width={Math.max(slotW - 4, 8)}
                  height={chartH}
                  rx={6}
                  fill={isBucketHovered ? 'var(--muted-bg)' : 'transparent'}
                />

                {visibleSeries.map((s, sIdx) => {
                  const val = bucket.values[s.id] ?? 0;
                  const segH = Math.max(0, (val / totals.maxBucket) * chartH);
                  yCursor -= segH;
                  const isTop = sIdx === visibleSeries.length - 1;
                  const dimmed = Boolean(activeHighlight && activeHighlight !== s.id);

                  return (
                    <rect
                      key={s.id}
                      x={xBar}
                      y={yCursor}
                      width={barW}
                      height={Math.max(segH - 1, 0)}
                      rx={isTop ? 3.5 : 1}
                      fill={s.color}
                      opacity={dimmed ? 0.24 : isBucketHovered ? 1 : 0.9}
                      style={{ transition: 'opacity 150ms ease, y 220ms ease, height 220ms ease' }}
                      onMouseEnter={() => {
                        setHoveredBucketIdx(idx);
                        setHoveredSeries(s.id);
                      }}
                    />
                  );
                })}

                <text
                  x={xCenter}
                  y={H - 8}
                  textAnchor="middle"
                  fill={isBucketHovered ? 'var(--text)' : 'var(--text-muted)'}
                  fontSize="10.5"
                  fontWeight={isBucketHovered ? 600 : 400}
                >
                  {bucket.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Crisp Hover Tooltip */}
        {hoveredBucket && hoveredBucketIdx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-20 w-48 rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs shadow-[var(--shadow-pop)]"
            style={{
              left:
                hoveredBucketIdx > buckets.length / 2
                  ? '12px'
                  : undefined,
              right:
                hoveredBucketIdx <= buckets.length / 2
                  ? '12px'
                  : undefined,
            }}
          >
            <div className="mb-1.5 flex items-center justify-between border-b border-[var(--border)] pb-1">
              <span className="font-semibold text-[var(--text)]">{hoveredBucket.label}</span>
              <span className="font-mono text-[11px] font-medium text-[var(--text)] tabular-nums">
                {formatMeasure(measure, hoveredBucketTotal)}
              </span>
            </div>
            <div className="space-y-1">
              {[...series].reverse().map((s) => {
                const v = hoveredBucket.values[s.id] ?? 0;
                const isEmph = hoveredSeries === s.id;
                return (
                  <div
                    key={s.id}
                    className={cn(
                      'flex items-center justify-between text-[11px]',
                      isEmph ? 'font-semibold text-[var(--text)]' : 'text-[var(--text-muted)]'
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[3px]"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate">{s.label}</span>
                    </span>
                    <span className="font-mono tabular-nums">{formatMeasure(measure, v)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Synchronized Summary Table */}
      <div className="mt-3 overflow-hidden rounded-xl border border-[var(--panel-stroke)] bg-[var(--preview)]">
        <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-[var(--border)] px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
          <span>{segmentBy === 'model' ? 'Model' : 'Workspace'}</span>
          <span className="text-right">Total</span>
          <span className="w-24 text-right">Share</span>
          <span className="w-14 text-right">Delta</span>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {series.map((s) => {
            const total = totals.perSeries[s.id] ?? 0;
            const share = totals.grandTotal > 0 ? (total / totals.grandTotal) * 100 : 0;
            const isHighlighted = activeHighlight === s.id;
            const isDimmed = Boolean(activeHighlight && activeHighlight !== s.id);

            return (
              <button
                key={s.id}
                type="button"
                onMouseEnter={() => setHoveredSeries(s.id)}
                onMouseLeave={() => setHoveredSeries(null)}
                onClick={() =>
                  setIsolatedSeries((cur) => (cur === s.id ? null : s.id))
                }
                className={cn(
                  'grid w-full grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-3 py-2 text-left text-xs transition-colors',
                  isHighlighted ? 'bg-[var(--card)]' : 'hover:bg-[var(--hover-bg)]',
                  isDimmed && 'opacity-50'
                )}
              >
                <span className="flex items-center gap-2 truncate font-medium text-[var(--text)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate">{s.label}</span>
                  {isolatedSeries === s.id && (
                    <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                      isolated
                    </span>
                  )}
                </span>

                <span className="font-mono text-xs font-medium text-[var(--text)] tabular-nums">
                  {formatMeasure(measure, total)}
                </span>

                <span className="flex w-24 items-center justify-end gap-2">
                  <span className="h-1.5 w-12 overflow-hidden rounded-full bg-[var(--muted-bg)]">
                    <span
                      className="block h-full rounded-full transition-all duration-300"
                      style={{ width: `${share}%`, backgroundColor: s.color }}
                    />
                  </span>
                  <span className="w-9 text-right text-[11px] text-[var(--text-muted)] tabular-nums">
                    {share.toFixed(0)}%
                  </span>
                </span>

                <span
                  className={cn(
                    'inline-flex w-14 items-center justify-end gap-0.5 text-[11px] font-medium tabular-nums',
                    s.deltaPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  {s.deltaPct >= 0 ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {Math.abs(s.deltaPct).toFixed(1)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const MODEL_SERIES: BreakdownSeriesMeta[] = [
  { id: 'claude', label: 'Claude 3.7 Sonnet', color: '#1d93d2', deltaPct: 12.4 },
  { id: 'gpt', label: 'GPT-4.1', color: '#7c3aed', deltaPct: 6.1 },
  { id: 'gemini', label: 'Gemini 2.5 Pro', color: '#10b981', deltaPct: 18.7 },
  { id: 'mini', label: 'Haiku / Mini', color: '#f59e0b', deltaPct: -4.2 },
];

const WORKSPACE_SERIES: BreakdownSeriesMeta[] = [
  { id: 'prod', label: 'Production Agents', color: '#1d93d2', deltaPct: 14.2 },
  { id: 'evals', label: 'Eval Suite', color: '#7c3aed', deltaPct: 8.5 },
  { id: 'support', label: 'Support Copilot', color: '#10b981', deltaPct: 3.9 },
  { id: 'sandbox', label: 'Dev Sandbox', color: '#f59e0b', deltaPct: -9.4 },
];

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEK_LABELS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'];

const BASE_WEIGHTS: Record<BreakdownSlice, number[][]> = {
  day: [
    [42, 28, 19, 11],
    [48, 31, 22, 13],
    [55, 34, 24, 12],
    [51, 29, 27, 14],
    [62, 37, 29, 15],
    [34, 20, 15, 9],
    [39, 23, 18, 10],
  ],
  week: [
    [240, 165, 96, 72],
    [275, 180, 118, 68],
    [310, 195, 132, 74],
    [298, 204, 148, 70],
    [342, 218, 165, 66],
    [368, 232, 182, 69],
  ],
};

const MEASURE_SCALE: Record<BreakdownMeasure, number> = {
  cost: 1.45,
  tokens: 42000,
  requests: 195,
};

export default function BreakdownChartDemo() {
  const [measure, setMeasure] = useState<BreakdownMeasure>('cost');
  const [slice, setSlice] = useState<BreakdownSlice>('day');
  const [segmentBy, setSegmentBy] = useState<BreakdownSegmentBy>('model');

  const series = segmentBy === 'model' ? MODEL_SERIES : WORKSPACE_SERIES;

  const buckets: BreakdownBucket[] = useMemo(() => {
    const labels = slice === 'day' ? DAY_LABELS : WEEK_LABELS;
    const rows = BASE_WEIGHTS[slice];
    const scale = MEASURE_SCALE[measure] * (segmentBy === 'workspace' ? 1.08 : 1);

    return labels.map((label, i) => {
      const w = rows[i];
      const values: Record<string, number> = {};
      series.forEach((s, sIdx) => {
        const shift = segmentBy === 'workspace' ? ((i + sIdx) % 3) * 0.06 + 0.94 : 1;
        values[s.id] = Number((w[sIdx] * scale * shift).toFixed(2));
      });
      return { label, values };
    });
  }, [measure, slice, segmentBy, series]);

  return (
    <BreakdownChart
      title="Agent Telemetry Breakdown"
      measure={measure}
      slice={slice}
      segmentBy={segmentBy}
      onMeasureChange={setMeasure}
      onSliceChange={setSlice}
      onSegmentByChange={setSegmentBy}
      series={series}
      buckets={buckets}
    />
  );
}
