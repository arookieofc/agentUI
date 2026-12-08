import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  X,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type RunMode = 'chat' | 'act';
export type RunStatus = 'running' | 'paused' | 'done';

export interface RunControlsProps {
  initialMode?: RunMode;
  className?: string;
}

const STREAM_RESPONSES: Record<RunMode, string> = {
  act: 'Inspecting billing/webhooks.ts, adding unique composite constraint on (tenant_id, invoice_id), patching retry handler to use upsert semantics, and running 48 integration tests across simulated worker replicas.',
  chat: 'The duplicate ledger charges occur because webhook deduplication checks transport event IDs instead of invoice IDs. Adding a unique composite index on (tenant_id, invoice_id) prevents replay writes cleanly.',
};

export const RunControls: React.FC<RunControlsProps> = ({
  initialMode = 'act',
  className,
}) => {
  const [mode, setMode] = useState<RunMode>(initialMode);
  const [status, setStatus] = useState<RunStatus>('running');
  const [text, setText] = useState<string>(STREAM_RESPONSES[initialMode]);
  const [wordIdx, setWordIdx] = useState<number>(8);
  const [elapsedSec, setElapsedSec] = useState<number>(3.4);
  const [steerValue, setSteerValue] = useState<string>('');
  const [lastSteer, setLastSteer] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([
    'Verify zero-downtime lock behavior on staging',
    'Open PR with rollback notes',
  ]);
  const [inputMode, setInputMode] = useState<'steer' | 'queue'>('steer');

  const words = useMemo(() => text.trim().split(/\s+/), [text]);
  const wordsLenRef = useRef(words.length);
  wordsLenRef.current = words.length;

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => Number((s + 0.1).toFixed(1)));
      setWordIdx((prev) => {
        if (prev + 1 >= wordsLenRef.current) {
          setStatus('done');
          return wordsLenRef.current;
        }
        return prev + 1;
      });
    }, 115);
    return () => window.clearInterval(id);
  }, [status]);

  const handleModeSwitch = (nextMode: RunMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setText(STREAM_RESPONSES[nextMode]);
    setWordIdx(4);
    setElapsedSec(0.5);
    setLastSteer(null);
    setStatus('running');
  };

  const handleStop = () => {
    if (status === 'running') setStatus('paused');
  };

  const handleResume = () => {
    if (wordIdx >= words.length) setWordIdx(0);
    setStatus('running');
  };

  const handleRetry = () => {
    setText(STREAM_RESPONSES[mode]);
    setWordIdx(0);
    setElapsedSec(0);
    setLastSteer(null);
    setStatus('running');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = steerValue.trim();
    if (!trimmed) return;

    if (inputMode === 'steer' && status !== 'done') {
      const kept = words.slice(0, Math.max(wordIdx, 4)).join(' ');
      setText(
        `${kept} — pivoting per instruction (“${trimmed}”) and validating remaining checks cleanly.`
      );
      setLastSteer(trimmed);
      setStatus('running');
    } else {
      setQueue((prev) => [...prev, trimmed]);
    }
    setSteerValue('');
  };

  const runQueuedItem = (item: string) => {
    setQueue((prev) => prev.filter((q) => q !== item));
    setText(
      `Executing queued task “${item}”: verified environment checks, applied updates, and captured audit output.`
    );
    setWordIdx(0);
    setElapsedSec(0);
    setLastSteer(null);
    setStatus('running');
  };

  const previewText = words.slice(0, wordIdx).join(' ');

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Live Stream Preview Strip */}
      <div className="border-b border-[var(--border)] bg-[var(--preview)] px-4 py-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AgentPixelMark
              variant={mode === 'act' ? 'code' : 'spark'}
              color={
                status === 'paused'
                  ? '#f59e0b'
                  : status === 'done'
                    ? '#10b981'
                    : '#1d93d2'
              }
              size={15}
              active={status === 'running'}
            />
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium tabular-nums',
                status === 'running' && 'bg-[var(--accent-soft)] text-[#1d93d2]',
                status === 'paused' && 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
                status === 'done' && 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  status === 'running' && 'bg-[#1d93d2] animate-pulse',
                  status === 'paused' && 'bg-amber-500',
                  status === 'done' && 'bg-emerald-500'
                )}
              />
              {status === 'running' && `Running · word ${wordIdx}/${words.length}`}
              {status === 'paused' && `Paused at word ${wordIdx}`}
              {status === 'done' && 'Finished'}
            </span>
            <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
              {elapsedSec.toFixed(1)}s
            </span>
          </div>

          {lastSteer && (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10.5px] font-medium text-violet-600 dark:text-violet-400">
              <Sparkles className="h-2.5 w-2.5" />
              Steered: {lastSteer}
            </span>
          )}
        </div>

        <p className="min-h-[42px] text-[12.5px] leading-relaxed text-[var(--text)]">
          {previewText}
          {status === 'running' && (
            <span className="ml-0.5 inline-block h-3 w-1.5 align-middle rounded-[1px] bg-[#1d93d2] animate-pulse" />
          )}
        </p>
      </div>

      {/* Queued Next-Message Stack */}
      {queue.length > 0 && (
        <div className="border-b border-[var(--border)] bg-[var(--panel)] px-4 py-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px] font-medium text-[var(--text-muted)]">
            <span className="tabular-nums">Queued next ({queue.length})</span>
            <span className="text-[var(--text-subtle)]">Click to run immediately</span>
          </div>
          <div className="space-y-1">
            {queue.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11.5px]"
              >
                <button
                  type="button"
                  onClick={() => runQueuedItem(item)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left hover:text-[#1d93d2] transition-colors cursor-pointer"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[var(--muted-bg)] font-mono text-[9.5px] text-[var(--text-muted)] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="truncate text-[var(--text)]">{item}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQueue((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove queued message"
                  className="text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unified Composer Control Bar */}
      <div className="p-3 space-y-2.5">
        {/* Steer / Queue Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 focus-within:border-[#1d93d2]/60"
        >
          <button
            type="button"
            onClick={() =>
              setInputMode((m) => (m === 'steer' ? 'queue' : 'steer'))
            }
            className={cn(
              'shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer',
              inputMode === 'steer'
                ? 'bg-[var(--accent-soft)] text-[#1d93d2]'
                : 'bg-[var(--muted-bg)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
            title="Toggle between mid-answer Steer and Queue next"
          >
            {inputMode === 'steer' ? (
              <>
                <Sparkles className="h-3 w-3" /> Steer
              </>
            ) : (
              <>
                <Plus className="h-3 w-3" /> Queue
              </>
            )}
          </button>

          <input
            type="text"
            value={steerValue}
            onChange={(e) => setSteerValue(e.target.value)}
            placeholder={
              inputMode === 'steer'
                ? 'Steer live answer (e.g. "Skip staging, write SQL only")...'
                : 'Queue follow-up message for after this run...'
            }
            className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!steerValue.trim()}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <CornerDownLeft className="h-3 w-3" />
          </button>
        </form>

        {/* Bottom Controls Row: Chat/Act Switch + Stop / Resume / Retry */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Chat / Act Mode Switch */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => handleModeSwitch('chat')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer',
                  mode === 'chat'
                    ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <MessageSquare className="h-3 w-3" />
                Chat
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('act')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer',
                  mode === 'act'
                    ? 'bg-[var(--card)] text-[#1d93d2] shadow-[var(--shadow-card)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <Zap className="h-3 w-3" />
                Act
              </button>
            </div>
            <span className="hidden sm:inline text-[10.5px] text-[var(--text-subtle)]">
              {mode === 'act' ? 'Tools & edits enabled' : 'Read-only reasoning'}
            </span>
          </div>

          {/* Lifecycle Buttons: Stop / Resume / Retry */}
          <div className="flex items-center gap-1.5">
            {status === 'running' ? (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11.5px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResume}
                className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                {status === 'paused' ? `Resume @w${wordIdx}` : 'Run again'}
              </button>
            )}

            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function RunControlsDemo() {
  return <RunControls />;
}
