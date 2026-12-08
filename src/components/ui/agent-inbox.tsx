import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo, resolveBrandKey } from '../../lib/brand-logos';

export type AgentInboxStatus = 'running' | 'approval' | 'failed' | 'done';

export interface AgentInboxStep {
  id: string;
  label: string;
  tool?: string;
  status: 'done' | 'running' | 'blocked' | 'failed';
  durationMs?: number;
  detail?: string;
}

export interface AgentInboxTask {
  id: string;
  title: string;
  summary: string;
  agent: {
    name: string;
    variant: AgentMarkVariant;
    color: string;
  };
  status: AgentInboxStatus;
  updatedAt: string;
  elapsedMs: number;
  approvalPrompt?: string;
  artifactUrl?: string;
  steps: AgentInboxStep[];
}

export interface AgentInboxProps {
  tasks?: AgentInboxTask[];
  onApprove?: (taskId: string) => void;
  onReject?: (taskId: string) => void;
  onRetry?: (taskId: string) => void;
  onOpen?: (task: AgentInboxTask) => void;
  className?: string;
}

type FilterKey = 'all' | AgentInboxStatus;

const INITIAL_TASKS: AgentInboxTask[] = [
  {
    id: 'tsk-101',
    title: 'Migrate billing webhooks to idempotent queue',
    summary: 'Ready to run schema migration on prod-replica-02 after staging checks passed.',
    agent: { name: 'Migration Agent', variant: 'grid', color: '#d97706' },
    status: 'approval',
    updatedAt: 'Just now',
    elapsedMs: 148_000,
    approvalPrompt: 'Apply SQL migration 20260412_webhook_idempotency.sql to production?',
    artifactUrl: 'PR #1428',
    steps: [
      { id: 's1', label: 'Generated idempotency key migration', tool: 'git.diff', status: 'done', durationMs: 12_400 },
      { id: 's2', label: 'Verified replay safety against 4.2k staging events', tool: 'pg.replay', status: 'done', durationMs: 84_200 },
      {
        id: 's3',
        label: 'Awaiting approval for production schema lock',
        tool: 'pg.migrate',
        status: 'blocked',
        detail: 'Est. lock duration < 180ms · zero downtime index',
      },
    ],
  },
  {
    id: 'tsk-102',
    title: 'Investigate checkout latency spike in eu-west',
    summary: 'Correlating p99 spans across edge workers and Postgres connection pool.',
    agent: { name: 'Trace Sleuth', variant: 'orbit', color: '#1d93d2' },
    status: 'running',
    updatedAt: '12s ago',
    elapsedMs: 42_600,
    artifactUrl: 'Linear ENG-982',
    steps: [
      { id: 's1', label: 'Fetched 18,400 spans from eu-west-1', tool: 'sentry.spans', status: 'done', durationMs: 6_100 },
      { id: 's2', label: 'Isolated 410ms stall in Postgres session lookup', tool: 'pg.explain', status: 'done', durationMs: 19_800 },
      { id: 's3', label: 'Drafting connection pool patch & benchmark', tool: 'github.patch', status: 'running', detail: 'Running load test (64% complete)' },
    ],
  },
  {
    id: 'tsk-103',
    title: 'Backfill enterprise usage invoices for March',
    summary: 'Stripe rate limit exceeded on batch 14/20 after 3 exponential retries.',
    agent: { name: 'Billing Bot', variant: 'shield', color: '#e11d48' },
    status: 'failed',
    updatedAt: '6m ago',
    elapsedMs: 95_000,
    artifactUrl: 'Stripe #409',
    steps: [
      { id: 's1', label: 'Aggregated metered token rows for 218 orgs', tool: 'sql.query', status: 'done', durationMs: 21_000 },
      { id: 's2', label: 'Synced batches 1–13 to Stripe Draft Invoices', tool: 'stripe.api', status: 'done', durationMs: 62_400 },
      {
        id: 's3',
        label: '429 Too Many Requests on batch 14 (11 orgs remaining)',
        tool: 'stripe.api',
        status: 'failed',
        detail: 'Checkpoint saved · safe to retry from batch 14',
      },
    ],
  },
  {
    id: 'tsk-104',
    title: 'Publish weekly security dependency report',
    summary: 'Zero critical CVEs; opened 2 minor lockfile bump PRs with passing CI.',
    agent: { name: 'Guardrail Agent', variant: 'code', color: '#059669' },
    status: 'done',
    updatedAt: '24m ago',
    elapsedMs: 73_200,
    artifactUrl: 'Slack #eng-sec',
    steps: [
      { id: 's1', label: 'Audited 312 packages across 4 workspaces', tool: 'github.audit', status: 'done', durationMs: 28_900 },
      { id: 's2', label: 'Opened PR #1425 & PR #1426 with green CI', tool: 'github.pr', status: 'done', durationMs: 36_100 },
      { id: 's3', label: 'Posted summary to #eng-security', tool: 'slack.post', status: 'done', durationMs: 8_200 },
    ],
  },
];

