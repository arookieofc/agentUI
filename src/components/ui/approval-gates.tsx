import React, { useState, useRef, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  Layers,
  RotateCcw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export interface ApprovalGateItem {
  id: string;
  toolName: string;
  service?: string;
  title: string;
  agent: string;
  risk: 'medium' | 'high';
  kind: 'diff' | 'args';
  diffLines?: { type: 'ctx' | 'del' | 'add'; text: string }[];
  args: Record<string, string>;
}

export interface ApprovalGatesProps {
  initialGates?: ApprovalGateItem[];
  className?: string;
}

const DEFAULT_GATES: ApprovalGateItem[] = [
  {
    id: 'gate-1',
    toolName: 'deploy_canary',
    service: 'vercel',
    title: 'Promote auth hotfix to canary ring',
    agent: 'Release Agent',
    risk: 'high',
    kind: 'args',
    args: {
      service: 'api-gateway-prod',
      traffic_pct: '25%',
      rollback_5xx_threshold: '0.5%',
      region: 'us-east-1',
    },
  },
  {
    id: 'gate-2',
    toolName: 'git_apply_patch',
    service: 'github',
    title: 'Update JWT clock skew leeway',
    agent: 'Code Agent',
    risk: 'medium',
    kind: 'diff',
    diffLines: [
      { type: 'ctx', text: '  export function verifyToken(jwt: string) {' },
      { type: 'del', text: '-   return jose.jwtVerify(jwt, KEY, { clockTolerance: 0 });' },
      { type: 'add', text: '+   return jose.jwtVerify(jwt, KEY, { clockTolerance: 5 });' },
      { type: 'ctx', text: '  }' },
    ],
    args: {
      file: 'src/auth/jwt.ts',
      clockTolerance: '5',
      commit_msg: 'fix(auth): tolerate 5s JWT clock skew',
    },
  },
  {
    id: 'gate-3',
    toolName: 'send_status_update',
    service: 'slack',
    title: 'Post incident resolved update to status page',
    agent: 'Comms Agent',
    risk: 'medium',
    kind: 'args',
    args: {
      channel: 'status.acme.dev',
      severity: 'resolved',
      summary: 'Elevated 502 error rates on us-east-1 have been resolved.',
    },
  },
];

interface ResolvedGate {
  id: string;
  title: string;
  service: string;
  decision: 'approved' | 'rejected';
  edited?: boolean;
}

function getGateBrand(gate: ApprovalGateItem): string {
  if (gate.service) return gate.service;
  const raw = `${gate.toolName} ${gate.title}`.toLowerCase();
  if (raw.includes('git')) return 'github';
  if (raw.includes('deploy')) return 'vercel';
  if (raw.includes('sql') || raw.includes('db') || raw.includes('postgres')) return 'postgres';
  if (raw.includes('stripe') || raw.includes('invoice')) return 'stripe';
  if (raw.includes('slack') || raw.includes('status')) return 'slack';
  return gate.toolName;
}

export const ApprovalGates: React.FC<ApprovalGatesProps> = ({
  initialGates = DEFAULT_GATES,
  className,
}) => {
  const [queue, setQueue] = useState<ApprovalGateItem[]>(initialGates);
  const [resolved, setResolved] = useState<ResolvedGate[]>([]);
  const [editing, setEditing] = useState<boolean>(false);
  const [draftArgs, setDraftArgs] = useState<Record<string, string>>({});
  const [exitingDir, setExitingDir] = useState<'approve' | 'reject' | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const topGate = queue[0] ?? null;

  const startEditing = () => {
    if (!topGate) return;
    setDraftArgs({ ...topGate.args });
    setEditing(true);
  };

  const commitDecision = (decision: 'approved' | 'rejected', edited = false) => {
    if (!topGate || exitingDir) return;
    setExitingDir(decision === 'approved' ? 'approve' : 'reject');

    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    exitTimerRef.current = window.setTimeout(() => {
      setResolved((prev) => [
        { id: topGate.id, title: topGate.title, service: getGateBrand(topGate), decision, edited },
        ...prev,
      ]);
      setQueue((prev) => prev.slice(1));
      setEditing(false);
      setExitingDir(null);
    }, 220);
  };

  const handleSaveAndApprove = () => {
    if (!topGate) return;
    setQueue((prev) =>
      prev.map((g, i) => (i === 0 ? { ...g, args: { ...draftArgs } } : g))
    );
    commitDecision('approved', true);
  };

  const handleReset = () => {
    setQueue(initialGates);
    setResolved([]);
    setEditing(false);
    setExitingDir(null);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header with Remaining Count Pill */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <Layers className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Approval Gates
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                  queue.length > 0
                    ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                )}
              >
                {queue.length > 0 ? `${queue.length} remaining` : 'All clear'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Inspect diffs or edit tool arguments before approving each gate
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset stack
        </button>
      </div>

      {/* Stacked Card Deck */}
      {topGate ? (
        <div className="relative pb-4">
          {/* Third card peek */}
          {queue.length >= 3 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 bottom-0 h-10 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] opacity-45"
            />
          )}
          {/* Second card peek */}
          {queue.length >= 2 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 bottom-2 h-12 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] opacity-75 shadow-[var(--shadow-card)]"
            />
          )}

          {/* Top Focus Card */}
          <div
            className={cn(
              'relative z-10 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-pop)] transition-all duration-200',
              exitingDir === 'approve' && 'translate-x-5 scale-[0.98] opacity-0',
              exitingDir === 'reject' && '-translate-x-5 scale-[0.98] opacity-0'
            )}
          >
            {/* Card top metadata */}
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
                  <AgentPixelMark
                    variant={topGate.risk === 'high' ? 'shield' : 'code'}
                    color={topGate.risk === 'high' ? '#e11d48' : '#f59e0b'}
                    size={14}
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-[var(--text)]">
                      {topGate.title}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        topGate.risk === 'high'
                          ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                      )}
                    >
                      <ShieldAlert className="h-2.5 w-2.5" />
                      {topGate.risk === 'high' ? 'High risk' : 'Review'}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                    <BrandLogo name={getGateBrand(topGate)} size={16} />
                    <span>{topGate.agent}</span>
                    <span>·</span>
                    <span className="text-[var(--accent)]">{topGate.toolName}()</span>
                  </div>
                </div>
              </div>

              <span className="rounded-md bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                Gate {resolved.length + 1} of {resolved.length + queue.length}
              </span>
            </div>

            {/* Body: Inline Diff OR Tool Arguments (with inline edit mode) */}
            {editing ? (
              <div className="space-y-2 rounded-[var(--radius-preview)] border border-[var(--accent)]/35 bg-[var(--preview)] p-3 animate-aui-fade-up">
                <div className="flex items-center justify-between text-[10.5px] font-medium text-[var(--accent)]">
                  <span>Editing tool arguments inline</span>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    Cancel
                  </button>
                </div>
                <div className="space-y-1.5">
                  {Object.entries(draftArgs).map(([key, value]) => (
                    <label key={key} className="grid grid-cols-1 gap-1 sm:grid-cols-[135px_1fr] sm:items-center">
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                        {key}
                      </span>
                      <input
                        type="text"
                        value={value}
                        onChange={(e) =>
                          setDraftArgs((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 font-mono text-[11px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ) : topGate.kind === 'diff' && topGate.diffLines ? (
              <div className="overflow-hidden rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] font-mono text-[11px]">
                <div className="border-b border-[var(--border)] px-3 py-1 text-[10px] text-[var(--text-muted)]">
                  {topGate.args.file}
                </div>
                <div className="divide-y divide-transparent py-1.5">
                  {topGate.diffLines.map((line, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'px-3 py-0.5 whitespace-pre-wrap',
                        line.type === 'del' && 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
                        line.type === 'add' && 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                        line.type === 'ctx' && 'text-[var(--text-muted)]'
                      )}
                    >
                      {line.text}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)]">
                <div className="divide-y divide-[var(--border)]">
                  {Object.entries(topGate.args).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-1.5 font-mono text-[11px]"
                    >
                      <span className="text-[var(--text-muted)]">{k}</span>
                      <span className="font-medium text-[var(--text)]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              {!editing ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit args
                </button>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">
                  Modified arguments will be logged in audit trail
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => commitDecision('rejected')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--text)] transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={editing ? handleSaveAndApprove : () => commitDecision('approved')}
                  className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[11.5px] font-medium"
                >
                  <Check className="h-3.5 w-3.5" />
                  {editing ? 'Save & Approve' : 'Approve'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-[var(--border)] bg-[var(--card)] py-7 text-center animate-aui-fade-up">
          <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-500" />
          <p className="text-[13px] font-semibold text-[var(--text)]">
            All approval gates resolved
          </p>
          <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
            The agent run has resumed with your decisions.
          </p>
        </div>
      )}

      {/* Decided Gate History Strip */}
      {resolved.length > 0 && (
        <div className="mt-3 space-y-1">
          {resolved.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] animate-aui-fade-up"
            >
              <div className="flex min-w-0 items-center gap-2">
                {r.decision === 'approved' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                )}
                <BrandLogo name={r.service} size={13} />
                <span className="truncate text-[var(--text)]">{r.title}</span>
                {r.edited && (
                  <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--accent)]">
                    edited
                  </span>
                )}
              </div>
              <span
                className={cn(
                  'shrink-0 font-mono text-[10px] font-medium capitalize',
                  r.decision === 'approved'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                )}
              >
                {r.decision}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function ApprovalGatesDemo() {
  return (
    <div className="w-full max-w-[720px] mx-auto">
      <ApprovalGates />
    </div>
  );
}
