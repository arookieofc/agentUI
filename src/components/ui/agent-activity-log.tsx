import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  GitMerge,
  GitBranch,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Clock,
  Check,
} from 'lucide-react';
import { cn, formatDuration, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type LogEntryKind = 'thought' | 'spawn' | 'tool' | 'merge' | 'question' | 'complete';

export interface LogAgent {
  id: string;
  name: string;
  role: string;
  lane: number;
  color: string;
  variant: AgentMarkVariant;
}

export interface LogToolCall {
  name: string;
  summary: string;
  durationMs: number;
  tokens: number;
  input: string;
  output: string;
  status: 'ok' | 'warn';
}

export interface LogQuestion {
  prompt: string;
  context: string;
  options: { id: string; label: string; detail: string; recommended?: boolean }[];
}

export interface ActivityLogEntry {
  id: string;
  time: string;
  agentId: string;
  kind: LogEntryKind;
  title: string;
  body?: string;
  fromLane?: number;
  toLane?: number;
  activeLanes: number[];
  tool?: LogToolCall;
  question?: LogQuestion;
  requiresAnswer?: boolean;
}

export interface AgentActivityLogProps {
  runTitle: string;
  runId: string;
  agents: LogAgent[];
  entries: ActivityLogEntry[];
  className?: string;
}

const LANE_SPACING = 18;
const LANE_START_X = 14;

function laneX(lane: number) {
  return LANE_START_X + lane * LANE_SPACING;
}

export const AgentActivityLog: React.FC<AgentActivityLogProps> = ({
  runTitle,
  runId,
  agents,
  entries,
  className,
}) => {
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({
    'e-4': true,
  });
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'tools' | 'milestones'>('all');

  const agentMap = new Map(agents.map((a) => [a.id, a]));
  const maxLane = Math.max(...agents.map((a) => a.lane), 0);
  const railWidth = LANE_START_X * 2 + maxLane * LANE_SPACING;

  const visibleEntries = entries.filter((entry) => {
    if (entry.requiresAnswer && !selectedAnswer) return false;
    if (filter === 'tools') return entry.kind === 'tool' || entry.kind === 'question';
    if (filter === 'milestones') {
      return entry.kind === 'spawn' || entry.kind === 'merge' || entry.kind === 'question' || entry.kind === 'complete';
    }
    return true;
  });

  const toggleTool = (id: string) => {
    setExpandedTools((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetRun = () => {
    setSelectedAnswer(null);
    setExpandedTools({ 'e-4': true });
    setFilter('all');
  };

  const answeredOption = entries
    .find((e) => e.kind === 'question')
    ?.question?.options.find((o) => o.id === selectedAnswer);

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="bot" color="#1d93d2" size={15} active={!selectedAnswer} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold truncate">{runTitle}</h3>
              <span className="font-mono text-[11px] text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--muted-bg)]">
                {runId}
              </span>
            </div>
            <div className="flex items-center gap-2.5 mt-0.5 text-[11px] text-[var(--text-muted)]">
              {agents.map((a) => (
                <span key={a.id} className="inline-flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: a.color }}
                  />
                  <span>{a.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg bg-[var(--muted-bg)] p-0.5 border border-[var(--border)] text-[11px]">
            {(['all', 'tools', 'milestones'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'px-2 py-1 rounded-md capitalize transition-colors cursor-pointer',
                  filter === tab
                    ? 'bg-[var(--card)] text-[var(--text)] font-medium shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
          {selectedAnswer && (
            <button
              type="button"
              onClick={resetRun}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] border border-[var(--border)] transition-colors cursor-pointer"
              title="Reset question state"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Story log body */}
      <div className="px-3 py-2 max-h-[520px] overflow-y-auto aui-scroll">
        {visibleEntries.map((entry, idx) => {
          const agent = agentMap.get(entry.agentId) ?? agents[0];
          const isLast = idx === visibleEntries.length - 1;
          const isExpanded = !!expandedTools[entry.id];
          const nodeX = laneX(agent.lane);

          return (
            <div
              key={entry.id}
              className={cn(
                'relative flex items-stretch group',
                entry.requiresAnswer && 'animate-aui-fade-up'
              )}
            >
              {/* Left colored lane rails */}
              <div
                className="relative shrink-0 select-none"
                style={{ width: railWidth }}
              >
                <svg
                  className="absolute inset-0 w-full h-full overflow-visible"
                  preserveAspectRatio="none"
                >
                  {/* Vertical rails for active lanes */}
                  {entry.activeLanes.map((lane) => {
                    const laneAgent = agents.find((a) => a.lane === lane);
                    const x = laneX(lane);
                    const isSpawnDest = entry.kind === 'spawn' && entry.toLane === lane;
                    const isMergeSource = entry.kind === 'merge' && entry.fromLane === lane;
                    return (
                      <line
                        key={lane}
                        x1={x}
                        y1={isSpawnDest ? 18 : 0}
                        x2={x}
                        y2={isMergeSource ? 18 : isLast ? 18 : '100%'}
                        stroke={laneAgent?.color ?? '#1d93d2'}
                        strokeWidth={2}
                        strokeOpacity={0.45}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {/* Curved fork path when spawning a sub-agent */}
                  {entry.kind === 'spawn' &&
                    entry.fromLane !== undefined &&
                    entry.toLane !== undefined && (
                      <path
                        d={`M ${laneX(entry.fromLane)} 4 C ${laneX(entry.fromLane)} 14, ${laneX(entry.toLane)} 8, ${laneX(entry.toLane)} 18`}
                        fill="none"
                        stroke={agent.color}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    )}

                  {/* Curved merge path when joining back */}
                  {entry.kind === 'merge' &&
                    entry.fromLane !== undefined &&
                    entry.toLane !== undefined && (
                      <path
                        d={`M ${laneX(entry.fromLane)} 18 C ${laneX(entry.fromLane)} 26, ${laneX(entry.toLane)} 20, ${laneX(entry.toLane)} 32`}
                        fill="none"
                        stroke={
                          agents.find((a) => a.lane === entry.fromLane)?.color ?? agent.color
                        }
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    )}

                  {/* Node dot */}
                  <circle
                    cx={nodeX}
                    cy={18}
                    r={entry.kind === 'question' ? 5.5 : 4}
                    fill={entry.kind === 'question' ? '#f59e0b' : 'var(--card)'}
                    stroke={entry.kind === 'question' ? '#f59e0b' : agent.color}
                    strokeWidth={2}
                  />
                </svg>
              </div>

              {/* Entry Content */}
              <div className="flex-1 min-w-0 py-2 pl-2 pr-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AgentPixelMark
                      variant={agent.variant}
                      color={agent.color}
                      size={13}
                    />
                    <span
                      className="text-[11px] font-medium"
                      style={{ color: agent.color }}
                    >
                      {agent.name}
                    </span>
                    {entry.kind === 'spawn' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--muted-bg)] text-[var(--text-muted)]">
                        <GitBranch className="w-2.5 h-2.5" />
                        branched
                      </span>
                    )}
                    {entry.kind === 'merge' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <GitMerge className="w-2.5 h-2.5" />
                        merged
                      </span>
                    )}
                    {entry.kind === 'complete' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        done
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-subtle)] shrink-0">
                    {entry.time}
                  </span>
                </div>

                {/* Standard narrative text */}
                {entry.kind !== 'tool' && entry.kind !== 'question' && (
                  <div className="mt-1">
                    <p className="text-[12.5px] font-medium text-[var(--text)] leading-snug">
                      {entry.title}
                      {entry.id === 'e-7' && answeredOption
                        ? ` (${answeredOption.label})`
                        : ''}
                    </p>
                    {entry.body && (
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)] leading-relaxed">
                        {entry.body}
                      </p>
                    )}
                  </div>
                )}

                {/* Collapsible Tool Call Card */}
                {entry.kind === 'tool' && entry.tool && (
                  <div className="mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--preview)] overflow-hidden transition-colors">
                    <button
                      type="button"
                      onClick={() => toggleTool(entry.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        )}
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-medium text-[var(--text)]">
                          <BrandLogo name={entry.tool.name} size={14} />
                          {entry.tool.name}
                        </span>
                        <span className="text-[11.5px] text-[var(--text-muted)] truncate">
                          {entry.tool.summary}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        <span>{formatDuration(entry.tool.durationMs)}</span>
                        <span className="text-[var(--text-subtle)]">·</span>
                        <span>{formatCompactNumber(entry.tool.tokens)} tok</span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-3 pb-2.5 pt-1 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-2 animate-aui-fade-up">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-subtle)] mb-1">
                            Request
                          </div>
                          <pre className="p-2 rounded-lg bg-[var(--card)] border border-[var(--border)] font-mono text-[11px] text-[var(--text-muted)] overflow-x-auto whitespace-pre-wrap break-all">
                            {entry.tool.input}
                          </pre>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-subtle)] mb-1">
                            Response
                          </div>
                          <pre className="p-2 rounded-lg bg-[var(--card)] border border-[var(--border)] font-mono text-[11px] text-[var(--text)] overflow-x-auto whitespace-pre-wrap break-all">
                            {entry.tool.output}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Inline Waiting Question Card */}
                {entry.kind === 'question' && entry.question && (
                  <div
                    className={cn(
                      'mt-1.5 rounded-xl border p-3 transition-all',
                      selectedAnswer
                        ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                        : 'border-amber-500/40 bg-amber-500/[0.06]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        {selectedAnswer ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[12.5px] font-semibold text-[var(--text)]">
                              {entry.question.prompt}
                            </span>
                            {!selectedAnswer && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                <Clock className="w-2.5 h-2.5" />
                                Waiting for you
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                            {entry.question.context}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {entry.question.options.map((opt) => {
                        const isPicked = selectedAnswer === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedAnswer(opt.id)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-all cursor-pointer border',
                              isPicked
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : opt.recommended && !selectedAnswer
                                ? 'aui-btn-primary border-transparent'
                                : 'bg-[var(--card)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--hover-bg)]',
                              selectedAnswer && !isPicked && 'opacity-50'
                            )}
                          >
                            {isPicked && <Check className="w-3 h-3" />}
                            {!isPicked && opt.recommended && !selectedAnswer && (
                              <Sparkles className="w-3 h-3" />
                            )}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer status bar */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--border)] bg-[var(--panel)] text-[11px] text-[var(--text-muted)] tabular-nums">
        <span>
          {visibleEntries.length} events · 3 lanes ·{' '}
          {selectedAnswer ? 'Run resumed & completed' : 'Paused at decision point'}
        </span>
        <span className="font-mono">elapsed 14.2s</span>
      </div>
    </div>
  );
};

const DEMO_AGENTS: LogAgent[] = [
  { id: 'lead', name: 'Orchestrator', role: 'Lead', lane: 0, color: '#1d93d2', variant: 'bot' },
  { id: 'audit', name: 'SchemaScout', role: 'Research', lane: 1, color: '#8b5cf6', variant: 'orbit' },
  { id: 'patch', name: 'Patcher', role: 'Code', lane: 2, color: '#10b981', variant: 'code' },
];

const DEMO_ENTRIES: ActivityLogEntry[] = [
  {
    id: 'e-1',
    time: '00:00.2',
    agentId: 'lead',
    kind: 'thought',
    title: 'Scoped billing webhook latency spike to invoice_events table',
    body: 'Splitting into parallel schema audit and migration draft so we can safely index customer_id.',
    activeLanes: [0],
  },
  {
    id: 'e-2',
    time: '00:01.4',
    agentId: 'audit',
    kind: 'spawn',
    title: 'Branched off to inspect live query plans and lock contention',
    fromLane: 0,
    toLane: 1,
    activeLanes: [0, 1],
  },
  {
    id: 'e-3',
    time: '00:03.1',
    agentId: 'audit',
    kind: 'tool',
    title: 'sql.explain_analyze',
    activeLanes: [0, 1],
    tool: {
      name: 'sql.explain_analyze',
      summary: 'SELECT * FROM invoice_events WHERE customer_id = $1',
      durationMs: 420,
      tokens: 890,
      input: '{\n  "table": "invoice_events",\n  "rows_est": 18400000,\n  "read_only": true\n}',
      output: 'Seq Scan on invoice_events (cost=0..412890, actual=1842ms)\nMissing composite index (customer_id, created_at DESC)',
      status: 'ok',
    },
  },
  {
    id: 'e-4',
    time: '00:05.0',
    agentId: 'patch',
    kind: 'spawn',
    title: 'Branched off to draft concurrent migration & repository query',
    fromLane: 0,
    toLane: 2,
    activeLanes: [0, 1, 2],
  },
  {
    id: 'e-5',
    time: '00:07.8',
    agentId: 'patch',
    kind: 'tool',
    title: 'github.write_patch',
    activeLanes: [0, 1, 2],
    tool: {
      name: 'github.write_patch',
      summary: 'migrations/20261208_invoice_events_idx.sql',
      durationMs: 280,
      tokens: 1240,
      input: 'CREATE INDEX CONCURRENTLY idx_invoice_events_cust_created\nON invoice_events (customer_id, created_at DESC);',
      output: 'Patch verified · 0 lock hazards · lint passed (pg-squawk)',
      status: 'ok',
    },
  },
  {
    id: 'e-6',
    time: '00:09.2',
    agentId: 'audit',
    kind: 'merge',
    title: 'Merged query telemetry back to Orchestrator',
    body: 'Confirmed 18.4M rows; non-concurrent index would block writes for ~38s.',
    fromLane: 1,
    toLane: 0,
    activeLanes: [0, 1, 2],
  },
  {
    id: 'e-q',
    time: '00:10.4',
    agentId: 'lead',
    kind: 'question',
    title: 'Deployment strategy approval',
    activeLanes: [0, 2],
    question: {
      prompt: 'How should we roll out the composite index on production?',
      context:
        'SchemaScout confirmed 18.4M rows. CONCURRENTLY avoids write locks but takes ~4m and requires disabling transaction wrap.',
      options: [
        {
          id: 'concurrent',
          label: 'Run CONCURRENTLY now',
          detail: 'Zero write lock, ~4m build',
          recommended: true,
        },
        {
          id: 'staging',
          label: 'Apply to staging first',
          detail: 'Verify p99 before prod',
        },
        {
          id: 'pr-only',
          label: 'Open PR only',
          detail: 'Hold execution for manual review',
        },
      ],
    },
  },
  {
    id: 'e-7',
    time: '00:12.6',
    agentId: 'patch',
    kind: 'merge',
    title: 'Merged migration plan & updated rollout config',
    fromLane: 2,
    toLane: 0,
    activeLanes: [0, 2],
    requiresAnswer: true,
  },
  {
    id: 'e-8',
    time: '00:14.2',
    agentId: 'lead',
    kind: 'complete',
    title: 'Run finished cleanly — PR #482 queued with your chosen rollout mode',
    body: 'Estimated webhook p99 latency drops from 1,842ms to 6.4ms.',
    activeLanes: [0],
    requiresAnswer: true,
  },
];

export default function AgentActivityLogDemo() {
  return (
    <AgentActivityLog
      runTitle="Investigate Billing Webhook Latency"
      runId="run_94f2c"
      agents={DEMO_AGENTS}
      entries={DEMO_ENTRIES}
    />
  );
}
