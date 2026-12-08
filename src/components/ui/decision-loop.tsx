import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  X,
  Play,
  RotateCcw,
  Shield,
  Zap,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface GuardrailRule {
  id: string;
  expr: string;
  passed: boolean;
  note: string;
}

export interface DecisionScenario {
  id: string;
  label: string;
  eventTitle: string;
  eventMeta: string;
  modelJson: {
    action: string;
    target: string;
    reason: string;
  };
  confidence: number;
  rules: GuardrailRule[];
  outcome: 'executed' | 'human_review';
  outcomeTitle: string;
  outcomeDetail: string;
  learnNote: string;
}

export interface DecisionLoopProps {
  scenarios?: DecisionScenario[];
  className?: string;
}

const DEFAULT_SCENARIOS: DecisionScenario[] = [
  {
    id: 'refund-pass',
    label: 'Auto-Refund (Pass)',
    eventTitle: 'stripe.charge.dispute.created',
    eventMeta: 'ord_9182 · $48.00 · duplicate charge',
    modelJson: {
      action: 'issue_full_refund',
      target: 'ch_3Qx81a92',
      reason: 'Duplicate capture within 4s window',
    },
    confidence: 0.94,
    rules: [
      { id: 'r1', expr: 'amount_usd <= 250', passed: true, note: '$48.00 <= $250' },
      { id: 'r2', expr: 'confidence >= 0.85', passed: true, note: '0.94 >= 0.85' },
      { id: 'r3', expr: '!account.is_vip_hold', passed: true, note: 'standard tier' },
    ],
    outcome: 'executed',
    outcomeTitle: 'Refund executed automatically',
    outcomeDetail: 'POST /v1/refunds · 200 OK · customer notified',
    learnNote: 'Logged verified refund pattern (+1 reward signal)',
  },
  {
    id: 'refund-escalate',
    label: 'High-Value (Blocked)',
    eventTitle: 'stripe.charge.dispute.created',
    eventMeta: 'ord_7741 · $1,420.00 · Enterprise tier',
    modelJson: {
      action: 'issue_full_refund',
      target: 'ch_9Lm40c11',
      reason: 'Customer cited invoice mismatch',
    },
    confidence: 0.72,
    rules: [
      { id: 'r1', expr: 'amount_usd <= 250', passed: false, note: '$1,420 exceeds cap' },
      { id: 'r2', expr: 'confidence >= 0.85', passed: false, note: '0.72 below threshold' },
      { id: 'r3', expr: '!account.is_vip_hold', passed: false, note: 'Enterprise VIP' },
    ],
    outcome: 'human_review',
    outcomeTitle: 'Routed to Human Review',
    outcomeDetail: 'Queued in #billing-approvals with drafted memo',
    learnNote: 'Human disposition feeds back into policy eval set',
  },
  {
    id: 'canary-rollback',
    label: 'Canary Rollback (Pass)',
    eventTitle: 'alert.p99_latency_spike',
    eventMeta: 'auth-api v2.15 · p99 840ms (+410%)',
    modelJson: {
      action: 'rollback_canary',
      target: 'deploy/auth-api@v2.14',
      reason: 'DB pool exhaustion after pool_size edit',
    },
    confidence: 0.97,
    rules: [
      { id: 'r1', expr: 'traffic_pct <= 15', passed: true, note: '10% canary slice' },
      { id: 'r2', expr: 'confidence >= 0.90', passed: true, note: '0.97 >= 0.90' },
      { id: 'r3', expr: 'rollback_image_verified', passed: true, note: 'sha256 healthy' },
    ],
    outcome: 'executed',
    outcomeTitle: 'Canary rolled back in 3.2s',
    outcomeDetail: 'Traffic shifted to v2.14 · p99 recovered to 42ms',
    learnNote: 'Captured incident trace for deploy pre-flight check',
  },
];

