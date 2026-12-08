import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CornerDownLeft,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  WifiOff,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type StreamPhase = 'streaming' | 'stopped' | 'error' | 'done';

export interface ResponseStreamProps {
  prompt?: string;
  initialText?: string;
  className?: string;
}

const DEFAULT_TEXT =
  'I audited the checkout latency spike from 04:12 UTC and traced it to connection pool exhaustion on read-replica-2. When Stripe retried 410 concurrent webhooks, each handler opened an unindexed lookup on billing_events without a statement timeout. Adding a composite index on (tenant_id, invoice_id) and capping handler pool leases to 4s brings p99 latency back under 140ms.';

const STEER_APPEND_MAP: Record<string, string> = {
  sql: ' Applying the fix directly: CREATE UNIQUE INDEX CONCURRENTLY idx_billing_tenant_inv ON billing_events (tenant_id, invoice_id); followed by SET statement_timeout = 4000 on the webhook worker role.',
  brief: ' Bottom line: add the (tenant_id, invoice_id) composite index and enforce a 4s worker query timeout.',
};

const FOLLOWUP_ANSWERS: Record<string, string> = {
  'Draft the migration PR':
    'Drafted PR #482 with the concurrent index migration, zero-downtime lock check, and rollback script ready for staging.',
  'Notify #oncall-billing':
    'Prepared a concise incident update for #oncall-billing noting root cause, active mitigation, and ETA for full index backfill.',
};

