import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface StatCardProps {
  label: string;
  value: number;
  formatValue?: (n: number) => string;
  deltaPct: number;
  deltaLabel?: string;
  invertTrend?: boolean;
  sparkline?: number[];
  sparklinePosition?: 'bottom' | 'inline';
  href?: string;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

function useAnimatedNumber(target: number, durationMs = 340): number {
  const [display, setDisplay] = useState(target);
  const fromRef = useRef(target);

  useEffect(() => {
    const startVal = fromRef.current;
    const diff = target - startVal;
    if (Math.abs(diff) < 1e-6) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + diff * eased;
      setDisplay(next);
      fromRef.current = next;
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        fromRef.current = target;
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

const MiniSparkline: React.FC<{
  data: number[];
  stroke: string;
  height?: number;
  width?: number;
  className?: string;
}> = ({ data, stroke, height = 34, width = 120, className }) => {
  const uid = useId().replace(/:/g, '');
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(max - min, 1e-5);
  const padY = 4;
  const usableH = height - padY * 2;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = padY + usableH - ((v - min) / span) * usableH;
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('overflow-visible', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-sp`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${uid}-sp)`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last.x} cy={last.y} r={2.4} fill={stroke} />
    </svg>
  );
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  formatValue = (n) => Math.round(n).toLocaleString(),
  deltaPct,
  deltaLabel,
  invertTrend = false,
  sparkline,
  sparklinePosition = 'bottom',
  href,
  onClick,
  active = false,
  className,
}) => {
  const animated = useAnimatedNumber(value);
  const isUp = deltaPct >= 0;
  const isPositiveOutcome = invertTrend ? !isUp : isUp;

  const deltaColorClass = isPositiveOutcome
    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
  const sparkStroke = isPositiveOutcome ? '#10b981' : '#f43f5e';

  const isInteractive = Boolean(href || onClick);

  const innerContent = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-muted)]">{label}</span>
        {isInteractive && (
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text)]" />
        )}
      </div>

      <div
        className={cn(
          'mt-2 flex items-end justify-between gap-3',
          sparklinePosition === 'bottom' && 'flex-col items-stretch'
        )}
      >
        <div className="min-w-0">
          <div className="text-[22px] sm:text-[24px] font-semibold leading-none tracking-tight text-[var(--text)] tabular-nums">
            {formatValue(animated)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
                deltaColorClass
              )}
            >
              {isUp ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {isUp ? '+' : ''}
              {deltaPct.toFixed(1)}%
            </span>
            {deltaLabel && (
              <span className="text-[11px] text-[var(--text-muted)] truncate">
                {deltaLabel}
              </span>
            )}
          </div>
        </div>

        {sparkline && sparkline.length > 1 && (
          <div
            className={cn(
              sparklinePosition === 'inline' ? 'w-[84px] h-[34px] shrink-0' : 'mt-1 w-full h-[36px]'
            )}
          >
            <MiniSparkline
              data={sparkline}
              stroke={sparkStroke}
              width={sparklinePosition === 'inline' ? 84 : 180}
              height={36}
              className="h-full w-full"
            />
          </div>
        )}
      </div>
    </>
  );

  const cardClass = cn(
    'group block w-full text-left rounded-[var(--radius-card)] border bg-[var(--card)] p-4 shadow-[var(--shadow-card)] transition-all',
    active
      ? 'border-[#1d93d2]/50 ring-2 ring-[#1d93d2]/15'
      : 'border-[var(--border)]',
    isInteractive &&
      'cursor-pointer hover:border-[var(--text-subtle)] hover:shadow-[var(--lift-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d93d2]/40',
    className
  );

  if (href) {
    return (
      <a
        href={href}
        onClick={(e) => {
          if (onClick) {
            e.preventDefault();
            onClick();
          }
        }}
        className={cardClass}
      >
        {innerContent}
      </a>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClass}>
        {innerContent}
      </button>
    );
  }

  return <div className={cardClass}>{innerContent}</div>;
};

type PeriodKey = '24h' | '7d' | '30d';

const METRICS_BY_PERIOD: Record<
  PeriodKey,
  {
    runs: { value: number; delta: number; spark: number[] };
    latency: { value: number; delta: number; spark: number[] };
    cost: { value: number; delta: number; spark: number[] };
    passRate: { value: number; delta: number; spark: number[] };
  }
