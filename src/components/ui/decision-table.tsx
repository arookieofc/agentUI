import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface RequestValues {
  plan: 'Enterprise' | 'Growth' | 'Trial';
  amount: number;
  riskScore: number;
  tenureMonths: number;
}

export interface InputPreset {
  id: string;
  label: string;
  values: RequestValues;
}

export interface DecisionRule {
  id: string;
  code: string;
  label: string;
  conditions: {
    plan: { expr: string; test: (v: RequestValues) => boolean };
    amount: { expr: string; test: (v: RequestValues) => boolean };
    riskScore: { expr: string; test: (v: RequestValues) => boolean };
    tenureMonths: { expr: string; test: (v: RequestValues) => boolean };
  };
  output: {
    action: string;
    queue: string;
    tone: 'emerald' | 'amber' | 'rose' | 'blue';
  };
}

export interface DecisionTableProps {
  presets?: InputPreset[];
  rules?: DecisionRule[];
  className?: string;
}

const DEFAULT_PRESETS: InputPreset[] = [
  {
    id: 'enterprise-urgent',
    label: 'Enterprise $18k',
    values: { plan: 'Enterprise', amount: 18500, riskScore: 0.14, tenureMonths: 26 },
  },
  {
    id: 'fraud-flagged',
    label: 'High Risk Flag',
    values: { plan: 'Growth', amount: 4200, riskScore: 0.89, tenureMonths: 2 },
  },
  {
    id: 'trial-small',
    label: 'Trial Refund',
    values: { plan: 'Trial', amount: 120, riskScore: 0.18, tenureMonths: 1 },
  },
  {
    id: 'growth-standard',
    label: 'Growth Standard',
    values: { plan: 'Growth', amount: 1450, riskScore: 0.31, tenureMonths: 9 },
  },
];

const DEFAULT_RULES: DecisionRule[] = [
  {
    id: 'r1',
    code: 'R-01',
    label: 'Fraud Quarantine',
    conditions: {
      plan: { expr: 'Any', test: () => true },
      amount: { expr: '>= $500', test: (v) => v.amount >= 500 },
      riskScore: { expr: '>= 0.75', test: (v) => v.riskScore >= 0.75 },
      tenureMonths: { expr: '< 6 mo', test: (v) => v.tenureMonths < 6 },
    },
    output: { action: 'Hold & Escalate Fraud Ops', queue: 'trust-safety', tone: 'rose' },
  },
  {
    id: 'r2',
    code: 'R-02',
    label: 'Enterprise Fast-Track',
    conditions: {
      plan: { expr: 'Enterprise', test: (v) => v.plan === 'Enterprise' },
      amount: { expr: '<= $25,000', test: (v) => v.amount <= 25000 },
      riskScore: { expr: '< 0.30', test: (v) => v.riskScore < 0.3 },
      tenureMonths: { expr: '>= 12 mo', test: (v) => v.tenureMonths >= 12 },
    },
    output: { action: 'Auto-Approve + Notify CSM', queue: 'ent-priority', tone: 'emerald' },
  },
  {
    id: 'r3',
    code: 'R-03',
    label: 'Trial Courtesy Credit',
    conditions: {
      plan: { expr: 'Trial', test: (v) => v.plan === 'Trial' },
      amount: { expr: '<= $250', test: (v) => v.amount <= 250 },
      riskScore: { expr: '< 0.40', test: (v) => v.riskScore < 0.4 },
      tenureMonths: { expr: '<= 2 mo', test: (v) => v.tenureMonths <= 2 },
    },
    output: { action: 'Instant Self-Serve Credit', queue: 'billing-auto', tone: 'blue' },
  },
  {
    id: 'r4',
    code: 'R-04',
    label: 'Growth Review Queue',
    conditions: {
      plan: { expr: 'Growth', test: (v) => v.plan === 'Growth' },
      amount: { expr: '<= $5,000', test: (v) => v.amount <= 5000 },
      riskScore: { expr: '< 0.60', test: (v) => v.riskScore < 0.6 },
      tenureMonths: { expr: '>= 3 mo', test: (v) => v.tenureMonths >= 3 },
    },
    output: { action: 'Approve with Audit Log', queue: 'ops-standard', tone: 'amber' },
  },
  {
    id: 'r5',
    code: 'R-05',
    label: 'Default Fallback',
    conditions: {
      plan: { expr: 'Any', test: () => true },
      amount: { expr: 'Any', test: () => true },
      riskScore: { expr: 'Any', test: () => true },
      tenureMonths: { expr: 'Any', test: () => true },
    },
    output: { action: 'Manual Analyst Review', queue: 'triage-manual', tone: 'amber' },
  },
];

