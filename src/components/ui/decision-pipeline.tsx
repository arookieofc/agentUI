import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  Cpu,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { cn, formatCost, formatDuration } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface PipelineStage {
  id: string;
  label: string;
  model: string;
  variant: AgentMarkVariant;
  latencyMs: number;
  costUsd: number;
  tokens: { input: number; output: number };
  outputChip: { key: string; value: string; type: 'string' | 'number' | 'boolean' | 'enum' };
  payload: Record<string, string | number | boolean>;
}

export interface PipelineSample {
  id: string;
  name: string;
  requestId: string;
  inputPreview: string;
  finalAction: string;
  stages: PipelineStage[];
}

export interface DecisionPipelineProps {
  samples?: PipelineSample[];
  initialSampleId?: string;
  autoPlay?: boolean;
  className?: string;
}

const DEFAULT_SAMPLES: PipelineSample[] = [
  {
    id: 'invoice',
    name: 'Invoice #4821',
    requestId: 'req_8f2a9c',
    inputPreview: 'PDF attachment: Acme Corp Q3 renewal — $42,800 net-30, PO missing',
    finalAction: 'Routed to Finance AP · Hold for PO Verification',
    stages: [
      {
        id: 'extract',
        label: 'Extract',
        model: 'gpt-4o-mini',
        variant: 'code',
        latencyMs: 148,
        costUsd: 0.0004,
        tokens: { input: 612, output: 84 },
        outputChip: { key: 'amount', value: '$42,800', type: 'number' },
        payload: { vendor: 'Acme Corp', amount: 42800, currency: 'USD', poPresent: false },
      },
      {
        id: 'check',
        label: 'Check',
        model: 'claude-3.5-haiku',
        variant: 'shield',
        latencyMs: 112,
        costUsd: 0.0003,
        tokens: { input: 340, output: 46 },
        outputChip: { key: 'policyOk', value: 'false', type: 'boolean' },
        payload: { thresholdExceeded: true, poRequired: true, policyOk: false },
      },
      {
        id: 'infer',
        label: 'Infer',
        model: 'gpt-4o-mini',
        variant: 'spark',
        latencyMs: 194,
        costUsd: 0.0006,
        tokens: { input: 428, output: 92 },
        outputChip: { key: 'risk', value: '0.78', type: 'number' },
        payload: { intent: 'renewal_invoice', risk: 0.78, missingField: 'po_number' },
      },
      {
        id: 'route',
        label: 'Route',
        model: 'router-v2-tiny',
        variant: 'orbit',
        latencyMs: 44,
        costUsd: 0.0001,
        tokens: { input: 185, output: 28 },
        outputChip: { key: 'queue', value: 'ap-hold', type: 'enum' },
        payload: { queue: 'ap-hold', notifyOwner: true, slaHours: 4 },
      },
    ],
  },
  {
    id: 'escalation',
    name: 'Support Escalation',
    requestId: 'req_3d91e4',
    inputPreview: 'Ticket #9914: Production webhook 502 spikes across EU-West since 14:02 UTC',
    finalAction: 'Paged On-Call SRE · Severity-1 Incident Bridge',
    stages: [
      {
        id: 'extract',
        label: 'Extract',
        model: 'gpt-4o-mini',
        variant: 'code',
        latencyMs: 126,
        costUsd: 0.0003,
        tokens: { input: 490, output: 72 },
        outputChip: { key: 'region', value: 'eu-west', type: 'string' },
        payload: { service: 'webhooks', status: 502, region: 'eu-west', tier: 'enterprise' },
      },
      {
        id: 'check',
        label: 'Check',
        model: 'claude-3.5-haiku',
        variant: 'shield',
        latencyMs: 96,
        costUsd: 0.0002,
        tokens: { input: 280, output: 39 },
        outputChip: { key: 'slaBreach', value: 'true', type: 'boolean' },
        payload: { activeOutageMatch: true, slaBreach: true, customerArr: 240000 },
      },
      {
        id: 'infer',
        label: 'Infer',
        model: 'gpt-4o-mini',
        variant: 'spark',
        latencyMs: 168,
        costUsd: 0.0005,
        tokens: { input: 390, output: 81 },
        outputChip: { key: 'sev', value: 'SEV-1', type: 'enum' },
        payload: { severity: 'SEV-1', blastRadius: 'regional', confidence: 0.96 },
      },
      {
        id: 'route',
        label: 'Route',
        model: 'router-v2-tiny',
        variant: 'orbit',
        latencyMs: 38,
        costUsd: 0.0001,
        tokens: { input: 160, output: 24 },
        outputChip: { key: 'target', value: 'sre-pager', type: 'enum' },
        payload: { target: 'sre-pager', createWarRoom: true, notifyCsm: true },
      },
    ],
  },
  {
    id: 'refund',
    name: 'Refund Dispute',
    requestId: 'req_7c10b2',
    inputPreview: 'Customer requests $189 refund for annual seat overage billed yesterday',
    finalAction: 'Auto-Approved Credit · Receipt Emailed Immediately',
    stages: [
      {
        id: 'extract',
        label: 'Extract',
        model: 'gpt-4o-mini',
        variant: 'code',
        latencyMs: 118,
        costUsd: 0.0003,
        tokens: { input: 410, output: 64 },
        outputChip: { key: 'refund', value: '$189', type: 'number' },
        payload: { reason: 'seat_overage', amount: 189, daysSinceCharge: 1 },
      },
      {
        id: 'check',
        label: 'Check',
        model: 'claude-3.5-haiku',
        variant: 'shield',
        latencyMs: 88,
        costUsd: 0.0002,
        tokens: { input: 245, output: 34 },
        outputChip: { key: 'eligible', value: 'true', type: 'boolean' },
        payload: { withinWindow: true, priorDisputes: 0, eligible: true },
      },
      {
        id: 'infer',
        label: 'Infer',
        model: 'gpt-4o-mini',
        variant: 'spark',
        latencyMs: 141,
        costUsd: 0.0004,
        tokens: { input: 312, output: 66 },
        outputChip: { key: 'churnRisk', value: '0.21', type: 'number' },
        payload: { sentiment: 'neutral', churnRisk: 0.21, autoApprove: true },
      },
      {
        id: 'route',
        label: 'Route',
        model: 'router-v2-tiny',
        variant: 'orbit',
        latencyMs: 36,
        costUsd: 0.0001,
        tokens: { input: 140, output: 22 },
        outputChip: { key: 'action', value: 'credit-now', type: 'enum' },
        payload: { action: 'credit-now', stripeRefund: true, sendReceipt: true },
      },
    ],
  },
];

