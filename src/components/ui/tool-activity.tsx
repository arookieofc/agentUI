import React, { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type ActivityToolId = 'search_docs' | 'code_exec' | 'sql_query' | 'web_fetch' | 'git_commit';

export interface ActivityDay {
  date: string;
  dayOfWeek: number;
  counts: Record<ActivityToolId, number>;
}

export interface ToolActivityProps {
  days?: ActivityDay[];
  className?: string;
}

const TOOL_CATALOG: Record<ActivityToolId, { label: string; brand: string; color: string }> = {
  search_docs: { label: 'search_docs', brand: 'notion', color: '#1d93d2' },
  code_exec: { label: 'code_exec', brand: 'terminal', color: '#7c3aed' },
  sql_query: { label: 'sql_query', brand: 'postgres', color: '#10b981' },
  web_fetch: { label: 'web_fetch', brand: 'browser', color: '#f59e0b' },
  git_commit: { label: 'git_commit', brand: 'github', color: '#dd0674' },
};

const TOOL_IDS = Object.keys(TOOL_CATALOG) as ActivityToolId[];

// Deterministic realistic 16-week (112-day) dataset
function buildDefaultDays(): ActivityDay[] {
  const days: ActivityDay[] = [];
  const end = new Date(2026, 3, 20); // Apr 20, 2026
  const totalDays = 112;

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const seed = (i * 2654435761) >>> 0;
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const quiet = !isWeekend ? (seed % 11 === 0) : (seed % 3 !== 0);

    const counts: Record<ActivityToolId, number> = {
      search_docs: 0,
      code_exec: 0,
      sql_query: 0,
      web_fetch: 0,
      git_commit: 0,
    };

    if (!quiet || i === 0) {
      const base = i === 0 ? 18 : 3 + (seed % 26);
      const dominantIdx = (seed >> 4) % TOOL_IDS.length;
      TOOL_IDS.forEach((tid, idx) => {
        const sub = ((seed >> (idx * 3 + 2)) & 7);
        if (idx === dominantIdx) {
          counts[tid] = Math.max(2, Math.round(base * 0.55));
        } else if (sub > 2) {
          counts[tid] = Math.round((sub / 10) * base * 0.45);
        }
      });
      if (i === 0) {
        counts.search_docs = 14;
        counts.code_exec = 9;
        counts.sql_query = 6;
        counts.web_fetch = 4;
        counts.git_commit = 3;
      }
    }

    const iso = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    days.push({
      date: iso,
      dayOfWeek: d.getDay(),
      counts,
    });
  }
  return days;
}

const DEFAULT_DAYS = buildDefaultDays();

