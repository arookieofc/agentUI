import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export interface RelayAgent {
  id: string;
  name: string;
  role: string;
  variant: AgentMarkVariant;
  color: string;
  softBg: string;
  borderAccent: string;
  durationMs: number;
  artifact: string;
  logTimestamp: string;
  logDetail: string;
}

export interface HandoffRelayProps {
  agents?: RelayAgent[];
  taskTitle?: string;
  className?: string;
}

const DEFAULT_AGENTS: RelayAgent[] = [
  {
    id: 'triage',
    name: 'Triage',
    role: 'Classify & Scope',
    variant: 'spark',
    color: '#1d93d2',
    softBg: 'rgba(29, 147, 210, 0.12)',
    borderAccent: 'rgba(29, 147, 210, 0.55)',
    durationMs: 420,
    artifact: 'spec.json',
    logTimestamp: '14:12:01.2',
    logDetail: 'Classified Bug #742 as OAuth refresh race; scoped 3 candidate modules.',
  },
  {
    id: 'research',
    name: 'Researcher',
    role: 'Trace & Reproduce',
    variant: 'orbit',
    color: '#8b5cf6',
    softBg: 'rgba(139, 92, 246, 0.12)',
    borderAccent: 'rgba(139, 92, 246, 0.55)',
    durationMs: 910,
    artifact: 'repro.spec.ts',
    logTimestamp: '14:12:02.1',
    logDetail: 'Reproduced token expiry collision under parallel refresh; passed failing test.',
  },
  {
    id: 'coder',
    name: 'Coder',
    role: 'Patch & Verify',
    variant: 'code',
    color: '#10b981',
    softBg: 'rgba(16, 185, 129, 0.12)',
    borderAccent: 'rgba(16, 185, 129, 0.55)',
    durationMs: 1240,
    artifact: 'mutex.patch',
    logTimestamp: '14:12:03.4',
    logDetail: 'Added single-flight refresh lock; all 48 auth suite assertions green.',
  },
  {
    id: 'reviewer',
    name: 'Reviewer',
    role: 'Audit & Ship',
    variant: 'shield',
    color: '#f59e0b',
    softBg: 'rgba(245, 158, 11, 0.13)',
    borderAccent: 'rgba(245, 158, 11, 0.55)',
    durationMs: 560,
    artifact: 'PR #1904',
    logTimestamp: '14:12:04.0',
    logDetail: 'Verified zero regressions, signed off security checklist, opened PR #1904.',
  },
];

