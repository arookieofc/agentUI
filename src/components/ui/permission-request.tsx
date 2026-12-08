import React, { useEffect, useState } from 'react';
import {
  Shield,
  Check,
  Clock,
  Lock,
  X,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type GrantMode = 'once' | '1h' | 'always';
export type PermissionState =
  | { status: 'pending' }
  | { status: 'granted'; mode: GrantMode; expiresAt?: number }
  | { status: 'denied' };

export interface PermissionRequestItem {
  id: string;
  agentName: string;
  agentModel: string;
  variant: AgentMarkVariant;
  agentColor: string;
  service?: string;
  why: string;
  action: string;
  scope: string[];
  risk: 'low' | 'medium' | 'high';
}

export interface PermissionRequestCardProps {
  request: PermissionRequestItem;
  initialState?: PermissionState;
  className?: string;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PermissionRequestCard: React.FC<PermissionRequestCardProps> = ({
  request,
  initialState = { status: 'pending' },
  className,
}) => {
  const [state, setState] = useState<PermissionState>(initialState);
  const [showDetails, setShowDetails] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (state.status !== 'granted' || state.mode !== '1h') return;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [state]);

  const grant = (mode: GrantMode) => {
    setNow(Date.now());
    setState({
      status: 'granted',
      mode,
      expiresAt: mode === '1h' ? Date.now() + 60 * 60 * 1000 : undefined,
    });
  };

  const deny = () => setState({ status: 'denied' });
  const revoke = () => setState({ status: 'pending' });

  const targetService = request.service ?? request.action;

  // Calm folded single-line state once granted
  if (state.status === 'granted') {
    const modeLabel =
      state.mode === 'once'
        ? 'Allowed once'
        : state.mode === 'always'
        ? 'Always allowed'
        : `Active · ${formatCountdown((state.expiresAt ?? now) - now)}`;

    return (
      <div
        className={cn(
          'animate-aui-fade-up flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--radius-card)] border border-emerald-500/30 bg-[var(--card)] px-3.5 py-2.5 shadow-[var(--shadow-card)]',
          className
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Check className="h-3 w-3" />
          </span>
          <AgentPixelMark
            variant={request.variant}
            color={request.agentColor}
            size={13}
          />
          <span className="truncate text-[12px] font-medium text-[var(--text)]">
            {request.agentName}
          </span>
          <span className="hidden text-[var(--text-subtle)] sm:inline">·</span>
          <code className="inline-flex items-center gap-1.5 truncate rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
            <BrandLogo name={targetService} size={16} />
            <span className="truncate">{request.action}</span>
          </code>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
            {state.mode === '1h' && <Clock className="h-2.5 w-2.5" />}
            {modeLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={revoke}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
        >
          <X className="h-3 w-3" />
          Revoke
        </button>
      </div>
    );
  }

  // Calm folded single-line state if denied
  if (state.status === 'denied') {
    return (
      <div
        className={cn(
          'animate-aui-fade-up flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--radius-card)] border border-rose-500/25 bg-[var(--card)] px-3.5 py-2.5',
          className
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400">
            <X className="h-3 w-3" />
          </span>
          <AgentPixelMark variant={request.variant} color="#737373" size={13} />
          <BrandLogo name={targetService} size={16} />
          <span className="truncate text-[12px] text-[var(--text-muted)]">
            Denied <strong className="font-mono text-[11px] text-[var(--text)]">{request.action}</strong> for {request.agentName}
          </span>
        </div>

        <button
          type="button"
          onClick={revoke}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
          Reconsider
        </button>
      </div>
    );
  }

  // Full Pending Capability Request Card
  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top: Who + Risk Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark
              variant={request.variant}
              color={request.agentColor}
              size={16}
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold text-[var(--text)]">
                {request.agentName}
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {request.agentModel}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Requests scoped tool permission
            </p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium',
            request.risk === 'high'
              ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
              : request.risk === 'medium'
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
          )}
        >
          {request.risk === 'high' ? (
            <AlertTriangle className="h-3 w-3" />
          ) : (
            <Shield className="h-3 w-3" />
          )}
          {request.risk === 'high'
            ? 'Write scope'
            : request.risk === 'medium'
            ? 'Scoped access'
            : 'Read-only'}
        </span>
      </div>

      {/* Structured Who / Why / Exact Action block */}
      <div className="mt-3 space-y-2 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Why
          </div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--text)]">
            {request.why}
          </p>
        </div>

        <div className="border-t border-[var(--border)] pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
              Exact Action &amp; Scope
            </span>
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              {showDetails ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
              {showDetails ? 'Hide' : 'Inspect'} constraints
            </button>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <code className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text)]">
              <BrandLogo name={targetService} size={16} />
              <Lock className="h-3 w-3 text-[#1d93d2]" />
              {request.action}
            </code>
            {request.scope.slice(0, showDetails ? request.scope.length : 2).map((s) => (
              <span
                key={s}
                className="rounded-md bg-[var(--muted-bg)] px-2 py-1 font-mono text-[10.5px] text-[var(--text-muted)]"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons: Allow once / For 1 hour / Always + Deny */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={deny}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
        >
          <X className="h-3.5 w-3.5" />
          Deny
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => grant('always')}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            Always
          </button>
          <button
            type="button"
            onClick={() => grant('1h')}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            <Clock className="h-3 w-3" />
            For 1 hour
          </button>
          <button
            type="button"
            onClick={() => grant('once')}
            className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11.5px] font-medium"
          >
            <Check className="h-3.5 w-3.5" />
            Allow once
          </button>
        </div>
      </div>
    </div>
  );
};

const DEMO_REQUESTS: PermissionRequestItem[] = [
  {
    id: 'perm-1',
    agentName: 'Release Agent',
    agentModel: 'Claude 3.7 Sonnet',
    variant: 'shield',
    agentColor: '#1d93d2',
    why: 'Merge verified idempotency fix PR #418 into main after all 48 CI checks passed.',
    action: 'github.pull_requests.merge',
    scope: ['repo: acme/billing-api', 'pr: #418', 'method: squash', 'delete_branch: true'],
    risk: 'high',
  },
  {
    id: 'perm-2',
    agentName: 'SQL Analyst',
    agentModel: 'o3-mini',
    variant: 'code',
    agentColor: '#8b5cf6',
    why: 'Inspect index cardinality on webhook_events to verify migration safety.',
    action: 'postgres.query.readonly',
    scope: ['db: staging-ro', 'table: webhook_events', 'limit: 1000 rows'],
    risk: 'low',
  },
];

export default function PermissionRequestDemo() {
  return (
    <div className="w-full space-y-2.5">
      <PermissionRequestCard request={DEMO_REQUESTS[0]} />
      <PermissionRequestCard
        request={DEMO_REQUESTS[1]}
        initialState={{
          status: 'granted',
          mode: '1h',
          expiresAt: Date.now() + 47 * 60 * 1000,
        }}
      />
    </div>
  );
}