const CHIP_TYPE_STYLES: Record<PipelineStage['outputChip']['type'], string> = {
  string: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/25',
  number: 'text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/25',
  boolean: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25',
  enum: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
};

export function DecisionPipeline({
  samples = DEFAULT_SAMPLES,
  initialSampleId,
  autoPlay = true,
  className,
}: DecisionPipelineProps) {
  const [sampleId, setSampleId] = useState(initialSampleId ?? samples[0]?.id ?? '');
  const sample = samples.find((s) => s.id === sampleId) ?? samples[0];

  // phase: 0..stages.length*2 (even = running stage i/2, odd = travelling chip on connector (i-1)/2, final = done)
  const totalPhases = sample.stages.length * 2;
  const [phase, setPhase] = useState<number>(autoPlay ? 0 : totalPhases);
  const [runNonce, setRunNonce] = useState(0);
  const [selectedStageId, setSelectedStageId] = useState<string>(sample.stages[0]?.id ?? '');

  useEffect(() => {
    setSelectedStageId(sample.stages[0]?.id ?? '');
    if (autoPlay) {
      setPhase(0);
    } else {
      setPhase(totalPhases);
    }
  }, [sample.id, autoPlay, totalPhases]);

  useEffect(() => {
    if (phase >= totalPhases) return;
    const isTravelPhase = phase % 2 === 1;
    const delay = isTravelPhase ? 680 : 620;
    const timer = window.setTimeout(() => {
      setPhase((prev) => {
        const next = Math.min(prev + 1, totalPhases);
        const stageIdx = Math.min(Math.floor(next / 2), sample.stages.length - 1);
        if (next < totalPhases) {
          setSelectedStageId(sample.stages[stageIdx].id);
        }
        return next;
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [phase, totalPhases, runNonce, sample.stages]);

  const completedStages = sample.stages.filter((_, idx) => phase > idx * 2);
  const totalLatency = completedStages.reduce((acc, s) => acc + s.latencyMs, 0);
  const totalCost = completedStages.reduce((acc, s) => acc + s.costUsd, 0);
  const isComplete = phase >= totalPhases;

  const selectedStage =
    sample.stages.find((s) => s.id === selectedStageId) ?? sample.stages[0];

  const handleReplay = () => {
    setSelectedStageId(sample.stages[0]?.id ?? '');
    setPhase(0);
    setRunNonce((n) => n + 1);
  };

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
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="orbit" active={!isComplete} size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Decision Pipeline
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--muted-bg)]">
                {sample.requestId}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {sample.inputPreview}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSampleId(s.id)}
                className={cn(
                  'px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer',
                  s.id === sample.id
                    ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleReplay}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
          >
            {isComplete ? <RotateCcw className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Stage Pipeline with Animated Typed Connector Chips */}
      <div className="mt-3.5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:items-stretch lg:gap-0">
          {sample.stages.map((stage, idx) => {
            const stagePhaseStart = idx * 2;
            const isRunning = phase === stagePhaseStart;
            const isDone = phase > stagePhaseStart;
            const isConnectorActive = phase === stagePhaseStart + 1;
            const isConnectorDone = phase > stagePhaseStart + 1;
            const isSelected = selectedStage.id === stage.id;

            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => setSelectedStageId(stage.id)}
                  className={cn(
                    'group relative flex-1 min-w-0 rounded-xl border p-2.5 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-[#1d93d2]/60 bg-[var(--card)] shadow-[var(--shadow-card)] ring-1 ring-[#1d93d2]/20'
                      : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--text-subtle)]',
                    !isDone && !isRunning && 'opacity-55'
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <AgentPixelMark
                        variant={stage.variant}
                        size={13}
                        color={isRunning ? '#1d93d2' : isDone ? '#10b981' : '#8f8f8f'}
                        active={isRunning}
                      />
                      <span className="text-[12px] font-semibold text-[var(--text)] truncate">
                        {stage.label}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px]',
                        isDone
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : isRunning
                            ? 'bg-[var(--accent-soft)] text-[#1d93d2]'
                            : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                      )}
                    >
                      {isDone ? (
                        <Check className="h-2.5 w-2.5" />
                      ) : isRunning ? (
                        <Zap className="h-2.5 w-2.5 animate-pulse" />
                      ) : (
                        <span className="font-mono text-[9px]">{idx + 1}</span>
                      )}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-1 text-[10px] font-mono text-[var(--text-muted)] truncate">
                    <Cpu className="h-2.5 w-2.5 shrink-0 opacity-70" />
                    <span className="truncate">{stage.model}</span>
                  </div>

                  {/* Output typed chip inside stage card on small screens / summary */}
                  <div className="mt-2 flex items-center justify-between gap-1 pt-2 border-t border-[var(--border)]">
                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)] tabular-nums">
                      <Clock className="h-2.5 w-2.5" />
                      {isDone ? formatDuration(stage.latencyMs) : isRunning ? '…' : '—'}
                    </span>
                    <span className="font-mono text-[10px] font-medium text-[var(--text)] tabular-nums">
                      {isDone ? formatCost(stage.costUsd) : '—'}
                    </span>
                  </div>

                  {/* Compact chip pill visible on smaller breakpoints */}
                  <div className="mt-1.5 flex lg:hidden items-center justify-between">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[9px] transition-opacity',
                        CHIP_TYPE_STYLES[stage.outputChip.type],
                        isDone ? 'opacity-100' : 'opacity-30'
                      )}
                    >
                      <span className="opacity-70">{stage.outputChip.key}:</span>
                      <span className="font-semibold">{stage.outputChip.value}</span>
                    </span>
                  </div>
                </button>

                {/* Connector with animated riding typed value chip (desktop lg+) */}
                {idx < sample.stages.length - 1 && (
                  <div className="hidden lg:flex relative w-20 shrink-0 flex-col items-center justify-center px-0.5">
                    <svg
                      viewBox="0 0 80 34"
                      className="w-full h-9 overflow-visible"
                      aria-hidden="true"
                    >
                      <line
                        x1="2"
                        y1="17"
                        x2="74"
                        y2="17"
                        stroke="var(--border)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                      {(isConnectorActive || isConnectorDone) && (
                        <line
                          x1="2"
                          y1="17"
                          x2="74"
                          y2="17"
                          stroke={isConnectorDone ? '#10b981' : '#1d93d2'}
                          strokeWidth="1.75"
                          strokeDasharray={isConnectorActive ? '4 4' : undefined}
                          className={isConnectorActive ? 'animate-aui-dash' : undefined}
                        />
                      )}
                      <path
                        d="M70 13.5 L75.5 17 L70 20.5"
                        fill="none"
                        stroke={
                          isConnectorDone
                            ? '#10b981'
                            : isConnectorActive
                              ? '#1d93d2'
                              : 'var(--text-subtle)'
                        }
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>

                    {/* Riding Typed Value Chip */}
                    <div
                      className={cn(
                        'pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-full border px-1.5 py-0.5 font-mono text-[9px] shadow-sm backdrop-blur-sm transition-all duration-500 whitespace-nowrap',
                        CHIP_TYPE_STYLES[stage.outputChip.type],
                        isConnectorActive
                          ? 'opacity-100 translate-x-1 scale-105'
                          : isConnectorDone
                            ? 'opacity-95 translate-x-0 scale-100'
                            : 'opacity-0 -translate-x-3 scale-95'
                      )}
                    >
                      <span className="opacity-70">{stage.outputChip.key}:</span>
                      <span className="ml-0.5 font-semibold">{stage.outputChip.value}</span>
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Connector Flow Summary Strip (always visible, shows typed handoffs compactly) */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-2.5">
          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] mr-1">
            Typed handoffs
          </span>
          {sample.stages.map((stage, idx) => {
            const done = phase > idx * 2;
            return (
              <React.Fragment key={stage.id}>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] transition-all',
                    done
                      ? CHIP_TYPE_STYLES[stage.outputChip.type]
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] opacity-50'
                  )}
                >
                  <span className="opacity-70">{stage.outputChip.key}</span>
                  <span className="font-semibold">{done ? stage.outputChip.value : '…'}</span>
                </span>
                {idx < sample.stages.length - 1 && (
                  <ChevronRight className="h-3 w-3 text-[var(--text-subtle)]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Inspector + Total Run Telemetry */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-12">
        <div className="md:col-span-7 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2.5">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border)]">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text)]">
              <Sparkles className="h-3 w-3 text-[#1d93d2]" />
              <span>{selectedStage.label} output</span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                ({selectedStage.model})
              </span>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {selectedStage.tokens.input} in / {selectedStage.tokens.output} out tok
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Object.entries(selectedStage.payload).map(([k, v]) => (
              <div
                key={k}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-1 font-mono text-[10px]"
              >
                <span className="text-[var(--text-muted)]">{k}:</span>
                <span className="font-medium text-[var(--text)]">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Total Run Telemetry
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                isComplete
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[var(--accent-soft)] text-[#1d93d2]'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isComplete ? 'bg-emerald-500' : 'bg-[#1d93d2] animate-pulse'
                )}
              />
              {isComplete ? 'Routed' : 'Executing'}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-[var(--preview)] px-2.5 py-1.5 border border-[var(--border)]">
              <div className="text-[10px] text-[var(--text-muted)]">Total Latency</div>
              <div className="font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
                {formatDuration(totalLatency)}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--preview)] px-2.5 py-1.5 border border-[var(--border)]">
              <div className="text-[10px] text-[var(--text-muted)]">Exact Cost</div>
              <div className="font-mono text-[14px] font-semibold text-[var(--text)] tabular-nums">
                {formatCost(totalCost)}
              </div>
            </div>
          </div>

          <div className="mt-2 truncate text-[11px] font-medium text-[var(--text)]">
            {isComplete ? sample.finalAction : 'Evaluating typed pipeline stages…'}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DecisionPipelineDemo() {
  return <DecisionPipeline />;
}
