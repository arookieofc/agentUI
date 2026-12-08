import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';
import { useAnimationFrame } from '../../lib/use-raf';

export type ToolCallStatus = 'running' | 'success' | 'error';

export interface ToolCallItem {
  id: string;
  toolName: string;
  summary: string;
  status: ToolCallStatus;
  durationMs: number;
  args: Record<string, unknown>;
  result?: Record<string, unknown>;
  errorMessage?: string;
}

export interface ToolCallCardProps {
  call: ToolCallItem;
  defaultExpanded?: boolean;
  onRetry?: (id: string) => void;
  className?: string;
}

export interface ToolCallGroupProps {
  title?: string;
  calls: ToolCallItem[];
  onRetry?: (id: string) => void;
  defaultOpen?: boolean;
  className?: string;
}

const JsonHighlight: React.FC<{ data: unknown }> = ({ data }) => {
  const formatted = JSON.stringify(data, null, 2);
  const lines = formatted.split('\n');

  return (
    <pre className="m-0 overflow-x-auto aui-scroll font-mono text-[11px] leading-[1.6] text-[var(--text)]">
      {lines.map((line, i) => {
        const keyMatch = line.match(/^(\s*)"([^"]+)":\s*(.*)$/);
        if (keyMatch) {
          const [, indent, key, rest] = keyMatch;
          let valueClass = 'text-[var(--text)]';
          if (rest.startsWith('"')) valueClass = 'text-emerald-600 dark:text-emerald-400';
          else if (/^-?\d/.test(rest)) valueClass = 'text-[#1d93d2]';
          else if (rest.startsWith('true') || rest.startsWith('false'))
            valueClass = 'text-violet-600 dark:text-violet-400';
          else if (rest.startsWith('null')) valueClass = 'text-amber-600 dark:text-amber-400';

          return (
            <div key={i} className="whitespace-pre">
              <span>{indent}</span>
              <span className="text-[var(--text-muted)]">"{key}"</span>
              <span className="text-[var(--text-subtle)]">: </span>
              <span className={valueClass}>{rest}</span>
            </div>
          );
        }
        return (
          <div key={i} className="whitespace-pre text-[var(--text-subtle)]">
            {line}
          </div>
        );
      })}
    </pre>
  );
};

