import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type LifecycleStateId = 'idle' | 'plan' | 'execute' | 'verify' | 'escalate' | 'done';

export interface StateTransitionEvent {
  from: LifecycleStateId;
  to: LifecycleStateId;
  note: string;
}

export interface AgentStateMachineProps {
  initialState?: LifecycleStateId;
  className?: string;
}

interface StateMeta {
  id: LifecycleStateId;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  accent: string;
}

const STATES: StateMeta[] = [
  { id: 'idle', label: 'Idle', subtitle: 'Awaiting trigger', x: 36, y: 112, accent: '#737373' },
  { id: 'plan', label: 'Plan', subtitle: 'Decompose tasks', x: 186, y: 112, accent: '#8b5cf6' },
  { id: 'execute', label: 'Execute', subtitle: 'Invoke tools', x: 336, y: 112, accent: '#1d93d2' },
  { id: 'verify', label: 'Verify', subtitle: 'Run assertions', x: 486, y: 112, accent: '#0ea5e9' },
  { id: 'escalate', label: 'Escalate', subtitle: 'Human review', x: 336, y: 222, accent: '#f59e0b' },
  { id: 'done', label: 'Done', subtitle: 'Output delivered', x: 486, y: 222, accent: '#10b981' },
];

const CARD_W = 114;
const CARD_H = 58;

const NORMAL_TRACE: StateTransitionEvent[] = [
  { from: 'idle', to: 'plan', note: 'Received task prompt; drafting 3-step plan.' },
  { from: 'plan', to: 'execute', note: 'Plan locked; invoking schema & migration tools.' },
  { from: 'execute', to: 'execute', note: 'Retry #1: transient lock timeout on staging DB.' },
  { from: 'execute', to: 'execute', note: 'Retry #2: re-acquired lock, command succeeded.' },
  { from: 'execute', to: 'verify', note: 'Execution completed; running integration checks.' },
  { from: 'verify', to: 'plan', note: 'Assertion caught missing index — replanning patch.' },
  { from: 'plan', to: 'execute', note: 'Added index migration to execution batch.' },
  { from: 'execute', to: 'verify', note: 'Patch applied; re-verifying full test suite.' },
  { from: 'verify', to: 'done', note: 'All 28 assertions green — run finalized.' },
];

const ESCALATE_TRACE: StateTransitionEvent[] = [
  { from: 'idle', to: 'plan', note: 'Received production billing rollback request.' },
  { from: 'plan', to: 'execute', note: 'Prepared dry-run diff for ledger adjustment.' },
  { from: 'execute', to: 'execute', note: 'Retry #1: payment API rate limit backoff.' },
  { from: 'execute', to: 'verify', note: 'Dry-run returned 4 affected enterprise accounts.' },
  { from: 'verify', to: 'escalate', note: 'Policy guard triggered: amount exceeds $5,000 limit.' },
  { from: 'escalate', to: 'done', note: 'Human approved release; audit receipt recorded.' },
];

interface EdgeDef {
  id: string;
  from: LifecycleStateId;
  to: LifecycleStateId;
  path: string;
  badgeX: number;
  badgeY: number;
  isSelfLoop?: boolean;
}

const EDGES: EdgeDef[] = [
  {
    id: 'idle->plan',
    from: 'idle',
    to: 'plan',
    path: `M ${36 + CARD_W} ${112 + CARD_H / 2} L ${186 - 4} ${112 + CARD_H / 2}`,
    badgeX: 168,
    badgeY: 127,
  },
  {
    id: 'plan->execute',
    from: 'plan',
    to: 'execute',
    path: `M ${186 + CARD_W} ${112 + CARD_H / 2} L ${336 - 4} ${112 + CARD_H / 2}`,
    badgeX: 318,
    badgeY: 127,
  },
  {
    id: 'execute->execute',
    from: 'execute',
    to: 'execute',
    // Crisp self-loop above Execute card
    path: `M ${336 + 34} 112 C ${336 + 22} 54, ${336 + 92} 54, ${336 + 80} 108`,
    badgeX: 336 + 57,
    badgeY: 56,
    isSelfLoop: true,
  },
  {
    id: 'execute->verify',
    from: 'execute',
    to: 'verify',
    path: `M ${336 + CARD_W} ${112 + CARD_H / 2} L ${486 - 4} ${112 + CARD_H / 2}`,
    badgeX: 468,
    badgeY: 127,
  },
  {
    id: 'verify->plan',
    from: 'verify',
    to: 'plan',
    // Curved arc over the top back to Plan
    path: `M ${486 + 57} 112 C ${486 + 57} 18, ${186 + 57} 18, ${186 + 57} 108`,
    badgeX: 336 + 57,
    badgeY: 22,
  },
  {
    id: 'verify->done',
    from: 'verify',
    to: 'done',
    path: `M ${486 + CARD_W / 2} ${112 + CARD_H} L ${486 + CARD_W / 2} ${222 - 4}`,
    badgeX: 564,
    badgeY: 196,
  },
  {
    id: 'verify->escalate',
    from: 'verify',
    to: 'escalate',
    path: `M ${486 + 16} ${112 + CARD_H} C ${472} 198, ${440} 196, ${336 + CARD_W - 6} ${222 + 4}`,
    badgeX: 454,
    badgeY: 195,
  },
  {
    id: 'escalate->done',
    from: 'escalate',
    to: 'done',
    path: `M ${336 + CARD_W} ${222 + CARD_H / 2} L ${486 - 4} ${222 + CARD_H / 2}`,
    badgeX: 468,
    badgeY: 237,
  },
];

