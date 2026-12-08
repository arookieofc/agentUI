import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  RotateCcw,
  Shield,
  X,
  XCircle,
} from 'lucide-react';
import { cn, formatCost, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type MonitorPhase = 'paused' | 'running' | 'completed' | 'rejected';

export interface MonitorStep {
  id: string;
  label: string;
  tool: string;
  toolKind: 'code' | 'db' | 'terminal' | 'file';
  durationMs: number;
  costUsd: number;
}

export interface AgentMonitorProps {
  agentName?: string;
  runId?: string;
  taskTitle?: string;
  initialPhase?: MonitorPhase;
  className?: string;
}

const INITIAL_COMPLETED: MonitorStep[] = [
  {
    id: 'ms-1',
    label: 'Pulled billing incident context from ENG-418',
    tool: 'linear.issue',
    toolKind: 'file',
    durationMs: 4_120,
    costUsd: 0.0184,
  },
  {
    id: 'ms-2',
    label: 'Patched idempotency guard in webhook-worker.ts',
    tool: 'github.patch',
    toolKind: 'code',
    durationMs: 11_640,
    costUsd: 0.0642,
  },
  {
    id: 'ms-3',
    label: 'Verified staging replica lock contention (< 90ms)',
    tool: 'pg.explain',
    toolKind: 'db',
    durationMs: 7_850,
    costUsd: 0.0319,
  },
];

const COMMAND_TO_APPROVE =
  'psql "$PROD_REPLICA_URL" -v ON_ERROR_STOP=1 -f migrations/20260412_idempotency_idx.sql --lock-timeout=250ms';

export const AgentMonitor: React.FC<AgentMonitorProps> = ({
  agentName = 'Release Engineer',
  runId = 'run_84f2a9',
  taskTitle = 'Deploy webhook idempotency index to production',
  initialPhase = 'paused',
  className,
}) => {
  const [phase, setPhase] = useState<MonitorPhase>(initialPhase);
  const [completedSteps, setCompletedSteps] = useState<MonitorStep[]>(INITIAL_COMPLETED);
  const [stepsOpen, setStepsOpen] = useState<boolean>(true);
  const [elapsedMs, setElapsedMs] = useState<number>(23_610);
  const [costUsd, setCostUsd] = useState<number>(0.1145);
  const [tokens, setTokens] = useState<number>(18_420);
  const [terminalLog, setTerminalLog] = useState<string[]>([]);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (phase === 'completed' || phase === 'rejected') return;
    const tick = window.setInterval(() => {
      setElapsedMs((ms) => ms + 100);
      if (phase === 'running') {
        setCostUsd((c) => c + 0.0007);
        setTokens((t) => t + 115);
      }
    }, 100);
    return () => window.clearInterval(tick);
  }, [phase]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const formatClock = (ms: number) => {
    const totalSec = ms / 1000;
    const mins = Math.floor(totalSec / 60);
    const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
    return `${String(mins).padStart(2, '0')}:${secs}`;
  };

  const handleApprove = () => {
    setPhase('running');
    setTerminalLog(['CREATE INDEX CONCURRENTLY idx_webhook_events_idem ...']);
    const t1 = window.setTimeout(() => {
      setTerminalLog((prev) => [
        ...prev,
        'NOTICE: lock acquired in 14ms · 1,420,910 rows indexed',
      ]);
    }, 950);
    const t2 = window.setTimeout(() => {
      setTerminalLog((prev) => [...prev, 'CREATE INDEX (exit 0 · 1.82s)']);
      setCompletedSteps((prev) => [
        ...prev,
        {
          id: 'ms-4',
          label: 'Applied concurrent idempotency index on prod-replica',
          tool: 'shell.exec',
          toolKind: 'terminal',
          durationMs: 1_820,
          costUsd: 0.0126,
        },
      ]);
      setPhase('completed');
    }, 2000);
    timersRef.current.push(t1, t2);
  };

  const handleReject = () => {
    setPhase('rejected');
    setTerminalLog(['Aborted by operator before execution (exit 130)']);
  };

  const handleReset = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setPhase('paused');
    setCompletedSteps(INITIAL_COMPLETED);
    setElapsedMs(23_610);
    setCostUsd(0.1145);
    setTokens(18_420);
    setTerminalLog([]);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Top Status & Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]">
            <AgentPixelMark
              variant="code"
              color={
                phase === 'paused'
                  ? '#d97706'
                  : phase === 'completed'
                  ? '#059669'
                  : phase === 'rejected'
                  ? '#e11d48'
                  : '#1d93d2'
              }
              size={16}
              active={phase === 'running'}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--text)] truncate">
                {agentName}
              </span>
              <span className="font-mono text-[10.5px] text-[var(--text-subtle)]">
                {runId}
              </span>
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)] truncate">
              {taskTitle}
            </div>
          </div>
        </div>

        {/* Live Ticking Clock + Cost Bill */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px]">
            <div className="inline-flex items-center gap-1 font-mono text-[var(--text)] tabular-nums">
              <Clock className="h-3 w-3 text-[var(--text-subtle)]" />
              {formatClock(elapsedMs)}
            </div>
            <div className="h-3.5 w-px bg-[var(--border)]" />
            <div className="font-mono font-medium text-[var(--text)] tabular-nums">
              {formatCost(costUsd)}
            </div>
            <span className="hidden sm:inline font-mono text-[10px] text-[var(--text-subtle)] tabular-nums">
              {(tokens / 1000).toFixed(1)}k tok
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            title="Replay monitor"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Active Step / Pause Gate Section */}
      <div className="p-4 space-y-3.5">
        <div
          className={cn(
            'rounded-[var(--radius-card)] border p-3.5 transition-colors',
            phase === 'paused' && 'border-amber-500/35 bg-amber-500/6',
            phase === 'running' && 'border-[var(--accent)]/35 bg-[var(--accent-soft)]',
            phase === 'completed' && 'border-emerald-500/30 bg-emerald-500/8',
            phase === 'rejected' && 'border-rose-500/30 bg-rose-500/8'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {phase === 'paused' && (
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              )}
              {phase === 'running' && (
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              )}
              {phase === 'completed' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              )}
              {phase === 'rejected' && (
                <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              )}
              <span className="text-[12.5px] font-semibold text-[var(--text)]">
                {phase === 'paused' && 'Paused for operator approval'}
                {phase === 'running' && 'Executing approved database command...'}
                {phase === 'completed' && 'Run completed cleanly'}
                {phase === 'rejected' && 'Command rejected by operator'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--text)]">
                <BrandLogo name="postgres" size={15} />
                <span>postgres</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                <Shield className="h-2.5 w-2.5 text-amber-500" />
                prod-write guard
              </span>
            </div>
          </div>

          {/* Prominent Terminal-Style Command Box */}
          <div className="mt-3 overflow-hidden rounded-[var(--radius-preview)] border border-neutral-800 bg-[#111214] text-neutral-100 shadow-sm">
            <div className="flex items-center justify-between border-b border-neutral-800 bg-[#18191c] px-3 py-1.5 text-[10.5px] font-mono text-neutral-400">
              <div className="flex items-center gap-1.5">
                <BrandLogo name="shell.exec" size={15} />
                <span>shell.exec · prod-replica-02</span>
              </div>
              <span className="text-neutral-500">lock-timeout: 250ms</span>
            </div>
            <div className="px-3 py-2.5 font-mono text-[11.5px] leading-relaxed overflow-x-auto aui-scroll">
              <div className="flex items-start gap-2">
                <span className="select-none text-emerald-400">$</span>
                <code className="text-neutral-100 break-all">{COMMAND_TO_APPROVE}</code>
              </div>
              {terminalLog.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-neutral-800/80 pt-2 text-[11px] text-neutral-400">
                  {terminalLog.map((line, i) => (
                    <div
                      key={i}
                      className={cn(
                        line.includes('exit 0') && 'text-emerald-400',
                        line.includes('Aborted') && 'text-rose-400'
                      )}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {phase === 'paused' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 bg-[#16171a] px-3 py-2">
                <span className="text-[11px] text-neutral-400">
                  Requires human confirmation to run on production host
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleReject}
                    className="inline-flex items-center gap-1 rounded-md border border-neutral-700 bg-neutral-800/80 px-2.5 py-1 text-[11.5px] font-medium text-neutral-200 hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={handleApprove}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve &amp; Run
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Completed Steps */}
        <div className="rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] overflow-hidden">
          <button
            type="button"
            onClick={() => setStepsOpen((o) => !o)}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-[12px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span>Completed steps</span>
              <span className="rounded-full bg-[var(--muted-bg)] px-1.5 py-px text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {completedSteps.length}
              </span>
            </span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 text-[var(--text-subtle)] transition-transform duration-200',
                stepsOpen && 'rotate-180'
              )}
            />
          </button>

          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-200',
              stepsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="overflow-hidden">
              <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] bg-[var(--card)]">
                {completedSteps.map((step) => (
                  <div
                    key={step.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-[11.5px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span className="truncate text-[var(--text)]">{step.label}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        <BrandLogo name={step.tool} size={15} />
                        {step.tool}
                      </span>
                      <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                        {formatDuration(step.durationMs)}
                      </span>
                      <span className="hidden sm:inline font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                        {formatCost(step.costUsd)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AgentMonitorDemo() {
  return (
    <div className="w-full max-w-[660px] mx-auto">
      <AgentMonitor />
    </div>
  );
}
