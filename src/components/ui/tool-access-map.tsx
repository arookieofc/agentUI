import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Play,
  X,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type ToolNodeStatus = 'active' | 'used' | 'failed' | 'unused';

export interface ToolCallRecord {
  id: string;
  timestamp: string;
  args: string;
  status: 'ok' | 'error';
  durationMs: number;
  preview: string;
}

export interface RadialTool {
  id: string;
  name: string;
  scope: string;
  status: ToolNodeStatus;
  calls: ToolCallRecord[];
}

export interface ToolAccessMapProps {
  agentName?: string;
  initialTools?: RadialTool[];
  className?: string;
}

const DEFAULT_TOOLS: RadialTool[] = [
  {
    id: 'linear_issue',
    name: 'Linear',
    scope: 'write:issues',
    status: 'active',
    calls: [
      {
        id: 'c-1',
        timestamp: '14:02:11',
        args: '{ issue: "ENG-1842", state: "In Progress" }',
        status: 'ok',
        durationMs: 214,
        preview: 'Updated ENG-1842 · assignee=agent-bot',
      },
      {
        id: 'c-2',
        timestamp: '14:02:18',
        args: '{ team: "Billing", filter: "priority=urgent" }',
        status: 'ok',
        durationMs: 186,
        preview: '3 open urgent tickets matched',
      },
    ],
  },
  {
    id: 'postgres_query',
    name: 'Postgres',
    scope: 'read:billing',
    status: 'used',
    calls: [
      {
        id: 'c-3',
        timestamp: '14:02:13',
        args: '{ sql: "SELECT status FROM invoices WHERE id=$1" }',
        status: 'ok',
        durationMs: 92,
        preview: '1 row · status="paid"',
      },
    ],
  },
  {
    id: 'stripe_refund',
    name: 'Stripe',
    scope: 'write:payments',
    status: 'failed',
    calls: [
      {
        id: 'c-4',
        timestamp: '14:02:16',
        args: '{ charge_id: "ch_98a2", amount: 4900 }',
        status: 'error',
        durationMs: 640,
        preview: '429 RateLimitError: retry after 1s',
      },
    ],
  },
  {
    id: 'github_pr',
    name: 'GitHub',
    scope: 'read:repo',
    status: 'used',
    calls: [
      {
        id: 'c-5',
        timestamp: '14:02:09',
        args: '{ pr: 1428, include_diff: false }',
        status: 'ok',
        durationMs: 310,
        preview: 'PR #1428 merged · 4 checks passed',
      },
    ],
  },
  {
    id: 'slack_notify',
    name: 'Slack',
    scope: 'write:notify',
    status: 'unused',
    calls: [],
  },
  {
    id: 'vercel_deploy',
    name: 'Vercel',
    scope: 'read:deploys',
    status: 'used',
    calls: [
      {
        id: 'c-6',
        timestamp: '14:02:14',
        args: '{ project: "billing-api", env: "production" }',
        status: 'ok',
        durationMs: 175,
        preview: 'Ready · dpl_8f2a9c (12m ago)',
      },
    ],
  },
  {
    id: 'sentry_events',
    name: 'Sentry',
    scope: 'read:errors',
    status: 'used',
    calls: [
      {
        id: 'c-7',
        timestamp: '14:02:12',
        args: '{ issue: "BILL-409", limit: 5 }',
        status: 'ok',
        durationMs: 148,
        preview: '14 events · spike in webhook worker',
      },
    ],
  },
  {
    id: 'terminal_exec',
    name: 'Terminal',
    scope: 'exec:sandbox',
    status: 'unused',
    calls: [],
  },
  {
    id: 'browser_fetch',
    name: 'Browser',
    scope: 'net:egress',
    status: 'unused',
    calls: [],
  },
];

const STATUS_STYLE: Record<
  ToolNodeStatus,
  { color: string; label: string; bg: string; badgeClass: string }
> = {
  active: {
    color: '#1d93d2',
    label: 'Active',
    bg: 'rgba(29, 147, 210, 0.14)',
    badgeClass: 'bg-[var(--accent-soft)] text-[#1d93d2]',
  },
  used: {
    color: '#10b981',
    label: 'Used',
    bg: 'rgba(16, 185, 129, 0.14)',
    badgeClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  },
  failed: {
    color: '#e11d48',
    label: 'Failed',
    bg: 'rgba(225, 29, 72, 0.14)',
    badgeClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  },
  unused: {
    color: '#8f8f8f',
    label: 'Unused',
    bg: 'var(--muted-bg)',
    badgeClass: 'bg-[var(--muted-bg)] text-[var(--text-muted)]',
  },
};