// Timeline uses 0..400 units:
// Each agent i owns [i*100, i*100 + 60] for smooth color fill,
// and connector i->i+1 owns [i*100 + 60, (i+1)*100] for baton glide.
export function HandoffRelay({
  agents = DEFAULT_AGENTS,
  taskTitle = 'Issue #742 · Fix concurrent OAuth token refresh race',
  className,
}: HandoffRelayProps) {
  const maxTimeline = (agents.length - 1) * 100 + 65;
  const [timeline, setTimeline] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  const isComplete = timeline >= maxTimeline;

  useAnimationFrame(
    (dtMs) => {
      setTimeline((t) => {
        const next = t + dtMs * (3 / 45);
        if (next >= maxTimeline) {
          setIsPlaying(false);
          return maxTimeline;
        }
        return next;
      });
    },
    isPlaying && !isComplete
  );

  const handlePlayReplay = () => {
    if (isComplete) {
      setTimeline(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const activeAgentIdx = Math.min(
    agents.length - 1,
    Math.floor(timeline / 100)
  );
  const activeAgent = agents[activeAgentIdx];

  const jumpToAgent = (idx: number) => {
    setTimeline(idx * 100 + 60);
    setIsPlaying(false);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark
              variant={activeAgent.variant}
              color={activeAgent.color}
              active={isPlaying && !isComplete}
              size={15}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Handoff Relay
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: activeAgent.softBg,
                  color: activeAgent.color,
                }}
              >
                {isComplete ? 'Relay complete' : `Baton: ${activeAgent.name}`}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">{taskTitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePlayReplay}
          className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
        >
          {isComplete ? (
            <>
              <RotateCcw className="h-3 w-3" />
              <span>Replay</span>
            </>
          ) : isPlaying ? (
            <>
              <Pause className="h-3 w-3" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3" />
              <span>Play</span>
            </>
          )}
        </button>
      </div>

      {/* Baton-Pass Agent Tile Row */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3">
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-0">
          {agents.map((agent, idx) => {
            const start = idx * 100;
            const fillPct = Math.max(0, Math.min(100, ((timeline - start) / 60) * 100));
            const isActive = timeline >= start && timeline < start + 100 && !isComplete;
            const isDone = fillPct >= 100;

            // Connector from idx -> idx+1 glides during [start + 60, start + 100]
            const connStart = start + 60;
            const batonRatio = Math.max(0, Math.min(1, (timeline - connStart) / 40));
            const isGliding = batonRatio > 0 && batonRatio < 1;
            const connDone = batonRatio >= 1;

            return (
              <React.Fragment key={agent.id}>
                <button
                  type="button"
                  onClick={() => jumpToAgent(idx)}
                  style={{
                    borderColor: fillPct > 0 ? agent.borderAccent : undefined,
                  }}
                  className={cn(
                    'relative flex-1 min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5 text-left transition-shadow cursor-pointer',
                    isActive && 'shadow-[var(--shadow-card)]'
                  )}
                >
                  {/* Smooth color fill backdrop */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: agent.softBg,
                    }}
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)]">
                        <AgentPixelMark
                          variant={agent.variant}
                          color={fillPct > 0 ? agent.color : '#8f8f8f'}
                          size={13}
                          active={isActive}
                        />
                      </div>
                      <span
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-mono"
                        style={
                          isDone
                            ? { backgroundColor: agent.color, color: '#ffffff' }
                            : undefined
                        }
                      >
                        {isDone ? (
                          <Check className="h-2.5 w-2.5" />
                        ) : (
                          <span className="text-[var(--text-muted)]">{idx + 1}</span>
                        )}
                      </span>
                    </div>

                    <div className="mt-2 text-[12px] font-semibold text-[var(--text)] truncate">
                      {agent.name}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {agent.role}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-1 font-mono text-[9.5px]">
                      <span className="truncate text-[var(--text-muted)]">{agent.artifact}</span>
                      <span className="tabular-nums text-[var(--text-muted)] shrink-0">
                        {formatDuration(agent.durationMs)}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Baton-Glide SVG Connector (sm+) */}
                {idx < agents.length - 1 && (
                  <div className="hidden sm:flex w-11 shrink-0 items-center justify-center">
                    <svg viewBox="0 0 44 24" className="w-full h-6 overflow-visible" aria-hidden="true">
                      <line
                        x1="2"
                        y1="12"
                        x2="42"
                        y2="12"
                        stroke="var(--border)"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      {(isGliding || connDone) && (
                        <line
                          x1="2"
                          y1="12"
                          x2={2 + 40 * batonRatio}
                          y2="12"
                          stroke={agent.color}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                      )}
                      {isGliding && (
                        <g transform={`translate(${2 + 40 * batonRatio}, 12)`}>
                          <circle r="6" fill={agent.color} opacity="0.22" />
                          <circle r="3.5" fill={agent.color} />
                        </g>
                      )}
                    </svg>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Chronological Relay Log */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <span>Chronological Relay Log</span>
          <span className="inline-flex items-center gap-1 font-mono font-normal normal-case tabular-nums">
            <Clock className="h-3 w-3" />
            Total{' '}
            {formatDuration(
              agents.reduce((acc, a, i) => (timeline >= i * 100 + 30 ? acc + a.durationMs : acc), 0)
            )}
          </span>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {agents.map((agent, idx) => {
            const reached = timeline >= idx * 100 + 10;
            const isCurrent = idx === activeAgentIdx && !isComplete;
            const nextAgent = agents[idx + 1];

            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => jumpToAgent(idx)}
                className={cn(
                  'flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer',
                  isCurrent
                    ? 'bg-[var(--hover-bg)]'
                    : reached
                      ? 'hover:bg-[var(--hover-bg)]'
                      : 'opacity-40'
                )}
              >
                <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                  {agent.logTimestamp}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      className="inline-flex items-center gap-1 font-semibold"
                      style={{ color: reached ? agent.color : 'var(--text-muted)' }}
                    >
                      {agent.name}
                    </span>
                    {nextAgent && (
                      <>
                        <ArrowRight className="h-2.5 w-2.5 text-[var(--text-subtle)]" />
                        <span className="text-[10.5px] text-[var(--text-muted)]">
                          {nextAgent.name}
                        </span>
                      </>
                    )}
                    <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--text-muted)]">
                      {agent.artifact}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug">
                    {agent.logDetail}
                  </p>
                </div>

                <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                  {formatDuration(agent.durationMs)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function HandoffRelayDemo() {
  return <HandoffRelay />;
}