function inferArtifactBrand(artifactUrl: string, steps: AgentInboxStep[]): string {
  const lower = artifactUrl.toLowerCase();
  if (lower.startsWith('pr ') || lower.includes('pr #')) return 'github';
  if (resolveBrandKey(artifactUrl)) return artifactUrl;
  const firstTool = steps.find((s) => s.tool && resolveBrandKey(s.tool))?.tool;
  return firstTool ?? 'terminal';
}

const STATUS_META: Record<
  AgentInboxStatus,
  { label: string; pillClass: string; dotClass: string }
> = {
  running: {
    label: 'Running',
    pillClass: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/20',
    dotClass: 'bg-[var(--accent)]',
  },
  approval: {
    label: 'Needs approval',
    pillClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    dotClass: 'bg-amber-500',
  },
  failed: {
    label: 'Failed',
    pillClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    dotClass: 'bg-rose-500',
  },
  done: {
    label: 'Done',
    pillClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    dotClass: 'bg-emerald-500',
  },
};

export const AgentInbox: React.FC<AgentInboxProps> = ({
  tasks: initialPropTasks,
  onApprove,
  onReject,
  onRetry,
  onOpen,
  className,
}) => {
  const seed = initialPropTasks ?? INITIAL_TASKS;
  const [tasks, setTasks] = useState<AgentInboxTask[]>(seed);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [expandedId, setExpandedId] = useState<string | null>(seed[0]?.id ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setTasks((prev) =>
        prev.map((t) =>
          t.status === 'running' ? { ...t, elapsedMs: t.elapsedMs + 1000 } : t
        )
      );
    }, 1000);
    return () => {
      window.clearInterval(tick);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    const id = window.setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 2800);
    timersRef.current.push(id);
  };

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = {
      all: tasks.length,
      approval: 0,
      running: 0,
      failed: 0,
      done: 0,
    };
    tasks.forEach((t) => {
      c[t.status] += 1;
    });
    return c;
  }, [tasks]);

  const filtered = useMemo(
    () => (filter === 'all' ? tasks : tasks.filter((t) => t.status === filter)),
    [tasks, filter]
  );

  const handleApprove = (taskId: string) => {
    onApprove?.(taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'running',
              updatedAt: 'Just now',
              summary: 'Approved — executing migration with online lock guard...',
              steps: t.steps.map((s) =>
                s.status === 'blocked'
                  ? { ...s, status: 'running', label: 'Applying production schema migration' }
                  : s
              ),
            }
          : t
      )
    );
    showNotice('Approved task — resuming execution');

    const finishId = window.setTimeout(() => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'done',
                updatedAt: 'Just now',
                summary: 'Migration applied cleanly in 142ms with zero dropped webhooks.',
                steps: t.steps.map((s) =>
                  s.status === 'running'
                    ? { ...s, status: 'done', durationMs: 142, detail: 'Zero lock contention' }
                    : s
                ),
              }
            : t
        )
      );
    }, 2400);
    timersRef.current.push(finishId);
  };

  const handleReject = (taskId: string) => {
    onReject?.(taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'failed',
              updatedAt: 'Just now',
              summary: 'Approval rejected by operator — production left unchanged.',
              steps: t.steps.map((s) =>
                s.status === 'blocked'
                  ? { ...s, status: 'failed', label: 'Rejected by operator', detail: 'Rolled back staged plan' }
                  : s
              ),
            }
          : t
      )
    );
    showNotice('Action rejected — staged changes discarded');
  };

  const handleRetry = (taskId: string) => {
    onRetry?.(taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'running',
              updatedAt: 'Just now',
              summary: 'Retrying from saved checkpoint with 2x backoff...',
              steps: t.steps.map((s) =>
                s.status === 'failed'
                  ? { ...s, status: 'running', label: 'Retrying remaining batches (14–20)', detail: 'Rate limit window clear' }
                  : s
              ),
            }
          : t
      )
    );
    showNotice('Retrying task from last checkpoint');

    const finishId = window.setTimeout(() => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'done',
                updatedAt: 'Just now',
                summary: 'All 20 batches synced cleanly to Stripe Draft Invoices.',
                steps: t.steps.map((s) =>
                  s.status === 'running'
                    ? { ...s, status: 'done', durationMs: 11_400, detail: '218/218 orgs finalized' }
                    : s
                ),
              }
            : t
        )
      );
    }, 2200);
    timersRef.current.push(finishId);
  };

  const handleOpen = (task: AgentInboxTask) => {
    onOpen?.(task);
    showNotice(`Opened ${task.artifactUrl ?? task.id} — ${task.title}`);
  };

  const handleReset = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setTasks(seed);
    setFilter('all');
    setExpandedId(seed[0]?.id ?? null);
    setNotice(null);
  };

  const tabs: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'approval', label: 'Needs approval' },
    { key: 'running', label: 'Running' },
    { key: 'failed', label: 'Failed' },
    { key: 'done', label: 'Done' },
  ];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3 bg-[var(--panel)]">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[var(--text)] tracking-[-0.01em]">
            Agent Inbox
          </span>
          <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            {counts.approval > 0 ? `${counts.approval} waiting` : 'All clear'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {notice && (
            <span className="text-[11px] font-medium text-[var(--accent)] animate-aui-fade-up truncate max-w-[220px]">
              {notice}
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            title="Reset demo tasks"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border)] px-3 py-2 bg-[var(--preview)] aui-scroll">
        {tabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)] ring-1 ring-[var(--border)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)]'
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-px text-[10px] tabular-nums',
                  active
                    ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                    : 'text-[var(--text-subtle)]'
                )}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Task Rows */}
      <div className="divide-y divide-[var(--border)]">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-[12.5px] text-[var(--text-muted)]">
            No background tasks in this view.
          </div>
        ) : (
          filtered.map((task) => {
            const isExpanded = expandedId === task.id;
            const meta = STATUS_META[task.status];
            return (
              <div
                key={task.id}
                className={cn(
                  'transition-colors',
                  isExpanded ? 'bg-[var(--preview)]/70' : 'bg-[var(--card)] hover:bg-[var(--hover-bg)]/50'
                )}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : task.id)}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left cursor-pointer"
                  aria-expanded={isExpanded}
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]">
                    <AgentPixelMark
                      variant={task.agent.variant}
                      color={task.agent.color}
                      size={15}
                      active={task.status === 'running'}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-[var(--text)] leading-snug truncate">
                        {task.title}
                      </span>
                      <span
                        className={cn(
                          'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
                          meta.pillClass
                        )}
                      >
                        {task.status === 'running' ? (
                          <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        ) : (
                          <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
                        )}
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[var(--text-muted)] line-clamp-1">
                      {task.summary}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-subtle)]">
                      <span className="font-medium text-[var(--text-muted)]">{task.agent.name}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatDuration(task.elapsedMs)}
                      </span>
                      <span>{task.updatedAt}</span>
                      {task.artifactUrl && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                          <BrandLogo name={inferArtifactBrand(task.artifactUrl, task.steps)} size={14} />
                          {task.artifactUrl}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      'mt-1 h-4 w-4 shrink-0 text-[var(--text-subtle)] transition-transform duration-200',
                      isExpanded && 'rotate-180 text-[var(--text)]'
                    )}
                  />
                </button>

                {/* Smooth Collapsible Body */}
                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                    isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="px-4 pb-3.5 pl-14 space-y-3">
                      {/* Steps List */}
                      <div className="rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
                        {task.steps.map((step) => (
                          <div
                            key={step.id}
                            className="flex items-start justify-between gap-2 px-3 py-2 text-[12px]"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="mt-0.5 shrink-0">
                                {step.status === 'done' && (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                )}
                                {step.status === 'running' && (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                                )}
                                {step.status === 'blocked' && (
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                )}
                                {step.status === 'failed' && (
                                  <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[var(--text)] leading-snug">{step.label}</div>
                                {step.detail && (
                                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                    {step.detail}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {step.tool && (
                                <span className="inline-flex items-center gap-1.5 rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                                  <BrandLogo name={step.tool} size={14} />
                                  {step.tool}
                                </span>
                              )}
                              {step.durationMs !== undefined && (
                                <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                                  {formatDuration(step.durationMs)}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Approval Callout */}
                      {task.status === 'approval' && task.approvalPrompt && (
                        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11.5px] text-amber-700 dark:text-amber-300">
                          {task.approvalPrompt}
                        </div>
                      )}

                      {/* Action Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
                          {task.id} · {task.steps.filter((s) => s.status === 'done').length}/{task.steps.length} steps
                        </span>
                        <div className="flex items-center gap-1.5">
                          {task.status === 'approval' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleReject(task.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/25 transition-colors cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApprove(task.id)}
                                className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11.5px] font-medium cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                            </>
                          )}
                          {task.status === 'failed' && (
                            <button
                              type="button"
                              onClick={() => handleRetry(task.id)}
                              className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11.5px] font-medium cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Retry
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpen(task)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                          >
                            Open
                            <ExternalLink className="h-3 w-3 text-[var(--text-muted)]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default function AgentInboxDemo() {
  return (
    <div className="w-full max-w-[680px] mx-auto">
      <AgentInbox />
    </div>
  );
}
