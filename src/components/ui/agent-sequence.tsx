import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Terminal,
  User,
  Wrench,
  AlertTriangle,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type LifelineId = 'you' | 'orchestrator' | 'subagent' | 'tools';

export interface SequenceMessage {
  id: string;
  from: LifelineId;
  to: LifelineId;
  label: string;
  kind: 'request' | 'reply';
  durationMs: number;
  tokens?: number;
  status?: 'ok' | 'retry';
  frame?: 'par' | 'retry';
  payload: string;
}

export interface AgentSequenceProps {
  messages?: SequenceMessage[];
  runId?: string;
  className?: string;
}

const LIFELINES: { id: LifelineId; label: string; sub: string; x: number; color: string }[] = [
  { id: 'you', label: 'You', sub: 'Requester', x: 78, color: '#737373' },
  { id: 'orchestrator', label: 'Orchestrator', sub: 'claude-3.7', x: 242, color: '#1d93d2' },
  { id: 'subagent', label: 'Sub-agent', sub: 'code-worker', x: 406, color: '#8b5cf6' },
  { id: 'tools', label: 'Tools', sub: 'MCP sandbox', x: 570, color: '#10b981' },
];

const DEFAULT_MESSAGES: SequenceMessage[] = [
  {
    id: 'm1',
    from: 'you',
    to: 'orchestrator',
    label: 'Fix flaky auth test & open PR',
    kind: 'request',
    durationMs: 42,
    tokens: 310,
    status: 'ok',
    payload: '{ "intent": "fix_flaky_test", "suite": "auth.spec.ts", "open_pr": true }',
  },
  {
    id: 'm2',
    from: 'orchestrator',
    to: 'subagent',
    label: 'inspect_test("auth.spec.ts")',
    kind: 'request',
    durationMs: 185,
    tokens: 840,
    status: 'ok',
    frame: 'par',
    payload: '{ "worker": "code-worker-1", "files": ["tests/auth.spec.ts", "src/jwt.ts"] }',
  },
  {
    id: 'm3',
    from: 'orchestrator',
    to: 'tools',
    label: 'git_log(limit=12)',
    kind: 'request',
    durationMs: 120,
    status: 'ok',
    frame: 'par',
    payload: '{ "tool": "git_log", "path": "src/jwt.ts", "limit": 12 }',
  },
  {
    id: 'm4',
    from: 'tools',
    to: 'orchestrator',
    label: '12 commits (clock skew ref)',
    kind: 'reply',
    durationMs: 95,
    status: 'ok',
    frame: 'par',
    payload: '{ "commits": ["a9f1c02 fix token expiry", "88d21e0 upgrade jose@5.9"] }',
  },
  {
    id: 'm5',
    from: 'subagent',
    to: 'tools',
    label: 'run_vitest("auth.spec.ts")',
    kind: 'request',
    durationMs: 640,
    status: 'retry',
    frame: 'retry',
    payload: '{ "cmd": "vitest run auth.spec.ts", "attempt": 1, "timeout_ms": 5000 }',
  },
  {
    id: 'm6',
    from: 'tools',
    to: 'subagent',
    label: '504 sandbox cold-start → retry',
    kind: 'reply',
    durationMs: 310,
    status: 'retry',
    frame: 'retry',
    payload: '{ "error": "SANDBOX_WARMING", "retry_after_ms": 250, "attempt": 2 }',
  },
  {
    id: 'm7',
    from: 'tools',
    to: 'subagent',
    label: '14/14 passed (284ms)',
    kind: 'reply',
    durationMs: 284,
    status: 'ok',
    frame: 'retry',
    payload: '{ "passed": 14, "failed": 0, "diff_lines": 18, "leeway_sec": 5 }',
  },
  {
    id: 'm8',
    from: 'subagent',
    to: 'orchestrator',
    label: 'Patch + test verified',
    kind: 'reply',
    durationMs: 210,
    tokens: 1290,
    status: 'ok',
    payload: '{ "branch": "fix/jwt-clock-skew", "checks": "green", "files_changed": 2 }',
  },
  {
    id: 'm9',
    from: 'orchestrator',
    to: 'you',
    label: 'PR #418 ready for review',
    kind: 'reply',
    durationMs: 140,
    tokens: 460,
    status: 'ok',
    payload: '{ "pr_url": "github.com/acme/app/pull/418", "summary": "Added 5s JWT clock skew tolerance" }',
  },
];

