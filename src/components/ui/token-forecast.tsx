import React, { useId, useMemo, useState } from 'react';
import { Sparkles, TrendingUp } from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { BrandLogo } from '../../lib/brand-logos';

export interface ForecastPoint {
  week: string;
  actual?: number; // historical actual tokens
  projected?: number; // median projection
  low50?: number;
  high50?: number;
  low90?: number;
  high90?: number;
  modelJoined?: string;
}

export interface TokenForecastProps {
  data: ForecastPoint[];
  title?: string;
  subtitle?: string;
  className?: string;
}

export const TokenForecast: React.FC<TokenForecastProps> = ({
  data,
  title = 'Weekly Token Forecast',
  subtitle = 'Historical burn rate with 50% likely and 90% possible projection bands',
  className,
}) => {
  const uid = useId().replace(/:/g, '');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const svgW = 580;
  const svgH = 224;
  const padL = 40;
  const padR = 16;
  const padT = 26;
  const padB = 28;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;

  const modelJoinIdx = useMemo(
    () => data.findIndex((d) => Boolean(d.modelJoined)),
    [data]
  );

  const lastActualIdx = useMemo(() => {
    let idx = -1;
    data.forEach((d, i) => {
      if (d.actual !== undefined) idx = i;
    });
    return idx;
  }, [data]);

  const maxY = useMemo(() => {
    let m = 1;
    data.forEach((d) => {
      if (d.actual !== undefined) m = Math.max(m, d.actual);
      if (d.high90 !== undefined) m = Math.max(m, d.high90);
      if (d.projected !== undefined) m = Math.max(m, d.projected);
    });
    return m * 1.12;
  }, [data]);

  const xOf = (i: number) =>
    padL + (data.length > 1 ? (i / (data.length - 1)) * chartW : 0);
  const yOf = (val: number) => padT + chartH - (val / maxY) * chartH;

  // Split historical line into pre-join (blue) and post-join (pink #dd0674)
  const paths = useMemo(() => {
    const splitAt = modelJoinIdx >= 0 ? modelJoinIdx : lastActualIdx;
    const prePoints: string[] = [];
    const postPoints: string[] = [];

    for (let i = 0; i <= lastActualIdx; i++) {
      const val = data[i]?.actual;
      if (val === undefined) continue;
      const coord = `${xOf(i).toFixed(1)} ${yOf(val).toFixed(1)}`;
      if (i <= splitAt) {
        prePoints.push(`${prePoints.length === 0 ? 'M' : 'L'} ${coord}`);
      }
      if (i >= splitAt) {
        postPoints.push(`${postPoints.length === 0 ? 'M' : 'L'} ${coord}`);
      }
    }

    // Forecast median + 50% / 90% polygons anchored at lastActualIdx
    const forecastStart = Math.max(0, lastActualIdx);
    const medianParts: string[] = [];
    const upper90: string[] = [];
    const lower90: string[] = [];
    const upper50: string[] = [];
    const lower50: string[] = [];

    for (let i = forecastStart; i < data.length; i++) {
      const pt = data[i];
      const base = pt.actual ?? pt.projected ?? 0;
      const hi90 = pt.high90 ?? base;
      const lo90 = pt.low90 ?? base;
      const hi50 = pt.high50 ?? base;
      const lo50 = pt.low50 ?? base;
      const x = xOf(i).toFixed(1);

      medianParts.push(`${medianParts.length === 0 ? 'M' : 'L'} ${x} ${yOf(base).toFixed(1)}`);
      upper90.push(`${x} ${yOf(hi90).toFixed(1)}`);
      lower90.unshift(`${x} ${yOf(lo90).toFixed(1)}`);
      upper50.push(`${x} ${yOf(hi50).toFixed(1)}`);
      lower50.unshift(`${x} ${yOf(lo50).toFixed(1)}`);
    }

    const fan90 =
      upper90.length > 1 ? `M ${upper90.join(' L ')} L ${lower90.join(' L ')} Z` : '';
    const fan50 =
      upper50.length > 1 ? `M ${upper50.join(' L ')} L ${lower50.join(' L ')} Z` : '';

    return {
      preLine: prePoints.join(' '),
      postLine: postPoints.join(' '),
      medianLine: medianParts.join(' '),
      fan90,
      fan50,
    };
  }, [data, lastActualIdx, modelJoinIdx, maxY]);

  const inspectedIdx = hoveredIdx ?? data.length - 1;
  const inspected = data[inspectedIdx];
  const isInspectedForecast = inspected && inspected.actual === undefined;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
    val: maxY * frac,
    y: padT + chartH * (1 - frac),
  }));

  const handleSvgMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * svgW;
    const clamped = Math.max(padL, Math.min(svgW - padR, relX));
    const idx = Math.round(((clamped - padL) / chartW) * (data.length - 1));
    setHoveredIdx(Math.max(0, Math.min(data.length - 1, idx)));
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold tracking-tight text-[var(--text)]">
            {title}
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{subtitle}</p>
        </div>

        {/* Live Inspector Pill */}
        {inspected && (
          <div className="rounded-lg border border-[var(--panel-stroke)] bg-[var(--preview)] px-2.5 py-1.5 text-right">
            <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span className="font-medium text-[var(--text)]">{inspected.week}</span>
              <span>·</span>
              <span
                className={cn(
                  'font-medium',
                  isInspectedForecast
                    ? 'text-[#dd0674]'
                    : inspectedIdx >= modelJoinIdx && modelJoinIdx >= 0
                      ? 'text-[#dd0674]'
                      : 'text-[#1d93d2]'
                )}
              >
                {isInspectedForecast ? 'Forecast' : 'Actual'}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[13px] font-semibold text-[var(--text)] tabular-nums">
              {formatCompactNumber(
                Math.round(inspected.actual ?? inspected.projected ?? 0)
              )}{' '}
              <span className="text-[10.5px] font-normal text-[var(--text-muted)]">tok</span>
            </div>
          </div>
        )}
      </div>

      {/* Hover Band Detail Strip */}
      {inspected && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2 text-[11.5px] tabular-nums">
          {isInspectedForecast ? (
            <>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-3.5 w-3.5 text-[#dd0674]" />
                <span className="text-[var(--text-muted)]">Likely (50%):</span>
                <span className="font-mono font-medium text-[var(--text)]">
                  {formatCompactNumber(inspected.low50 ?? 0)}–
                  {formatCompactNumber(inspected.high50 ?? 0)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[var(--text-muted)]">Possible (90%):</span>
                <span className="font-mono font-medium text-[var(--text)]">
                  {formatCompactNumber(inspected.low90 ?? 0)}–
                  {formatCompactNumber(inspected.high90 ?? 0)}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <Sparkles
                  className={cn(
                    'h-3.5 w-3.5',
                    inspectedIdx >= modelJoinIdx && modelJoinIdx >= 0
                      ? 'text-[#dd0674]'
                      : 'text-[#1d93d2]'
                  )}
                />
                <span className="text-[var(--text-muted)]">Recorded weekly total:</span>
                <span className="font-mono font-medium text-[var(--text)]">
                  {(inspected.actual ?? 0).toLocaleString()} tokens
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                {inspected.modelJoined ? (
                  <>
                    <BrandLogo
                      name={inspected.modelJoined}
                      size={14}
                      className="text-[var(--text)]"
                    />
                    <span>Model event: {inspected.modelJoined}</span>
                  </>
                ) : inspectedIdx >= modelJoinIdx && modelJoinIdx >= 0 ? (
                  'Post-upgrade fleet mix'
                ) : (
                  'Baseline fleet mix'
                )}
              </span>
            </>
          )}
        </div>
      )}

      {/* SVG Forecast Fan Chart */}
      <div className="mt-3 w-full">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-[220px] w-full overflow-visible select-none cursor-crosshair"
          role="img"
          aria-label="Weekly token forecast fan chart"
          onMouseMove={handleSvgMove}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`${uid}-fan90`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#dd0674" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id={`${uid}-fan50`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#dd0674" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#dd0674" stopOpacity="0.16" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid + Y Axis Labels */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line
                x1={padL}
                x2={svgW - padR}
                y1={t.y}
                y2={t.y}
                stroke="var(--border)"
                strokeOpacity={i === 0 ? 0.85 : 0.45}
                strokeDasharray={i === 0 ? undefined : '2 4'}
              />
              <text
                x={padL - 6}
                y={t.y + 3}
                textAnchor="end"
                fontSize="9.5"
                fill="var(--text-muted)"
                className="font-mono tabular-nums"
              >
                {formatCompactNumber(Math.round(t.val))}
              </text>
            </g>
          ))}

          {/* Forecast Zone Divider */}
          {lastActualIdx >= 0 && (
            <line
              x1={xOf(lastActualIdx)}
              x2={xOf(lastActualIdx)}
              y1={padT}
              y2={padT + chartH}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
          )}

          {/* Two-Band Confidence Fan */}
          {paths.fan90 && <path d={paths.fan90} fill={`url(#${uid}-fan90)`} />}
          {paths.fan50 && <path d={paths.fan50} fill={`url(#${uid}-fan50)`} />}

          {/* Projected Median Line */}
          {paths.medianLine && (
            <path
              d={paths.medianLine}
              fill="none"
              stroke="#dd0674"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
          )}

          {/* Historical Blue Segment (before new model joined) */}
          {paths.preLine && (
            <path
              d={paths.preLine}
              fill="none"
              stroke="#1d93d2"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Historical Pink Segment (after new model joined) */}
          {paths.postLine && (
            <path
              d={paths.postLine}
              fill="none"
              stroke="#dd0674"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Annotation Callout Where New Model Joined */}
          {modelJoinIdx >= 0 && data[modelJoinIdx].actual !== undefined && (() => {
            const joinLabel = data[modelJoinIdx].modelJoined ?? '';
            const badgeW = 136;
            const badgeX = Math.max(padL, Math.min(svgW - padR - badgeW, xOf(modelJoinIdx) - badgeW / 2));
            return (
              <g>
                <line
                  x1={xOf(modelJoinIdx)}
                  x2={xOf(modelJoinIdx)}
                  y1={padT + 14}
                  y2={yOf(data[modelJoinIdx].actual!)}
                  stroke="#dd0674"
                  strokeOpacity={0.5}
                  strokeDasharray="2 2"
                />
                <circle
                  cx={xOf(modelJoinIdx)}
                  cy={yOf(data[modelJoinIdx].actual!)}
                  r={4.2}
                  fill="var(--card)"
                  stroke="#dd0674"
                  strokeWidth={2.2}
                />
                <rect
                  x={badgeX}
                  y={padT - 8}
                  width={badgeW}
                  height={20}
                  rx={10}
                  fill="var(--pro-bg)"
                  stroke="#dd0674"
                  strokeOpacity={0.35}
                />
                <g transform={`translate(${badgeX + 6}, ${padT - 5})`} className="text-[var(--text)]">
                  <BrandLogo name={joinLabel} size={14} />
                </g>
                <text
                  x={badgeX + 24}
                  y={padT + 5.5}
                  textAnchor="start"
                  fontSize="9.5"
                  fontWeight={600}
                  fill="#dd0674"
                >
                  {joinLabel}
                </text>
              </g>
            );
          })()}

          {/* Interactive Crosshair & Point Highlight */}
          {inspected && (
            <g>
              <line
                x1={xOf(inspectedIdx)}
                x2={xOf(inspectedIdx)}
                y1={padT}
                y2={padT + chartH}
                stroke="var(--text-subtle)"
                strokeWidth={1}
                strokeDasharray="2 2"
              />
              {isInspectedForecast &&
                inspected.low90 !== undefined &&
                inspected.high90 !== undefined && (
                  <line
                    x1={xOf(inspectedIdx)}
                    x2={xOf(inspectedIdx)}
                    y1={yOf(inspected.high90)}
                    y2={yOf(inspected.low90)}
                    stroke="#dd0674"
                    strokeOpacity={0.45}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                )}
              <circle
                cx={xOf(inspectedIdx)}
                cy={yOf(inspected.actual ?? inspected.projected ?? 0)}
                r={4.5}
                fill={
                  isInspectedForecast ||
                  (modelJoinIdx >= 0 && inspectedIdx >= modelJoinIdx)
                    ? '#dd0674'
                    : '#1d93d2'
                }
                stroke="var(--card)"
                strokeWidth={2}
              />
            </g>
          )}

          {/* X-Axis Week Labels */}
          {data.map((d, i) => {
            const show = i % 2 === 0 || i === data.length - 1;
            if (!show) return null;
            const isActive = i === inspectedIdx;
            return (
              <text
                key={d.week}
                x={xOf(i)}
                y={svgH - 6}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={isActive ? 600 : 400}
                fill={isActive ? 'var(--text)' : 'var(--text-muted)'}
              >
                {d.week}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--panel-stroke)] pt-2.5 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full bg-[#1d93d2]" />
          Baseline history
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full bg-[#dd0674]" />
          {modelJoinIdx >= 0 && data[modelJoinIdx].modelJoined && (
            <BrandLogo
              name={data[modelJoinIdx].modelJoined!}
              size={14}
              className="text-[var(--text)]"
            />
          )}
          New model active
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-3.5 rounded-xs bg-[#dd0674]/30" />
          Likely (50%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-3.5 rounded-xs bg-[#dd0674]/14" />
          Possible (90%)
        </span>
      </div>
    </div>
  );
};

type Scenario = 'baseline' | 'high' | 'optimized';

function buildForecastData(scenario: Scenario): ForecastPoint[] {
  const mult = scenario === 'high' ? 1.24 : scenario === 'optimized' ? 0.82 : 1.0;
  return [
    { week: 'W1', actual: 18_200_000 },
    { week: 'W2', actual: 20_400_000 },
    { week: 'W3', actual: 21_900_000 },
    { week: 'W4', actual: 23_100_000 },
    { week: 'W5', actual: 26_800_000, modelJoined: 'Claude 3.7 joined' },
    { week: 'W6', actual: 33_400_000 },
    { week: 'W7', actual: 38_900_000 },
    { week: 'W8', actual: 42_500_000 },
    {
      week: 'W9',
      projected: Math.round(46_800_000 * mult),
      low50: Math.round(43_500_000 * mult),
      high50: Math.round(50_600_000 * mult),
      low90: Math.round(39_400_000 * mult),
      high90: Math.round(55_800_000 * mult),
    },
    {
      week: 'W10',
      projected: Math.round(51_600_000 * mult),
      low50: Math.round(46_400_000 * mult),
      high50: Math.round(57_500_000 * mult),
      low90: Math.round(40_200_000 * mult),
      high90: Math.round(65_400_000 * mult),
    },
    {
      week: 'W11',
      projected: Math.round(56_900_000 * mult),
      low50: Math.round(49_800_000 * mult),
      high50: Math.round(64_900_000 * mult),
      low90: Math.round(41_500_000 * mult),
      high90: Math.round(75_800_000 * mult),
    },
    {
      week: 'W12',
      projected: Math.round(62_400_000 * mult),
      low50: Math.round(53_200_000 * mult),
      high50: Math.round(72_600_000 * mult),
      low90: Math.round(42_800_000 * mult),
      high90: Math.round(86_200_000 * mult),
    },
  ];
}

export default function TokenForecastDemo() {
  const [scenario, setScenario] = useState<Scenario>('baseline');
  const data = useMemo(() => buildForecastData(scenario), [scenario]);

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-[var(--text-muted)]">
          Hover any week to inspect actuals or confidence fan
        </span>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
          {(
            [
              { id: 'baseline', label: 'Baseline' },
              { id: 'high', label: 'High growth' },
              { id: 'optimized', label: 'Prompt cached' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScenario(s.id)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium transition-all',
                scenario === s.id
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <TokenForecast data={data} />
    </div>
  );
}
