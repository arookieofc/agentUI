import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  RotateCcw,
  CheckCircle2,
  Loader2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';
import { useAnimationFrame } from '../../lib/use-raf';

export interface ParallelAttemptItem {
  id: string;
  label: string;
  model: string;
  variant: AgentMarkVariant;
  accent: string;
  targetMs: number;
  baseScore: number;
  tokens: number;
  snippet: string;
}

export interface ParallelAttemptsProps {
  taskPrompt?: string;
  attempts?: ParallelAttemptItem[];
  className?: string;
}

const DEFAULT_ATTEMPTS: ParallelAttemptItem[] = [
  {
    id: 'a1',
    label: 'Attempt A',
    model: 'Claude 3.7 Sonnet',
    variant: 'spark',
    accent: '#1d93d2',
    targetMs: 2450,
    baseScore: 96,
    tokens: 412,
    snippet: 'Implemented lock-free ring buffer with atomic head/tail indices and zero heap allocations on hot path.',
  },
  {
    id: 'a2',
    label: 'Attempt B',
    model: 'o3-mini',
    variant: 'code',
    accent: '#8b5cf6',
    targetMs: 2900,
    baseScore: 93,
    tokens: 538,
    snippet: 'Added power-of-two bitmask indexing, acquire-release memory ordering, and 14 property-based tests.',
  },
  {
    id: 'a3',
    label: 'Attempt C',
    model: 'GPT-4o',
    variant: 'orbit',
    accent: '#10b981',
    targetMs: 1850,
    baseScore: 87,
    tokens: 344,
    snippet: 'Created bounded queue backed by fixed Float64Array with overflow fallback and clear unit coverage.',
  },
  {
    id: 'a4',
    label: 'Attempt D',
    model: 'Gemini 2.5 Pro',
    variant: 'grid',
    accent: '#f59e0b',
    targetMs: 2150,
    baseScore: 89,
    tokens: 390,
    snippet: 'Structured circular queue with backpressure watermark callbacks and typed consumer iterator.',
  },
];

interface LiveAttemptState {
  id: string;
  progress: number; // 0..100
  elapsedMs: number;
  score: number | null;
  done: boolean;
}