function stateIcon(id: LifecycleStateId) {
  switch (id) {
    case 'idle':
      return Circle;
    case 'plan':
      return Sparkles;
    case 'execute':
      return Wrench;
    case 'verify':
      return CheckCircle2;
    case 'escalate':
      return ShieldAlert;
    case 'done':
      return CheckCircle2;
  }
}

export const AgentStateMachine: React.FC<AgentStateMachineProps> = ({
  initialState = 'execute',
  className,
}) => {
  const [scenario, setScenario] = useState<'standard' | 'escalate'>('standard');
  const trace = scenario === 'standard' ? NORMAL_TRACE : ESCALATE_TRACE;

  // Start mid-flight so traversal counts & glow are immediately meaningful
  const initialIdx = scenario === 'standard' ? 4 : 4;
  const [stepIndex, setStepIndex] = useState<number>(initialIdx);
  const [autoRun, setAutoRun] = useState<boolean>(false);
  const [inspectedState, setInspectedState] = useState<LifecycleStateId | null>(null);

  const completedEvents = trace.slice(0, stepIndex);
  const currentState: LifecycleStateId =
    completedEvents.length > 0
      ? completedEvents[completedEvents.length - 1].to
      : initialState;
  const lastEvent = completedEvents[completedEvents.length - 1] ?? null;

  const counts: Record<string, number> = {};
  for (const ev of completedEvents) {
    const key = `${ev.from}->${ev.to}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }

  useEffect(() => {
    if (!autoRun) return;
    if (stepIndex >= trace.length) {
      setAutoRun(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(i + 1, trace.length));
    }, 950);
    return () => window.clearTimeout(timer);
  }, [autoRun, stepIndex, trace.length]);

  const handleStep = () => {
    setAutoRun(false);
    setStepIndex((i) => (i >= trace.length ? 1 : i + 1));
  };

  const handleAutoToggle = () => {
    if (autoRun) {
      setAutoRun(false);
    } else {
      if (stepIndex >= trace.length) setStepIndex(0);
      setAutoRun(true);
    }
  };

  const handleReset = () => {
    setAutoRun(false);
    setStepIndex(0);
  };

  const switchScenario = (next: 'standard' | 'escalate') => {
    setAutoRun(false);
    setScenario(next);
    setStepIndex(next === 'standard' ? 4 : 5);
  };

  const activeMeta = STATES.find((s) => s.id === (inspectedState ?? currentState)) ?? STATES[0];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header & Controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark
              variant="bot"
              color={STATES.find((s) => s.id === currentState)?.accent ?? '#1d93d2'}
              size={14}
              active={autoRun || (currentState !== 'idle' && currentState !== 'done')}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Agent Lifecycle FSM
              </span>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {stepIndex}/{trace.length} transitions
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              State cards with traversal counts and retry self-loops
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="mr-1 inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => switchScenario('standard')}
              className={cn(
                'rounded-md px-2 py-0.5 font-medium transition-colors',
                scenario === 'standard'
                  ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              Retry path
            </button>
            <button
              type="button"
              onClick={() => switchScenario('escalate')}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors',
                scenario === 'escalate'
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
              Escalate
            </button>
          </div>

          <button
            type="button"
            onClick={handleStep}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)]"
          >
            <SkipForward className="h-3 w-3" />
            Step
          </button>
          <button
            type="button"
            onClick={handleAutoToggle}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all',
              autoRun
                ? 'border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'aui-btn-primary'
            )}
          >
            {autoRun ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoRun ? 'Pause' : 'Auto-run'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            title="Reset state machine"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* State Machine SVG Canvas */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2">
        <svg viewBox="0 0 636 300" className="h-auto w-full select-none" role="img" aria-label="Agent state machine diagram">
          <defs>
            <marker
              id="fsm-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--text-subtle)" />
            </marker>
            <marker
              id="fsm-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#1d93d2" />
            </marker>
            <marker
              id="fsm-arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
            <filter id="fsm-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Edges & traversal count badges */}
          {EDGES.map((edge) => {
            const count = counts[edge.id] ?? 0;
            const isLast =
              lastEvent !== null &&
              lastEvent.from === edge.from &&
              lastEvent.to === edge.to;
            const isEscalationEdge = edge.to === 'escalate' || edge.from === 'escalate';
            const activeStroke = isEscalationEdge ? '#f59e0b' : '#1d93d2';

            return (
              <g key={edge.id}>
                <path
                  d={edge.path}
                  fill="none"
                  stroke={isLast ? activeStroke : count > 0 ? activeStroke : 'var(--border)'}
                  strokeOpacity={isLast ? 1 : count > 0 ? 0.55 : 0.85}
                  strokeWidth={isLast ? 2.2 : count > 0 ? 1.6 : 1.2}
                  strokeDasharray={edge.isSelfLoop && count === 0 ? '3 3' : undefined}
                  markerEnd={
                    isLast || count > 0
                      ? isEscalationEdge
                        ? 'url(#fsm-arrow-amber)'
                        : 'url(#fsm-arrow-active)'
                      : 'url(#fsm-arrow)'
                  }
                />
                {isLast && (
                  <circle r="3" fill={activeStroke}>
                    <animateMotion dur="1.1s" repeatCount="indefinite" path={edge.path} />
                  </circle>
                )}
                {count > 0 && (
                  <g transform={`translate(${edge.badgeX - 14}, ${edge.badgeY - 9})`}>
                    <rect
                      width="28"
                      height="17"
                      rx="8.5"
                      fill="var(--card)"
                      stroke={isLast ? activeStroke : 'var(--border)'}
                      strokeWidth="1.1"
                    />
                    <text
                      x="14"
                      y="11.5"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="var(--font-mono)"
                      fill={isLast ? activeStroke : 'var(--text-muted)'}
                    >
                      ×{count}
                    </text>
                  </g>
                )}
                {edge.isSelfLoop && count === 0 && (
                  <text
                    x={edge.badgeX}
                    y={edge.badgeY + 2}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                    fill="var(--text-subtle)"
                  >
                    retry
                  </text>
                )}
              </g>
            );
          })}

          {/* State Cards */}
          {STATES.map((st) => {
            const isCurrent = st.id === currentState;
            const isVisited = completedEvents.some((e) => e.from === st.id || e.to === st.id);
            const Icon = stateIcon(st.id);

            return (
              <g
                key={st.id}
                transform={`translate(${st.x}, ${st.y})`}
                className="cursor-pointer"
                onClick={() => setInspectedState(st.id === inspectedState ? null : st.id)}
              >
                {/* Soft glowing aura for current state */}
                {isCurrent && (
                  <rect
                    x="-5"
                    y="-5"
                    width={CARD_W + 10}
                    height={CARD_H + 10}
                    rx="15"
                    fill={st.accent}
                    opacity="0.18"
                    filter="url(#fsm-glow)"
                  />
                )}
                <rect
                  width={CARD_W}
                  height={CARD_H}
                  rx="11"
                  fill="var(--card)"
                  stroke={isCurrent ? st.accent : inspectedState === st.id ? 'var(--text-muted)' : 'var(--border)'}
                  strokeWidth={isCurrent ? 1.8 : 1.1}
                  opacity={isCurrent || isVisited || st.id === 'idle' ? 1 : 0.72}
                />
                <foreignObject x="8" y="7" width={CARD_W - 16} height={CARD_H - 14}>
                  <div className="flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-md"
                          style={{
                            backgroundColor: isCurrent ? `${st.accent}20` : 'var(--muted-bg)',
                            color: isCurrent ? st.accent : 'var(--text-muted)',
                          }}
                        >
                          <Icon className="h-3 w-3" />
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text)]">
                          {st.label}
                        </span>
                      </div>
                      {isCurrent && (
                        <span className="relative flex h-2 w-2">
                          <span
                            className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                            style={{ backgroundColor: st.accent }}
                          />
                          <span
                            className="relative inline-flex h-2 w-2 rounded-full"
                            style={{ backgroundColor: st.accent }}
                          />
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[9px] text-[var(--text-muted)]">
                      {st.subtitle}
                    </div>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Transition Log Footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--card)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 text-[11.5px]">
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
            style={{
              backgroundColor: `${activeMeta.accent}18`,
              color: activeMeta.accent,
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: activeMeta.accent }}
            />
            {currentState}
          </span>
          <span className="truncate text-[var(--text-muted)]">
            {lastEvent ? lastEvent.note : 'Idle — click Step or Auto-run to begin agent lifecycle.'}
          </span>
        </div>
        {lastEvent && (
          <span className="shrink-0 font-mono text-[10px] text-[var(--text-subtle)]">
            {lastEvent.from} → {lastEvent.to}
          </span>
        )}
      </div>
    </div>
  );
};

export default function AgentStateMachineDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentStateMachine />
    </div>
  );
}
