import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface UsageCategory {
  id: string;
  label: string;
  credits: number;
  color: string;
}

export interface UsageMeterProps {
  planName?: string;
  limit: number;
  categories: UsageCategory[];
  dailyBurn?: number[];
  resetsInDays?: number;
  onUpgrade?: () => void;
  className?: string;
}

export const UsageMeter: React.FC<UsageMeterProps> = ({
  planName = 'Team Plan',
  limit,
  categories,
  dailyBurn = [4200, 4800, 5100, 4900, 5800, 6200, 6600, 6900, 7400, 7900, 8200, 8600],
  resetsInDays = 6,
  onUpgrade,
  className,
}) => {
  const uid = useId().replace(/:/g, '');
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [upgradedNotice, setUpgradedNotice] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const totalUsed = useMemo(
    () => categories.reduce((acc, c) => acc + c.credits, 0),
    [categories]
  );
  const pct = limit > 0 ? (totalUsed / limit) * 100 : 0;
  const remaining = Math.max(0, limit - totalUsed);
  const overage = Math.max(0, totalUsed - limit);

  // Escalation tiers for the Upgrade button softly speaking up
  const tier: 'calm' | 'warming' | 'approaching' | 'over' =
    pct >= 100 ? 'over' : pct >= 82 ? 'approaching' : pct >= 65 ? 'warming' : 'calm';

  // Daily burn sparkline geometry
  const sparkPath = useMemo(() => {
    if (dailyBurn.length < 2) return { line: '', area: '' };
    const w = 132;
    const h = 30;
    const min = Math.min(...dailyBurn);
    const max = Math.max(...dailyBurn);
    const span = Math.max(max - min, 1);
    const pts = dailyBurn.map((v, i) => ({
      x: (i / (dailyBurn.length - 1)) * w,
      y: 4 + (h - 8) - ((v - min) / span) * (h - 8),
    }));
    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${w} ${h} L 0 ${h} Z`;
    return { line, area };
  }, [dailyBurn]);

  const sparkColor =
    tier === 'over' ? '#dd0674' : tier === 'approaching' ? '#f59e0b' : '#1d93d2';

  const handleUpgradeClick = () => {
    setUpgradedNotice(true);
    onUpgrade?.();
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setUpgradedNotice(false), 2200);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)] transition-colors duration-300',
        tier === 'over'
          ? 'border-rose-500/45'
          : tier === 'approaching'
            ? 'border-amber-500/40'
            : 'border-[var(--border)]',
        className
      )}
    >
      {/* Top Row: Plan & Upgrade Button that softly speaks up */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
              AI Credits
            </h3>
            <span className="rounded-full border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
              {planName}
            </span>
            {tier === 'over' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-medium text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-3 w-3" />
                Over limit
              </span>
            )}
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
            <span
              className={cn(
                'text-[22px] font-semibold tracking-tight',
                tier === 'over' ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--text)]'
              )}
            >
              {totalUsed.toLocaleString()}
            </span>
            <span className="text-[13px] text-[var(--text-muted)]">
              / {limit.toLocaleString()} credits
            </span>
          </div>
        </div>

        {/* Dynamic Upgrade CTA */}
        <button
          type="button"
          onClick={handleUpgradeClick}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all duration-300',
            tier === 'calm' &&
              'border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]',
            tier === 'warming' &&
              'border border-[#1d93d2]/35 bg-[var(--accent-soft)] text-[#1d93d2] hover:bg-[#1d93d2]/15',
            tier === 'approaching' &&
              'aui-btn-primary ring-2 ring-amber-500/30',
            tier === 'over' &&
              'bg-[#dd0674] text-white shadow-sm ring-2 ring-[#dd0674]/30 hover:brightness-110'
          )}
        >
          {upgradedNotice ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Pro plan previewed
            </>
          ) : (
            <>
              {(tier === 'approaching' || tier === 'over') && (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {tier === 'over'
                  ? 'Add credits now'
                  : tier === 'approaching'
                    ? 'Upgrade to Pro'
                    : 'Upgrade'}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Stacked Multi-Category Credits Bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[11.5px] tabular-nums">
          <span className="text-[var(--text-muted)]">
            {tier === 'over'
              ? `${overage.toLocaleString()} credits over monthly quota`
              : `${remaining.toLocaleString()} credits remaining · resets in ${resetsInDays}d`}
          </span>
          <span
            className={cn(
              'font-mono font-semibold',
              tier === 'over'
                ? 'text-rose-600 dark:text-rose-400'
                : tier === 'approaching'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[var(--text)]'
            )}
          >
            {pct.toFixed(1)}%
          </span>
        </div>

        <div className="mt-1.5 relative h-3 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden p-[2px]">
          <div
            className="flex h-full gap-[2px] transition-all duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
          >
            {categories.map((cat, idx) => {
              const segPct = totalUsed > 0 ? (cat.credits / totalUsed) * 100 : 0;
              const isHovered = hoveredCat === cat.id;
              return (
                <div
                  key={cat.id}
                  onMouseEnter={() => setHoveredCat(cat.id)}
                  onMouseLeave={() => setHoveredCat(null)}
                  style={{
                    width: `${segPct}%`,
                    backgroundColor: cat.color,
                  }}
                  className={cn(
                    'h-full transition-opacity duration-200 cursor-pointer',
                    idx === 0 && 'rounded-l-full',
                    idx === categories.length - 1 && 'rounded-r-full',
                    hoveredCat && !isHovered && 'opacity-35'
                  )}
                  title={`${cat.label}: ${cat.credits.toLocaleString()} credits`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Breakdown Grid + Daily Burn Sparkline */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-3 rounded-[var(--radius-preview)] border border-[var(--panel-stroke)] bg-[var(--preview)] p-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          {categories.map((cat) => {
            const share = totalUsed > 0 ? (cat.credits / totalUsed) * 100 : 0;
            const isHovered = hoveredCat === cat.id;
            return (
              <div
                key={cat.id}
                onMouseEnter={() => setHoveredCat(cat.id)}
                onMouseLeave={() => setHoveredCat(null)}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-md px-1.5 py-1 transition-colors cursor-default',
                  isHovered && 'bg-[var(--hover-bg)]'
                )}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="h-2 w-2 rounded-xs shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="truncate text-[11.5px] font-medium text-[var(--text)]">
                    {cat.label}
                  </span>
                </div>
                <div className="text-right font-mono text-[11px] tabular-nums shrink-0">
                  <span className="text-[var(--text)]">
                    {cat.credits.toLocaleString()}
                  </span>
                  <span className="ml-1 text-[10px] text-[var(--text-subtle)]">
                    {share.toFixed(0)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Daily Sparkline */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 border-t sm:border-t-0 sm:border-l border-[var(--border)] pt-2.5 sm:pt-0 sm:pl-3.5">
          <div className="text-[10.5px] font-medium text-[var(--text-muted)]">
            Daily burn velocity
          </div>
          <svg
            viewBox="0 0 132 30"
            className="h-[30px] w-[132px] overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${uid}-burn`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={sparkColor} stopOpacity="0.25" />
                <stop offset="100%" stopColor={sparkColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={sparkPath.area} fill={`url(#${uid}-burn)`} />
            <path
              d={sparkPath.line}
              fill="none"
              stroke={sparkColor}
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Contextual Soft Nudge Banner when Approaching or Over Limit */}
      {(tier === 'approaching' || tier === 'over') && (
        <div
          className={cn(
            'mt-3 flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11.5px] animate-aui-fade-up',
            tier === 'over'
              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
          )}
        >
          <span>
            {tier === 'over'
              ? 'Quota exceeded — background agents are throttled until credits are added.'
              : `At current velocity, you'll reach 100% in ~2 days before your cycle resets.`}
          </span>
        </div>
      )}
    </div>
  );
};

const LIMIT = 100_000;
const BASE_WEIGHTS = [
  { id: 'agents', label: 'Agents', ratio: 0.46, color: '#1d93d2' },
  { id: 'chat', label: 'Chat', ratio: 0.27, color: '#8b5cf6' },
  { id: 'embeddings', label: 'Embeddings', ratio: 0.16, color: '#10b981' },
  { id: 'eval', label: 'Eval', ratio: 0.11, color: '#f59e0b' },
];

export default function UsageMeterDemo() {
  const [usedCredits, setUsedCredits] = useState(84_200);

  const categories = useMemo<UsageCategory[]>(() => {
    let allocated = 0;
    return BASE_WEIGHTS.map((w, idx) => {
      const credits =
        idx === BASE_WEIGHTS.length - 1
          ? Math.max(0, usedCredits - allocated)
          : Math.round(usedCredits * w.ratio);
      allocated += credits;
      return { id: w.id, label: w.label, credits, color: w.color };
    });
  }, [usedCredits]);

  const dailyBurn = useMemo(() => {
    const scale = usedCredits / 84_200;
    return [4200, 4800, 5100, 4900, 5800, 6200, 6600, 6900, 7400, 7900, 8200, 8600].map(
      (n) => Math.round(n * Math.max(0.25, scale))
    );
  }, [usedCredits]);

  return (
    <div className="w-full space-y-3">
      <UsageMeter
        limit={LIMIT}
        categories={categories}
        dailyBurn={dailyBurn}
      />

      {/* Interactive Quota Simulator Slider + Presets */}
      <div className="rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--panel)] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-[var(--text)]">
            Simulate credit usage
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {[
              { label: '35% Calm', val: 35_000 },
              { label: '84.2% Default', val: 84_200 },
              { label: '95% Near limit', val: 95_000 },
              { label: '106% Over', val: 106_000 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setUsedCredits(preset.val)}
                className={cn(
                  'rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors tabular-nums',
                  usedCredits === preset.val
                    ? 'border-[#1d93d2]/45 bg-[var(--accent-soft)] text-[#1d93d2]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="range"
          min={8000}
          max={115000}
          step={200}
          value={usedCredits}
          onChange={(e) => setUsedCredits(Number(e.target.value))}
          aria-label="Simulate credit usage"
          className="w-full accent-[#1d93d2] cursor-pointer"
        />
      </div>
    </div>
  );
}
