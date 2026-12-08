import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn, formatCost } from '../../lib/utils';

export type CompactPeriod = '7d' | '30d' | '90d';

export interface BreakdownPart {
  id: string;
  label: string;
  value: number;
  color: string;
  meta?: string;
}

export interface CompactBreakdownProps {
  title?: string;
  period: CompactPeriod;
  onPeriodChange?: (p: CompactPeriod) => void;
  parts: BreakdownPart[];
  formatValue?: (val: number) => string;
  className?: string;
}

function useAnimatedNumber(target: number, durationMs = 340): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const startVal = prevRef.current;
    const diff = target - startVal;
    if (Math.abs(diff) < 0.001) {
      setDisplay(target);
      prevRef.current = target;
      return;
    }

    let rafId = 0;
    const started = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + diff * eased;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevRef.current = target;
    };
  }, [target, durationMs]);

  return display;
}

export const CompactBreakdown: React.FC<CompactBreakdownProps> = ({
  title = 'Spend by Capability',
  period,
  onPeriodChange,
  parts,
  formatValue = formatCost,
  className,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...parts].sort((a, b) => b.value - a.value),
    [parts]
  );

  const total = useMemo(
    () => parts.reduce((sum, p) => sum + p.value, 0),
    [parts]
  );

  const animatedTotal = useAnimatedNumber(total, 360);

  return (
    <div
      className={cn(
        'w-full max-w-md rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-medium text-[var(--text-muted)]">{title}</div>
          <div className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--text)] tabular-nums">
            {formatValue(animatedTotal)}
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          {(['7d', '30d', '90d'] as CompactPeriod[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPeriodChange?.(p)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium transition-colors tabular-nums',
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

      {/* Gliding Segmented Proportional Bar */}
      <div
        className="mt-4 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--muted-bg)] p-0.5"
        role="img"
        aria-label="Proportional breakdown bar"
      >
        {sorted.map((part) => {
          const share = total > 0 ? (part.value / total) * 100 : 0;
          const isDimmed = hoveredId !== null && hoveredId !== part.id;
          return (
            <div
              key={part.id}
              onMouseEnter={() => setHoveredId(part.id)}
              onMouseLeave={() => setHoveredId(null)}
              title={`${part.label}: ${formatValue(part.value)} (${share.toFixed(1)}%)`}
              className="h-full cursor-pointer rounded-full"
              style={{
                width: `${share}%`,
                backgroundColor: part.color,
                opacity: isDimmed ? 0.28 : 1,
                transition: 'width 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
              }}
            />
          );
        })}
      </div>

      {/* Dynamically Reordered Ranked Rows */}
      <div className="mt-4 space-y-1">
        {sorted.map((part, rank) => {
          const share = total > 0 ? (part.value / total) * 100 : 0;
          const isHovered = hoveredId === part.id;
          const isDimmed = hoveredId !== null && hoveredId !== part.id;

          return (
            <div
              key={part.id}
              onMouseEnter={() => setHoveredId(part.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                'flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition-all duration-200',
                isHovered ? 'bg-[var(--preview)]' : 'hover:bg-[var(--hover-bg)]',
                isDimmed && 'opacity-45'
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-3.5 font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
                  {rank + 1}
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: part.color }}
                />
                <span className="truncate font-medium text-[var(--text)]">{part.label}</span>
                {part.meta && (
                  <span className="hidden truncate text-[10px] text-[var(--text-subtle)] sm:inline">
                    {part.meta}
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
                <span className="font-mono font-medium text-[var(--text)]">
                  {formatValue(part.value)}
                </span>
                <span className="w-10 text-right text-[11px] text-[var(--text-muted)]">
                  {share.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PERIOD_DATA: Record<CompactPeriod, BreakdownPart[]> = {
  '7d': [
    { id: 'code', label: 'Code Synthesis', value: 482.4, color: '#1d93d2', meta: 'PRs & edits' },
    { id: 'search', label: 'Retrieval & RAG', value: 214.8, color: '#10b981', meta: 'vector index' },
    { id: 'evals', label: 'Eval Harness', value: 168.2, color: '#7c3aed', meta: 'CI benchmarks' },
    { id: 'vision', label: 'UI Inspection', value: 94.6, color: '#f59e0b', meta: 'screenshots' },
  ],
  '30d': [
    { id: 'code', label: 'Code Synthesis', value: 1620.5, color: '#1d93d2', meta: 'PRs & edits' },
    { id: 'evals', label: 'Eval Harness', value: 1940.0, color: '#7c3aed', meta: 'CI benchmarks' },
    { id: 'search', label: 'Retrieval & RAG', value: 890.2, color: '#10b981', meta: 'vector index' },
    { id: 'vision', label: 'UI Inspection', value: 412.8, color: '#f59e0b', meta: 'screenshots' },
  ],
  '90d': [
    { id: 'search', label: 'Retrieval & RAG', value: 5820.0, color: '#10b981', meta: 'vector index' },
    { id: 'code', label: 'Code Synthesis', value: 4910.4, color: '#1d93d2', meta: 'PRs & edits' },
    { id: 'evals', label: 'Eval Harness', value: 3640.7, color: '#7c3aed', meta: 'CI benchmarks' },
    { id: 'vision', label: 'UI Inspection', value: 1480.9, color: '#f59e0b', meta: 'screenshots' },
  ],
};

export default function CompactBreakdownDemo() {
  const [period, setPeriod] = useState<CompactPeriod>('7d');

  return (
    <div className="flex w-full justify-center">
      <CompactBreakdown
        title="Model Spend Split"
        period={period}
        onPeriodChange={setPeriod}
        parts={PERIOD_DATA[period]}
      />
    </div>
  );
}
