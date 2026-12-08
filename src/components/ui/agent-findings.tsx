import React, { useState } from 'react';
import {
  RotateCcw,
  Pause,
  Play,
  Shield,
  AlertTriangle,
  Info,
  CheckCircle2,
  FileCode,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { useAnimationFrame } from '../../lib/use-raf';

export type FindingSeverity = 'critical' | 'high' | 'medium' | 'info';

export interface AuditAgent {
  id: string;
  name: string;
  scope: string;
  color: string;
  variant: AgentMarkVariant;
  totalFiles: number;
  speed: number; // progress units per tick
}

export interface AuditFinding {
  id: string;
  agentId: string;
  severity: FindingSeverity;
  title: string;
  file: string;
  line: number;
  detail: string;
  triggerProgress: number; // 0..100 when discovered
}

export interface AgentFindingsProps {
  repoName: string;
  agents: AuditAgent[];
  findings: AuditFinding[];
  className?: string;
}

const SEVERITY_STYLE: Record<
  FindingSeverity,
  { badge: string; label: string; dot: string }
> = {
  critical: {
    badge: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25',
    label: 'Critical',
    dot: 'bg-rose-500',
  },
  high: {
    badge: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
    label: 'High',
    dot: 'bg-amber-500',
  },
  medium: {
    badge: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[#1d93d2]/25',
    label: 'Medium',
    dot: 'bg-[#1d93d2]',
  },
  info: {
    badge: 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]',
    label: 'Info',
    dot: 'bg-[var(--text-subtle)]',
  },
};

export const AgentFindings: React.FC<AgentFindingsProps> = ({
  repoName,
  agents,
  findings,
  className,
}) => {
  const [progressMap, setProgressMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(agents.map((a) => [a.id, 36]))
  );
  const [running, setRunning] = useState<boolean>(true);
  const [severityFilter, setSeverityFilter] = useState<'all' | FindingSeverity>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const allDone = agents.every((a) => (progressMap[a.id] ?? 0) >= 100);

  useAnimationFrame((dtMs) => {
    const factor = dtMs / 180;
    setProgressMap((prev) => {
      const next: Record<string, number> = { ...prev };
      for (const a of agents) {
        next[a.id] = Math.min(100, (prev[a.id] ?? 0) + a.speed * factor);
      }
      return next;
    });
  }, running && !allDone);

  const handleReplay = () => {
    setProgressMap(Object.fromEntries(agents.map((a) => [a.id, 0])));
    setExpandedId(null);
    setRunning(true);
  };

  const agentMap = new Map(agents.map((a) => [a.id, a]));

  const discovered = findings.filter(
    (f) => (progressMap[f.agentId] ?? 0) >= f.triggerProgress
  );

  const visibleFindings = discovered.filter(
    (f) => severityFilter === 'all' || f.severity === severityFilter
  );

  return (
    <div
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-2 min-w-0">
          <Shield className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <h3 className="text-[13px] font-semibold truncate">
            Codebase Audit Swarm
          </h3>
          <span className="font-mono text-[11px] text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--muted-bg)]">
            {repoName}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!allDone && (
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)] text-[var(--text)] transition-colors cursor-pointer"
            >
              {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {running ? 'Pause' : 'Resume'}
            </button>
          )}
          <button
            type="button"
            onClick={handleReplay}
            className="aui-btn-primary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Replay
          </button>
        </div>
      </div>

      {/* Swarm Agent Progress Rows */}
      <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--card)] flex flex-col gap-2.5">
        {agents.map((agent) => {
          const rawPct = Math.min(100, progressMap[agent.id] ?? 0);
          const pct = Math.round(rawPct);
          const scanned = Math.round((rawPct / 100) * agent.totalFiles);
          const done = rawPct >= 100;
          const agentFindingCount = discovered.filter(
            (f) => f.agentId === agent.id
          ).length;

          return (
            <div
              key={agent.id}
              className="grid grid-cols-[minmax(130px,1.2fr)_1fr_auto] items-center gap-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AgentPixelMark
                  variant={agent.variant}
                  color={agent.color}
                  size={14}
                  active={running && !done}
                />
                <div className="min-w-0">
                  <div className="text-[12px] font-medium truncate leading-tight">
                    {agent.name}
                  </div>
                  <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                    {agent.scope}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-[var(--muted-bg)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-colors duration-200"
                    style={{
                      width: `${rawPct}%`,
                      backgroundColor: done ? '#10b981' : agent.color,
                    }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-[10.5px] tabular-nums text-[var(--text-muted)]">
                  {pct}%
                </span>
              </div>

              <div className="flex items-center gap-2 text-[10.5px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                <span className="hidden sm:inline">
                  {scanned}/{agent.totalFiles} files
                </span>
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-[var(--muted-bg)] text-[var(--text)]">
                    {agentFindingCount}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Findings Feed Header + Severity Filters */}
      <div className="px-4 py-2 border-b border-[var(--border)] bg-[var(--panel)] flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
          Findings ({discovered.length} discovered)
        </span>
        <div className="flex items-center gap-1 text-[10.5px]">
          {(['all', 'critical', 'high', 'medium', 'info'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={cn(
                'px-2 py-0.5 rounded-md capitalize transition-colors cursor-pointer',
                severityFilter === sev
                  ? 'bg-[var(--card)] text-[var(--text)] font-medium border border-[var(--border)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Findings Feed */}
      <div className="divide-y divide-[var(--border)] max-h-[260px] overflow-y-auto aui-scroll bg-[var(--card)]">
        {visibleFindings.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12px] text-[var(--text-subtle)]">
            {discovered.length === 0
              ? 'Scanning repository… findings will appear as agents discover them.'
              : 'No findings match the selected severity filter.'}
          </div>
        ) : (
          visibleFindings.map((finding) => {
            const sev = SEVERITY_STYLE[finding.severity];
            const author = agentMap.get(finding.agentId);
            const isOpen = expandedId === finding.id;

            return (
              <div
                key={finding.id}
                className="animate-aui-fade-up transition-colors hover:bg-[var(--hover-bg)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : finding.id)}
                  className="w-full px-4 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                    )}
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border shrink-0',
                        sev.badge
                      )}
                    >
                      {finding.severity === 'critical' || finding.severity === 'high' ? (
                        <AlertTriangle className="w-2.5 h-2.5" />
                      ) : (
                        <Info className="w-2.5 h-2.5" />
                      )}
                      {sev.label}
                    </span>
                    <span className="text-[12px] font-medium truncate">
                      {finding.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-[10.5px] font-mono text-[var(--text-muted)]">
                    <span className="hidden sm:inline-flex items-center gap-1">
                      <FileCode className="w-3 h-3 opacity-60" />
                      {finding.file}:{finding.line}
                    </span>
                    {author && (
                      <AgentPixelMark
                        variant={author.variant}
                        color={author.color}
                        size={11}
                      />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-10 pb-3 text-[11.5px] text-[var(--text-muted)] leading-relaxed animate-aui-fade-up">
                    <div className="font-mono text-[10.5px] text-[var(--text-subtle)] mb-1 sm:hidden">
                      {finding.file}:{finding.line}
                    </div>
                    {finding.detail}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const DEMO_AGENTS: AuditAgent[] = [
  {
    id: 'sec',
    name: 'AuthGuard',
    scope: 'JWT, sessions & SSRF',
    color: '#e11d48',
    variant: 'shield',
    totalFiles: 64,
    speed: 6,
  },
  {
    id: 'sql',
    name: 'QueryLens',
    scope: 'ORM & N+1 queries',
    color: '#1d93d2',
    variant: 'orbit',
    totalFiles: 48,
    speed: 5,
  },
  {
    id: 'deps',
    name: 'SupplyChain',
    scope: 'Lockfile & licenses',
    color: '#8b5cf6',
    variant: 'grid',
    totalFiles: 22,
    speed: 8,
  },
  {
    id: 'a11y',
    name: 'RaceHunter',
    scope: 'Async locks & retries',
    color: '#10b981',
    variant: 'code',
    totalFiles: 51,
    speed: 4,
  },
];

const DEMO_FINDINGS: AuditFinding[] = [
  {
    id: 'f1',
    agentId: 'sec',
    severity: 'critical',
    title: 'Unvalidated redirect_uri allows open redirect on OAuth callback',
    file: 'src/auth/callback.ts',
    line: 84,
    detail:
      'The `next` query parameter is passed directly to res.redirect() without checking against the allowlisted origin list.',
    triggerProgress: 22,
  },
  {
    id: 'f2',
    agentId: 'deps',
    severity: 'medium',
    title: 'Transitive xml-parser 2.1.0 has prototype pollution advisory',
    file: 'pnpm-lock.yaml',
    line: 412,
    detail:
      'Upgrade parent dependency @acme/feed-sync to >=1.9.4 to pull patched xml-parser 2.3.2.',
    triggerProgress: 34,
  },
  {
    id: 'f3',
    agentId: 'sql',
    severity: 'high',
    title: 'N+1 query inside invoice line-item serializer loop',
    file: 'src/billing/invoice.repo.ts',
    line: 139,
    detail:
      'Fetches tax_rates per item inside Promise.all. Batch with WHERE id = ANY($1) to drop 42 queries to 1.',
    triggerProgress: 52,
  },
  {
    id: 'f4',
    agentId: 'a11y',
    severity: 'high',
    title: 'Non-atomic balance decrement under concurrent payout retries',
    file: 'src/ledger/payout.service.ts',
    line: 67,
    detail:
      'Read-modify-write happens outside SELECT ... FOR UPDATE; concurrent webhook retries can double-debit.',
    triggerProgress: 68,
  },
  {
    id: 'f5',
    agentId: 'sec',
    severity: 'info',
    title: 'Cookie SameSite defaults to Lax on preview subdomains',
    file: 'src/auth/cookie.ts',
    line: 19,
    detail:
      'Consider tightening to Strict for state-mutating admin cookies in production.',
    triggerProgress: 86,
  },
];

export default function AgentFindingsDemo() {
  return (
    <AgentFindings
      repoName="acme/platform-core"
      agents={DEMO_AGENTS}
      findings={DEMO_FINDINGS}
    />
  );
}
