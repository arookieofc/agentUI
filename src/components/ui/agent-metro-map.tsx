import React, { useMemo, useState } from 'react';
import { Clock, Pause, Play, Sparkles } from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export interface MetroLine {
  id: string;
  name: string;
  variant: AgentMarkVariant;
  color: string;
  active: boolean;
  speed: number; // progress units per tick
  points: [number, number][];
}

export interface MetroStation {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  lineIds: string[]; // >1 means bold white-ringed interchange station
  status: 'done' | 'active' | 'pending';
  durationMs: number;
  detail: string;
  labelPos?: 'top' | 'bottom';
}

export interface AgentMetroMapProps {
  lines?: MetroLine[];
  stations?: MetroStation[];
  className?: string;
}

const DEFAULT_LINES: MetroLine[] = [
  {
    id: 'planner',
    name: 'Planner Line',
    variant: 'orbit',
    color: '#1d93d2',
    active: true,
    speed: 0.0085,
    points: [
      [54, 68],
      [172, 68],
      [270, 128],
      [420, 128],
      [540, 68],
      [690, 68],
    ],
  },
  {
    id: 'builder',
    name: 'Builder Line',
    variant: 'code',
    color: '#7c3aed',
    active: true,
    speed: 0.0068,
    points: [
      [54, 154],
      [210, 154],
      [270, 128],
      [420, 128],
      [496, 174],
      [604, 174],
      [690, 128],
    ],
  },
  {
    id: 'verifier',
    name: 'QA & Guard Line',
    variant: 'shield',
    color: '#059669',
    active: true,
    speed: 0.0056,
    points: [
      [140, 224],
      [344, 224],
      [420, 128],
      [512, 224],
      [626, 224],
      [690, 128],
    ],
  },
];

const DEFAULT_STATIONS: MetroStation[] = [
  {
    id: 'st-1',
    label: 'Ingest',
    sublabel: 'Parse ticket',
    x: 54,
    y: 68,
    lineIds: ['planner'],
    status: 'done',
    durationMs: 2_100,
    detail: 'Extracted acceptance criteria and linked repo context.',
    labelPos: 'top',
  },
  {
    id: 'st-2',
    label: 'Outline',
    sublabel: 'Task DAG',
    x: 172,
    y: 68,
    lineIds: ['planner'],
    status: 'done',
    durationMs: 4_800,
    detail: 'Decomposed feature into 4 parallelizable diffs.',
    labelPos: 'top',
  },
  {
    id: 'st-3',
    label: 'Scaffold',
    sublabel: 'Branch init',
    x: 54,
    y: 154,
    lineIds: ['builder'],
    status: 'done',
    durationMs: 3_400,
    detail: 'Created worktree feat/idempotent-webhooks.',
    labelPos: 'bottom',
  },
  {
    id: 'st-x1',
    label: 'Spec Sync',
    sublabel: 'Interchange',
    x: 270,
    y: 128,
    lineIds: ['planner', 'builder'],
    status: 'done',
    durationMs: 1_900,
    detail: 'Planner handed verified schema contract to Builder.',
    labelPos: 'top',
  },
  {
    id: 'st-4',
    label: 'Fixtures',
    sublabel: 'Seed DB',
    x: 140,
    y: 224,
    lineIds: ['verifier'],
    status: 'done',
    durationMs: 6_200,
    detail: 'Bootstrapped ephemeral Postgres container with 12k rows.',
    labelPos: 'bottom',
  },
  {
    id: 'st-x2',
    label: 'Build Gate',
    sublabel: '3-Line Hub',
    x: 420,
    y: 128,
    lineIds: ['planner', 'builder', 'verifier'],
    status: 'active',
    durationMs: 18_600,
    detail: 'Tri-agent interchange: Builder artifact verified against Planner spec & QA harness.',
    labelPos: 'top',
  },
  {
    id: 'st-5',
    label: 'Docs',
    sublabel: 'Changelog',
    x: 540,
    y: 68,
    lineIds: ['planner'],
    status: 'active',
    durationMs: 5_300,
    detail: 'Drafting API reference snippet for webhook header.',
    labelPos: 'top',
  },
  {
    id: 'st-6',
    label: 'Optimize',
    sublabel: 'Bundle trim',
    x: 604,
    y: 174,
    lineIds: ['builder'],
    status: 'pending',
    durationMs: 0,
    detail: 'Waiting for Build Gate handoff to run tree-shake pass.',
    labelPos: 'bottom',
  },
  {
    id: 'st-7',
    label: 'Security',
    sublabel: 'SAST + fuzz',
    x: 512,
    y: 224,
    lineIds: ['verifier'],
    status: 'active',
    durationMs: 9_100,
    detail: 'Fuzzing signature verification with malformed HMAC headers.',
    labelPos: 'bottom',
  },
  {
    id: 'st-x3',
    label: 'Ship PR',
    sublabel: 'Terminus',
    x: 690,
    y: 128,
    lineIds: ['builder', 'verifier'],
    status: 'pending',
    durationMs: 0,
    detail: 'Final interchange where green QA check unlocks PR merge.',
    labelPos: 'bottom',
  },
];