> = {
  '24h': {
    runs: { value: 4280, delta: 14.2, spark: [290, 310, 340, 325, 380, 412, 468, 495] },
    latency: { value: 642, delta: -11.4, spark: [790, 760, 745, 710, 695, 670, 655, 642] },
    cost: { value: 0.0184, delta: -8.6, spark: [21, 20.6, 20.2, 19.8, 19.1, 18.9, 18.7, 18.4] },
    passRate: { value: 96.4, delta: 2.1, spark: [93.2, 94.1, 94.0, 95.1, 95.5, 95.8, 96.1, 96.4] },
  },
  '7d': {
    runs: { value: 28_940, delta: 22.8, spark: [3100, 3420, 3890, 4120, 4390, 4820, 5200] },
    latency: { value: 718, delta: -6.2, spark: [820, 795, 770, 760, 742, 730, 718] },
    cost: { value: 0.0212, delta: 4.3, spark: [19.4, 19.8, 20.1, 20.5, 20.7, 21.0, 21.2] },
    passRate: { value: 95.8, delta: 1.4, spark: [94.1, 94.5, 94.8, 95.0, 95.3, 95.6, 95.8] },
  },
  '30d': {
    runs: { value: 118_600, delta: 38.5, spark: [2200, 2600, 3100, 3500, 3900, 4400, 4950, 5400] },
    latency: { value: 784, delta: -18.9, spark: [980, 940, 910, 880, 845, 820, 795, 784] },
    cost: { value: 0.0196, delta: -14.1, spark: [24.2, 23.5, 22.4, 21.9, 21.0, 20.4, 19.9, 19.6] },
    passRate: { value: 94.9, delta: -0.6, spark: [95.6, 95.5, 95.4, 95.2, 95.3, 95.1, 95.0, 94.9] },
  },
};

export default function StatCardDemo() {
  const [period, setPeriod] = useState<PeriodKey>('24h');
  const [selectedCard, setSelectedCard] = useState<string>('cost');
  const m = METRICS_BY_PERIOD[period];

  return (
    <div className="w-full space-y-3">
      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12px] text-[var(--text-muted)]">
          Lower latency &amp; cost invert to{' '}
          <span className="font-medium text-emerald-600 dark:text-emerald-400">green</span>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          {(['24h', '7d', '30d'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-all tabular-nums',
                period === p
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* 2x2 Grid of Variants */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard
          label="Agent Runs"
          value={m.runs.value}
          formatValue={(n) => Math.round(n).toLocaleString()}
          deltaPct={m.runs.delta}
          deltaLabel={`vs prev ${period}`}
          sparkline={m.runs.spark}
          sparklinePosition="bottom"
        />

        <StatCard
          label="P95 Latency"
          value={m.latency.value}
          formatValue={(n) => `${Math.round(n)}ms`}
          deltaPct={m.latency.delta}
          deltaLabel="faster"
          invertTrend
          sparkline={m.latency.spark}
          sparklinePosition="inline"
        />

        <StatCard
          label="Avg Cost / Run"
          value={m.cost.value}
          formatValue={(n) => `$${n.toFixed(4)}`}
          deltaPct={m.cost.delta}
          deltaLabel="clickable drilldown"
          invertTrend
          sparkline={m.cost.spark}
          sparklinePosition="bottom"
          href="#cost-breakdown"
          active={selectedCard === 'cost'}
          onClick={() => setSelectedCard('cost')}
        />

        <StatCard
          label="Eval Pass Rate"
          value={m.passRate.value}
          formatValue={(n) => `${n.toFixed(1)}%`}
          deltaPct={m.passRate.delta}
          deltaLabel="clickable drilldown"
          sparkline={m.passRate.spark}
          sparklinePosition="inline"
          href="#eval-report"
          active={selectedCard === 'eval'}
          onClick={() => setSelectedCard('eval')}
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
        <span>
          Selected link card:{' '}
          <strong className="font-medium text-[var(--text)]">
            {selectedCard === 'cost' ? 'Avg Cost / Run' : 'Eval Pass Rate'}
          </strong>
        </span>
        <span className="font-mono text-[10.5px] tabular-nums">period={period}</span>
      </div>
    </div>
  );
}
