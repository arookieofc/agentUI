import React, { useMemo, useState } from 'react';
import { AlertTriangle, Sliders } from 'lucide-react';
import { cn, formatCompactNumber, formatCost } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type ModelKey = 'claude' | 'gpt5' | 'mini';

export interface TokenBudgetRun {
  id: string;
  label: string;
  model: ModelKey;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
}

export interface TokenBudgetProps {
  runs?: TokenBudgetRun[];
  initialBudget?: number;
  className?: string;
}

const MODEL_META: Record<ModelKey, { name: string; brand: string; color: string }> = {
  claude: { name: 'Claude 3.7', brand: 'claude', color: '#1d93d2' },
  gpt5: { name: 'GPT-5', brand: 'gpt-5', color: '#7c3aed' },
  mini: { name: 'Gemini Flash', brand: 'gemini', color: '#10b981' },
};

const OVERFLOW_PINK = '#dd0674';

const DEFAULT_RUNS: TokenBudgetRun[] = [
  { id: 'r-101', label: '#101', model: 'claude', promptTokens: 28400, completionTokens: 6800, costUsd: 0.14 },
  { id: 'r-102', label: '#102', model: 'mini', promptTokens: 14200, completionTokens: 4100, costUsd: 0.02 },
  { id: 'r-103', label: '#103', model: 'gpt5', promptTokens: 41200, completionTokens: 13600, costUsd: 0.29 },
  { id: 'r-104', label: '#104', model: 'claude', promptTokens: 32500, completionTokens: 8900, costUsd: 0.18 },
  { id: 'r-105', label: '#105', model: 'mini', promptTokens: 18600, completionTokens: 5400, costUsd: 0.03 },
  { id: 'r-106', label: '#106', model: 'claude', promptTokens: 48200, completionTokens: 15900, costUsd: 0.31 },
  { id: 'r-107', label: '#107', model: 'gpt5', promptTokens: 36100, completionTokens: 10200, costUsd: 0.24 },
  { id: 'r-108', label: '#108', model: 'mini', promptTokens: 21400, completionTokens: 6100, costUsd: 0.04 },
  { id: 'r-109', label: '#109', model: 'claude', promptTokens: 39800, completionTokens: 9600, costUsd: 0.21 },
  { id: 'r-110', label: '#110', model: 'gpt5', promptTokens: 54300, completionTokens: 17400, costUsd: 0.41 },
  { id: 'r-111', label: '#111', model: 'mini', promptTokens: 16900, completionTokens: 4900, costUsd: 0.03 },
  { id: 'r-112', label: '#112', model: 'claude', promptTokens: 33400, completionTokens: 8200, costUsd: 0.17 },
  { id: 'r-113', label: '#113', model: 'gpt5', promptTokens: 45100, completionTokens: 12100, costUsd: 0.33 },
  { id: 'r-114', label: '#114', model: 'mini', promptTokens: 19300, completionTokens: 5200, costUsd: 0.03 },
  { id: 'r-115', label: '#115', model: 'claude', promptTokens: 37200, completionTokens: 11100, costUsd: 0.22 },
  { id: 'r-116', label: '#116', model: 'gpt5', promptTokens: 49800, completionTokens: 18400, costUsd: 0.39 },
  { id: 'r-117', label: '#117', model: 'claude', promptTokens: 29100, completionTokens: 7800, costUsd: 0.15 },
  { id: 'r-118', label: '#118', model: 'mini', promptTokens: 23800, completionTokens: 7200, costUsd: 0.04 },
];

