import React, { useId, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, GitCommit } from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';

export type TrendChartMode = 'line' | 'area' | 'bars' | 'sparkline';

export interface TrendDataPoint {
  label: string;
  value: number;
  previous?: number;
}

export interface TrendChartProps {
  data: TrendDataPoint[];
  mode?: TrendChartMode;
  comparePrevious?: boolean;
  accentColor?: string;
  unit?: string;
  formatValue?: (v: number) => string;
  className?: string;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  mode = 'area',
  comparePrevious = false,
  accentColor = '#1d93d2',
  unit = '',
  formatValue = (v) => formatCompactNumber(Math.round(v)),
  className,
}) => {
  const uid = useId().replace(/:/g, '');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const isSpark = mode === 'sparkline';
  const svgW = 540;
  const svgH = isSpark ? 84 : 196;
  const padL = isSpark ? 6 : 38;
  const padR = isSpark ? 6 : 12;
  const padT = isSpark ? 10 : 18;
  const padB = isSpark ? 10 : 26;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;

  const { minVal, maxVal } = useMemo(() => {
    const vals: number[] = [];
    data.forEach((d) => {
      vals.push(d.value);
      if (comparePrevious && d.previous !== undefined) vals.push(d.previous);
    });
    const max = Math.max(...vals, 1);
    const min = mode === 'bars' ? 0 : Math.min(...vals, max) * 0.86;
    return { minVal: Math.max(0, min), maxVal: max * 1.1 };
  }, [data, comparePrevious, mode]);

  const span = Math.max(maxVal - minVal, 1e-4);
  const xOf = (i: number) => {
    if (mode === 'bars') {
      const slot = chartW / Math.max(data.length, 1);
      return padL + i * slot + slot / 2;
    }
    return padL + (data.length > 1 ? (i / (data.length - 1)) * chartW : chartW / 2);
  };
  const yOf = (v: number) => padT + chartH - ((v - minVal) / span) * chartH;

  const currentLinePath = useMemo(
    () =>
      data
        .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(d.value).toFixed(1)}`)
        .join(' '),
    [data, minVal, maxVal, mode, svgH]
  );

  const areaPath = useMemo(() => {
    if (data.length < 2) return '';
    const baseY = (padT + chartH).toFixed(1);
    return `${currentLinePath} L ${xOf(data.length - 1).toFixed(1)} ${baseY} L ${xOf(0).toFixed(1)} ${baseY} Z`;
  }, [currentLinePath, data.length, padT, chartH, mode]);

  const prevLinePath = useMemo(() => {
    if (!comparePrevious) return '';
    return data
      .map((d, i) => {
        if (d.previous === undefined) return '';
        return `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(d.previous).toFixed(1)}`;
      })
      .filter(Boolean)
      .join(' ');
  }, [data, comparePrevious, minVal, maxVal, mode, svgH]);

  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;
  const activeDelta =
    activePoint && activePoint.previous !== undefined && activePoint.previous > 0
      ? ((activePoint.value - activePoint.previous) / activePoint.previous) * 100
      : null;

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * svgW;
    const clamped = Math.max(padL, Math.min(svgW - padR, relX));
    const idx =
      mode === 'bars'
        ? Math.floor(((clamped - padL) / chartW) * data.length)
        : Math.round(((clamped - padL) / chartW) * (data.length - 1));
    setHoverIdx(Math.max(0, Math.min(data.length - 1, idx)));
  };

  const slotW = chartW / Math.max(data.length, 1);
  const barW = Math.min(26, Math.max(8, slotW * 0.56));

  return (
    <div className={cn('relative w-full', className)}>
      {/* Interactive Floating Tooltip */}
      {activePoint && hoverIdx !== null && (
        <div
          style={{
            left: `${Math.min(76, Math.max(8, (xOf(hoverIdx) / svgW) * 100))}%`,
          }}
          className="pointer-events-none absolute top-1 z-20 -translate-x-1/2 rounded-lg border border-[var(--border)] bg-[var(--card)]/95 px-2.5 py-1.5 shadow-[var(--shadow-pop)] backdrop-blur-xs whitespace-nowrap"
        >
          <div className="text-[10.5px] font-medium text-[var(--text-muted)]">
            {activePoint.label}
          </div>
          <div className="mt-0.5 flex items-center gap-2 font-mono text-[12px] font-semibold text-[var(--text)] tabular-nums">
            <span>
              {formatValue(activePoint.value)}
              {unit}
            </span>
            {comparePrevious && activeDelta !== null && (
              <span
                className={cn(
                  'inline-flex items-center text-[10.5px] font-medium',
                  activeDelta >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                )}
              >
                {activeDelta >= 0 ? '+' : ''}
                {activeDelta.toFixed(1)}%
              </span>
            )}
          </div>
          {comparePrevious && activePoint.previous !== undefined && (
            <div className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              Prev: {formatValue(activePoint.previous)}
              {unit}
            </div>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className={cn(
          'w-full overflow-visible select-none cursor-crosshair transition-all duration-200',
          isSpark ? 'h-[84px]' : 'h-[196px]'
        )}
        role="img"
        aria-label={`Trend chart in ${mode} mode`}
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.26" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.95" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.38" />
          </linearGradient>
        </defs>

        {/* Gridlines + Y-axis (hidden in Sparkline mode) */}
        {!isSpark &&
          [0, 0.33, 0.66, 1].map((frac) => {
            const val = minVal + span * frac;
            const y = padT + chartH * (1 - frac);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeOpacity={frac === 0 ? 0.8 : 0.45}
                  strokeDasharray={frac === 0 ? undefined : '2 4'}
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9.5"
                  fill="var(--text-muted)"
                  className="font-mono tabular-nums"
                >
                  {formatValue(val)}
                </text>
              </g>
            );
          })}

        {/* Bars Mode */}
        {mode === 'bars' &&
          data.map((d, i) => {
            const cx = xOf(i);
            const topY = yOf(d.value);
            const h = Math.max(3, padT + chartH - topY);
            const isHovered = hoverIdx === i;
            const isDimmed = hoverIdx !== null && !isHovered;

            return (
              <g key={d.label}>
                {comparePrevious && d.previous !== undefined && (
                  <rect
                    x={cx - barW / 2 - 2}
                    y={yOf(d.previous)}
                    width={barW + 4}
                    height={Math.max(2, padT + chartH - yOf(d.previous))}
                    rx={4}
                    fill="none"
                    stroke="var(--text-subtle)"
                    strokeWidth={1.2}
                    strokeDasharray="3 2"
                    opacity={0.75}
                  />
                )}
                <rect
                  x={cx - barW / 2}
                  y={topY}
                  width={barW}
                  height={h}
                  rx={4}
                  fill={`url(#${uid}-bar)`}
                  opacity={isDimmed ? 0.45 : 1}
                  className="transition-opacity duration-150"
                />
              </g>
            );
          })}

        {/* Area Fill */}
        {(mode === 'area' || mode === 'sparkline') && areaPath && (
          <path d={areaPath} fill={`url(#${uid}-area)`} />
        )}

        {/* Previous Period Dashed Overlay (Line / Area / Sparkline) */}
        {comparePrevious && mode !== 'bars' && prevLinePath && (
          <path
            d={prevLinePath}
            fill="none"
            stroke="var(--text-subtle)"
            strokeWidth={1.6}
            strokeDasharray="4 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Main Stroke (Line / Area / Sparkline) */}
        {mode !== 'bars' && currentLinePath && (
          <path
            d={currentLinePath}
            fill="none"
            stroke={accentColor}
            strokeWidth={isSpark ? 2 : 2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Active Pointer Crosshair + Highlight Dots */}
        {hoverIdx !== null && data[hoverIdx] && (
          <g>
            <line
              x1={xOf(hoverIdx)}
              x2={xOf(hoverIdx)}
              y1={padT}
              y2={padT + chartH}
              stroke="var(--text-subtle)"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            {comparePrevious && data[hoverIdx].previous !== undefined && (
              <circle
                cx={xOf(hoverIdx)}
                cy={yOf(data[hoverIdx].previous!)}
                r={3.2}
                fill="var(--card)"
                stroke="var(--text-muted)"
                strokeWidth={1.8}
              />
            )}
            <circle
              cx={xOf(hoverIdx)}
              cy={yOf(data[hoverIdx].value)}
              r={4.2}
              fill={accentColor}
              stroke="var(--card)"
              strokeWidth={2}
            />
          </g>
        )}

        {/* X-Axis Labels */}
        {!isSpark &&
          data.map((d, i) => {
            const show = data.length <= 8 || i % 2 === 0 || i === data.length - 1;
            if (!show) return null;
            return (
              <text
                key={d.label}
                x={xOf(i)}
                y={svgH - 6}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={hoverIdx === i ? 600 : 400}
                fill={hoverIdx === i ? 'var(--text)' : 'var(--text-muted)'}
              >
                {d.label}
              </text>
            );
          })}
      </svg>
    </div>
  );
};

const DATASETS: Record<
  'tokens' | 'latency' | 'accuracy',
  {
    label: string;
    unit: string;
    color: string;
    format: (v: number) => string;
    points: TrendDataPoint[];
  }
> = {
  tokens: {
    label: 'Throughput (tok/min)',
    unit: '',
    color: '#1d93d2',
    format: (v) => formatCompactNumber(Math.round(v)),
    points: [
      { label: '08:00', value: 18_400, previous: 15_200 },
      { label: '10:00', value: 24_600, previous: 19_800 },
      { label: '12:00', value: 29_100, previous: 25_400 },
      { label: '14:00', value: 36_800, previous: 28_100 },
      { label: '16:00', value: 42_300, previous: 33_900 },
      { label: '18:00', value: 38_900, previous: 35_200 },
      { label: '20:00', value: 47_500, previous: 37_400 },
      { label: '22:00', value: 44_200, previous: 34_800 },
      { label: '00:00', value: 51_800, previous: 39_600 },
      { label: '02:00', value: 55_400, previous: 42_100 },
    ],
  },
  latency: {
    label: 'P95 Latency',
    unit: 'ms',
    color: '#8b5cf6',
    format: (v) => `${Math.round(v)}`,
    points: [
      { label: 'Mon', value: 780, previous: 860 },
      { label: 'Tue', value: 740, previous: 845 },
      { label: 'Wed', value: 710, previous: 820 },
      { label: 'Thu', value: 695, previous: 790 },
      { label: 'Fri', value: 660, previous: 780 },
      { label: 'Sat', value: 620, previous: 750 },
      { label: 'Sun', value: 605, previous: 735 },
    ],
  },
  accuracy: {
    label: 'Tool Success Rate',
    unit: '%',
    color: '#10b981',
    format: (v) => v.toFixed(1),
    points: [
      { label: 'v1.1', value: 91.2, previous: 88.4 },
      { label: 'v1.2', value: 92.8, previous: 89.1 },
      { label: 'v1.3', value: 93.4, previous: 90.2 },
      { label: 'v1.4', value: 94.9, previous: 91.0 },
      { label: 'v1.5', value: 95.6, previous: 92.3 },
      { label: 'v1.6', value: 96.8, previous: 93.1 },
      { label: 'v1.7', value: 97.4, previous: 93.8 },
    ],
  },
};

export default function TrendChartDemo() {
  const [mode, setMode] = useState<TrendChartMode>('area');
  const [compare, setCompare] = useState(true);
  const [datasetKey, setDatasetKey] = useState<'tokens' | 'latency' | 'accuracy'>('tokens');

  const ds = DATASETS[datasetKey];
  const currentTotal = ds.points.reduce((a, p) => a + p.value, 0) / ds.points.length;
  const prevTotal =
    ds.points.reduce((a, p) => a + (p.previous ?? p.value), 0) / ds.points.length;
  const periodDelta = prevTotal > 0 ? ((currentTotal - prevTotal) / prevTotal) * 100 : 0;

  return (
    <div className="w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
              {ds.label}
            </h3>
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
                periodDelta >= 0
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
              )}
            >
              {periodDelta >= 0 ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {periodDelta >= 0 ? '+' : ''}
              {periodDelta.toFixed(1)}%
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)] tabular-nums">
            Period avg:{' '}
            <span className="font-mono font-medium text-[var(--text)]">
              {ds.format(currentTotal)}
              {ds.unit}
            </span>
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          {(['line', 'area', 'bars', 'sparkline'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-all',
                mode === m
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Dataset + Compare Previous Period Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(
            [
              { k: 'tokens', label: 'Throughput' },
              { k: 'latency', label: 'Latency' },
              { k: 'accuracy', label: 'Success' },
            ] as const
          ).map((item) => (
            <button
              key={item.k}
              type="button"
              onClick={() => setDatasetKey(item.k)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                datasetKey === item.k
                  ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCompare((c) => !c)}
          aria-pressed={compare}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
            compare
              ? 'border-[#1d93d2]/40 bg-[var(--accent-soft)] text-[#1d93d2]'
              : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:text-[var(--text)]'
          )}
        >
          <GitCommit className="h-3.5 w-3.5" />
          Compare previous period
        </button>
      </div>

      {/* Chart */}
      <div className="mt-3 rounded-[var(--radius-preview)] border border-[var(--panel-stroke)] bg-[var(--preview)] p-3">
        <TrendChart
          data={ds.points}
          mode={mode}
          comparePrevious={compare}
          accentColor={ds.color}
          unit={ds.unit}
          formatValue={ds.format}
        />
      </div>
    </div>
  );
}
