import React, { useId, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface KpiSeries {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  areaFill?: boolean;
  values: number[];
}

export interface KpiChartProps {
  title: string;
  headline: string;
  deltaLabel: string;
  deltaPositive?: boolean;
  subtitle?: string;
  xLabels: string[];
  series: KpiSeries[];
  formatPoint?: (value: number) => string;
  className?: string;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;

  let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

export const KpiChart: React.FC<KpiChartProps> = ({
  title,
  headline,
  deltaLabel,
  deltaPositive = true,
  subtitle,
  xLabels,
  series,
  formatPoint = (v) => v.toFixed(1),
  className,
}) => {
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gradId = useId();

  const visibleSeries = useMemo(
    () => series.filter((s) => !hiddenIds.includes(s.id)),
    [series, hiddenIds]
  );

  const toggleSeries = (id: string) => {
    setHiddenIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= series.length - 1) return prev; // Keep at least 1 series visible
      return [...prev, id];
    });
  };

  const W = 620;
  const H = 205;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const { minY, maxY } = useMemo(() => {
    const active = visibleSeries.length > 0 ? visibleSeries : series;
    const all = active.flatMap((s) => s.values);
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const margin = (hi - lo || 1) * 0.14;
    return { minY: Math.max(0, lo - margin), maxY: hi + margin };
  }, [visibleSeries, series]);

  const count = xLabels.length;
  const xFor = (i: number) => padL + (i / Math.max(count - 1, 1)) * chartW;
  const yFor = (v: number) => padT + (1 - (v - minY) / Math.max(maxY - minY, 0.001)) * chartH;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const ratio = (svgX - padL) / chartW;
    const idx = Math.round(ratio * (count - 1));
    setHoverIdx(Math.max(0, Math.min(count - 1, idx)));
  };

  const yTicks = [0, 0.5, 1];
  const hoverX = hoverIdx !== null ? xFor(hoverIdx) : null;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Headline KPI + Interactive Legend */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-[var(--text-muted)]">{title}</div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-2xl font-semibold tracking-tight text-[var(--text)] tabular-nums">
              {headline}
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                deltaPositive
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
              )}
            >
              {deltaPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {deltaLabel}
            </span>
          </div>
          {subtitle && (
            <div className="mt-0.5 text-[11px] text-[var(--text-subtle)]">{subtitle}</div>
          )}
        </div>

        {/* Series Legend Toggles */}
        <div className="flex flex-wrap items-center gap-1.5">
          {series.map((s) => {
            const hidden = hiddenIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={!hidden}
                onClick={() => toggleSeries(s.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all',
                  hidden
                    ? 'border-[var(--border)] bg-transparent text-[var(--text-subtle)] opacity-55 hover:opacity-85'
                    : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
                )}
              >
                <span
                  className={cn('h-1.5 w-3 rounded-full', s.dashed && 'border-t-2 border-dashed bg-transparent')}
                  style={
                    s.dashed
                      ? { borderColor: s.color, height: 0 }
                      : { backgroundColor: s.color }
                  }
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Smooth Multi-Line SVG Chart with Pointer Crosshair */}
      <div className="relative mt-4">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
          className="h-auto w-full touch-none select-none overflow-visible cursor-crosshair"
          role="img"
          aria-label={`${title} trend chart`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={series[0]?.color ?? '#1d93d2'} stopOpacity="0.18" />
              <stop offset="100%" stopColor={series[0]?.color ?? '#1d93d2'} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-axis */}
          {yTicks.map((t) => {
            const val = minY + (maxY - minY) * t;
            const y = padT + (1 - t) * chartH;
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
                  {formatPoint(val)}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {xLabels.map((lbl, i) => {
            const step = count > 8 ? 2 : 1;
            if (i % step !== 0 && i !== count - 1) return null;
            const isHovered = hoverIdx === i;
            return (
              <text
                key={`${lbl}-${i}`}
                x={xFor(i)}
                y={H - 6}
                textAnchor="middle"
                fill={isHovered ? 'var(--text)' : 'var(--text-subtle)'}
                fontSize="10"
                fontWeight={isHovered ? 600 : 400}
              >
                {lbl}
              </text>
            );
          })}

          {/* Series paths */}
          {visibleSeries.map((s) => {
            const pts = s.values.map((v, i) => ({ x: xFor(i), y: yFor(v) }));
            const linePath = buildSmoothPath(pts);
            const first = pts[0];
            const last = pts[pts.length - 1];
            const areaPath =
              s.areaFill && first && last
                ? `${linePath} L${last.x.toFixed(1)},${(padT + chartH).toFixed(1)} L${first.x.toFixed(1)},${(padT + chartH).toFixed(1)} Z`
                : null;

            return (
              <g key={s.id}>
                {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
                <path
                  d={linePath}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.dashed ? 1.6 : 2.2}
                  strokeDasharray={s.dashed ? '4 4' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Vertical Crosshair & Active Dots */}
          {hoverIdx !== null && hoverX !== null && (
            <g>
              <line
                x1={hoverX}
                y1={padT}
                x2={hoverX}
                y2={padT + chartH}
                stroke="var(--text-subtle)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {visibleSeries.map((s) => {
                const v = s.values[hoverIdx];
                if (v === undefined) return null;
                const cy = yFor(v);
                return (
                  <g key={s.id}>
                    <circle cx={hoverX} cy={cy} r={6} fill={s.color} opacity={0.18} />
                    <circle
                      cx={hoverX}
                      cy={cy}
                      r={3.5}
                      fill={s.color}
                      stroke="var(--card)"
                      strokeWidth={1.75}
                    />
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {/* Crosshair Floating Tooltip */}
        {hoverIdx !== null && hoverX !== null && (
          <div
            className="pointer-events-none absolute top-1 z-20 w-44 rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs shadow-[var(--shadow-pop)]"
            style={{
              left: hoverIdx > count / 2 ? undefined : `${Math.min((hoverX / W) * 100 + 2, 65)}%`,
              right: hoverIdx > count / 2 ? `${Math.min(100 - (hoverX / W) * 100 + 2, 65)}%` : undefined,
            }}
          >
            <div className="mb-1.5 border-b border-[var(--border)] pb-1 text-[11px] font-semibold text-[var(--text)]">
              {xLabels[hoverIdx]}
            </div>
            <div className="space-y-1">
              {visibleSeries.map((s) => {
                const v = s.values[hoverIdx];
                return (
                  <div key={s.id} className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 truncate text-[var(--text-muted)]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate">{s.label}</span>
                    </span>
                    <span className="font-mono font-semibold text-[var(--text)] tabular-nums">
                      {v !== undefined ? formatPoint(v) : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const X_DAYS = ['May 1', 'May 3', 'May 5', 'May 7', 'May 9', 'May 11', 'May 13', 'May 15', 'May 17', 'May 19'];

const RESOLUTION_SERIES: KpiSeries[] = [
  {
    id: 'current',
    label: 'Current',
    color: '#1d93d2',
    areaFill: true,
    values: [78.4, 80.2, 79.8, 82.1, 83.6, 84.9, 85.4, 87.2, 88.1, 89.4],
  },
  {
    id: 'baseline',
    label: 'Prior 30d',
    color: '#8f8f8f',
    dashed: true,
    values: [74.2, 74.8, 75.1, 75.9, 76.0, 76.8, 77.2, 77.5, 78.1, 78.6],
  },
  {
    id: 'target',
    label: 'Target SLA',
    color: '#10b981',
    dashed: true,
    values: [85, 85, 85, 85, 85, 85, 85, 85, 85, 85],
  },
];

const SPEND_SERIES: KpiSeries[] = [
  {
    id: 'current',
    label: 'Actual Spend',
    color: '#7c3aed',
    areaFill: true,
    values: [410, 438, 425, 462, 449, 431, 418, 405, 396, 384],
  },
  {
    id: 'baseline',
    label: 'Budget Cap',
    color: '#f59e0b',
    dashed: true,
    values: [480, 480, 480, 480, 480, 480, 480, 480, 480, 480],
  },
];

export default function KpiChartDemo() {
  const [preset, setPreset] = useState<'resolution' | 'spend'>('resolution');

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          <button
            type="button"
            onClick={() => setPreset('resolution')}
            className={cn(
              'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
              preset === 'resolution'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            Resolution Rate
          </button>
          <button
            type="button"
            onClick={() => setPreset('spend')}
            className={cn(
              'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
              preset === 'spend'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            Daily Spend
          </button>
        </div>
        <span className="text-[11px] text-[var(--text-subtle)]">
          Scrub across chart · toggle legend pills
        </span>
      </div>

      {preset === 'resolution' ? (
        <KpiChart
          title="Autonomous Resolution Rate"
          headline="89.4%"
          deltaLabel="+10.8% vs baseline"
          deltaPositive
          subtitle="Tasks completed without human escalation · above 85% target SLA"
          xLabels={X_DAYS}
          series={RESOLUTION_SERIES}
          formatPoint={(v) => `${v.toFixed(1)}%`}
        />
      ) : (
        <KpiChart
          title="Daily Inference Spend"
          headline="$384"
          deltaLabel="-20.0% under cap"
          deltaPositive
          subtitle="Blended across all agent workspaces after prompt caching rollout"
          xLabels={X_DAYS}
          series={SPEND_SERIES}
          formatPoint={(v) => `$${Math.round(v)}`}
        />
      )}
    </div>
  );
}