export const TokenBudget: React.FC<TokenBudgetProps> = ({
  runs = DEFAULT_RUNS,
  initialBudget = 50_000,
  className,
}) => {
  const [budgetLimit, setBudgetLimit] = useState(initialBudget);
  const [modelFilter, setModelFilter] = useState<ModelKey | 'all'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleRuns = useMemo(
    () => (modelFilter === 'all' ? runs : runs.filter((r) => r.model === modelFilter)),
    [runs, modelFilter]
  );

  const stats = useMemo(() => {
    const totals = visibleRuns.map((r) => r.promptTokens + r.completionTokens);
    const sum = totals.reduce((a, b) => a + b, 0);
    const avg = visibleRuns.length > 0 ? Math.round(sum / visibleRuns.length) : 0;
    const maxVal = Math.max(budgetLimit * 1.25, ...totals, 10_000);
    const overCount = totals.filter((t) => t > budgetLimit).length;
    const totalOverflow = totals.reduce((a, t) => a + Math.max(0, t - budgetLimit), 0);
    return { avg, maxVal, overCount, totalOverflow };
  }, [visibleRuns, budgetLimit]);

  const hoveredRun = useMemo(
    () => visibleRuns.find((r) => r.id === hoveredId) ?? null,
    [visibleRuns, hoveredId]
  );

  // Chart geometry
  const W = 640;
  const H = 200;
  const padL = 44;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yForValue = (val: number) => padT + plotH - (val / stats.maxVal) * plotH;
  const limitY = yForValue(budgetLimit);

  const barStep = plotW / Math.max(visibleRuns.length, 1);
  const barW = Math.min(24, Math.max(10, barStep * 0.62));

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top KPI + Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <AgentPixelMark variant="orbit" size={15} color="#1d93d2" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Avg Tokens / Run
            </span>
            {stats.overCount > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums"
                style={{
                  backgroundColor: 'rgba(221, 6, 116, 0.12)',
                  color: OVERFLOW_PINK,
                }}
              >
                <AlertTriangle className="h-3 w-3" />
                {stats.overCount} over limit
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-[28px] font-semibold tracking-tight text-[var(--text)] tabular-nums leading-none">
              {formatCompactNumber(stats.avg)}
            </span>
            <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
              vs {formatCompactNumber(budgetLimit)} limit
            </span>
          </div>
        </div>

        {/* Budget slider + model filter */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px]">
            <Sliders className="h-3 w-3 text-[var(--text-muted)]" />
            <span className="text-[var(--text-muted)]">Limit</span>
            <input
              type="range"
              min={25000}
              max={75000}
              step={2500}
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(Number(e.target.value))}
              className="w-24 accent-[#dd0674] cursor-pointer"
              aria-label="Token budget limit"
            />
            <span className="w-10 text-right font-mono font-semibold tabular-nums text-[var(--text)]">
              {formatCompactNumber(budgetLimit)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setModelFilter('all')}
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer border',
                modelFilter === 'all'
                  ? 'border-[var(--text)] bg-[var(--text)] text-[var(--primary-fg)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              All
            </button>
            {(Object.keys(MODEL_META) as ModelKey[]).map((key) => {
              const meta = MODEL_META[key];
              const active = modelFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setModelFilter(active ? 'all' : key)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer border',
                    active
                      ? 'border-[var(--text)] bg-[var(--card)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  )}
                >
                  <BrandLogo name={meta.brand} size={14} className="text-[var(--text)]" />
                  <span>{meta.name}</span>
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                </button>
              );
            })}
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: OVERFLOW_PINK }}
              />
              Overflow
            </span>
          </div>
        </div>
      </div>

      {/* SVG Bar Chart */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2.5">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Per-run token usage against budget limit"
        >
          {/* Horizontal gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const val = Math.round(stats.maxVal * ratio);
            const y = yForValue(val);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--text-subtle)"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {formatCompactNumber(val)}
                </text>
              </g>
            );
          })}

          {/* Vertical run bars */}
          {visibleRuns.map((run, idx) => {
            const total = run.promptTokens + run.completionTokens;
            const within = Math.min(total, budgetLimit);
            const overflow = Math.max(0, total - budgetLimit);

            const cx = padL + idx * barStep + barStep / 2;
            const x = cx - barW / 2;
            const baseY = yForValue(0);
            const withinY = yForValue(within);
            const withinH = Math.max(2, baseY - withinY);

            const totalY = yForValue(total);
            const overflowH = overflow > 0 ? Math.max(2, withinY - totalY) : 0;

            const isHovered = hoveredId === run.id;
            const isDimmed = hoveredId !== null && !isHovered;
            const modelColor = MODEL_META[run.model].color;

            return (
              <g
                key={run.id}
                onMouseEnter={() => setHoveredId(run.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
                opacity={isDimmed ? 0.35 : 1}
                style={{ transition: 'opacity 140ms ease' }}
              >
                {/* Invisible hit column */}
                <rect
                  x={padL + idx * barStep}
                  y={padT}
                  width={barStep}
                  height={plotH + padB}
                  fill="transparent"
                />

                {/* Hover column highlight */}
                {isHovered && (
                  <rect
                    x={x - 3}
                    y={padT}
                    width={barW + 6}
                    height={plotH}
                    rx="4"
                    fill="var(--muted-bg)"
                  />
                )}

                {/* Normal budget segment */}
                <rect
                  x={x}
                  y={withinY}
                  width={barW}
                  height={withinH}
                  rx={overflow > 0 ? 0 : 4}
                  fill={modelColor}
                  fillOpacity={isHovered ? 1 : 0.86}
                />

                {/* Overflow segment above dashed limit painted crisp pink */}
                {overflow > 0 && (
                  <rect
                    x={x}
                    y={totalY}
                    width={barW}
                    height={overflowH}
                    rx="4"
                    fill={OVERFLOW_PINK}
                  />
                )}

                {/* X-axis run label (every 2nd when dense) */}
                {(visibleRuns.length <= 12 || idx % 2 === 0 || isHovered) && (
                  <text
                    x={cx}
                    y={H - 8}
                    textAnchor="middle"
                    fill={isHovered ? 'var(--text)' : 'var(--text-subtle)'}
                    fontWeight={isHovered ? 600 : 400}
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                  >
                    {run.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Horizontal dashed budget limit line */}
          <line
            x1={padL}
            x2={W - padR}
            y1={limitY}
            y2={limitY}
            stroke={OVERFLOW_PINK}
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          <rect
            x={W - padR - 86}
            y={limitY - 17}
            width="84"
            height="15"
            rx="7.5"
            fill="var(--card)"
            stroke={OVERFLOW_PINK}
            strokeWidth="1"
          />
          <text
            x={W - padR - 44}
            y={limitY - 6.5}
            textAnchor="middle"
            fill={OVERFLOW_PINK}
            fontSize="8.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            LIMIT {formatCompactNumber(budgetLimit)}
          </text>
        </svg>
      </div>

      {/* Hover Readout Strip */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px]">
        {hoveredRun ? (
          (() => {
            const total = hoveredRun.promptTokens + hoveredRun.completionTokens;
            const overflow = Math.max(0, total - budgetLimit);
            const meta = MODEL_META[hoveredRun.model];
            return (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-[var(--text)]">
                    Run {hoveredRun.label}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-medium text-[var(--text)]">
                    <BrandLogo name={meta.brand} size={14} className="text-[var(--text)]" />
                    {meta.name}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--text-muted)]">
                    In {formatCompactNumber(hoveredRun.promptTokens)} · Out{' '}
                    {formatCompactNumber(hoveredRun.completionTokens)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono tabular-nums">
                  <span className="font-semibold text-[var(--text)]">
                    {formatCompactNumber(total)} tok
                  </span>
                  <span className="text-[var(--text-muted)]">
                    {formatCost(hoveredRun.costUsd)}
                  </span>
                  {overflow > 0 ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'rgba(221, 6, 116, 0.14)',
                        color: OVERFLOW_PINK,
                      }}
                    >
                      +{formatCompactNumber(overflow)} over
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      Within budget
                    </span>
                  )}
                </div>
              </>
            );
          })()
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full text-[var(--text-muted)]">
            <span>Hover any run bar to inspect prompt/completion split and overflow.</span>
            <span className="font-mono text-[10px] tabular-nums">
              Total overflow:{' '}
              <strong style={{ color: stats.totalOverflow > 0 ? OVERFLOW_PINK : undefined }}>
                {formatCompactNumber(stats.totalOverflow)} tok
              </strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default function TokenBudgetDemo() {
  return <TokenBudget />;
}