export const ToolAccessMap: React.FC<ToolAccessMapProps> = ({
  agentName = 'Support Orchestrator',
  initialTools = DEFAULT_TOOLS,
  className,
}) => {
  const [tools, setTools] = useState<RadialTool[]>(initialTools);
  const [selectedId, setSelectedId] = useState<string | null>('stripe_refund');
  const [replayingCallKey, setReplayingCallKey] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const selectedTool = tools.find((t) => t.id === selectedId) ?? null;

  const handleReplay = (toolId: string, baseCall?: ToolCallRecord) => {
    const key = `${toolId}:${baseCall?.id ?? 'new'}`;
    if (replayingCallKey) return;
    setReplayingCallKey(key);

    // Mark tool active (pulsing blue) while replaying
    setTools((prev) =>
      prev.map((t) => (t.id === toolId ? { ...t, status: 'active' } : t))
    );

    const timer = window.setTimeout(() => {
      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      const durationMs = 140 + Math.floor(Math.random() * 190);
      const replayed: ToolCallRecord = {
        id: `replay-${Date.now()}`,
        timestamp: ts,
        args: baseCall?.args ?? '{ dryRun: false }',
        status: 'ok',
        durationMs,
        preview:
          baseCall?.status === 'error'
            ? '200 OK · replayed successfully (idempotency key matched)'
            : '200 OK · replayed cleanly',
      };

      setTools((prev) =>
        prev.map((t) =>
          t.id === toolId
            ? { ...t, status: 'used', calls: [replayed, ...t.calls] }
            : t
        )
      );
      setReplayingCallKey(null);
    }, 850);

    timersRef.current.push(timer);
  };

  // Radial geometry
  const W = 660;
  const H = 340;
  const cx = W / 2;
  const cy = H / 2;
  const rx = 236;
  const ry = 128;

  const counts = {
    active: tools.filter((t) => t.status === 'active').length,
    used: tools.filter((t) => t.status === 'used').length,
    failed: tools.filter((t) => t.status === 'failed').length,
    unused: tools.filter((t) => t.status === 'unused').length,
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="bot" size={16} color="#1d93d2" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
              Tool Access Map
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Click any reachable tool to inspect calls and replay directly
            </p>
          </div>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          {(['active', 'used', 'failed', 'unused'] as const).map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 font-medium text-[var(--text-muted)] tabular-nums"
            >
              <span
                className={cn('h-2 w-2 rounded-full', s === 'active' && 'animate-pulse')}
                style={{ backgroundColor: STATUS_STYLE[s].color }}
              />
              {STATUS_STYLE[s].label} ({counts[s]})
            </span>
          ))}
        </div>
      </div>

      {/* Radial SVG Map */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Radial map of agent tool permissions and call status"
        >
          {/* Orbit guides */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="var(--border)"
            strokeDasharray="3 4"
            strokeWidth="1"
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx * 0.52}
            ry={ry * 0.52}
            fill="none"
            stroke="var(--border)"
            strokeOpacity="0.45"
            strokeWidth="1"
          />

          {/* Spokes */}
          {tools.map((tool, i) => {
            const angle = (i / tools.length) * Math.PI * 2 - Math.PI / 2;
            const tx = cx + Math.cos(angle) * rx;
            const ty = cy + Math.sin(angle) * ry;
            const style = STATUS_STYLE[tool.status];
            const isSelected = selectedId === tool.id;
            return (
              <line
                key={`spoke-${tool.id}`}
                x1={cx}
                y1={cy}
                x2={tx}
                y2={ty}
                stroke={style.color}
                strokeWidth={isSelected ? 2.2 : tool.status === 'unused' ? 1 : 1.5}
                strokeOpacity={tool.status === 'unused' ? 0.35 : isSelected ? 0.95 : 0.6}
                strokeDasharray={
                  tool.status === 'active'
                    ? '6 4'
                    : tool.status === 'unused'
                      ? '3 4'
                      : undefined
                }
                className={tool.status === 'active' ? 'animate-aui-dash' : undefined}
              />
            );
          })}

          {/* Center Agent Hub */}
          <g>
            <circle
              cx={cx}
              cy={cy}
              r={42}
              fill="var(--accent-soft)"
              stroke="#1d93d2"
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
            <circle
              cx={cx}
              cy={cy}
              r={33}
              fill="var(--card)"
              stroke="#1d93d2"
              strokeWidth="1.6"
            />
            {/* Inline pixel mark centered */}
            <g transform={`translate(${cx - 10}, ${cy - 16}) scale(4)`}>
              <rect x="1.08" y="0.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="2.08" y="0.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="3.08" y="0.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="0.08" y="1.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="2.08" y="1.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="4.08" y="1.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="0.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="1.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="2.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="3.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="4.08" y="2.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="1.08" y="3.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
              <rect x="3.08" y="3.08" width="0.84" height="0.84" rx="0.22" fill="#1d93d2" />
            </g>
            <text
              x={cx}
              y={cy + 18}
              textAnchor="middle"
              fill="var(--text)"
              fontSize="9.5"
              fontWeight="700"
            >
              AGENT
            </text>
          </g>

          {/* Radial Tool Nodes */}
          {tools.map((tool, i) => {
            const angle = (i / tools.length) * Math.PI * 2 - Math.PI / 2;
            const tx = cx + Math.cos(angle) * rx;
            const ty = cy + Math.sin(angle) * ry;
            const style = STATUS_STYLE[tool.status];
            const isSelected = selectedId === tool.id;
            const pillW = 124;
            const pillH = 38;

            return (
              <g
                key={tool.id}
                onClick={() => setSelectedId(tool.id)}
                className="cursor-pointer"
              >
                {/* Pulsing ring for active tools */}
                {tool.status === 'active' && (
                  <rect
                    x={tx - pillW / 2 - 4}
                    y={ty - pillH / 2 - 4}
                    width={pillW + 8}
                    height={pillH + 8}
                    rx="12"
                    fill="none"
                    stroke="#1d93d2"
                    strokeWidth="1.5"
                    strokeOpacity="0.45"
                    className="animate-pulse"
                  />
                )}

                <rect
                  x={tx - pillW / 2}
                  y={ty - pillH / 2}
                  width={pillW}
                  height={pillH}
                  rx="10"
                  fill="var(--preview)"
                  stroke={isSelected ? style.color : 'var(--border)'}
                  strokeWidth={isSelected ? 2 : 1.1}
                />

                {/* Brand Logo Tile */}
                <rect
                  x={tx - pillW / 2 + 6}
                  y={ty - 13}
                  width={26}
                  height={26}
                  rx="7"
                  fill="var(--card)"
                  stroke="var(--border)"
                  strokeWidth="0.9"
                />
                <g
                  transform={`translate(${tx - pillW / 2 + 10}, ${ty - 9})`}
                  className="text-[var(--text)]"
                >
                  <BrandLogo name={tool.name} size={18} />
                </g>

                {/* Status dot */}
                <circle
                  cx={tx + pillW / 2 - 8}
                  cy={ty - pillH / 2 + 8}
                  r="3.2"
                  fill={style.color}
                />

                <text
                  x={tx - pillW / 2 + 38}
                  y={ty - 2}
                  fill={tool.status === 'unused' ? 'var(--text-muted)' : 'var(--text)'}
                  fontSize="10.2"
                  fontWeight="600"
                >
                  {tool.name}
                </text>
                <text
                  x={tx - pillW / 2 + 38}
                  y={ty + 10.5}
                  fill="var(--text-subtle)"
                  fontSize="8.2"
                  fontFamily="var(--font-mono)"
                >
                  {tool.calls.length} {tool.calls.length === 1 ? 'call' : 'calls'} · {tool.scope}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Inspector Drawer */}
      {selectedTool && (
        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3 animate-aui-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
                <BrandLogo
                  name={selectedTool.name}
                  size={18}
                  className="text-[var(--text)]"
                />
              </div>
              <span className="font-mono text-[12px] font-semibold text-[var(--text)]">
                {selectedTool.name}
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  STATUS_STYLE[selectedTool.status].badgeClass
                )}
              >
                {STATUS_STYLE[selectedTool.status].label}
              </span>
              <span className="font-mono text-[10px] text-[var(--text-subtle)]">
                {selectedTool.scope} · {agentName}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {selectedTool.calls.length === 0 && (
                <button
                  type="button"
                  disabled={replayingCallKey !== null}
                  onClick={() => handleReplay(selectedTool.id)}
                  className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer disabled:opacity-50"
                >
                  {replayingCallKey === `${selectedTool.id}:new` ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Play className="h-3 w-3" />
                  )}
                  Test call
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {selectedTool.calls.length === 0 ? (
            <div className="py-3 text-center text-[11px] text-[var(--text-muted)]">
              Reachable by policy, not yet invoked during this session.
            </div>
          ) : (
            <div className="mt-2 flex flex-col gap-1.5 max-h-[170px] overflow-y-auto aui-scroll">
              {selectedTool.calls.map((call) => {
                const isReplaying = replayingCallKey === `${selectedTool.id}:${call.id}`;
                return (
                  <div
                    key={call.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-2 text-[11px]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {call.status === 'ok' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                        )}
                        <code className="font-mono text-[10.5px] text-[var(--text)] truncate">
                          {call.args}
                        </code>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 pl-5 text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                        <span>{call.timestamp}</span>
                        <span>·</span>
                        <span>{formatDuration(call.durationMs)}</span>
                        <span>·</span>
                        <span
                          className={
                            call.status === 'error'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-[var(--text-muted)]'
                          }
                        >
                          {call.preview}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={replayingCallKey !== null}
                      onClick={() => handleReplay(selectedTool.id, call)}
                      className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10.5px] font-medium cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {isReplaying ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                      {isReplaying ? 'Replaying…' : 'Replay call'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function ToolAccessMapDemo() {
  return <ToolAccessMap />;
}
