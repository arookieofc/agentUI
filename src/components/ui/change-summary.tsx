import React, { useState } from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ChangePeriod = '24h' | '7d' | '30d';

export interface ChangeMetricRow {
  id: string;
  label: string;
  sublabel?: string;
  current: string;
  previous: string;
  deltaPct: number;
  /** When true, a negative delta is positive (e.g. latency, error rate, cost). */
  invertPolarity?: boolean;
  sparkline: number[];
  sparkStyle?: 'line' | 'bar';
  note?: string;
}

export interface ChangeSummaryProps {
  title?: string;
  subtitle?: string;
  period: ChangePeriod;
  onPeriodChange?: (period: ChangePeriod) => void;
  rows: ChangeMetricRow[];
  className?: string;
}

const PERIOD_LABELS: Record<ChangePeriod, string> = {
  '24h': 'vs prior 24h',
  '7d': 'vs prior 7d',
  '30d': 'vs prior 30d',
};

const MiniSparkline: React.FC<{
  data: number[];
  positive: boolean;
  neutral: boolean;
  style?: 'line' | 'bar';
}> = ({ data, positive, neutral, style = 'line' }) => {
  const w = 56;
  const h = 22;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const stroke = neutral ? 'var(--text-subtle)' : positive ? '#10b981' : '#f43f5e';

  if (style === 'bar') {
    const gap = 2;
    const barW = (w - gap * (data.length - 1)) / data.length;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
        {data.map((v, i) => {
          const norm = (v - min) / span;
          const bh = Math.max(3, norm * (h - 4) + 2);
          const isLast = i === data.length - 1;
          return (
            <rect
              key={i}
              x={i * (barW + gap)}
              y={h - bh}
              width={barW}
              height={bh}
              rx={1.5}
              fill={stroke}
              opacity={isLast ? 1 : 0.35 + (i / data.length) * 0.35}
            />
          );
        })}
      </svg>
    );
  }

  const pts = data.map((v, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * (w - 6) + 3;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return { x, y };
  });

  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <path d={d} fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      {last && (
        <>
          <circle cx={last.x} cy={last.y} r={4} fill={stroke} opacity={0.18} />
          <circle cx={last.x} cy={last.y} r={2.2} fill={stroke} />
        </>
      )}
    </svg>
  );
};