export const ResponseStream: React.FC<ResponseStreamProps> = ({
  prompt = 'Diagnose the 04:12 UTC checkout latency spike and propose a fix.',
  initialText = DEFAULT_TEXT,
  className,
}) => {
  const [sourceText, setSourceText] = useState(initialText);
  const words = useMemo(() => sourceText.trim().split(/\s+/), [sourceText]);

  const [wordIndex, setWordIndex] = useState<number>(10);
  const [phase, setPhase] = useState<StreamPhase>('streaming');
  const [steerInput, setSteerInput] = useState('');
  const [steerNotes, setSteerNotes] = useState<Array<{ atWord: number; note: string }>>([]);
  const [queued, setQueued] = useState<string[]>([
    'Draft the migration PR',
    'Notify #oncall-billing',
  ]);
  const [queueInput, setQueueInput] = useState('');
  const [activePrompt, setActivePrompt] = useState(prompt);
  const [errorWord, setErrorWord] = useState<number | null>(null);

  const wordsLenRef = useRef(words.length);
  wordsLenRef.current = words.length;

  useEffect(() => {
    if (phase !== 'streaming') return;
    const id = window.setInterval(() => {
      setWordIndex((prev) => {
        if (prev + 1 >= wordsLenRef.current) {
          setPhase('done');
          return wordsLenRef.current;
        }
        return prev + 1;
      });
    }, 85);
    return () => window.clearInterval(id);
  }, [phase]);

  const visibleText = words.slice(0, wordIndex).join(' ');
  const progressPct = words.length > 0 ? Math.round((wordIndex / words.length) * 100) : 0;

  const handleStop = () => {
    if (phase === 'streaming') {
      setPhase('stopped');
    }
  };

  const handleContinue = () => {
    if (wordIndex >= words.length) {
      setWordIndex(0);
    }
    setErrorWord(null);
    setPhase('streaming');
  };

  const handleSimulateError = () => {
    setErrorWord(wordIndex);
    setPhase('error');
  };

  const handleRetryCheckpoint = () => {
    setErrorWord(null);
    setPhase('streaming');
  };

  const handleReplay = () => {
    setActivePrompt(prompt);
    setSourceText(initialText);
    setSteerNotes([]);
    setErrorWord(null);
    setWordIndex(0);
    setPhase('streaming');
  };

  const handleApplySteer = (rawNote: string) => {
    const trimmed = rawNote.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const extra = lower.includes('sql')
      ? STEER_APPEND_MAP.sql
      : lower.includes('short') || lower.includes('brief') || lower.includes('sentence')
        ? STEER_APPEND_MAP.brief
        : ` Incorporating your steering (“${trimmed}”): prioritizing immediate worker timeout guardrails before rolling the concurrent index across replicas.`;

    const keptPrefix = words.slice(0, Math.max(wordIndex, 6)).join(' ');
    const nextText = `${keptPrefix}${extra}`;
    setSteerNotes((prev) => [...prev, { atWord: wordIndex, note: trimmed }]);
    setSourceText(nextText);
    setSteerInput('');
    setErrorWord(null);
    setPhase('streaming');
  };

  const handleRunQueued = (msg: string) => {
    setQueued((prev) => prev.filter((q) => q !== msg));
    setActivePrompt(msg);
    setSteerNotes([]);
    setErrorWord(null);
    setSourceText(
      FOLLOWUP_ANSWERS[msg] ??
        `Following up on “${msg}”: verified telemetry baselines, prepared the rollout checklist, and queued automated post-deploy smoke checks.`
    );
    setWordIndex(0);
    setPhase('streaming');
  };

  const handleAddQueue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queueInput.trim();
    if (!trimmed) return;
    setQueued((prev) => [...prev, trimmed]);
    setQueueInput('');
  };

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Top Status & Lifecycle Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
            <AgentPixelMark
              variant="spark"
              color={
                phase === 'error'
                  ? '#e11d48'
                  : phase === 'stopped'
                    ? '#f59e0b'
                    : phase === 'done'
                      ? '#10b981'
                      : '#1d93d2'
              }
              size={14}
              active={phase === 'streaming'}
            />
          </div>
          <span className="text-[12.5px] font-semibold text-[var(--text)]">
            Response Stream
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium tabular-nums',
              phase === 'streaming' && 'bg-[var(--accent-soft)] text-[#1d93d2]',
              phase === 'stopped' && 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
              phase === 'error' && 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
              phase === 'done' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                phase === 'streaming' && 'bg-[#1d93d2] animate-pulse',
                phase === 'stopped' && 'bg-amber-500',
                phase === 'error' && 'bg-rose-500',
                phase === 'done' && 'bg-emerald-500'
              )}
            />
            {phase === 'streaming' && `Streaming · ${wordIndex}/${words.length}w`}
            {phase === 'stopped' && `Stopped at word ${wordIndex}`}
            {phase === 'error' && `Dropped at word ${errorWord ?? wordIndex}`}
            {phase === 'done' && `Complete · ${words.length}w`}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          {phase === 'streaming' && (
            <>
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                Stop
              </button>
              <button
                type="button"
                onClick={handleSimulateError}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
              >
                <WifiOff className="h-3 w-3" />
                Drop net
              </button>
            </>
          )}

          {phase === 'stopped' && (
            <button
              type="button"
              onClick={handleContinue}
              className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" />
              Continue from word {wordIndex}
            </button>
          )}

          {phase === 'error' && (
            <button
              type="button"
              onClick={handleRetryCheckpoint}
              className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Retry checkpoint
            </button>
          )}

          <button
            type="button"
            onClick={handleReplay}
            title="Replay stream"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Slim Stream Progress Bar */}
      <div className="h-0.5 w-full bg-[var(--muted-bg)]">
        <div
          className={cn(
            'h-full transition-all duration-150',
            phase === 'error'
              ? 'bg-rose-500'
              : phase === 'stopped'
                ? 'bg-amber-500'
                : phase === 'done'
                  ? 'bg-emerald-500'
                  : 'bg-[#1d93d2]'
          )}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Prompt & Streamed Body */}
      <div className="p-4 space-y-3">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11.5px] text-[var(--text-muted)]">
          <span className="font-medium text-[var(--text)]">User: </span>
          {activePrompt}
        </div>

        {/* Active Steer Chips */}
        {steerNotes.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {steerNotes.map((s, idx) => (
              <span
                key={`${s.atWord}-${idx}`}
                className="animate-aui-fade-up inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10.5px] font-medium text-[#1d93d2]"
              >
                <Sparkles className="h-2.5 w-2.5" />
                Steered @w{s.atWord}: “{s.note}”
              </span>
            ))}
          </div>
        )}

        {/* Live Output Box */}
        <div className="min-h-[96px] rounded-[10px] border border-[var(--border)] bg-[var(--card)] p-3.5 text-[13px] leading-relaxed text-[var(--text)]">
          <span>{visibleText}</span>
          {phase === 'streaming' && (
            <span className="ml-0.5 inline-block h-3.5 w-1.5 align-middle rounded-[1px] bg-[#1d93d2] animate-pulse" />
          )}
          {phase === 'stopped' && (
            <span className="ml-1.5 inline-flex items-center rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-600 dark:text-amber-400 align-middle">
              PAUSED · #{wordIndex}
            </span>
          )}
        </div>

        {/* Network Failure Checkpoint Banner */}
        {phase === 'error' && (
          <div className="animate-aui-fade-up flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11.5px]">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                Stream interrupted (ERR_SSE_RESET) at word{' '}
                <strong className="font-mono tabular-nums">{errorWord ?? wordIndex}</strong>.
                Checkpoint preserved.
              </span>
            </div>
            <button
              type="button"
              onClick={handleRetryCheckpoint}
              className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-500 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Resume exact word
            </button>
          </div>
        )}

        {/* Mid-stream Steer Input */}
        <div className="space-y-1.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleApplySteer(steerInput);
            }}
            className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 focus-within:border-[#1d93d2]/60"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1d93d2]" />
            <input
              type="text"
              value={steerInput}
              onChange={(e) => setSteerInput(e.target.value)}
              placeholder="Steer mid-stream (e.g. 'Include SQL fix' or 'Keep it brief')..."
              className="flex-1 bg-transparent text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!steerInput.trim()}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              Steer
              <CornerDownLeft className="h-3 w-3" />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
            <span className="text-[var(--text-subtle)]">Quick steer:</span>
            {['Include SQL fix', 'Keep it brief'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleApplySteer(preset)}
                className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Queued Follow-Up Messages */}
      <div className="border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-[var(--text-muted)]">
            Queued follow-ups ({queued.length})
          </span>
          <form onSubmit={handleAddQueue} className="flex items-center gap-1">
            <input
              type="text"
              value={queueInput}
              onChange={(e) => setQueueInput(e.target.value)}
              placeholder="Queue next..."
              className="w-28 sm:w-40 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[11px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[#1d93d2]"
            />
            <button
              type="submit"
              disabled={!queueInput.trim()}
              aria-label="Add to follow-up queue"
              className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3 w-3" />
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {queued.length === 0 ? (
            <span className="text-[11px] text-[var(--text-subtle)]">
              No queued messages. Add one above.
            </span>
          ) : (
            queued.map((msg) => (
              <div
                key={msg}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] pl-2.5 pr-1 py-0.5 text-[11px] text-[var(--text)]"
              >
                <button
                  type="button"
                  onClick={() => handleRunQueued(msg)}
                  className="hover:text-[#1d93d2] transition-colors cursor-pointer"
                  title="Run this queued follow-up now"
                >
                  {msg}
                </button>
                <button
                  type="button"
                  onClick={() => setQueued((prev) => prev.filter((q) => q !== msg))}
                  aria-label={`Remove ${msg}`}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default function ResponseStreamDemo() {
  return <ResponseStream />;
}