export const ToolActivity: React.FC<ToolActivityProps> = ({
  days = DEFAULT_DAYS,
  className,
}) => {
  const [selectedTool, setSelectedTool] = useState<ActivityToolId | 'all'>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const summary = useMemo(() => {
    const getDayTotal = (day: ActivityDay) =>
      selectedTool === 'all'
        ? TOOL_IDS.reduce((a, k) => a + day.counts[k], 0)
        : day.counts[selectedTool];

    const totals = days.map(getDayTotal);
    const totalCalls = totals.reduce((a, b) => a + b, 0);
    const todayCalls = totals[totals.length - 1] ?? 0;
    const maxDay = Math.max(...totals, 1);

    const perToolTotals: Record<ActivityToolId, number> = {
      search_docs: 0,
      code_exec: 0,
      sql_query: 0,
      web_fetch: 0,
      git_commit: 0,
    };
    days.forEach((day) => {
      TOOL_IDS.forEach((tid) => {
        perToolTotals[tid] += day.counts[tid];
      });
    });

    return { totals, totalCalls, todayCalls, maxDay, perToolTotals };
  }, [days, selectedTool]);

  // Organize into 16 weekly columns of 7 rows
  const weeks = useMemo(() => {
    const cols: { day: ActivityDay; index: number }[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7).map((day, offset) => ({ day, index: i + offset })));
    }
    return cols;
  }, [days]);

  const hoveredDay = hoveredIdx !== null ? days[hoveredIdx] : null;
  const hoveredTotal = hoveredIdx !== null ? summary.totals[hoveredIdx] : 0;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header Metrics */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="grid" size={16} color="#1d93d2" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
              Tool Activity
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              16-week daily invocation density by tool
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-subtle)]">
              Today
            </div>
            <div className="text-[20px] font-semibold tracking-tight text-[var(--text)] tabular-nums leading-tight">
              {summary.todayCalls}
            </div>
          </div>
          <div className="h-7 w-px bg-[var(--border)]" />
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-subtle)]">
              Total calls
            </div>
            <div className="text-[20px] font-semibold tracking-tight text-[var(--text)] tabular-nums leading-tight">
              {formatCompactNumber(summary.totalCalls)}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedTool('all')}
          className={cn(
            'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
            selectedTool === 'all'
              ? 'border-[var(--text)] bg-[var(--text)] text-[var(--primary-fg)]'
              : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
          )}
        >
          All tools
        </button>
        {TOOL_IDS.map((tid) => {
          const meta = TOOL_CATALOG[tid];
          const active = selectedTool === tid;
          return (
            <button
              key={tid}
              type="button"
              onClick={() => setSelectedTool(active ? 'all' : tid)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer',
                active
                  ? 'border-[var(--text)] bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <BrandLogo name={meta.brand} size={14} className="text-[var(--text)]" />
              <span>{meta.label}</span>
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: meta.color }}
              />
              <span className="text-[10px] text-[var(--text-subtle)] tabular-nums">
                {summary.perToolTotals[tid]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dot Matrix Field */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3">
        <div className="flex items-stretch gap-2">
          {/* Weekday labels */}
          <div className="flex flex-col justify-between py-0.5 text-[9.5px] font-mono text-[var(--text-subtle)] select-none">
            <span>Sun</span>
            <span>Tue</span>
            <span>Thu</span>
            <span>Sat</span>
          </div>

          {/* 16 columns × 7 dots */}
          <div className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5 flex-1 items-center">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5 items-center">
                {week.map(({ day, index }) => {
                  const val = summary.totals[index];
                  const ratio = val / summary.maxDay;

                  // Determine dot color: selected tool or dominant tool that day
                  let dotColor = 'var(--muted-bg)';
                  let opacity = 1;
                  if (val > 0) {
                    if (selectedTool !== 'all') {
                      dotColor = TOOL_CATALOG[selectedTool].color;
                    } else {
                      let best: ActivityToolId = TOOL_IDS[0];
                      let bestVal = -1;
                      for (const tid of TOOL_IDS) {
                        if (day.counts[tid] > bestVal) {
                          bestVal = day.counts[tid];
                          best = tid;
                        }
                      }
                      dotColor = TOOL_CATALOG[best].color;
                    }
                    opacity = 0.28 + Math.min(1, ratio) * 0.72;
                  }

                  const isHovered = hoveredIdx === index;

                  return (
                    <button
                      key={index}
                      type="button"
                      onMouseEnter={() => setHoveredIdx(index)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(index)}
                      onBlur={() => setHoveredIdx(null)}
                      aria-label={`${day.date}: ${val} tool calls`}
                      className={cn(
                        'h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full transition-transform duration-150 cursor-pointer',
                        isHovered && 'scale-125 ring-2 ring-offset-1 ring-offset-[var(--card)] ring-[var(--text)]'
                      )}
                      style={{
                        backgroundColor: dotColor,
                        opacity,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Intensity key */}
        <div className="mt-3 pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--text-subtle)]">
          <span>Jan – Apr 2026</span>
          <div className="flex items-center gap-1.5">
            <span>Less</span>
            {[0.2, 0.42, 0.68, 0.96].map((op) => (
              <span
                key={op}
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor:
                    selectedTool === 'all' ? '#1d93d2' : TOOL_CATALOG[selectedTool].color,
                  opacity: op,
                }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      {/* Hover Tooltip Bar */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px] min-h-[38px]">
        {hoveredDay ? (
          <>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[var(--text)]">{hoveredDay.date}</span>
              <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                {hoveredTotal} {hoveredTotal === 1 ? 'call' : 'calls'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {TOOL_IDS.filter((tid) => hoveredDay.counts[tid] > 0).map((tid) => (
                <span
                  key={tid}
                  className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-[var(--text-muted)]"
                >
                  <BrandLogo
                    name={TOOL_CATALOG[tid].brand}
                    size={14}
                    className="text-[var(--text)]"
                  />
                  {TOOL_CATALOG[tid].label}:{' '}
                  <strong className="text-[var(--text)]">{hoveredDay.counts[tid]}</strong>
                </span>
              ))}
              {hoveredTotal === 0 && (
                <span className="text-[var(--text-subtle)]">No tool invocations</span>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Activity className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
            <span>Hover any day dot to inspect exact per-tool call breakdown.</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default function ToolActivityDemo() {
  return <ToolActivity />;
}