export const ChangeSummary: React.FC<ChangeSummaryProps> = ({
  title = 'What moved since last time',
  subtitle,
  period,
  onPeriodChange,
  rows,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text)]">{title}</h3>
          <p className="text-xs text-[var(--text-muted)]">
            {subtitle ?? `Comparing current window ${PERIOD_LABELS[period]}`}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          {(['24h', '7d', '30d'] as ChangePeriod[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPeriodChange?.(p)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors tabular-nums',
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

      <div className="divide-y divide-[var(--border)]">
        {rows.map((row) => {
          const isZero = Math.abs(row.deltaPct) < 0.05;
          const isPositive = row.invertPolarity ? row.deltaPct < 0 : row.deltaPct > 0;
          const isSelected = selectedId === row.id;

          return (
            <div key={row.id}>
              <button
                type="button"
                onClick={() => setSelectedId((cur) => (cur === row.id ? null : row.id))}
                className={cn(
                  'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5',
                  isSelected ? 'bg-[var(--preview)]' : 'hover:bg-[var(--hover-bg)]'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-[var(--text)]">{row.label}</div>
                  {row.sublabel && (
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {row.sublabel}
                    </div>
                  )}
                </div>

                <div className="hidden sm:block">
                  <MiniSparkline
                    data={row.sparkline}
                    positive={isPositive}
                    neutral={isZero}
                    style={row.sparkStyle}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-semibold text-[var(--text)] tabular-nums">
                      {row.current}
                    </div>
                    <div className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                      was {row.previous}
                    </div>
                  </div>

                  <span
                    className={cn(
                      'inline-flex w-[72px] items-center justify-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                      isZero
                        ? 'border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-muted)]'
                        : isPositive
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                    )}
                  >
                    {isZero ? (
                      <Minus className="h-3 w-3" />
                    ) : row.deltaPct > 0 ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {Math.abs(row.deltaPct).toFixed(1)}%
                  </span>
                </div>
              </button>

              {isSelected && row.note && (
                <div className="border-t border-[var(--panel-stroke)] bg-[var(--preview)] px-4 py-2 text-[11px] text-[var(--text-muted)] sm:px-5 animate-aui-fade-up">
                  {row.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DATASET: Record<ChangePeriod, ChangeMetricRow[]> = {
  '24h': [
    {
      id: 'runs',
      label: 'Completed Runs',
      sublabel: 'Autonomous & human-assisted',
      current: '14,820',
      previous: '12,910',
      deltaPct: 14.8,
      sparkline: [11, 12.2, 11.9, 13.4, 14.0, 14.2, 14.8],
      sparkStyle: 'bar',
      note: 'Spike driven by nightly PR review batch (+1,420 runs) with zero retries.',
    },
    {
      id: 'latency',
      label: 'Median Latency (p50)',
      sublabel: 'First token to tool finish',
      current: '1.18s',
      previous: '1.42s',
      deltaPct: -16.9,
      invertPolarity: true,
      sparkline: [1.55, 1.48, 1.44, 1.38, 1.3, 1.21, 1.18],
      sparkStyle: 'line',
      note: 'Prompt caching hit rate rose from 61% to 84% on workspace context.',
    },
    {
      id: 'cost',
      label: 'Cost per Resolved Task',
      sublabel: 'All models blended',
      current: '$0.041',
      previous: '$0.038',
      deltaPct: 7.9,
      invertPolarity: true,
      sparkline: [0.036, 0.037, 0.038, 0.039, 0.04, 0.042, 0.041],
      sparkStyle: 'line',
      note: 'Higher share of multi-step code edits routed to frontier reasoning model.',
    },
    {
      id: 'accuracy',
      label: 'Tool Call Accuracy',
      sublabel: 'Schema valid on first try',
      current: '98.4%',
      previous: '97.1%',
      deltaPct: 1.3,
      sparkline: [96.5, 96.9, 97.1, 97.5, 97.9, 98.1, 98.4],
      sparkStyle: 'line',
      note: 'Strict JSON grammar enabled for SQL and GitHub tool definitions.',
    },
    {
      id: 'escalations',
      label: 'Human Escalations',
      sublabel: 'Paused for manual approval',
      current: '3.2%',
      previous: '4.1%',
      deltaPct: -22.0,
      invertPolarity: true,
      sparkline: [4.6, 4.3, 4.1, 3.8, 3.6, 3.4, 3.2],
      sparkStyle: 'bar',
      note: 'Safe read-only policy auto-approved 418 routine diagnostics.',
    },
  ],
  '7d': [
    {
      id: 'runs',
      label: 'Completed Runs',
      sublabel: 'Autonomous & human-assisted',
      current: '98.4k',
      previous: '87.2k',
      deltaPct: 12.8,
      sparkline: [11, 12, 13.5, 14.1, 15.2, 15.8, 16.6],
      sparkStyle: 'bar',
      note: 'Consistent weekday growth across 14 active engineering workspaces.',
    },
    {
      id: 'latency',
      label: 'Median Latency (p50)',
      sublabel: 'First token to tool finish',
      current: '1.24s',
      previous: '1.39s',
      deltaPct: -10.8,
      invertPolarity: true,
      sparkline: [1.46, 1.42, 1.38, 1.33, 1.29, 1.26, 1.24],
      sparkStyle: 'line',
      note: 'Streaming tool dispatch shaved 150ms off average turn time.',
    },
    {
      id: 'cost',
      label: 'Cost per Resolved Task',
      sublabel: 'All models blended',
      current: '$0.039',
      previous: '$0.044',
      deltaPct: -11.4,
      invertPolarity: true,
      sparkline: [0.046, 0.045, 0.043, 0.042, 0.041, 0.04, 0.039],
      sparkStyle: 'line',
      note: 'Routing classification queries to Haiku cut weekly spend by $412.',
    },
    {
      id: 'accuracy',
      label: 'Tool Call Accuracy',
      sublabel: 'Schema valid on first try',
      current: '98.1%',
      previous: '98.1%',
      deltaPct: 0.0,
      sparkline: [98.0, 98.2, 98.1, 98.0, 98.2, 98.1, 98.1],
      sparkStyle: 'line',
      note: 'Holding steady above 98% SLA across 19 registered MCP tools.',
    },
    {
      id: 'escalations',
      label: 'Human Escalations',
      sublabel: 'Paused for manual approval',
      current: '3.6%',
      previous: '3.1%',
      deltaPct: 16.1,
      invertPolarity: true,
      sparkline: [2.9, 3.0, 3.2, 3.3, 3.5, 3.7, 3.6],
      sparkStyle: 'bar',
      note: 'New billing-mutation guardrail added on Tuesday triggered extra reviews.',
    },
  ],
  '30d': [
    {
      id: 'runs',
      label: 'Completed Runs',
      sublabel: 'Autonomous & human-assisted',
      current: '412.6k',
      previous: '318.9k',
      deltaPct: 29.4,
      sparkline: [290, 310, 335, 355, 372, 395, 412],
      sparkStyle: 'bar',
      note: 'Monthly run volume crossed 400k following launch of CI autofix agent.',
    },
    {
      id: 'latency',
      label: 'Median Latency (p50)',
      sublabel: 'First token to tool finish',
      current: '1.29s',
      previous: '1.68s',
      deltaPct: -23.2,
      invertPolarity: true,
      sparkline: [1.74, 1.66, 1.59, 1.5, 1.41, 1.34, 1.29],
      sparkStyle: 'line',
      note: 'Regional edge routing + context pruning reduced median wait by 390ms.',
    },
    {
      id: 'cost',
      label: 'Cost per Resolved Task',
      sublabel: 'All models blended',
      current: '$0.040',
      previous: '$0.053',
      deltaPct: -24.5,
      invertPolarity: true,
      sparkline: [0.055, 0.052, 0.049, 0.046, 0.043, 0.041, 0.04],
      sparkStyle: 'line',
      note: 'Blended unit economics improved 24.5% month over month.',
    },
    {
      id: 'accuracy',
      label: 'Tool Call Accuracy',
      sublabel: 'Schema valid on first try',
      current: '97.9%',
      previous: '95.4%',
      deltaPct: 2.6,
      sparkline: [94.8, 95.5, 96.1, 96.8, 97.2, 97.6, 97.9],
      sparkStyle: 'line',
      note: 'Few-shot schema examples cut invalid argument errors in half.',
    },
    {
      id: 'escalations',
      label: 'Human Escalations',
      sublabel: 'Paused for manual approval',
      current: '3.4%',
      previous: '5.2%',
      deltaPct: -34.6,
      invertPolarity: true,
      sparkline: [5.5, 5.1, 4.7, 4.3, 3.9, 3.6, 3.4],
      sparkStyle: 'bar',
      note: 'Confidence calibration reduced unnecessary operator interrupts.',
    },
  ],
};

export default function ChangeSummaryDemo() {
  const [period, setPeriod] = useState<ChangePeriod>('24h');
  return <ChangeSummary period={period} onPeriodChange={setPeriod} rows={DATASET[period]} />;
}