export const ToolCallCard: React.FC<ToolCallCardProps> = ({
  call,
  defaultExpanded = false,
  onRetry,
  className,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copiedPane, setCopiedPane] = useState<'args' | 'result' | null>(null);
  const [liveMs, setLiveMs] = useState(call.durationMs);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLiveMs(call.durationMs);
  }, [call.status, call.durationMs]);

  useAnimationFrame((dtMs) => {
    setLiveMs((prev) => prev + dtMs);
  }, call.status === 'running');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = (pane: 'args' | 'result', payload: unknown) => {
    const text = JSON.stringify(payload, null, 2);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedPane(pane);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedPane(null), 1400);
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border bg-[var(--card)] transition-colors overflow-hidden',
        call.status === 'error'
          ? 'border-rose-500/35'
          : call.status === 'running'
            ? 'border-[#1d93d2]/45'
            : 'border-[var(--border)]',
        className
      )}
    >
      {/* Compact single-line row */}
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
          aria-expanded={expanded}
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-subtle)] shrink-0" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[var(--text-subtle)] shrink-0" />
          )}

          {call.status === 'running' && (
            <Loader2 className="h-3.5 w-3.5 text-[#1d93d2] animate-spin shrink-0" />
          )}
          {call.status === 'success' && (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          )}
          {call.status === 'error' && (
            <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
          )}

          <BrandLogo name={call.toolName} size={15} className="text-[var(--text)]" />

          <span className="font-mono text-[12px] font-semibold text-[var(--text)] shrink-0">
            {call.toolName}
          </span>

          <span className="text-[11.5px] text-[var(--text-muted)] truncate">
            {call.status === 'error' && call.errorMessage
              ? call.errorMessage
              : call.summary}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {call.status === 'error' && onRetry && (
            <button
              type="button"
              onClick={() => onRetry(call.id)}
              className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Retry
            </button>
          )}
          <span
            className={cn(
              'font-mono text-[11px] tabular-nums',
              call.status === 'running'
                ? 'text-[#1d93d2] font-semibold'
                : 'text-[var(--text-muted)]'
            )}
          >
            {formatDuration(Math.round(liveMs))}
          </span>
        </div>
      </div>

      {/* Expandable JSON Arguments & Result */}
      {expanded && (
        <div className="border-t border-[var(--border)] bg-[var(--preview)] p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 animate-aui-fade-up">
          {/* Arguments */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--preview)] px-2.5 py-1">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Arguments
              </span>
              <button
                type="button"
                onClick={() => handleCopy('args', call.args)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              >
                {copiedPane === 'args' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <div className="p-2.5">
              <JsonHighlight data={call.args} />
            </div>
          </div>

          {/* Result */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--preview)] px-2.5 py-1">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {call.status === 'error' ? 'Error Payload' : 'Result'}
              </span>
              {call.result && (
                <button
                  type="button"
                  onClick={() => handleCopy('result', call.result)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                >
                  {copiedPane === 'result' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="p-2.5">
              {call.status === 'running' ? (
                <div className="flex items-center gap-2 py-3 text-[11px] text-[var(--text-muted)] font-mono">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1d93d2]" />
                  Awaiting tool response…
                </div>
              ) : call.result ? (
                <JsonHighlight data={call.result} />
              ) : (
                <div className="text-[11px] font-mono text-rose-600 dark:text-rose-400">
                  {call.errorMessage ?? 'Execution failed'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ToolCallGroup: React.FC<ToolCallGroupProps> = ({
  title = 'Tool Execution Step',
  calls,
  onRetry,
  defaultOpen = true,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  const okCount = calls.filter((c) => c.status === 'success').length;
  const errCount = calls.filter((c) => c.status === 'error').length;
  const runningCount = calls.filter((c) => c.status === 'running').length;
  const totalMs = calls.reduce((a, c) => a + c.durationMs, 0);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-3.5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Collapsible Group Summary Header */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2 min-w-0">
          {open ? (
            <ChevronDown className="h-4 w-4 text-[var(--text-subtle)] shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[var(--text-subtle)] shrink-0" />
          )}
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="code" size={14} color="#1d93d2" active={runningCount > 0} />
          </div>
          <span className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
            {title}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
            <span className="inline-flex items-center gap-1">
              {Array.from(new Set(calls.map((c) => c.toolName)))
                .slice(0, 4)
                .map((toolName) => (
                  <BrandLogo
                    key={toolName}
                    name={toolName}
                    size={15}
                    className="text-[var(--text)]"
                  />
                ))}
            </span>
            <span>{calls.length} calls</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[10.5px] tabular-nums">
          {okCount > 0 && (
            <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
              {okCount} ok
            </span>
          )}
          {runningCount > 0 && (
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[#1d93d2]">
              {runningCount} live
            </span>
          )}
          {errCount > 0 && (
            <span className="rounded-full bg-rose-500/12 px-2 py-0.5 font-medium text-rose-600 dark:text-rose-400">
              {errCount} failed
            </span>
          )}
          <span className="font-mono text-[11px] text-[var(--text-muted)] pl-1">
            {formatDuration(totalMs)}
          </span>
        </div>
      </button>

      {open && (
        <div className="mt-3 flex flex-col gap-2">
          {calls.map((c, idx) => (
            <ToolCallCard
              key={c.id}
              call={c}
              defaultExpanded={idx === 0}
              onRetry={onRetry}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const INITIAL_DEMO_CALLS: ToolCallItem[] = [
  {
    id: 'tc-1',
    toolName: 'github.search_code',
    summary: 'Found 4 matches for "verifyWebhookSignature"',
    status: 'success',
    durationMs: 245,
    args: {
      query: 'verifyWebhookSignature',
      paths: ['src/payments/', 'src/webhooks/'],
      caseSensitive: true,
    },
    result: {
      totalMatches: 4,
      topFile: 'src/webhooks/stripe.ts',
      line: 42,
      cached: true,
    },
  },
  {
    id: 'tc-2',
    toolName: 'stripe.list_events',
    summary: 'Rate limit exceeded (HTTP 429)',
    status: 'error',
    durationMs: 680,
    errorMessage: '429 Too Many Requests — click Retry to replay with backoff',
    args: {
      type: 'invoice.payment_failed',
      limit: 10,
      createdGte: 1744934400,
    },
    result: {
      error: 'rate_limit_exceeded',
      retryAfterMs: 850,
      requestId: 'req_98f0a21c',
    },
  },
  {
    id: 'tc-3',
    toolName: 'terminal.run_tests',
    summary: 'Streaming vitest runner (14/18 specs)…',
    status: 'running',
    durationMs: 1420,
    args: {
      suite: 'webhooks.spec.ts',
      watch: false,
      bail: true,
    },
  },
];

export default function ToolCallCardDemo() {
  const [calls, setCalls] = useState<ToolCallItem[]>(INITIAL_DEMO_CALLS);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const handleRetry = (id: string) => {
    setCalls((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: 'running',
              durationMs: 40,
              summary: 'Retrying with exponential backoff…',
              errorMessage: undefined,
            }
          : c
      )
    );

    const timer = window.setTimeout(() => {
      setCalls((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: 'success',
                durationMs: 312,
                summary: 'Fetched 10 billing events (200 OK)',
                result: {
                  status: 200,
                  eventsCount: 10,
                  retried: true,
                  requestId: 'req_98f0a29d',
                },
              }
            : c
        )
      );
    }, 950);

    timersRef.current.push(timer);
  };

  return (
    <ToolCallGroup
      title="Webhook Diagnostic Run"
      calls={calls}
      onRetry={handleRetry}
    />
  );
}
