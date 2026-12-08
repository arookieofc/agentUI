import React, { useState } from 'react';
import {
  Check,
  AlertTriangle,
  Undo2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export interface BoardAgent {
  id: string;
  name: string;
  role: string;
  color: string;
  variant: AgentMarkVariant;
  status: 'active' | 'idle' | 'waiting';
  projectIds: string[];
}

export interface BoardProject {
  id: string;
  name: string;
  repo: string;
  source?: string;
  progress: number;
  outputIds: string[];
}

export interface BoardOutput {
  id: string;
  title: string;
  meta: string;
  kind: 'pr' | 'report' | 'release';
  source?: string;
  needsSignOff: boolean;
  approved?: boolean;
}

export interface AgentBoardProps {
  agents: BoardAgent[];
  projects: BoardProject[];
  outputs: BoardOutput[];
  className?: string;
}

export const AgentBoard: React.FC<AgentBoardProps> = ({
  agents,
  projects,
  outputs: initialOutputs,
  className,
}) => {
  const [outputs, setOutputs] = useState<BoardOutput[]>(initialOutputs);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const activeFocus = focusedId ?? pinnedId;

  const approveOutput = (id: string) => {
    setOutputs((prev) =>
      prev.map((o) => (o.id === id ? { ...o, approved: true } : o))
    );
  };

  const undoApprove = (id: string) => {
    setOutputs((prev) =>
      prev.map((o) => (o.id === id ? { ...o, approved: false } : o))
    );
  };

  const pendingCount = outputs.filter((o) => o.needsSignOff && !o.approved).length;

  // Compute connected node IDs for hover/pin focus
  const connectedIds = new Set<string>();
  if (activeFocus) {
    connectedIds.add(activeFocus);
    const agent = agents.find((a) => a.id === activeFocus);
    if (agent) {
      agent.projectIds.forEach((pid) => {
        connectedIds.add(pid);
        projects
          .find((p) => p.id === pid)
          ?.outputIds.forEach((oid) => connectedIds.add(oid));
      });
    }
    const proj = projects.find((p) => p.id === activeFocus);
    if (proj) {
      agents
        .filter((a) => a.projectIds.includes(proj.id))
        .forEach((a) => connectedIds.add(a.id));
      proj.outputIds.forEach((oid) => connectedIds.add(oid));
    }
    const out = outputs.find((o) => o.id === activeFocus);
    if (out) {
      projects
        .filter((p) => p.outputIds.includes(out.id))
        .forEach((p) => {
          connectedIds.add(p.id);
          agents
            .filter((a) => a.projectIds.includes(p.id))
            .forEach((a) => connectedIds.add(a.id));
        });
    }
  }

  const isDimmed = (id: string) => Boolean(activeFocus && !connectedIds.has(id));

  // Build normalized vertical slot coordinates (0..100) for clean SVG connector bands
  const slotY = (index: number, total: number) =>
    ((index + 0.5) / Math.max(total, 1)) * 100;

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-[13px] font-semibold">Agent Operations Board</h3>
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {agents.length} agents · {projects.length} projects · {outputs.length} outputs
          </span>
        </div>

        <div className="flex items-center gap-2">
          {pendingCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              {pendingCount} sign-off{pendingCount > 1 ? 's' : ''} pending
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
              <CheckCircle2 className="w-3 h-3" />
              All outputs signed off
            </span>
          )}
        </div>
      </div>

      {/* Board Grid with SVG Connector Columns */}
      <div className="p-3 sm:p-4 overflow-x-auto aui-scroll">
        <div className="min-w-[540px] grid grid-cols-[1fr_44px_1fr_44px_1.15fr] items-stretch">
          {/* Column headers */}
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] pb-2 px-1">
            Agents
          </div>
          <div />
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] pb-2 px-1">
            Projects
          </div>
          <div />
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] pb-2 px-1">
            Outputs & Sign-offs
          </div>

          {/* Column 1: Agents */}
          <div className="flex flex-col justify-around gap-2.5">
            {agents.map((agent) => {
              const dimmed = isDimmed(agent.id);
              const highlighted = activeFocus === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onMouseEnter={() => setFocusedId(agent.id)}
                  onMouseLeave={() => setFocusedId(null)}
                  onClick={() =>
                    setPinnedId((prev) => (prev === agent.id ? null : agent.id))
                  }
                  className={cn(
                    'w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer bg-[var(--preview)]',
                    highlighted
                      ? 'border-[var(--accent)] shadow-[var(--lift-shadow)] bg-[var(--card)]'
                      : 'border-[var(--border)] hover:border-[var(--focus-ring)]',
                    dimmed && 'opacity-35'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center border border-[var(--border)] bg-[var(--card)] shrink-0"
                    >
                      <AgentPixelMark
                        variant={agent.variant}
                        color={agent.color}
                        size={14}
                        active={agent.status === 'active'}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12px] font-semibold truncate">
                          {agent.name}
                        </span>
                        <span
                          className={cn(
                            'w-1.5 h-1.5 rounded-full shrink-0',
                            agent.status === 'active'
                              ? 'bg-emerald-500'
                              : agent.status === 'waiting'
                              ? 'bg-rose-500'
                              : 'bg-[var(--text-subtle)]'
                          )}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {agent.role}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Connector SVG 1: Agents -> Projects */}
          <div className="relative">
            <svg
              viewBox="0 0 44 100"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
            >
              {agents.map((agent, ai) => {
                const y1 = slotY(ai, agents.length);
                return agent.projectIds.map((pid) => {
                  const pi = projects.findIndex((p) => p.id === pid);
                  if (pi === -1) return null;
                  const y2 = slotY(pi, projects.length);
                  const isEdgeHot =
                    !activeFocus ||
                    (connectedIds.has(agent.id) && connectedIds.has(pid));
                  return (
                    <path
                      key={`${agent.id}-${pid}`}
                      d={`M 0 ${y1} C 20 ${y1}, 24 ${y2}, 44 ${y2}`}
                      fill="none"
                      stroke={isEdgeHot ? agent.color : 'var(--border)'}
                      strokeWidth={activeFocus && isEdgeHot ? 2.2 : 1.5}
                      strokeOpacity={isEdgeHot ? (activeFocus ? 0.95 : 0.45) : 0.16}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                });
              })}
            </svg>
          </div>

          {/* Column 2: Projects */}
          <div className="flex flex-col justify-around gap-2.5">
            {projects.map((proj) => {
              const dimmed = isDimmed(proj.id);
              const highlighted = activeFocus === proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onMouseEnter={() => setFocusedId(proj.id)}
                  onMouseLeave={() => setFocusedId(null)}
                  onClick={() =>
                    setPinnedId((prev) => (prev === proj.id ? null : proj.id))
                  }
                  className={cn(
                    'w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer bg-[var(--preview)]',
                    highlighted
                      ? 'border-[var(--accent)] shadow-[var(--lift-shadow)] bg-[var(--card)]'
                      : 'border-[var(--border)] hover:border-[var(--focus-ring)]',
                    dimmed && 'opacity-35'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <BrandLogo name={proj.source ?? 'github'} size={14} />
                    <span className="text-[12px] font-semibold truncate">
                      {proj.name}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-muted)] truncate">
                    <BrandLogo name="github" size={11} className="opacity-75" />
                    <span className="truncate">{proj.repo}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--muted-bg)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all"
                        style={{ width: `${proj.progress}%` }}
                      />
                    </div>
                    <span className="text-[10.5px] font-mono tabular-nums text-[var(--text-muted)]">
                      {proj.progress}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Connector SVG 2: Projects -> Outputs */}
          <div className="relative">
            <svg
              viewBox="0 0 44 100"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
            >
              {projects.map((proj, pi) => {
                const y1 = slotY(pi, projects.length);
                return proj.outputIds.map((oid) => {
                  const oi = outputs.findIndex((o) => o.id === oid);
                  if (oi === -1) return null;
                  const out = outputs[oi];
                  const y2 = slotY(oi, outputs.length);
                  const isPending = out.needsSignOff && !out.approved;
                  const isEdgeHot =
                    !activeFocus ||
                    (connectedIds.has(proj.id) && connectedIds.has(oid));
                  return (
                    <path
                      key={`${proj.id}-${oid}`}
                      d={`M 0 ${y1} C 20 ${y1}, 24 ${y2}, 44 ${y2}`}
                      fill="none"
                      stroke={
                        isPending
                          ? '#e11d48'
                          : out.approved
                          ? '#10b981'
                          : '#1d93d2'
                      }
                      strokeWidth={activeFocus && isEdgeHot ? 2.2 : 1.5}
                      strokeOpacity={isEdgeHot ? (isPending ? 0.85 : activeFocus ? 0.9 : 0.4) : 0.14}
                      strokeDasharray={isPending ? '4 3' : undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                });
              })}
            </svg>
          </div>

          {/* Column 3: Outputs & Sign-offs */}
          <div className="flex flex-col justify-around gap-2.5">
            {outputs.map((out) => {
              const dimmed = isDimmed(out.id);
              const isPending = out.needsSignOff && !out.approved;
              const outputBrand =
                out.source ??
                (out.kind === 'pr'
                  ? 'github'
                  : out.kind === 'release'
                  ? 'vercel'
                  : 'sentry');

              return (
                <div
                  key={out.id}
                  onMouseEnter={() => setFocusedId(out.id)}
                  onMouseLeave={() => setFocusedId(null)}
                  onClick={() =>
                    setPinnedId((prev) => (prev === out.id ? null : out.id))
                  }
                  className={cn(
                    'rounded-xl border p-2.5 transition-all cursor-pointer',
                    isPending
                      ? 'border-rose-500/45 bg-rose-500/[0.06]'
                      : out.approved
                      ? 'border-emerald-500/35 bg-emerald-500/[0.05]'
                      : 'border-[var(--border)] bg-[var(--preview)] hover:border-[var(--focus-ring)]',
                    dimmed && 'opacity-35'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <BrandLogo name={outputBrand} size={14} className="mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold leading-tight truncate">
                          {out.title}
                        </div>
                        <div className="text-[10.5px] text-[var(--text-muted)] font-mono mt-0.5 truncate">
                          {out.meta}
                        </div>
                      </div>
                    </div>

                    {isPending && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          approveOutput(out.id);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Approve
                      </button>
                    )}

                    {out.needsSignOff && out.approved && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          undoApprove(out.id);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-medium bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 transition-colors shrink-0 cursor-pointer"
                        title="Undo sign-off"
                      >
                        <Check className="w-3 h-3" />
                        Signed
                        <Undo2 className="w-2.5 h-2.5 opacity-70" />
                      </button>
                    )}
                  </div>

                  {isPending && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10.5px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      Requires human sign-off before deploy
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer hint */}
      <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--panel)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>Hover or click any card to trace lineage across agents, projects, and outputs.</span>
        {pinnedId && (
          <button
            type="button"
            onClick={() => setPinnedId(null)}
            className="text-[var(--accent)] hover:underline cursor-pointer"
          >
            Clear focus
          </button>
        )}
      </div>
    </div>
  );
};

const DEMO_AGENTS: BoardAgent[] = [
  {
    id: 'a1',
    name: 'Atlas',
    role: 'Backend Refactor',
    color: '#1d93d2',
    variant: 'bot',
    status: 'active',
    projectIds: ['p1', 'p2'],
  },
  {
    id: 'a2',
    name: 'Aegis',
    role: 'Security Auditor',
    color: '#8b5cf6',
    variant: 'shield',
    status: 'waiting',
    projectIds: ['p1', 'p3'],
  },
  {
    id: 'a3',
    name: 'Pulse',
    role: 'Release QA',
    color: '#10b981',
    variant: 'spark',
    status: 'active',
    projectIds: ['p2', 'p3'],
  },
];

const DEMO_PROJECTS: BoardProject[] = [
  {
    id: 'p1',
    name: 'Billing Ledger v3',
    repo: 'acme/billing-core',
    source: 'github',
    progress: 86,
    outputIds: ['o1', 'o2'],
  },
  {
    id: 'p2',
    name: 'Edge Cache Layer',
    repo: 'acme/edge-router',
    source: 'vercel',
    progress: 100,
    outputIds: ['o3'],
  },
  {
    id: 'p3',
    name: 'SOC2 Policy Sync',
    repo: 'acme/infra-iam',
    source: 'linear',
    progress: 72,
    outputIds: ['o4'],
  },
];

const DEMO_OUTPUTS: BoardOutput[] = [
  {
    id: 'o1',
    title: 'PR #814 · Idempotent payout retry',
    meta: '+342 −118 · 48 tests passed',
    kind: 'pr',
    source: 'github',
    needsSignOff: true,
    approved: false,
  },
  {
    id: 'o2',
    title: 'RLS Policy Audit Report',
    meta: '0 critical · 2 advisory notes',
    kind: 'report',
    source: 'sentry',
    needsSignOff: false,
  },
  {
    id: 'o3',
    title: 'v2.19.0 Canary Rollout',
    meta: 'p99 14ms · 0.00% 5xx',
    kind: 'release',
    source: 'vercel',
    needsSignOff: false,
  },
  {
    id: 'o4',
    title: 'IAM Role Rotation Plan',
    meta: 'Affects 6 prod service keys',
    kind: 'release',
    source: 'linear',
    needsSignOff: true,
    approved: false,
  },
];

export default function AgentBoardDemo() {
  return (
    <AgentBoard
      agents={DEMO_AGENTS}
      projects={DEMO_PROJECTS}
      outputs={DEMO_OUTPUTS}
    />
  );
}