export const ParallelAttempts: React.FC<ParallelAttemptsProps> = ({
  taskPrompt = 'Write a zero-allocation ring buffer with backpressure tests',
  attempts = DEFAULT_ATTEMPTS,
  className,
}) => {
  const [raceId, setRaceId] = useState(0);
  const [isRacing, setIsRacing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [states, setStates] = useState<LiveAttemptState[]>(() =>
    attempts.map((a) => ({
      id: a.id,
      progress: 100,
      elapsedMs: a.targetMs,
      score: a.baseScore,
      done: true,
    }))
  );

  const raceMetaRef = useRef<
    Record<string, { targetMs: number; finalScore: number }>
  >({});
  const raceElapsedRef = useRef<number>(0);

  useEffect(() => {
    if (raceId === 0) return;

    // Seed slightly varied speeds & rubric scores on each Re-race
    const meta: Record<string, { targetMs: number; finalScore: number }> = {};
    attempts.forEach((a, i) => {
      const jitterMs = ((raceId * 317 + i * 193) % 700) - 300;
      const jitterScore = ((raceId * 11 + i * 7) % 9) - 4;
      meta[a.id] = {
        targetMs: Math.max(1300, a.targetMs + jitterMs),
        finalScore: Math.max(78, Math.min(99, a.baseScore + jitterScore)),
      };
    });
    raceMetaRef.current = meta;
    raceElapsedRef.current = 0;

    setStates(
      attempts.map((a) => ({
        id: a.id,
        progress: 0,
        elapsedMs: 0,
        score: null,
        done: false,
      }))
    );
    setIsRacing(true);
  }, [raceId, attempts]);

  useAnimationFrame(
    (dtMs) => {
      raceElapsedRef.current += dtMs;
      const now = raceElapsedRef.current;
      let allDone = true;

      setStates(
        attempts.map((a) => {
          const m = raceMetaRef.current[a.id] ?? {
            targetMs: a.targetMs,
            finalScore: a.baseScore,
          };
          const pct = Math.min(100, (now / m.targetMs) * 100);
          const done = pct >= 100;
          if (!done) allDone = false;
          return {
            id: a.id,
            progress: pct,
            elapsedMs: done ? m.targetMs : now,
            score: done ? m.finalScore : null,
            done,
          };
        })
      );

      if (allDone) {
        setIsRacing(false);
      }
    },
    isRacing
  );

  const allFinished = states.every((s) => s.done);

  const winnerId = allFinished
    ? states.reduce<LiveAttemptState | null>((best, cur) => {
        if (!best) return cur;
        return (cur.score ?? 0) > (best.score ?? 0) ? cur : best;
      }, null)?.id ?? null
    : null;

  const activePreviewId = selectedId ?? winnerId ?? attempts[0]?.id;
  const previewAttempt = attempts.find((a) => a.id === activePreviewId);
  const previewState = states.find((s) => s.id === activePreviewId);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <Sparkles className="h-3.5 w-3.5 text-[#1d93d2]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
              Best-of-{attempts.length} Parallel Race
            </h3>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {taskPrompt}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setRaceId((r) => r + 1);
          }}
          className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium"
        >
          <RotateCcw className={cn('h-3 w-3', !allFinished && 'animate-spin')} />
          {allFinished ? 'Re-race' : 'Racing...'}
        </button>
      </div>

      {/* Parallel Rows */}
      <div className="space-y-2">
        {attempts.map((attempt) => {
          const st = states.find((s) => s.id === attempt.id)!;
          const isWinner = winnerId === attempt.id;
          const isSelected = activePreviewId === attempt.id;

          return (
            <button
              key={attempt.id}
              type="button"
              onClick={() => setSelectedId(attempt.id)}
              className={cn(
                'flex w-full flex-col gap-2 rounded-[var(--radius-card)] border p-3 text-left transition',
                isWinner
                  ? 'border-emerald-500/45 bg-emerald-500/[0.05]'
                  : isSelected
                  ? 'border-[var(--accent)]/45 bg-[var(--card)]'
                  : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--text-subtle)]'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BrandLogo
                    name={attempt.model}
                    size={16}
                    className={cn('text-[var(--text)]', !st.done && 'animate-pulse')}
                  />
                  <span className="text-[12px] font-semibold text-[var(--text)]">
                    {attempt.model}
                  </span>
                  <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    {attempt.label}
                  </span>
                  {isWinner && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Award className="h-3 w-3" />
                      Winner
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                    <Clock className="h-3 w-3" />
                    {formatDuration(st.elapsedMs)}
                  </span>

                  {st.score !== null ? (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold',
                        isWinner
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--muted-bg)] text-[var(--text)]'
                      )}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {st.score}/100
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {Math.round(st.progress)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Live Progress Bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
                <div
                  className={cn(
                    'h-full rounded-full',
                    isWinner
                      ? 'bg-emerald-500'
                      : !st.done
                      ? 'animate-aui-shimmer bg-gradient-to-r from-[#1d93d2]/70 via-[#1d93d2] to-[#1d93d2]/70'
                      : 'bg-[var(--text-subtle)]/55'
                  )}
                  style={{ width: `${st.progress}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Attempt Output Preview */}
      {previewAttempt && previewState && (
        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text)]">
              <BrandLogo name={previewAttempt.model} size={14} className="text-[var(--text)]" />
              {previewAttempt.model} · Output Summary
            </span>
            <span className="font-mono text-[10.5px] text-[var(--text-subtle)] tabular-nums">
              {previewAttempt.tokens} tokens
            </span>
          </div>
          <p className="text-[11.5px] leading-relaxed text-[var(--text-muted)]">
            {previewState.done
              ? previewAttempt.snippet
              : 'Generating candidate solution and running verification rubric...'}
          </p>
        </div>
      )}
    </div>
  );
};

export default function ParallelAttemptsDemo() {
  return <ParallelAttempts />;
}