const LIFELINE_X: Record<LifelineId, number> = {
  you: 78,
  orchestrator: 242,
  subagent: 406,
  tools: 570,
};

export const AgentSequence: React.FC<AgentSequenceProps> = ({
  messages = DEFAULT_MESSAGES,
  runId = 'run_84f2c',
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>(messages[4]?.id ?? messages[0]?.id ?? '');
  const [visibleCount, setVisibleCount] = useState<number>(messages.length);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (visibleCount >= messages.length) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = visibleCount + 1;
      setVisibleCount(next);
      const nextMsg = messages[next - 1];
      if (nextMsg) setSelectedId(nextMsg.id);
    }, 680);
    return () => window.clearTimeout(timer);
  }, [playing, visibleCount, messages]);

  const handlePlayToggle = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (visibleCount >= messages.length) {
        setVisibleCount(1);
        setSelectedId(messages[0]?.id ?? '');
      }
      setPlaying(true);
    }
  };

  const handleReset = () => {
    setPlaying(false);
    setVisibleCount(messages.length);
    setSelectedId(messages[0]?.id ?? '');
  };

  const selected = messages.find((m) => m.id === selectedId) ?? messages[0];
  const totalMs = messages.reduce((sum, m) => sum + m.durationMs, 0);

  const topY = 58;
  const rowStep = 34;
  const startMsgY = 92;
  const bottomY = startMsgY + messages.length * rowStep + 14;

  // Compute frame boxes for contiguous par and retry blocks
  const getFrameRange = (frameName: 'par' | 'retry') => {
    const indices = messages
      .map((m, i) => (m.frame === frameName ? i : -1))
      .filter((i) => i >= 0);
    if (indices.length === 0) return null;
    const first = indices[0];
    const last = indices[indices.length - 1];
    return {
      first,
      last,
      y: startMsgY + first * rowStep - 22,
      height: (last - first + 1) * rowStep + 12,
    };
  };

  const parBox = getFrameRange('par');
  const retryBox = getFrameRange('retry');

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="grid" color="#1d93d2" size={14} active={playing} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Run Sequence
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {runId}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Click any message arrow to inspect payloads and retry frames
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            <Clock className="h-3 w-3" />
            {formatDuration(totalMs)}
          </span>
          <button
            type="button"
            onClick={handlePlayToggle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover-bg)]"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? 'Pause' : 'Replay'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            title="Show all steps"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* UML Sequence Diagram SVG */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-2">
        <svg
          viewBox={`0 0 648 ${bottomY + 12}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Agent UML sequence diagram"
        >
          <defs>
            <marker
              id="seq-arrow-solid"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--text)" />
            </marker>
            <marker
              id="seq-arrow-accent"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#1d93d2" />
            </marker>
            <marker
              id="seq-arrow-amber"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
            <marker
              id="seq-arrow-open"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 1.5 L 9 5 L 1 8.5"
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </marker>
            <marker
              id="seq-arrow-open-accent"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 1.5 L 9 5 L 1 8.5"
                fill="none"
                stroke="#1d93d2"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </marker>
          </defs>

          {/* Shaded UML Frame: par */}
          {parBox && visibleCount > parBox.first && (
            <g>
              <rect
                x="208"
                y={parBox.y}
                width="396"
                height={parBox.height}
                rx="8"
                fill="#1d93d2"
                fillOpacity="0.055"
                stroke="#1d93d2"
                strokeOpacity="0.28"
                strokeWidth="1"
              />
              {/* UML pentagon tab */}
              <path
                d={`M 208 ${parBox.y + 8} Q 208 ${parBox.y} 216 ${parBox.y} L 254 ${parBox.y} L 254 ${parBox.y + 12} L 246 ${parBox.y + 18} L 208 ${parBox.y + 18} Z`}
                fill="#1d93d2"
                fillOpacity="0.16"
                stroke="#1d93d2"
                strokeOpacity="0.32"
                strokeWidth="0.9"
              />
              <text
                x="228"
                y={parBox.y + 12}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill="#1d93d2"
              >
                par
              </text>
              <text
                x="262"
                y={parBox.y + 12}
                fontSize="8.5"
                fontFamily="var(--font-mono)"
                fill="var(--text-subtle)"
              >
                [concurrent inspection]
              </text>
            </g>
          )}

          {/* Shaded UML Frame: retry */}
          {retryBox && visibleCount > retryBox.first && (
            <g>
              <rect
                x="370"
                y={retryBox.y}
                width="234"
                height={retryBox.height}
                rx="8"
                fill="#f59e0b"
                fillOpacity="0.065"
                stroke="#f59e0b"
                strokeOpacity="0.34"
                strokeWidth="1"
              />
              <path
                d={`M 370 ${retryBox.y + 8} Q 370 ${retryBox.y} 378 ${retryBox.y} L 424 ${retryBox.y} L 424 ${retryBox.y + 12} L 416 ${retryBox.y + 18} L 370 ${retryBox.y + 18} Z`}
                fill="#f59e0b"
                fillOpacity="0.18"
                stroke="#f59e0b"
                strokeOpacity="0.38"
                strokeWidth="0.9"
              />
              <text
                x="395"
                y={retryBox.y + 12}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill="#d97706"
              >
                retry
              </text>
              <text
                x="432"
                y={retryBox.y + 12}
                fontSize="8.5"
                fontFamily="var(--font-mono)"
                fill="var(--text-subtle)"
              >
                [max 2× backoff]
              </text>
            </g>
          )}

          {/* Vertical Lifelines */}
          {LIFELINES.map((line) => (
            <g key={line.id}>
              <line
                x1={line.x}
                y1={topY}
                x2={line.x}
                y2={bottomY}
                stroke="var(--border)"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              {/* Actor Header Card */}
              <g transform={`translate(${line.x - 58}, 10)`}>
                <rect
                  width="116"
                  height="42"
                  rx="9"
                  fill="var(--card)"
                  stroke="var(--border)"
                  strokeWidth="1.1"
                />
                <foreignObject x="6" y="5" width="104" height="32">
                  <div className="flex h-full items-center gap-1.5">
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                      style={{ backgroundColor: `${line.color}18`, color: line.color }}
                    >
                      {line.id === 'you' ? (
                        <User className="h-3.5 w-3.5" />
                      ) : line.id === 'tools' ? (
                        <Wrench className="h-3.5 w-3.5" />
                      ) : (
                        <AgentPixelMark
                          variant={line.id === 'orchestrator' ? 'bot' : 'code'}
                          color={line.color}
                          size={12}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[10px] font-semibold text-[var(--text)]">
                        {line.label}
                      </div>
                      <div className="truncate font-mono text-[8.5px] text-[var(--text-muted)]">
                        {line.sub}
                      </div>
                    </div>
                  </div>
                </foreignObject>
              </g>
            </g>
          ))}

          {/* Activation Bars */}
          <rect
            x={LIFELINE_X.orchestrator - 4}
            y={startMsgY - 4}
            width="8"
            height={messages.length * rowStep - 16}
            rx="3"
            fill="#1d93d2"
            fillOpacity="0.16"
            stroke="#1d93d2"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
          <rect
            x={LIFELINE_X.subagent - 4}
            y={startMsgY + rowStep - 4}
            width="8"
            height={rowStep * 6 + 8}
            rx="3"
            fill="#8b5cf6"
            fillOpacity="0.16"
            stroke="#8b5cf6"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
          <rect
            x={LIFELINE_X.tools - 4}
            y={startMsgY + rowStep * 2 - 4}
            width="8"
            height={rowStep * 5 + 4}
            rx="3"
            fill="#10b981"
            fillOpacity="0.15"
            stroke="#10b981"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />

          {/* Sequence Message Arrows */}
          {messages.slice(0, visibleCount).map((msg, idx) => {
            const y = startMsgY + idx * rowStep;
            const x1 = LIFELINE_X[msg.from];
            const x2 = LIFELINE_X[msg.to];
            const dir = x2 > x1 ? 1 : -1;
            const startX = x1 + dir * 5;
            const endX = x2 - dir * 7;
            const midX = (startX + endX) / 2;
            const isSelected = msg.id === selected?.id;
            const isReply = msg.kind === 'reply';
            const isRetry = msg.status === 'retry';

            const strokeColor = isSelected
              ? '#1d93d2'
              : isRetry
              ? '#d97706'
              : isReply
              ? 'var(--text-muted)'
              : 'var(--text)';

            const markerEnd = isReply
              ? isSelected
                ? 'url(#seq-arrow-open-accent)'
                : 'url(#seq-arrow-open)'
              : isSelected
              ? 'url(#seq-arrow-accent)'
              : isRetry
              ? 'url(#seq-arrow-amber)'
              : 'url(#seq-arrow-solid)';

            return (
              <g
                key={msg.id}
                onClick={() => setSelectedId(msg.id)}
                className="cursor-pointer group"
              >
                {/* Invisible wider hit target */}
                <rect
                  x={Math.min(x1, x2) - 4}
                  y={y - 16}
                  width={Math.abs(x2 - x1) + 8}
                  height="26"
                  rx="6"
                  fill={isSelected ? '#1d93d2' : 'transparent'}
                  fillOpacity={isSelected ? 0.08 : 0}
                />

                {/* Step number badge on far left */}
                <text
                  x="16"
                  y={y + 3}
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                  fill={isSelected ? '#1d93d2' : 'var(--text-subtle)'}
                  fontWeight={isSelected ? '700' : '500'}
                >
                  {String(idx + 1).padStart(2, '0')}
                </text>

                {/* Arrow line */}
                <line
                  x1={startX}
                  y1={y}
                  x2={endX}
                  y2={y}
                  stroke={strokeColor}
                  strokeWidth={isSelected ? 1.8 : 1.3}
                  strokeDasharray={isReply ? '4 3' : undefined}
                  markerEnd={markerEnd}
                />

                {/* Label pill */}
                <g transform={`translate(${midX}, ${y - 6})`}>
                  <rect
                    x={-Math.min(108, msg.label.length * 3.1 + 14)}
                    y="-10.5"
                    width={Math.min(216, msg.label.length * 6.2 + 28)}
                    height="15"
                    rx="4"
                    fill="var(--preview)"
                    stroke={isSelected ? '#1d93d2' : 'transparent'}
                    strokeWidth="0.8"
                  />
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily={isReply ? 'var(--font-sans)' : 'var(--font-mono)'}
                    fontWeight={isSelected ? '600' : '500'}
                    fill={
                      isSelected
                        ? '#1d93d2'
                        : isRetry
                        ? '#d97706'
                        : 'var(--text)'
                    }
                  >
                    {msg.label}
                  </text>
                </g>

                {/* Duration chip at far right */}
                <text
                  x="634"
                  y={y + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-subtle)"
                >
                  {msg.durationMs}ms
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Clickable Message Inspector */}
      {selected && (
        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="font-mono text-[11.5px] font-semibold text-[var(--text)]">
                {selected.from} {selected.kind === 'reply' ? '⇠' : '→'} {selected.to}
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-medium',
                  selected.status === 'retry'
                    ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                    : selected.kind === 'reply'
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                )}
              >
                {selected.status === 'retry' ? (
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    retry
                  </span>
                ) : selected.kind === 'reply' ? (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    reply
                  </span>
                ) : (
                  'request'
                )}
              </span>
              {selected.frame && (
                <span className="rounded border border-[var(--border)] bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  frame:{selected.frame}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
              <span>{selected.durationMs}ms</span>
              {selected.tokens && <span>{selected.tokens} tok</span>}
            </div>
          </div>
          <pre className="aui-scroll overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-2 font-mono text-[11px] leading-relaxed text-[var(--text-muted)]">
            {selected.payload}
          </pre>
        </div>
      )}
    </div>
  );
};

export default function AgentSequenceDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentSequence />
    </div>
  );
}