const OUTPUT_TONES: Record<DecisionRule['output']['tone'], string> = {
  emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
  rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
  blue: 'bg-[var(--accent-soft)] text-[#1d93d2] border-[#1d93d2]/30',
};

export function DecisionTable({
  presets = DEFAULT_PRESETS,
  rules = DEFAULT_RULES,
  className,
}: DecisionTableProps) {
  const [presetId, setPresetId] = useState(presets[0]?.id ?? '');
  const preset = presets.find((p) => p.id === presetId) ?? presets[0];

  const matchedIndex = rules.findIndex((rule) => {
    const c = rule.conditions;
    return (
      c.plan.test(preset.values) &&
      c.amount.test(preset.values) &&
      c.riskScore.test(preset.values) &&
      c.tenureMonths.test(preset.values)
    );
  });

  const [evalCursor, setEvalCursor] = useState<number>(0);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    setEvalCursor(0);
  }, [preset.id, nonce]);

  useEffect(() => {
    const stopIndex = matchedIndex === -1 ? rules.length : matchedIndex + 1;
    if (evalCursor >= stopIndex) return;
    const timer = window.setTimeout(() => {
      setEvalCursor((c) => c + 1);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [evalCursor, matchedIndex, rules.length]);

  const stopIndex = matchedIndex === -1 ? rules.length : matchedIndex + 1;
  const isFinished = evalCursor >= stopIndex;
  const matchedRule = matchedIndex >= 0 && isFinished ? rules[matchedIndex] : null;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header + Preset Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="grid" active={!isFinished} size={15} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Decision Table
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                DMN · First-Hit
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Evaluates rules top-down until first matching policy fires
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
        >
          {isFinished ? <RotateCcw className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          <span>Re-evaluate</span>
        </button>
      </div>

      {/* Preset Pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] mr-1">
          <Sliders className="h-3 w-3" />
          Incoming Request
        </span>
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPresetId(p.id)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
              p.id === preset.id
                ? 'border-[#1d93d2]/50 bg-[var(--accent-soft)] text-[#1d93d2]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Pinned Incoming Request Values */}
      <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2.5">
        <div className="rounded-lg bg-[var(--preview)] px-2.5 py-1.5 border border-[var(--border)]">
          <div className="text-[10px] text-[var(--text-muted)]">plan</div>
          <div className="font-mono text-[12px] font-semibold text-[var(--text)]">
            {preset.values.plan}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--preview)] px-2.5 py-1.5 border border-[var(--border)]">
          <div className="text-[10px] text-[var(--text-muted)]">amount</div>
          <div className="font-mono text-[12px] font-semibold text-[var(--text)] tabular-nums">
            ${preset.values.amount.toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--preview)] px-2.5 py-1.5 border border-[var(--border)]">
          <div className="text-[10px] text-[var(--text-muted)]">risk_score</div>
          <div className="font-mono text-[12px] font-semibold text-[var(--text)] tabular-nums">
            {preset.values.riskScore.toFixed(2)}
          </div>
        </div>
        <div className="rounded-lg bg-[var(--preview)] px-2.5 py-1.5 border border-[var(--border)]">
          <div className="text-[10px] text-[var(--text-muted)]">tenure</div>
          <div className="font-mono text-[12px] font-semibold text-[var(--text)] tabular-nums">
            {preset.values.tenureMonths} mo
          </div>
        </div>
      </div>

      {/* DMN Rule Table */}
      <div className="mt-3 overflow-x-auto aui-scroll rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)]">
        <table className="w-full min-w-[460px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--preview)] text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-2 pl-3 pr-2">Rule</th>
              <th className="py-2 px-2">Plan</th>
              <th className="py-2 px-2">Amount</th>
              <th className="py-2 px-2">Risk</th>
              <th className="py-2 px-2">Tenure</th>
              <th className="py-2 pl-2 pr-3 text-right">Output Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] text-[11px]">
            {rules.map((rule, idx) => {
              const isEvaluated = idx < evalCursor;
              const isScanning = idx === evalCursor && !isFinished;
              const isMatched = idx === matchedIndex && isEvaluated;
              const isSkippedAfterMatch = matchedIndex >= 0 && idx > matchedIndex && isFinished;

              const condList = [
                rule.conditions.plan,
                rule.conditions.amount,
                rule.conditions.riskScore,
                rule.conditions.tenureMonths,
              ];

              return (
                <tr
                  key={rule.id}
                  className={cn(
                    'transition-colors duration-200',
                    isMatched
                      ? 'bg-[var(--accent-soft)]'
                      : isScanning
                        ? 'bg-[var(--hover-bg)]'
                        : isSkippedAfterMatch
                          ? 'opacity-40'
                          : isEvaluated
                            ? 'opacity-65'
                            : 'opacity-80'
                  )}
                >
                  <td className="py-2.5 pl-3 pr-2 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-mono',
                          isMatched
                            ? 'bg-[#1d93d2] text-white'
                            : isEvaluated
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                        )}
                      >
                        {isMatched ? (
                          <Check className="h-2.5 w-2.5" />
                        ) : isEvaluated ? (
                          <X className="h-2.5 w-2.5" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[var(--text)]">
                        {rule.code}
                      </span>
                    </div>
                  </td>

                  {condList.map((cond, cIdx) => {
                    const passed = cond.test(preset.values);
                    return (
                      <td key={cIdx} className="py-2.5 px-2 whitespace-nowrap font-mono text-[11px]">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors',
                            isEvaluated
                              ? passed
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 line-through decoration-rose-500/50'
                              : 'text-[var(--text-muted)]'
                          )}
                        >
                          {isEvaluated &&
                            (passed ? (
                              <Check className="h-2.5 w-2.5 shrink-0" />
                            ) : (
                              <X className="h-2.5 w-2.5 shrink-0" />
                            ))}
                          <span>{cond.expr}</span>
                        </span>
                      </td>
                    );
                  })}

                  <td className="py-2.5 pl-2 pr-3 text-right whitespace-nowrap">
                    {isMatched ? (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                          OUTPUT_TONES[rule.output.tone]
                        )}
                      >
                        <ArrowRight className="h-2.5 w-2.5" />
                        {rule.output.action}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {rule.output.action}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Matched Output Banner */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3 py-2">
        <div className="flex items-center gap-2 text-[11px]">
          <Shield className="h-3.5 w-3.5 text-[#1d93d2] shrink-0" />
          {matchedRule ? (
            <span className="text-[var(--text)]">
              Matched <strong className="font-mono">{matchedRule.code}</strong> ({matchedRule.label})
              {' → '}
              <span className="font-semibold">{matchedRule.output.action}</span>
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">
              Scanning rule {Math.min(evalCursor + 1, rules.length)} of {rules.length}…
            </span>
          )}
        </div>
        {matchedRule && (
          <span className="rounded-md bg-[var(--card)] border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            queue: <span className="text-[var(--text)]">{matchedRule.output.queue}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default function DecisionTableDemo() {
  return <DecisionTable />;
}