// Stage index: 0 = Event, 1 = Model Choice, 2 = Guardrails, 3 = Outcome, 4 = Feedback Loop
export const DecisionLoop: React.FC<DecisionLoopProps> = ({
  scenarios = DEFAULT_SCENARIOS,
  className,
}) => {
  const [scenarioId, setScenarioId] = useState<string>(scenarios[0].id);
  const [step, setStep] = useState<number>(4);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return clearTimer;
  }, []);

  const replay = (targetScenarioId?: string) => {
    clearTimer();
    if (targetScenarioId) setScenarioId(targetScenarioId);
    setStep(0);
    setIsPlaying(true);

    let current = 0;
    timerRef.current = window.setInterval(() => {
      current += 1;
      setStep(current);
      if (current >= 4) {
        clearTimer();
        setIsPlaying(false);
      }
    }, 680);
  };

  const isExecuted = scenario.outcome === 'executed';
  const outcomeColor = isExecuted ? '#059669' : '#d97706';

  const nodeActive = (idx: number) => step >= idx;
  const nodeCurrent = (idx: number) => step === idx;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header + Scenario Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={15} active={isPlaying} />
          </div>
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
              Decision Loop
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Event → Typed JSON → Deterministic guardrails → Action → Learn
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => replay()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
        >
          {isPlaying ? <RotateCcw className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
          {isPlaying ? 'Running…' : 'Replay loop'}
        </button>
      </div>

      {/* Scenario tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] bg-[var(--preview)] px-4 py-2">
        {scenarios.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => replay(sc.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer',
                active
                  ? 'border-[var(--accent)]/40 bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  sc.outcome === 'executed' ? 'bg-emerald-500' : 'bg-amber-500'
                )}
              />
              {sc.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 space-y-3">
        {/* Animated Flow Diagram SVG */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-3 py-3">
          <svg
            viewBox="0 0 680 126"
            className="w-full h-auto block"
            role="img"
            aria-label="AI decision loop flow diagram"
          >
            <defs>
              <marker
                id="dl-arrow-blue"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1d93d2" />
              </marker>
              <marker
                id="dl-arrow-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--text-subtle)" />
              </marker>
            </defs>

            {/* Forward connectors between 4 nodes */}
            {[
              { x1: 138, x2: 174, active: step >= 1 },
              { x1: 312, x2: 348, active: step >= 2 },
              { x1: 486, x2: 522, active: step >= 3 },
            ].map((edge, idx) => (
              <line
                key={idx}
                x1={edge.x1}
                y1={40}
                x2={edge.x2}
                y2={40}
                stroke={edge.active ? '#1d93d2' : 'var(--border)'}
                strokeWidth={edge.active ? 2 : 1.5}
                strokeDasharray={edge.active ? '5 4' : undefined}
                className={edge.active ? 'animate-aui-dash' : undefined}
                markerEnd={edge.active ? 'url(#dl-arrow-blue)' : 'url(#dl-arrow-muted)'}
              />
            ))}

            {/* Feedback loop curving back from Outcome -> Model/Learn */}
            <path
              d="M 596 66 L 596 98 C 596 108, 588 112, 578 112 L 260 112 C 250 112, 244 108, 244 98 L 244 70"
              fill="none"
              stroke={step >= 4 ? '#1d93d2' : 'var(--border)'}
              strokeWidth={step >= 4 ? 1.8 : 1.3}
              strokeDasharray="5 4"
              className={step >= 4 ? 'animate-aui-dash' : undefined}
              markerEnd={step >= 4 ? 'url(#dl-arrow-blue)' : 'url(#dl-arrow-muted)'}
            />

            {/* Learn pill sitting on feedback arc */}
            <g transform="translate(362, 100)">
              <rect
                x="0"
                y="0"
                width="116"
                height="22"
                rx="11"
                fill="var(--panel)"
                stroke={step >= 4 ? '#1d93d2' : 'var(--border)'}
                strokeWidth="1.2"
              />
              <text
                x="58"
                y="14.5"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill={step >= 4 ? '#1d93d2' : 'var(--text-muted)'}
              >
                Feedback → Learn
              </text>
            </g>

            {/* 4 Primary Pipeline Nodes */}
            {[
              { x: 10, title: '1. Event', sub: 'Trigger signal', idx: 0, accent: '#64748b' },
              {
                x: 180,
                title: '2. Model JSON',
                sub: `${Math.round(scenario.confidence * 100)}% conf.`,
                idx: 1,
                accent: '#1d93d2',
              },
              {
                x: 354,
                title: '3. Guardrails',
                sub: `${scenario.rules.filter((r) => r.passed).length}/${scenario.rules.length} passed`,
                idx: 2,
                accent: isExecuted ? '#059669' : '#e11d48',
              },
              {
                x: 528,
                title: isExecuted ? '4. Executed' : '4. Human Review',
                sub: isExecuted ? 'Auto action' : 'Escalated',
                idx: 3,
                accent: outcomeColor,
              },
            ].map((node) => {
              const active = nodeActive(node.idx);
              const current = nodeCurrent(node.idx);
              return (
                <g
                  key={node.idx}
                  onClick={() => setStep(node.idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x}
                    y={14}
                    width={126}
                    height={52}
                    rx={10}
                    fill={active ? 'var(--panel)' : 'var(--preview)'}
                    stroke={active ? node.accent : 'var(--border)'}
                    strokeWidth={current ? 2 : 1.3}
                  />
                  <circle
                    cx={node.x + 14}
                    cy={31}
                    r={3.5}
                    fill={active ? node.accent : 'var(--border)'}
                  />
                  <text
                    x={node.x + 24}
                    y={34.5}
                    fontSize="11.5"
                    fontWeight="600"
                    fill="var(--text)"
                  >
                    {node.title}
                  </text>
                  <text
                    x={node.x + 14}
                    y={52}
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    fill="var(--text-muted)"
                  >
                    {node.sub}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Synchronized Detail Cards: Typed JSON + Guardrail Rules + Outcome */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Model's Typed JSON Choice + Confidence */}
          <div
            className={cn(
              'rounded-[var(--radius-card)] border bg-[var(--card)] p-3 transition-opacity duration-300',
              step >= 1 ? 'border-[var(--border)] opacity-100' : 'border-[var(--border)] opacity-45'
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text)]">
                <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
                Typed JSON Decision
              </span>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--accent)]">
                conf {scenario.confidence.toFixed(2)}
              </span>
            </div>

            {/* Confidence bar */}
            <div className="mb-2.5 h-1.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden">
              <div
                style={{ width: `${scenario.confidence * 100}%` }}
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  scenario.confidence >= 0.85 ? 'bg-[var(--accent)]' : 'bg-amber-500'
                )}
              />
            </div>

            <pre className="rounded-lg border border-[var(--border)] bg-[var(--preview)] p-2.5 font-mono text-[11px] leading-relaxed text-[var(--text-muted)] overflow-x-auto">
{`{
  "event": "${scenario.eventTitle}",
  "action": "${scenario.modelJson.action}",
  "target": "${scenario.modelJson.target}",
  "reason": "${scenario.modelJson.reason}"
}`}
            </pre>
          </div>

          {/* Plain-code Guardrail Rules + Outcome */}
          <div className="flex flex-col justify-between gap-2.5">
            <div
              className={cn(
                'rounded-[var(--radius-card)] border bg-[var(--card)] p-3 transition-opacity duration-300',
                step >= 2 ? 'border-[var(--border)] opacity-100' : 'border-[var(--border)] opacity-45'
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text)]">
                  <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Plain-Code Guardrails
                </span>
                <span className="font-mono text-[10px] text-[var(--text-subtle)]">deterministic</span>
              </div>

              <div className="space-y-1.5">
                {scenario.rules.map((rule) => (
                  <div
                    key={rule.id}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px]',
                      step >= 2
                        ? rule.passed
                          ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
                          : 'border-rose-500/30 bg-rose-500/[0.07]'
                        : 'border-[var(--border)] bg-[var(--preview)]'
                    )}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full',
                          rule.passed
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {rule.passed ? <Check className="h-2.5 w-2.5" /> : <X className="h-2.5 w-2.5" />}
                      </span>
                      <code className="truncate font-mono font-medium text-[var(--text)]">
                        {rule.expr}
                      </code>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {rule.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Outcome + Learn footer */}
            <div
              className={cn(
                'rounded-[var(--radius-preview)] border px-3 py-2 text-[11.5px] transition-all duration-300',
                step >= 3
                  ? isExecuted
                    ? 'border-emerald-500/30 bg-emerald-500/[0.07]'
                    : 'border-amber-500/35 bg-amber-500/[0.08]'
                  : 'border-[var(--border)] bg-[var(--preview)] opacity-45'
              )}
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text)]">
                <span className="inline-flex items-center gap-1.5">
                  {isExecuted ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  )}
                  {scenario.outcomeTitle}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {scenario.outcomeDetail}
              </div>
              {step >= 4 && (
                <div className="mt-1.5 flex items-center gap-1.5 border-t border-[var(--border)]/70 pt-1.5 text-[10.5px] text-[var(--accent)]">
                  <RefreshCw className="h-3 w-3 shrink-0" />
                  <span>{scenario.learnNote}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function DecisionLoopDemo() {
  return (
    <div className="w-full max-w-[740px] mx-auto">
      <DecisionLoop />
    </div>
  );
}
