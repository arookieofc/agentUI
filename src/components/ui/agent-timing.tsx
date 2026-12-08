import React, { useState, useRef } from 'react';
import { Activity, Pin, PinOff } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type SignalLevel = 0 | 1 | 2; // 0 = IDLE, 1 = THINK, 2 = TOOL

export interface TimingSpan {
  startSec: number;
  endSec: number;
  level: SignalLevel;
  note: string;
}

export interface AgentSignalTrack {
  id: string;
  name: string;
  variant: AgentMarkVariant;
  color: string;
  spans: TimingSpan[];
}

export interface TimingHandoff {
  id: string;
  atSec: number;
  fromTrackId: string;
  toTrackId: string;
  label: string;
}

export interface AgentTimingProps {
  tracks?: AgentSignalTrack[];
  handoffs?: TimingHandoff[];
  totalSec?: number;
  className?: string;
}

const DEFAULT_TOTAL_SEC = 12;

const DEFAULT_TRACKS: AgentSignalTrack[] = [
  {
    id: 'orch',
    name: 'Orchestrator',
    variant: 'bot',
    color: '#1d93d2',
    spans: [
      { startSec: 0, endSec: 1.4, level: 1, note: 'Decomposing user prompt' },
      { startSec: 1.4, endSec: 2.2, level: 2, note: 'dispatch(code-agent)' },
      { startSec: 2.2, endSec: 9.6, level: 0, note: 'Waiting on workers' },
      { startSec: 9.6, endSec: 11.1, level: 1, note: 'Synthesizing final PR summary' },
      { startSec: 11.1, endSec: 12.0, level: 2, note: 'post_pr_comment()' },
    ],
  },
  {
    id: 'code',
    name: 'Code Agent',
    variant: 'code',
    color: '#8b5cf6',
    spans: [
      { startSec: 0, endSec: 2.2, level: 0, note: 'Idle' },
      { startSec: 2.2, endSec: 3.6, level: 1, note: 'Analyzing jwt.ts diff' },
      { startSec: 3.6, endSec: 5.4, level: 2, note: 'apply_patch(src/jwt.ts)' },
      { startSec: 5.4, endSec: 6.2, level: 1, note: 'Handing off to Test Runner' },
      { startSec: 6.2, endSec: 12.0, level: 0, note: 'Idle' },
    ],
  },
  {
    id: 'test',
    name: 'Test Runner',
    variant: 'grid',
    color: '#10b981',
    spans: [
      { startSec: 0, endSec: 5.4, level: 0, note: 'Idle' },
      { startSec: 5.4, endSec: 6.1, level: 1, note: 'Selecting impacted specs' },
      { startSec: 6.1, endSec: 8.3, level: 2, note: 'vitest run auth.spec.ts' },
      { startSec: 8.3, endSec: 12.0, level: 0, note: 'Idle (14/14 green)' },
    ],
  },
  {
    id: 'review',
    name: 'Review Agent',
    variant: 'shield',
    color: '#f59e0b',
    spans: [
      { startSec: 0, endSec: 8.3, level: 0, note: 'Idle' },
      { startSec: 8.3, endSec: 9.1, level: 1, note: 'Checking security invariants' },
      { startSec: 9.1, endSec: 9.6, level: 2, note: 'approve_diff(check=pass)' },
      { startSec: 9.6, endSec: 12.0, level: 0, note: 'Idle' },
    ],
  },
];

const DEFAULT_HANDOFFS: TimingHandoff[] = [
  { id: 'h1', atSec: 2.2, fromTrackId: 'orch', toTrackId: 'code', label: 'task_spec' },
  { id: 'h2', atSec: 5.4, fromTrackId: 'code', toTrackId: 'test', label: 'patch_sha' },
  { id: 'h3', atSec: 8.3, fromTrackId: 'test', toTrackId: 'review', label: 'test_report' },
  { id: 'h4', atSec: 9.6, fromTrackId: 'review', toTrackId: 'orch', label: 'lgtm' },
];

const LEVEL_NAMES: Record<SignalLevel, string> = {
  0: 'IDLE',
  1: 'THINK',
  2: 'TOOL',
};

