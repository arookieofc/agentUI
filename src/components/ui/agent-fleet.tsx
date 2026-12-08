import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Layers,
  Clock,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface FleetSubAgent {
  id: string;
  name: string;
  task: string;
  status: 'running' | 'done' | 'waiting';
  durationMs: number;
}

export interface FleetTopAgent {
  id: string;
  name: string;
  mission: string;
  color: string;
  variant: AgentMarkVariant;
  status: 'running' | 'done' | 'waiting';
  progress: number;
  subAgents: FleetSubAgent[];
}

export interface AgentFleetProps {
  fleet: FleetTopAgent[];
  className?: string;
}

export const AgentFleet: React.FC<AgentFleetProps> = ({ fleet, className }) => {
  const [expandedId, setExpandedId] = useState<string | null>(
    fleet[0]?.id ?? null
  );

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const totalSubAgents = fleet.reduce((sum, a) => sum + a.subAgents.length, 0);

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-[13px] font-semibold">Agent Fleet</h3>
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            {fleet.length} leads · {totalSubAgents} sub-agents
          </span>
        </div>

        <span className="text-[11px] text-[var(--text-subtle)]">
          Click a fleet card to expand its tree
        </span>
      </div>

      {/* Horizontal Fleet Strip where active card expands its sub-agent tree to the right */}
      <div className="p-3.5 overflow-x-auto aui-scroll">
        <div className="flex items-stretch gap-3 min-w-max sm:min-w-0">
          {fleet.map((agent) => {
            const isOpen = expandedId === agent.id;
            const doneCount = agent.subAgents.filter(
              (s) => s.status === 'done'
            ).length;

            return (
              <div
                key={agent.id}
                className={cn(
                  'flex items-stretch rounded-2xl border transition-all duration-300 overflow-hidden',
                  isOpen
                    ? 'border-[var(--accent)] bg-[var(--card)] shadow-[var(--lift-shadow)] flex-[2.4]'
                    : 'border-[var(--border)] bg-[var(--preview)] hover:border-[var(--focus-ring)] flex-1 min-w-[168px]'
                )}
              >
                {/* Parent Compact Card */}
                <button
                  type="button"
                  onClick={() => toggleExpand(agent.id)}
                  className={cn(
                    'text-left p-3 flex flex-col justify-between transition-all cursor-pointer shrink-0',
                    isOpen ? 'w-[185px] bg-[var(--panel)] border-r border-[var(--border)]' : 'w-full'
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--card)] flex items-center justify-center shrink-0">
                        <AgentPixelMark
                          variant={agent.variant}
                          color={agent.color}
                          size={14}
                          active={agent.status === 'running'}
                        />
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium',
                          agent.status === 'done'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : agent.status === 'waiting'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        )}
                      >
                        {agent.status === 'running' && (
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        )}
                        {agent.status === 'done' && (
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        )}
                        {agent.status === 'waiting' && (
                          <AlertTriangle className="w-2.5 h-2.5" />
                        )}
                        {agent.status}
                      </span>
                    </div>

                    <div className="mt-2.5">
                      <div className="text-[12.5px] font-semibold truncate">
                        {agent.name}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] line-clamp-2 leading-snug">
                        {agent.mission}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between text-[10.5px] font-mono tabular-nums text-[var(--text-muted)] mb-1.5">
                      <span>
                        {doneCount}/{agent.subAgents.length} sub-agents
                      </span>
                      <span>{agent.progress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--muted-bg)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${agent.progress}%`,
                          backgroundColor: agent.color,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10.5px] font-medium text-[var(--accent)]">
                      <span>{isOpen ? 'Fold tree' : 'Inspect tree'}</span>
                      {isOpen ? (
                        <ChevronLeft className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </div>
                </button>

                {/* Expanded Sub-Agent Tree Drawer to the Right */}
                {isOpen && (
                  <div className="flex items-stretch flex-1 min-w-[230px] p-3 pl-0 bg-[var(--card)] animate-aui-fade-up">
                    {/* Curved SVG Tree Connector */}
                    <div className="w-9 shrink-0">
                      <svg
                        viewBox="0 0 36 100"
                        preserveAspectRatio="none"
                        className="w-full h-full overflow-visible"
                      >
                        {agent.subAgents.map((sub, i) => {
                          const y2 =
                            ((i + 0.5) / agent.subAgents.length) * 100;
                          return (
                            <path
                              key={sub.id}
                              d={`M 0 50 C 16 50, 18 ${y2}, 36 ${y2}`}
                              fill="none"
                              stroke={agent.color}
                              strokeWidth={1.75}
                              strokeOpacity={sub.status === 'done' ? 0.6 : 0.9}
                              strokeDasharray={
                                sub.status === 'running' ? '4 3' : undefined
                              }
                              vectorEffect="non-scaling-stroke"
                            />
                          );
                        })}
                      </svg>
                    </div>

                    {/* Sub-Agent Node List */}
                    <div className="flex-1 flex flex-col justify-around gap-2 min-w-0">
                      {agent.subAgents.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-[var(--border)] bg-[var(--preview)] px-2.5 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor:
                                    sub.status === 'done'
                                      ? '#10b981'
                                      : sub.status === 'waiting'
                                      ? '#f59e0b'
                                      : agent.color,
                                }}
                              />
                              <span className="text-[11.5px] font-semibold truncate">
                                {sub.name}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-[var(--text-muted)] truncate mt-0.5">
                              {sub.task}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums text-[var(--text-subtle)] shrink-0">
                            <Clock className="w-2.5 h-2.5" />
                            {formatDuration(sub.durationMs)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const DEMO_FLEET: FleetTopAgent[] = [
  {
    id: 'fl-1',
    name: 'Checkout Migrator',
    mission: 'Upgrade Stripe API to 2026-08 and migrate webhook schemas.',
    color: '#1d93d2',
    variant: 'bot',
    status: 'running',
    progress: 72,
    subAgents: [
      {
        id: 's1-1',
        name: 'SchemaMapper',
        task: 'Diffed 14 webhook event payloads',
        status: 'done',
        durationMs: 2400,
      },
      {
        id: 's1-2',
        name: 'HandlerPatcher',
        task: 'Updating payout.paid TypeScript types',
        status: 'running',
        durationMs: 3900,
      },
      {
        id: 's1-3',
        name: 'ReplayTester',
        task: 'Queued 40 fixture events',
        status: 'waiting',
        durationMs: 820,
      },
    ],
  },
  {
    id: 'fl-2',
    name: 'Docs Gardener',
    mission: 'Sync SDK reference examples with latest GraphQL schema.',
    color: '#10b981',
    variant: 'spark',
    status: 'done',
    progress: 100,
    subAgents: [
      {
        id: 's2-1',
        name: 'ASTExtractor',
        task: 'Parsed 38 exported query resolvers',
        status: 'done',
        durationMs: 1120,
      },
      {
        id: 's2-2',
        name: 'SnippetRunner',
        task: 'Verified 24 MDX code blocks compile',
        status: 'done',
        durationMs: 2940,
      },
    ],
  },
  {
    id: 'fl-3',
    name: 'Security Triage',
    mission: 'Audit new OAuth consent routes and secret scanning alerts.',
    color: '#8b5cf6',
    variant: 'shield',
    status: 'waiting',
    progress: 64,
    subAgents: [
      {
        id: 's3-1',
        name: 'TokenChecker',
        task: 'Verified PKCE S256 enforcement',
        status: 'done',
        durationMs: 1650,
      },
      {
        id: 's3-2',
        name: 'ScopeGate',
        task: 'Awaiting approval on admin:billing scope',
        status: 'waiting',
        durationMs: 4100,
      },
      {
        id: 's3-3',
        name: 'HeaderAudit',
        task: 'Checking CSP nonce coverage',
        status: 'running',
        durationMs: 1290,
      },
    ],
  },
];

export default function AgentFleetDemo() {
  return <AgentFleet fleet={DEMO_FLEET} />;
}