function samplePolyline(points: [number, number][], t: number): [number, number] {
  if (points.length === 0) return [0, 0];
  if (points.length === 1) return points[0];
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dy = points[i + 1][1] - points[i][1];
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  const target = (t % 1) * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    if (acc + segLengths[i] >= target) {
      const localT = segLengths[i] === 0 ? 0 : (target - acc) / segLengths[i];
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      return [x1 + (x2 - x1) * localT, y1 + (y2 - y1) * localT];
    }
    acc += segLengths[i];
  }
  return points[points.length - 1];
}

export const AgentMetroMap: React.FC<AgentMetroMapProps> = ({
  lines = DEFAULT_LINES,
  stations = DEFAULT_STATIONS,
  className,
}) => {
  const [playing, setPlaying] = useState(true);
  const [selectedStationId, setSelectedStationId] = useState<string>('st-x2');
  const [focusedLineId, setFocusedLineId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    lines.forEach((l, i) => {
      init[l.id] = 0.22 + i * 0.24;
    });
    return init;
  });

  useAnimationFrame((dtMs) => {
    const factor = dtMs / 36;
    setProgress((prev) => {
      const next: Record<string, number> = {};
      lines.forEach((l) => {
        const cur = prev[l.id] ?? 0;
        next[l.id] = l.active ? (cur + l.speed * factor) % 1 : cur;
      });
      return next;
    });
  }, playing);

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? stations[0],
    [stations, selectedStationId]
  );

  const interchangeCount = stations.filter((s) => s.lineIds.length > 1).length;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[var(--text)] tracking-[-0.01em]">
            Agent Metro Map
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            {lines.length} lines · {interchangeCount} interchanges
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
        >
          {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {playing ? 'Pause trains' : 'Resume trains'}
        </button>
      </div>

      {/* Line Filter Legend */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] bg-[var(--preview)] px-4 py-2">
        {lines.map((line) => {
          const isFocused = focusedLineId === line.id;
          return (
            <button
              key={line.id}
              type="button"
              onClick={() => setFocusedLineId(isFocused ? null : line.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer',
                isFocused
                  ? 'border-[var(--text)]/30 bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'border-[var(--border)] bg-[var(--card)]/70 text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <span
                className="h-2 w-4 rounded-full"
                style={{ backgroundColor: line.color }}
              />
              <AgentPixelMark variant={line.variant} color={line.color} size={11} />
              <span>{line.name}</span>
            </button>
          );
        })}
      </div>

      {/* Minimalist SVG Transit Map */}
      <div className="relative bg-[var(--card)] px-2 py-2">
        <svg
          viewBox="0 0 744 268"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Multi-agent metro transit map"
        >
          {/* Subtle architectural dot grid */}
          <defs>
            <pattern id="metro-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.8" fill="var(--border)" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="744" height="268" fill="url(#metro-dots)" opacity="0.7" />

          {/* Transit Lines */}
          {lines.map((line) => {
            const pathStr = line.points
              .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`)
              .join(' ');
            const dimmed = focusedLineId !== null && focusedLineId !== line.id;
            return (
              <g key={line.id} opacity={dimmed ? 0.18 : 1} className="transition-opacity duration-200">
                <path
                  d={pathStr}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.92}
                />
              </g>
            );
          })}

          {/* Animated Train Dots along Active Lines */}
          {lines.map((line) => {
            if (!line.active) return null;
            const dimmed = focusedLineId !== null && focusedLineId !== line.id;
            const [tx, ty] = samplePolyline(line.points, progress[line.id] ?? 0);
            return (
              <g key={`train-${line.id}`} opacity={dimmed ? 0.2 : 1}>
                <circle cx={tx} cy={ty} r={10} fill={line.color} opacity={0.22} />
                <circle
                  cx={tx}
                  cy={ty}
                  r={4.8}
                  fill="#ffffff"
                  stroke={line.color}
                  strokeWidth={2.6}
                />
              </g>
            );
          })}

          {/* Stations & Bold White-Ringed Interchanges */}
          {stations.map((st) => {
            const isInterchange = st.lineIds.length > 1;
            const isSelected = selectedStation?.id === st.id;
            const primaryLine = lines.find((l) => l.id === st.lineIds[0]);
            const strokeColor = primaryLine?.color ?? '#1d93d2';
            const dimmed =
              focusedLineId !== null && !st.lineIds.includes(focusedLineId);
            const labelOffsetY = st.labelPos === 'top' ? -20 : 24;

            return (
              <g
                key={st.id}
                onClick={() => setSelectedStationId(st.id)}
                className="cursor-pointer transition-opacity duration-200"
                opacity={dimmed ? 0.25 : 1}
              >
                {isSelected && (
                  <circle
                    cx={st.x}
                    cy={st.y}
                    r={isInterchange ? 16 : 12}
                    fill="var(--accent)"
                    opacity={0.14}
                  />
                )}

                {isInterchange ? (
                  /* Bold white-ringed interchange hub */
                  <g>
                    <circle
                      cx={st.x}
                      cy={st.y}
                      r={10.5}
                      fill="var(--text)"
                    />
                    <circle
                      cx={st.x}
                      cy={st.y}
                      r={7.5}
                      fill="#ffffff"
                      stroke="var(--text)"
                      strokeWidth={2.2}
                    />
                    <circle
                      cx={st.x}
                      cy={st.y}
                      r={3.2}
                      fill={st.status === 'active' ? '#1d93d2' : 'var(--text)'}
                    />
                  </g>
                ) : (
                  <circle
                    cx={st.x}
                    cy={st.y}
                    r={6}
                    fill={st.status === 'pending' ? 'var(--card)' : '#ffffff'}
                    stroke={strokeColor}
                    strokeWidth={3}
                  />
                )}

                {/* Station Label */}
                <text
                  x={st.x}
                  y={st.y + labelOffsetY}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={isInterchange || isSelected ? 700 : 500}
                  fill="var(--text)"
                >
                  {st.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Station Detail Footer */}
      {selectedStation && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2.5 text-[12px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--text)]">
                {selectedStation.label}
              </span>
              {selectedStation.lineIds.length > 1 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text)]">
                  <Sparkles className="h-2.5 w-2.5 text-[var(--accent)]" />
                  Interchange ({selectedStation.lineIds.length} agents)
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-subtle)]">
                  {selectedStation.sublabel}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
              {selectedStation.detail}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            <Clock className="h-3 w-3 text-[var(--text-subtle)]" />
            {selectedStation.durationMs > 0
              ? formatDuration(selectedStation.durationMs)
              : 'Queued'}
          </div>
        </div>
      )}
    </div>
  );
};

export default function AgentMetroMapDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <AgentMetroMap />
    </div>
  );
}