export const AgentTiming: React.FC<AgentTimingProps> = ({
  tracks = DEFAULT_TRACKS,
  handoffs = DEFAULT_HANDOFFS,
  totalSec = DEFAULT_TOTAL_SEC,
  className,
}) => {
  const [scrubSec, setScrubSec] = useState<number>(5.4);
  const [pinned, setPinned] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const chartLeft = 114;
  const chartRight = 636;
  const chartWidth = chartRight - chartLeft;
  const topPad = 24;
  const rowHeight = 56;
  const svgHeight = topPad + tracks.length * rowHeight + 22;

  const secToX = (sec: number) => chartLeft + (sec / totalSec) * chartWidth;

  const levelToY = (rowIndex: number, level: SignalLevel) => {
    const base = topPad + rowIndex * rowHeight + 44;
    if (level === 0) return base;
    if (level === 1) return base - 16;
    return base - 32;
  };

  const buildWaveformPath = (track: AgentSignalTrack, rowIndex: number) => {
    if (track.spans.length === 0) return '';
    const pts: string[] = [];
    track.spans.forEach((span, idx) => {
      const x1 = secToX(span.startSec);
      const x2 = secToX(span.endSec);
      const y = levelToY(rowIndex, span.level);
      if (idx === 0) {
        pts.push(`M ${x1} ${y}`);
      } else {
        pts.push(`L ${x1} ${y}`);
      }
      pts.push(`L ${x2} ${y}`);
    });
    return pts.join(' ');
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pinned || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 656;
    const clamped = Math.max(chartLeft, Math.min(chartRight, svgX));
    const sec = ((clamped - chartLeft) / chartWidth) * totalSec;
    setScrubSec(Number(sec.toFixed(2)));
  };

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 656;
    const clamped = Math.max(chartLeft, Math.min(chartRight, svgX));
    const sec = ((clamped - chartLeft) / chartWidth) * totalSec;
    setScrubSec(Number(sec.toFixed(2)));
    setPinned((p) => !p);
  };

  const getActiveSpan = (track: AgentSignalTrack, sec: number) => {
    return (
      track.spans.find((s) => sec >= s.startSec && sec <= s.endSec) ??
      track.spans[track.spans.length - 1]
    );
  };

  const scrubX = secToX(scrubSec);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header & Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Digital Timing Diagram
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                t = {scrubSec.toFixed(1)}s / {totalSec}.0s
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Hover to scrub signals · click waveform to {pinned ? 'unpin' : 'pin'} cursor
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
          <span className="inline-flex items-center gap-1 font-mono text-[var(--text-subtle)]">
            <span className="inline-block h-[2px] w-3 bg-[var(--text-subtle)]" />
            IDLE
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[var(--accent)]">
            <span className="inline-block h-2 w-3 rounded-[1px] bg-[var(--accent)]/30 border-t border-[var(--accent)]" />
            THINK
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-emerald-600 dark:text-emerald-400">
            <span className="inline-block h-3 w-3 rounded-[1px] bg-emerald-500/25 border-t-2 border-emerald-500" />
            TOOL
          </span>
          <button
            type="button"
            onClick={() => setPinned((p) => !p)}
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors',
              pinned
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            {pinned ? <Pin className="h-3 w-3" /> : <PinOff className="h-3 w-3" />}
            {pinned ? 'Pinned' : 'Free scrub'}
          </button>
        </div>
      </div>

      {/* Hardware Logic Analyzer SVG */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 656 ${svgHeight}`}
          className="h-auto w-full cursor-crosshair select-none"
          onPointerMove={handlePointerMove}
          onClick={handleClick}
          role="img"
          aria-label="Multi-agent digital timing waveforms"
        >
          <defs>
            <marker
              id="timing-handoff-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--text-muted)" />
            </marker>
          </defs>

          {/* Vertical time grid lines every 2s */}
          {Array.from({ length: totalSec / 2 + 1 }, (_, i) => i * 2).map((sec) => {
            const x = secToX(sec);
            return (
              <g key={sec}>
                <line
                  x1={x}
                  y1={topPad - 4}
                  x2={x}
                  y2={svgHeight - 18}
                  stroke="var(--border)"
                  strokeWidth="0.9"
                  strokeDasharray={sec === 0 ? undefined : '2 3'}
                />
                <text
                  x={x}
                  y={svgHeight - 5}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-subtle)"
                >
                  {sec}s
                </text>
              </g>
            );
          })}

          {/* Track rows & digital waveforms */}
          {tracks.map((track, rowIndex) => {
            const baseY = levelToY(rowIndex, 0);
            const thinkY = levelToY(rowIndex, 1);
            const toolY = levelToY(rowIndex, 2);
            const wavePath = buildWaveformPath(track, rowIndex);

            return (
              <g key={track.id}>
                {/* Row separator */}
                <line
                  x1={10}
                  y1={topPad + rowIndex * rowHeight}
                  x2={chartRight}
                  y2={topPad + rowIndex * rowHeight}
                  stroke="var(--border)"
                  strokeOpacity="0.5"
                  strokeWidth="0.8"
                />

                {/* Subtle reference guide lines for THINK and TOOL */}
                <line
                  x1={chartLeft}
                  y1={thinkY}
                  x2={chartRight}
                  y2={thinkY}
                  stroke="var(--border)"
                  strokeOpacity="0.35"
                  strokeWidth="0.7"
                />
                <line
                  x1={chartLeft}
                  y1={toolY}
                  x2={chartRight}
                  y2={toolY}
                  stroke="var(--border)"
                  strokeOpacity="0.35"
                  strokeWidth="0.7"
                />

                {/* Left track label */}
                <foreignObject x="8" y={topPad + rowIndex * rowHeight + 8} width="98" height="40">
                  <div className="flex h-full flex-col justify-center">
                    <div className="flex items-center gap-1.5">
                      <AgentPixelMark variant={track.variant} color={track.color} size={11} />
                      <span className="truncate text-[10px] font-semibold text-[var(--text)]">
                        {track.name}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[7.5px] text-[var(--text-subtle)]">
                      <span>TOOL</span>
                      <span>·</span>
                      <span>THINK</span>
                    </div>
                  </div>
                </foreignObject>

                {/* Filled pulse blocks under elevated spans */}
                {track.spans.map((span, sIdx) => {
                  if (span.level === 0) return null;
                  const x1 = secToX(span.startSec);
                  const x2 = secToX(span.endSec);
                  const y = levelToY(rowIndex, span.level);
                  return (
                    <rect
                      key={sIdx}
                      x={x1}
                      y={y}
                      width={Math.max(1, x2 - x1)}
                      height={baseY - y}
                      fill={track.color}
                      fillOpacity={span.level === 2 ? 0.2 : 0.1}
                    />
                  );
                })}

                {/* Crisp stepped square waveform */}
                <path
                  d={wavePath}
                  fill="none"
                  stroke={track.color}
                  strokeWidth="1.9"
                  strokeLinejoin="miter"
                />
              </g>
            );
          })}

          {/* Vertical Handoff Arrows connecting rows */}
          {handoffs.map((h) => {
            const fromIdx = tracks.findIndex((t) => t.id === h.fromTrackId);
            const toIdx = tracks.findIndex((t) => t.id === h.toTrackId);
            if (fromIdx === -1 || toIdx === -1) return null;
            const x = secToX(h.atSec);
            const y1 = levelToY(fromIdx, 1);
            const y2 = levelToY(toIdx, 1) + (toIdx > fromIdx ? -6 : 6);
            const nearScrub = Math.abs(h.atSec - scrubSec) < 0.45;
            return (
              <g key={h.id}>
                <line
                  x1={x}
                  y1={y1}
                  x2={x}
                  y2={y2}
                  stroke={nearScrub ? '#1d93d2' : 'var(--text-muted)'}
                  strokeWidth={nearScrub ? 1.5 : 1.1}
                  strokeDasharray="3 2"
                  markerEnd="url(#timing-handoff-arrow)"
                />
                <circle cx={x} cy={y1} r="2.6" fill={nearScrub ? '#1d93d2' : 'var(--text-muted)'} />
                <text
                  x={x + 4}
                  y={(y1 + y2) / 2 + 3}
                  fontSize="8"
                  fontFamily="var(--font-mono)"
                  fill={nearScrub ? '#1d93d2' : 'var(--text-subtle)'}
                >
                  {h.label}
                </text>
              </g>
            );
          })}

          {/* Interactive Scrubber Crosshair */}
          <g>
            <line
              x1={scrubX}
              y1={12}
              x2={scrubX}
              y2={svgHeight - 16}
              stroke="#1d93d2"
              strokeWidth="1.3"
            />
            <rect
              x={Math.min(chartRight - 36, Math.max(chartLeft, scrubX - 20))}
              y="2"
              width="40"
              height="15"
              rx="4"
              fill="#1d93d2"
            />
            <text
              x={Math.min(chartRight - 16, Math.max(chartLeft + 20, scrubX))}
              y="12.5"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill="#ffffff"
            >
              {scrubSec.toFixed(1)}s
            </text>
            {/* Active dots on each track waveform at scrubSec */}
            {tracks.map((track, idx) => {
              const span = getActiveSpan(track, scrubSec);
              const y = levelToY(idx, span.level);
              return (
                <circle
                  key={track.id}
                  cx={scrubX}
                  cy={y}
                  r="3.2"
                  fill="var(--card)"
                  stroke={track.color}
                  strokeWidth="1.8"
                />
              );
            })}
          </g>
        </svg>
      </div>

      {/* Live Scrubber Inspector Readout */}
      <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {tracks.map((track) => {
          const span = getActiveSpan(track, scrubSec);
          const lvl = LEVEL_NAMES[span.level];
          return (
            <div
              key={track.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: span.level === 0 ? 'var(--border)' : track.color,
                  }}
                />
                <span className="shrink-0 text-[11px] font-semibold text-[var(--text)]">
                  {track.name}
                </span>
                <span className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                  {span.note}
                </span>
              </div>
              <span
                className="shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold"
                style={{
                  backgroundColor:
                    span.level === 0 ? 'var(--muted-bg)' : `${track.color}1c`,
                  color: span.level === 0 ? 'var(--text-subtle)' : track.color,
                }}
              >
                {lvl}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function AgentTimingDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentTiming />
    </div>
  );
}
