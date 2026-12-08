import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Shield,
  XCircle,
  Zap,
} from 'lucide-react';
import { cn, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type ModelOutcomeMode = 'ok' | '429' | 'timeout';

export interface FallbackModelConfig {
  id: string;
  name: string;
  provider: string;
  variant: AgentMarkVariant;
  latencyMs: number;
  initialMode: ModelOutcomeMode;
  responseSnippet: string;
}

export interface FallbackChainProps {
  models?: FallbackModelConfig[];
  requestPrompt?: string;
  className?: string;
}

const DEFAULT_MODELS: FallbackModelConfig[] = [
  {
    id: 'claude',
    name: 'Claude 4.5',
    provider: 'Anthropic',
    variant: 'spark',
    latencyMs: 210,
    initialMode: '429',
    responseSnippet: 'Synthesized 3-point billing remediation plan with SQL rollback guard.',
  },
  {
    id: 'gpt',
    name: 'GPT-5',
    provider: 'OpenAI',
    variant: 'orbit',
    latencyMs: 1400,
    initialMode: 'timeout',
    responseSnippet: 'Generated concise incident brief and drafted customer status update.',
  },
  {
    id: 'gemini',
    name: 'Gemini 2.5',
    provider: 'Google',
    variant: 'grid',
    latencyMs: 380,
    initialMode: 'ok',
    responseSnippet: 'Resolved root cause in webhook retry loop; patch verified against 12 tests.',
  },
  {
    id: 'llama',
    name: 'Llama 4',
    provider: 'Groq · Local',
    variant: 'code',
    latencyMs: 165,
    initialMode: 'ok',
    responseSnippet: 'Fallback response served via edge cluster within strict SLA budget.',
  },
];

const ERROR_META: Record<Exclude<ModelOutcomeMode, 'ok'>, { code: string; label: string }> = {
  '429': { code: '429', label: 'Rate Limit' },
  timeout: { code: '504', label: 'Timeout' },
};

const NEXT_MODE: Record<ModelOutcomeMode, ModelOutcomeMode> = {
  ok: '429',
  '429': 'timeout',
  timeout: 'ok',
};

export function FallbackChain({
  models = DEFAULT_MODELS,
  requestPrompt = 'POST /v1/agent/respond · "Summarize Q3 billing variance & draft patch"',
  className,
}: FallbackChainProps) {
  const [modes, setModes] = useState<Record<string, ModelOutcomeMode>>(() =>
    Object.fromEntries(models.map((m) => [m.id, m.initialMode]))
  );
  // activeStep = index currently attempting (0..models.length)
  const [activeStep, setActiveStep] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);
  const [runNonce, setRunNonce] = useState<number>(0);

  const firstSuccessIdx = models.findIndex((m) => modes[m.id] === 'ok');
  const stopIdx = firstSuccessIdx === -1 ? models.length - 1 : firstSuccessIdx;

  useEffect(() => {
    setActiveStep(0);
    setFinished(false);
  }, [modes, runNonce]);

  useEffect(() => {
    if (finished) return;
    const timer = window.setTimeout(() => {
      if (activeStep >= stopIdx) {
        setFinished(true);
      } else {
        setActiveStep((s) => s + 1);
      }
    }, 520);
    return () => window.clearTimeout(timer);
  }, [activeStep, stopIdx, finished]);

  const toggleModelMode = (id: string) => {
    setModes((prev) => ({ ...prev, [id]: NEXT_MODE[prev[id]] }));
  };

  const handleReplay = () => {
    setRunNonce((n) => n + 1);
  };

  const winningModel =
    finished && firstSuccessIdx !== -1 ? models[firstSuccessIdx] : null;
  const allFailed = finished && firstSuccessIdx === -1;

  const attemptedModels = models.slice(0, finished ? stopIdx + 1 : activeStep + 1);
  const cumulativeMs = attemptedModels.reduce((acc, m) => {
    const mode = modes[m.id];
    if (mode === '429') return acc + 180;
    if (mode === 'timeout') return acc + 1200;
    return acc + m.latencyMs;
  }, 0);

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="orbit" active={!finished} size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Fallback Chain
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                4-tier cascade
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-[var(--text-muted)] truncate">
              {requestPrompt}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReplay}
          className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
        >
          {finished ? <RotateCcw className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          <span>Replay</span>
        </button>
      </div>

      {/* Interactive Failure Toggles */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mr-1">
          Simulate:
        </span>
        {models.map((m) => {
          const mode = modes[m.id];
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleModelMode(m.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer',
                mode === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              )}
            >
              <BrandLogo name={m.name} size={13} className="text-[var(--text)]" />
              <span>{m.name}</span>
              <span className="font-mono text-[9.5px] opacity-85">
                {mode === 'ok' ? '200 OK' : ERROR_META[mode].code}
              </span>
            </button>
          );
        })}
      </div>

      {/* Cascade Flow Diagram */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {models.map((model, idx) => {
            const mode = modes[model.id];
            const hasReached = idx <= activeStep;
            const isEvaluating = idx === activeStep && !finished;
            const isFailed = hasReached && !isEvaluating && mode !== 'ok';
            const isSucceeded = hasReached && !isEvaluating && mode === 'ok' && idx === firstSuccessIdx;
            const isStandby = finished && firstSuccessIdx !== -1 && idx > firstSuccessIdx;

            return (
              <div key={model.id} className="relative flex flex-col">
                <button
                  type="button"
                  onClick={() => toggleModelMode(model.id)}
                  className={cn(
                    'w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer',
                    isFailed
                      ? 'border-rose-500/60 bg-rose-500/[0.06] animate-aui-shake'
                      : isSucceeded
                        ? 'border-emerald-500/60 bg-emerald-500/[0.06] ring-1 ring-emerald-500/20 shadow-[var(--shadow-card)]'
                        : isEvaluating
                          ? 'border-[#1d93d2] bg-[var(--card)] ring-1 ring-[#1d93d2]/25'
                          : isStandby
                            ? 'border-dashed border-[var(--border)] bg-[var(--card)]/50 opacity-45'
                            : 'border-[var(--border)] bg-[var(--card)] opacity-65'
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[9.5px] text-[var(--text-muted)]">
                      Tier {idx + 1}
                    </span>
                    {isFailed ? (
                      <XCircle className="h-3.5 w-3.5 text-rose-500" />
                    ) : isSucceeded ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : isEvaluating ? (
                      <Zap className="h-3.5 w-3.5 text-[#1d93d2] animate-pulse" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[var(--border)]" />
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center gap-2">
                    <div
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]',
                        isEvaluating && 'ring-1 ring-[#1d93d2]/40 animate-pulse'
                      )}
                    >
                      <BrandLogo name={model.name} size={18} className="text-[var(--text)]" />
                    </div>
                    <span className="text-[12px] font-semibold text-[var(--text)] truncate">
                      {model.name}
                    </span>
                  </div>

                  <div className="text-[10px] text-[var(--text-muted)]">{model.provider}</div>

                  {/* Status Pill */}
                  <div className="mt-2 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-1">
                    {isFailed ? (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-rose-600 dark:text-rose-400">
                        {ERROR_META[mode].code} {ERROR_META[mode].label}
                      </span>
                    ) : isSucceeded ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                        200 Served
                      </span>
                    ) : isEvaluating ? (
                      <span className="font-mono text-[9.5px] text-[#1d93d2]">Calling…</span>
                    ) : isStandby ? (
                      <span className="font-mono text-[9.5px] text-[var(--text-muted)]">
                        Standby
                      </span>
                    ) : (
                      <span className="font-mono text-[9.5px] text-[var(--text-subtle)]">
                        Queued
                      </span>
                    )}

                    <span className="font-mono text-[9.5px] text-[var(--text-muted)] tabular-nums">
                      {isFailed
                        ? mode === 'timeout'
                          ? '1.2s'
                          : '180ms'
                        : isSucceeded
                          ? formatDuration(model.latencyMs)
                          : '—'}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* SVG Branch Routing Lines from 4 Models into Final Response */}
        <svg viewBox="0 0 600 44" className="hidden lg:block w-full h-11 overflow-visible" aria-hidden="true">
          {models.map((m, idx) => {
            const xStart = 75 + idx * 150;
            const isFailed = idx < activeStep || (finished && modes[m.id] !== 'ok' && idx <= stopIdx);
            const isWin = winningModel?.id === m.id;

            return (
              <g key={m.id}>
                {/* Horizontal retry jump between failed tier and next tier */}
                {idx < models.length - 1 && isFailed && (
                  <path
                    d={`M ${xStart + 36} 6 Q ${xStart + 75} 18, ${xStart + 114} 6`}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="1.6"
                    strokeDasharray="3 3"
                  />
                )}
                {/* Winning branch flowing into Final Response */}
                <path
                  d={`M ${xStart} 0 C ${xStart} 24, 300 20, 300 44`}
                  fill="none"
                  stroke={isWin ? '#10b981' : isFailed ? '#f43f5e' : 'var(--border)'}
                  strokeOpacity={isWin ? 1 : isFailed ? 0.25 : 0.3}
                  strokeWidth={isWin ? 2.2 : 1.2}
                  strokeDasharray={isWin ? '5 3' : undefined}
                  className={isWin ? 'animate-aui-dash' : undefined}
                />
              </g>
            );
          })}
          <circle
            cx="300"
            cy="42"
            r="3.5"
            fill={winningModel ? '#10b981' : allFailed ? '#f43f5e' : '#1d93d2'}
          />
        </svg>

        {/* Final Response Node */}
        <div
          className={cn(
            'mt-2.5 lg:mt-0 rounded-xl border p-3 transition-all',
            winningModel
              ? 'border-emerald-500/45 bg-[var(--card)] shadow-[var(--shadow-card)]'
              : allFailed
                ? 'border-rose-500/50 bg-rose-500/[0.05]'
                : 'border-[var(--border)] bg-[var(--card)]'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11.5px] font-semibold">
              {winningModel ? (
                <>
                  <Shield className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-[var(--text)]">Final Response Delivered</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[#1d93d2]">
                    <ArrowRight className="h-2.5 w-2.5" />
                    <BrandLogo name={winningModel.name} size={12} className="text-[var(--text)]" />
                    {winningModel.name}
                  </span>
                </>
              ) : allFailed ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                  <span className="text-rose-600 dark:text-rose-400">
                    503 Circuit Open · All fallback providers exhausted
                  </span>
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5 text-[#1d93d2] animate-pulse" />
                  <span className="text-[var(--text-muted)]">
                    Routing across fallback tiers…
                  </span>
                </>
              )}
            </div>

            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              <Clock className="h-3 w-3" />
              Total {formatDuration(cumulativeMs)}
            </span>
          </div>

          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            {winningModel
              ? winningModel.responseSnippet
              : allFailed
                ? 'Toggle any provider chip above back to 200 OK to watch the chain recover.'
                : 'Awaiting healthy model response…'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function FallbackChainDemo() {
  return <FallbackChain />;
}
