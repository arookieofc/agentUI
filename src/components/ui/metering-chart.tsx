import React, { useEffect, useId, useMemo, useState } from 'react';
import { Activity, Pause, Play, RotateCcw, TrendingUp } from 'lucide-react';
import { cn, formatCompactNumber, formatCost } from '../../lib/utils';

export interface MeteringDay {
  id: string;
  label: string;
  fullDate: string;
  tokens: number;
  requests: number;
  costUsd: number;
  isToday?: boolean;
}

export interface MeteringChartProps {
  data: MeteringDay[];
  title?: string;
  subtitle?: string;
  isLive?: boolean;
  onToggleLive?: () => void;
  period?: '7d' | '14d';
  onPeriodChange?: (period: '7d' | '14d') => void;
  className?: string;
}

function interpolateHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const rA = (a >> 16) & 255;
  const gA = (a >> 8) & 255;
  const bA = a & 255;
  const rB = (b >> 16) & 255;
  const gB = (b >> 8) & 255;
  const bB = b & 255;
  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const bl = Math.round(bA + (bB - bA) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

export const MeteringChart: React.FC<MeteringChartProps> = ({
  data,
  title = 'Token Metering',
  subtitle = 'Daily API consumption drifting across active billing cycle',
  isLive = true,
  onToggleLive,
  period,
  onPeriodChange,
  className,
}) => {
  const uid = useId().replace(/:/g, '');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pulseTick, setPulseTick] = useState(0);

  const todayItem = data.find((d) => d.isToday);
  const todayTokens = todayItem?.tokens ?? 0;

  useEffect(() => {
    if (!isLive) return;
    setPulseTick((t) => t + 1);
  }, [todayTokens, isLive]);

  const stats = useMemo(() => {
    const totalTokens = data.reduce((acc, d) => acc + d.tokens, 0);
    const totalCost = data.reduce((acc, d) => acc + d.costUsd, 0);
    const totalRequests = data.reduce((acc, d) => acc + d.requests, 0);
    const avgTokens = data.length > 0 ? totalTokens / data.length : 0;
    const maxTokens = Math.max(...data.map((d) => d.tokens), 1);
    return { totalTokens, totalCost, totalRequests, avgTokens, maxTokens };
  }, [data]);

  const activeDay = hoveredIdx !== null ? data[hoveredIdx] : todayItem ?? data[data.length - 1];
  const activeDeltaPct =
    activeDay && stats.avgTokens > 0
      ? ((activeDay.tokens - stats.avgTokens) / stats.avgTokens) * 100
      : 0;

  const svgWidth = 560;
  const svgHeight = 196;
  const padTop = 18;
  const padBottom = 26;
  const padLeft = 8;
  const padRight = 8;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;
  const maxVal = stats.maxTokens * 1.14;
  const avgY = padTop + chartH - (stats.avgTokens / maxVal) * chartH;

  const slotW = chartW / Math.max(data.length, 1);
  const barW = Math.min(34, Math.max(12, slotW * 0.62));

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
              {title}
            </h3>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium border transition-colors',
                isLive
                  ? 'border-[#1d93d2]/25 bg-[var(--accent-soft)] text-[#1d93d2]'
                  : 'border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-muted)]'
              )}
            >
              <span className="relative flex h-1.5 w-1.5">
                {isLive && (
                  <span
                    className="absolute inline-flex h-full w-full rounded-full bg-[#1d93d2]"
                    style={{ animation: 'aui-pulse-ring 1.6s cubic-bezier(0.22,1,0.36,1) infinite' }}
                  />
                )}
                <span
                  className={cn(
                    'relative inline-flex h-1.5 w-1.5 rounded-full',
                    isLive ? 'bg-[#1d93d2]' : 'bg-[var(--text-subtle)]'
                  )}
                />
              </span>
              {isLive ? 'Real-time' : 'Paused'}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5">
          {period && onPeriodChange && (
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
              {(['7d', '14d'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPeriodChange(p)}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-medium transition-all tabular-nums',
                    period === p
                      ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  )}
                >
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
          )}
          {onToggleLive && (
            <button
              type="button"
              onClick={onToggleLive}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
              aria-label={isLive ? 'Pause live updates' : 'Resume live updates'}
              title={isLive ? 'Pause live ticking' : 'Resume live ticking'}
            >
              {isLive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Rolling Period Totals */}
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-[var(--radius-preview)] border border-[var(--panel-stroke)] bg-[var(--preview)] p-2.5 sm:p-3">
        <div>
          <div className="text-[11px] font-medium text-[var(--text-muted)]">
            Rolling {data.length}d total
          </div>
          <div className="mt-0.5 text-[17px] sm:text-[19px] font-semibold tracking-tight text-[var(--text)] tabular-nums">
            {formatCompactNumber(stats.totalTokens)}
            <span className="ml-1 text-[11px] font-normal text-[var(--text-muted)]">tok</span>
          </div>
        </div>
        <div className="border-l border-[var(--border)] pl-2.5 sm:pl-3">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Daily average</div>
          <div className="mt-0.5 text-[17px] sm:text-[19px] font-semibold tracking-tight text-[var(--text)] tabular-nums">
            {formatCompactNumber(Math.round(stats.avgTokens))}
          </div>
        </div>
        <div className="border-l border-[var(--border)] pl-2.5 sm:pl-3">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">Est. spend</div>
          <div className="mt-0.5 text-[17px] sm:text-[19px] font-semibold tracking-tight text-[var(--text)] tabular-nums">
            {formatCost(stats.totalCost)}
          </div>
        </div>
      </div>

      {/* Focused Bar Readout Strip */}
      {activeDay && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[var(--text)]">
              {activeDay.isToday ? 'Today (Live)' : activeDay.fullDate}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {activeDay.tokens.toLocaleString()} tokens
            </span>
            <span className="text-[var(--text-subtle)]">·</span>
            <span className="text-[var(--text-muted)] tabular-nums">
              {formatCost(activeDay.costUsd)}
            </span>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
              activeDeltaPct >= 0
                ? 'bg-[#1d93d2]/10 text-[#1d93d2]'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            )}
          >
            <TrendingUp className="h-3 w-3" />
            {activeDeltaPct >= 0 ? '+' : ''}
            {activeDeltaPct.toFixed(1)}% vs avg
          </span>
        </div>
      )}

      {/* SVG Metering Bars */}
      <div className="mt-2 w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-[192px] w-full overflow-visible select-none"
          role="img"
          aria-label="Daily metering usage chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            {data.map((d, idx) => {
              const t = data.length > 1 ? idx / (data.length - 1) : 0;
              const topColor = interpolateHex('#1d93d2', '#a78bfa', t);
              const bottomColor = interpolateHex('#38bdf8', '#c4b5fd', t);
              return (
                <linearGradient
                  key={d.id}
                  id={`${uid}-bar-${idx}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={topColor} stopOpacity={d.isToday ? 1 : 0.92} />
                  <stop offset="100%" stopColor={bottomColor} stopOpacity={d.isToday ? 0.52 : 0.28} />
                </linearGradient>
              );
            })}
            <linearGradient id={`${uid}-live-glow`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1d93d2" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal gridlines */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padTop + chartH * (1 - frac);
            return (
              <line
                key={frac}
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeOpacity={0.55}
                strokeDasharray={frac === 1 ? undefined : '2 4'}
              />
            );
          })}

          {/* Rolling average dashed reference */}
          <line
            x1={padLeft}
            x2={svgWidth - padRight}
            y1={avgY}
            y2={avgY}
            stroke="var(--text-subtle)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <text
            x={svgWidth - padRight}
            y={avgY - 4}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize="9.5"
            className="font-mono tabular-nums"
          >
            avg {formatCompactNumber(Math.round(stats.avgTokens))}
          </text>

          {/* Bars */}
          {data.map((d, idx) => {
            const h = Math.max(4, (d.tokens / maxVal) * chartH);
            const x = padLeft + idx * slotW + (slotW - barW) / 2;
            const y = padTop + chartH - h;
            const isHovered = hoveredIdx === idx;
            const isDimmed = hoveredIdx !== null && !isHovered;
            const showLabel = data.length <= 8 || idx % 2 === 0 || idx === data.length - 1;

            return (
              <g
                key={d.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
              >
                {/* Invisible wider hit target */}
                <rect
                  x={padLeft + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={chartH + padBottom}
                  fill="transparent"
                />

                {/* Soft hover column highlight */}
                {isHovered && (
                  <rect
                    x={x - 4}
                    y={padTop}
                    width={barW + 8}
                    height={chartH}
                    rx={6}
                    fill="var(--muted-bg)"
                  />
                )}

                {/* Live ambient glow behind Today bar */}
                {d.isToday && isLive && (
                  <rect
                    x={x - 3}
                    y={Math.max(padTop, y - 4)}
                    width={barW + 6}
                    height={h + 4}
                    rx={8}
                    fill={`url(#${uid}-live-glow)`}
                    className="transition-all duration-500"
                  />
                )}

                {/* Main Gradient Bar */}
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={Math.min(6, barW / 3)}
                  fill={`url(#${uid}-bar-${idx})`}
                  opacity={isDimmed ? 0.42 : 1}
                  className="transition-all duration-500 ease-out"
                />

                {/* Crisp cap on live Today bar */}
                {d.isToday && (
                  <g>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={3}
                      rx={1.5}
                      fill="#a78bfa"
                      className="transition-all duration-500 ease-out"
                    />
                    {isLive && (
                      <circle
                        key={pulseTick}
                        cx={x + barW / 2}
                        cy={Math.max(padTop + 3, y - 6)}
                        r={2.8}
                        fill="#a78bfa"
                        className="animate-pulse"
                      />
                    )}
                  </g>
                )}

                {/* X-axis label */}
                {showLabel && (
                  <text
                    x={x + barW / 2}
                    y={svgHeight - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={d.isToday || isHovered ? 600 : 400}
                    fill={d.isToday || isHovered ? 'var(--text)' : 'var(--text-muted)'}
                  >
                    {d.isToday ? 'Today' : d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer legend */}
      <div className="mt-2 flex items-center justify-between border-t border-[var(--panel-stroke)] pt-2.5 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-10 rounded-full"
            style={{ background: 'linear-gradient(90deg, #1d93d2 0%, #a78bfa 100%)' }}
          />
          <span>Earlier → Today</span>
        </div>
        <div className="flex items-center gap-1.5 tabular-nums">
          <Activity className="h-3 w-3 text-[#1d93d2]" />
          <span>{stats.totalRequests.toLocaleString()} requests</span>
        </div>
      </div>
    </div>
  );
};

const BASE_14D: MeteringDay[] = [
  { id: 'd1', label: 'May 1', fullDate: 'May 1', tokens: 612_000, requests: 1420, costUsd: 1.84 },
  { id: 'd2', label: 'May 2', fullDate: 'May 2', tokens: 748_000, requests: 1710, costUsd: 2.24 },
  { id: 'd3', label: 'May 3', fullDate: 'May 3', tokens: 534_000, requests: 1290, costUsd: 1.6 },
  { id: 'd4', label: 'May 4', fullDate: 'May 4', tokens: 892_000, requests: 2105, costUsd: 2.68 },
  { id: 'd5', label: 'May 5', fullDate: 'May 5', tokens: 965_000, requests: 2290, costUsd: 2.9 },
  { id: 'd6', label: 'May 6', fullDate: 'May 6', tokens: 820_000, requests: 1940, costUsd: 2.46 },
  { id: 'd7', label: 'May 7', fullDate: 'May 7', tokens: 1_040_000, requests: 2480, costUsd: 3.12 },
  { id: 'd8', label: 'May 8', fullDate: 'May 8', tokens: 1_180_000, requests: 2790, costUsd: 3.54 },
  { id: 'd9', label: 'May 9', fullDate: 'May 9', tokens: 910_000, requests: 2150, costUsd: 2.73 },
  { id: 'd10', label: 'May 10', fullDate: 'May 10', tokens: 1_260_000, requests: 3010, costUsd: 3.78 },
  { id: 'd11', label: 'May 11', fullDate: 'May 11', tokens: 1_120_000, requests: 2640, costUsd: 3.36 },
  { id: 'd12', label: 'May 12', fullDate: 'May 12', tokens: 1_340_000, requests: 3180, costUsd: 4.02 },
  { id: 'd13', label: 'May 13', fullDate: 'May 13', tokens: 1_215_000, requests: 2890, costUsd: 3.65 },
  {
    id: 'd14',
    label: 'Today',
    fullDate: 'May 14',
    tokens: 940_000,
    requests: 2230,
    costUsd: 2.82,
    isToday: true,
  },
];

export default function MeteringChartDemo() {
  const [period, setPeriod] = useState<'7d' | '14d'>('14d');
  const [isLive, setIsLive] = useState(true);
  const [liveBoost, setLiveBoost] = useState(0);

  useEffect(() => {
    if (!isLive) return;
    const id = window.setInterval(() => {
      setLiveBoost((prev) => {
        if (prev > 680_000) return 0;
        return prev + Math.round(18_000 + Math.random() * 24_000);
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [isLive]);

  const displayedData = useMemo(() => {
    const slice = period === '7d' ? BASE_14D.slice(-7) : BASE_14D;
    return slice.map((d) =>
      d.isToday
        ? {
            ...d,
            tokens: d.tokens + liveBoost,
            requests: d.requests + Math.round(liveBoost / 420),
            costUsd: Number((d.costUsd + (liveBoost / 1_000_000) * 3.0).toFixed(2)),
          }
        : d
    );
  }, [period, liveBoost]);

  return (
    <div className="w-full space-y-2">
      <MeteringChart
        data={displayedData}
        isLive={isLive}
        onToggleLive={() => setIsLive((v) => !v)}
        period={period}
        onPeriodChange={setPeriod}
      />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setLiveBoost(0)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
        >
          <RotateCcw className="h-3 w-3" />
          Reset today&apos;s counter
        </button>
      </div>
    </div>
  );
}
