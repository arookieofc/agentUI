import React, { useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';

export interface LatencyHourPoint {
  hour: string;
  p50: number; // ms
  p95: number; // ms
  requests: number;
}

export interface LatencyRangeProps {
  title?: string;
  data: LatencyHourPoint[];
  slaTargetMs?: number;
  className?: string;
}

const DATA_16H: LatencyHourPoint[] = [
  { hour: '04:00', p50: 340, p95: 780, requests: 1420 },
  { hour: '05:00', p50: 310, p95: 720, requests: 1180 },
  { hour: '06:00', p50: 360, p95: 840, requests: 1860 },
  { hour: '07:00', p50: 410, p95: 980, requests: 3210 },
  { hour: '08:00', p50: 490, p95: 1180, requests: 5420 },
  { hour: '09:00', p50: 620, p95: 1490, requests: 8910 },
  { hour: '10:00', p50: 580, p95: 1380, requests: 9420 },
  { hour: '11:00', p50: 460, p95: 1090, requests: 7850 },
  { hour: '12:00', p50: 430, p95: 1020, requests: 6940 },
  { hour: '13:00', p50: 510, p95: 1260, requests: 8120 },
  { hour: '14:00', p50: 640, p95: 1580, requests: 9830 },
  { hour: '15:00', p50: 520, p95: 1150, requests: 8740 },
  { hour: '16:00', p50: 440, p95: 960, requests: 7420 },
  { hour: '17:00', p50: 390, p95: 890, requests: 6150 },
  { hour: '18:00', p50: 415, p95: 940, requests: 5280 },
  { hour: 'Now', p50: 380, p95: 860, requests: 4890 },
];

export const LatencyRange: React.FC<LatencyRangeProps> = ({
  title = 'Agent Response Latency (p50–p95)',
  data,
  slaTargetMs = 1200,
  className,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const svgWidth = 680;
  const svgHeight = 236;
  const padLeft = 46;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const maxMs = useMemo(() => {
    const peak = Math.max(slaTargetMs + 300, ...data.map((d) => d.p95));
    return Math.ceil(peak / 400) * 400;
  }, [data, slaTargetMs]);

  const yOf = (ms: number) => padTop + plotH - (ms / maxMs) * plotH;
  const xOf = (idx: number) => {
    if (data.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (data.length - 1)) * plotW;
  };

  const yTicks = useMemo(() => {
    const step = maxMs / 4;
    return [0, step, step * 2, step * 3, maxMs];
  }, [maxMs]);

  const slaY = yOf(slaTargetMs);
  const latest = data[data.length - 1];
  const breachHours = data.filter((d) => d.p95 > slaTargetMs).length;
  const activeIdx = hoveredIdx ?? data.length - 1;
  const activePoint = data[activeIdx];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <Activity className="h-3.5 w-3.5 text-[#1d93d2]" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              {title}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              Blood-pressure range bars · SLA target {slaTargetMs}ms
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {latest && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-right">
              <div className="text-[9.5px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                Latest Range
              </div>
              <div className="font-mono text-[12px] font-semibold text-[#1d93d2] tabular-nums">
                {latest.p50}–{latest.p95}ms
              </div>
            </div>
          )}
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums',
              breachHours > 0
                ? 'bg-[#dd0674]/10 text-[#dd0674] dark:text-pink-400'
                : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
            )}
          >
            {breachHours > 0 ? (
              <>
                <AlertTriangle className="h-3 w-3" />
                {breachHours}h over SLA
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3" />
                Within SLA
              </>
            )}
          </span>
        </div>
      </div>

      {/* Chart Container */}
      <div className="relative rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-2 pt-2 pb-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block h-auto w-full select-none"
          role="img"
          aria-label="Hourly latency p50 to p95 range chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            {/* Clip everything strictly above the SLA dashed line for pink over-SLA coloring */}
            <clipPath id="lr-above-sla">
              <rect x={0} y={0} width={svgWidth} height={slaY} />
            </clipPath>
            <clipPath id="lr-below-sla">
              <rect x={0} y={slaY} width={svgWidth} height={svgHeight - slaY} />
            </clipPath>
          </defs>

          {/* Horizontal Gridlines + Y labels */}
          {yTicks.map((val) => {
            const y = yOf(val);
            return (
              <g key={val}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[var(--text-subtle)] font-mono text-[9.5px] tabular-nums"
                >
                  {val === 0 ? '0' : `${val}`}
                </text>
              </g>
            );
          })}

          {/* Subtle pink danger tint above SLA */}
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={Math.max(0, slaY - padTop)}
            fill="#dd0674"
            fillOpacity={0.035}
          />

          {/* Dashed SLA target line */}
          <line
            x1={padLeft}
            y1={slaY}
            x2={svgWidth - padRight}
            y2={slaY}
            stroke="#dd0674"
            strokeWidth={1.3}
            strokeDasharray="5 4"
            strokeOpacity={0.8}
          />
          <rect
            x={svgWidth - padRight - 72}
            y={slaY - 17}
            width={70}
            height={14}
            rx={4}
            fill="var(--card)"
            stroke="#dd0674"
            strokeOpacity={0.35}
          />
          <text
            x={svgWidth - padRight - 37}
            y={slaY - 7}
            textAnchor="middle"
            fill="#dd0674"
            className="font-mono text-[8.5px] font-semibold tabular-nums"
          >
            SLA {slaTargetMs}ms
          </text>

          {/* Hover vertical guide */}
          {hoveredIdx !== null && (
            <line
              x1={xOf(hoveredIdx)}
              y1={padTop}
              x2={xOf(hoveredIdx)}
              y2={padTop + plotH}
              stroke="var(--text-subtle)"
              strokeOpacity={0.35}
              strokeDasharray="2 3"
            />
          )}

          {/* Range Bars (Normal portion below SLA + Pink portion above SLA) */}
          {data.map((d, idx) => {
            const cx = xOf(idx);
            const yTop = yOf(d.p95);
            const yBot = yOf(d.p50);
            const barH = Math.max(10, yBot - yTop);
            const isLatest = idx === data.length - 1;
            const isHovered = hoveredIdx === idx;
            const barW = isLatest ? 16 : isHovered ? 12 : 10;
            const radius = barW / 2;
            const normalFill = isLatest
              ? '#1d93d2'
              : isHovered
              ? 'var(--text)'
              : 'var(--text-muted)';

            const hitWidth = plotW / Math.max(1, data.length - 1);

            return (
              <g
                key={d.hour}
                onMouseEnter={() => setHoveredIdx(idx)}
                className="cursor-pointer"
              >
                {/* Invisible hover column */}
                <rect
                  x={cx - hitWidth / 2}
                  y={padTop}
                  width={hitWidth}
                  height={plotH + 20}
                  fill="transparent"
                />

                {/* Halo for latest hour */}
                {isLatest && (
                  <rect
                    x={cx - barW / 2 - 4}
                    y={yTop - 4}
                    width={barW + 8}
                    height={barH + 8}
                    rx={radius + 4}
                    fill="#1d93d2"
                    fillOpacity={0.14}
                  />
                )}

                {/* Below SLA segment */}
                <rect
                  x={cx - barW / 2}
                  y={yTop}
                  width={barW}
                  height={barH}
                  rx={radius}
                  fill={normalFill}
                  fillOpacity={isLatest ? 0.95 : isHovered ? 0.88 : 0.34}
                  clipPath="url(#lr-below-sla)"
                />

                {/* Above SLA segment in signature pink #dd0674 */}
                {d.p95 > slaTargetMs && (
                  <rect
                    x={cx - barW / 2}
                    y={yTop}
                    width={barW}
                    height={barH}
                    rx={radius}
                    fill="#dd0674"
                    fillOpacity={isLatest || isHovered ? 0.96 : 0.85}
                    clipPath="url(#lr-above-sla)"
                  />
                )}

                {/* Crisp p95 top cap dot & p50 bottom cap dot */}
                <circle
                  cx={cx}
                  cy={yTop + radius}
                  r={isLatest ? 3.2 : 2.1}
                  fill={
                    d.p95 > slaTargetMs
                      ? '#ffffff'
                      : isLatest
                      ? '#ffffff'
                      : 'var(--card)'
                  }
                  fillOpacity={0.9}
                />
                <circle
                  cx={cx}
                  cy={yBot - radius}
                  r={isLatest ? 3.2 : 2.1}
                  fill={isLatest ? '#ffffff' : 'var(--card)'}
                  fillOpacity={0.9}
                />

                {/* X-axis labels (every 2nd hour + latest) */}
                {(idx % 2 === 0 || isLatest) && (
                  <text
                    x={cx}
                    y={svgHeight - 10}
                    textAnchor="middle"
                    className={cn(
                      'font-mono text-[9.5px] tabular-nums',
                      isLatest
                        ? 'fill-[#1d93d2] font-semibold'
                        : isHovered
                        ? 'fill-[var(--text)] font-medium'
                        : 'fill-[var(--text-subtle)]'
                    )}
                  >
                    {d.hour}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Inspector / Legend Footer */}
      {activePoint && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-[11.5px]">
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="font-mono font-semibold text-[var(--text)]">
              {activePoint.hour}
            </span>
            <span className="text-[var(--text-muted)]">
              p50 <strong className="font-mono text-[var(--text)]">{activePoint.p50}ms</strong>
            </span>
            <span className="text-[var(--text-muted)]">
              p95{' '}
              <strong
                className={cn(
                  'font-mono',
                  activePoint.p95 > slaTargetMs
                    ? 'text-[#dd0674] dark:text-pink-400'
                    : 'text-[var(--text)]'
                )}
              >
                {activePoint.p95}ms
              </strong>
            </span>
            <span className="text-[var(--text-muted)]">
              Spread{' '}
              <strong className="font-mono text-[var(--text)]">
                {activePoint.p95 - activePoint.p50}ms
              </strong>
            </span>
            <span className="text-[var(--text-muted)]">
              {formatCompactNumber(activePoint.requests)} reqs
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10.5px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1d93d2]" />
              Latest
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#dd0674]" />
              &gt; SLA
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default function LatencyRangeDemo() {
  const [slaTarget, setSlaTarget] = useState<number>(1200);

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          Adjust SLA threshold:
        </span>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
          {[1000, 1200, 1400].map((ms) => (
            <button
              key={ms}
              type="button"
              onClick={() => setSlaTarget(ms)}
              className={cn(
                'rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition tabular-nums',
                slaTarget === ms
                  ? 'bg-[var(--text)] text-[var(--card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {ms}ms
            </button>
          ))}
        </div>
      </div>

      <LatencyRange data={DATA_16H} slaTargetMs={slaTarget} />
    </div>
  );
}
