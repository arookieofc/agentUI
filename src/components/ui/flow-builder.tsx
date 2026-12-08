import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Play,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export interface FlowStep {
  id: string;
  label: string;
  detail: string;
  tag: string;
  variant: AgentMarkVariant;
  brand?: string;
}

export type FlowSlotTarget =
  | { zone: 'trunk'; index: number }
  | { zone: 'ifBranch'; index: number }
  | { zone: 'elseBranch'; index: number };

export interface FlowBuilderProps {
  className?: string;
}

const STEP_TEMPLATES: Omit<FlowStep, 'id'>[] = [
  { label: 'Query Postgres Account', detail: 'Lookup ARR, plan & owner', tag: 'Postgres', variant: 'orbit', brand: 'postgres' },
  { label: 'Summarize with Claude', detail: 'Compress last 10 messages', tag: 'Claude', variant: 'spark', brand: 'claude' },
  { label: 'Create Linear Issue', detail: 'Assign sprint & severity tag', tag: 'Linear', variant: 'shield', brand: 'linear' },
  { label: 'Open GitHub Issue', detail: 'Attach stack trace to repo', tag: 'GitHub', variant: 'code', brand: 'github' },
  { label: 'Notify Slack Ops', detail: 'Post summary to #triage', tag: 'Slack', variant: 'bot', brand: 'slack' },
  { label: 'Send Gmail Follow-up', detail: 'Email customer ETA update', tag: 'Gmail', variant: 'spark', brand: 'gmail' },
];

export function FlowBuilder({ className }: FlowBuilderProps) {
  const [trunkSteps, setTrunkSteps] = useState<FlowStep[]>([
    {
      id: 's-classify',
      label: 'Classify Ticket Intent',
      detail: 'Extract urgency, product area & sentiment',
      tag: 'Claude',
      variant: 'spark',
      brand: 'claude',
    },
  ]);

  const [ifSteps, setIfSteps] = useState<FlowStep[]>([
    {
      id: 's-page',
      label: 'Escalate to Slack Ops',
      detail: 'Alert #on-call & create Linear P0 issue',
      tag: 'Slack',
      variant: 'shield',
      brand: 'slack',
    },
  ]);

  const [elseSteps, setElseSteps] = useState<FlowStep[]>([
    {
      id: 's-draft',
      label: 'Draft Gmail Auto-Reply',
      detail: 'Cite KB docs & queue for review',
      tag: 'Gmail',
      variant: 'code',
      brand: 'gmail',
    },
  ]);

  const [conditionMatches, setConditionMatches] = useState<boolean>(true);
  const [openPickerKey, setOpenPickerKey] = useState<string | null>(null);
  const [pulseStepIndex, setPulseStepIndex] = useState<number>(-1);
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [lastRunDone, setLastRunDone] = useState<boolean>(false);

  // Ordered sequence of active execution node IDs for Test Run
  const activeBranchSteps = conditionMatches ? ifSteps : elseSteps;
  const activePathIds = [
    'trigger',
    ...trunkSteps.map((s) => s.id),
    'if-else',
    ...activeBranchSteps.map((s) => s.id),
  ];

  useEffect(() => {
    if (!isTesting) return;
    if (pulseStepIndex >= activePathIds.length) {
      setIsTesting(false);
      setLastRunDone(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setPulseStepIndex((i) => i + 1);
    }, 440);
    return () => window.clearTimeout(timer);
  }, [isTesting, pulseStepIndex, activePathIds.length]);

  const handleTestRun = () => {
    setOpenPickerKey(null);
    setLastRunDone(false);
    setPulseStepIndex(0);
    setIsTesting(true);
  };

  const insertStep = (target: FlowSlotTarget, template: Omit<FlowStep, 'id'>) => {
    const newStep: FlowStep = {
      ...template,
      id: `step-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    if (target.zone === 'trunk') {
      setTrunkSteps((prev) => [
        ...prev.slice(0, target.index),
        newStep,
        ...prev.slice(target.index),
      ]);
    } else if (target.zone === 'ifBranch') {
      setIfSteps((prev) => [
        ...prev.slice(0, target.index),
        newStep,
        ...prev.slice(target.index),
      ]);
    } else {
      setElseSteps((prev) => [
        ...prev.slice(0, target.index),
        newStep,
        ...prev.slice(target.index),
      ]);
    }
    setOpenPickerKey(null);
    setLastRunDone(false);
  };

  const removeStep = (zone: 'trunk' | 'ifBranch' | 'elseBranch', id: string) => {
    if (zone === 'trunk') setTrunkSteps((p) => p.filter((s) => s.id !== id));
    if (zone === 'ifBranch') setIfSteps((p) => p.filter((s) => s.id !== id));
    if (zone === 'elseBranch') setElseSteps((p) => p.filter((s) => s.id !== id));
  };

  const getNodePulseState = (nodeId: string) => {
    const idx = activePathIds.indexOf(nodeId);
    if (idx === -1) return 'inactive' as const;
    if (isTesting) {
      if (pulseStepIndex === idx) return 'active' as const;
      if (pulseStepIndex > idx) return 'passed' as const;
      return 'idle' as const;
    }
    if (lastRunDone) return 'passed' as const;
    return 'idle' as const;
  };

  const renderConnector = (
    keyId: string,
    target: FlowSlotTarget,
    isPulsing: boolean,
    isPassed: boolean
  ) => {
    const isOpen = openPickerKey === keyId;
    return (
      <div className="relative flex flex-col items-center py-0.5">
        <div
          className={cn(
            'relative h-7 w-[2px] transition-colors',
            isPulsing
              ? 'bg-[#1d93d2]'
              : isPassed
                ? 'bg-emerald-500/70'
                : 'bg-[var(--border)]'
          )}
        >
          {isPulsing && (
            <span className="absolute -left-[3px] top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-[#1d93d2] shadow-[0_0_10px_#1d93d2] animate-ping" />
          )}
        </div>

        {/* Crisp + Insert Button on every connector */}
        <button
          type="button"
          title="Insert step here"
          onClick={() => setOpenPickerKey(isOpen ? null : keyId)}
          className={cn(
            'absolute top-1/2 -translate-y-1/2 z-10 flex h-5 w-5 items-center justify-center rounded-full border text-[var(--text-muted)] transition-all cursor-pointer',
            isOpen
              ? 'border-[#1d93d2] bg-[#1d93d2] text-white scale-110'
              : 'border-[var(--border)] bg-[var(--card)] hover:border-[#1d93d2] hover:text-[#1d93d2] hover:scale-110'
          )}
        >
          <Plus className="h-3 w-3" />
        </button>

        {/* Inline Insert Picker Popover */}
        {isOpen && (
          <div className="mt-1.5 z-20 w-56 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1.5 shadow-[var(--shadow-pop)] animate-aui-fade-up">
            <div className="px-2 py-1 text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Insert step in place
            </div>
            <div className="space-y-0.5">
              {STEP_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => insertStep(target, tpl)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-[var(--hover-bg)] cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <BrandLogo name={tpl.brand ?? tpl.label} size={14} />
                    <span className="font-medium text-[var(--text)] truncate">
                      {tpl.label}
                    </span>
                  </div>
                  <span className="rounded bg-[var(--muted-bg)] px-1 py-0.5 font-mono text-[9px] text-[var(--text-muted)] shrink-0">
                    {tpl.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderStepCard = (
    step: FlowStep,
    zone: 'trunk' | 'ifBranch' | 'elseBranch',
    canDelete: boolean
  ) => {
    const state = getNodePulseState(step.id);
    return (
      <div
        className={cn(
          'group relative w-full max-w-[270px] rounded-xl border px-3 py-2 transition-all',
          state === 'active'
            ? 'border-[#1d93d2] bg-[var(--card)] ring-2 ring-[#1d93d2]/30 shadow-[0_0_20px_rgba(29,147,210,0.18)]'
            : state === 'passed'
              ? 'border-emerald-500/50 bg-[var(--card)]'
              : state === 'inactive' && (isTesting || lastRunDone)
                ? 'border-[var(--border)] bg-[var(--card)] opacity-45'
                : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
              <BrandLogo name={step.brand ?? `${step.tag} ${step.label}`} size={16} />
            </span>
            <span className="text-[11.5px] font-semibold text-[var(--text)] truncate">
              {step.label}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--text-muted)]">
              {step.tag}
            </span>
            {canDelete && (
              <button
                type="button"
                title="Remove step"
                onClick={() => removeStep(zone, step.id)}
                className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-[var(--text-muted)] hover:text-rose-500 transition-opacity cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)] truncate">{step.detail}</p>
      </div>
    );
  };

  const triggerState = getNodePulseState('trigger');
  const ifNodeState = getNodePulseState('if-else');
  const ifIdx = activePathIds.indexOf('if-else');

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <AgentPixelMark variant="orbit" active={isTesting} size={15} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Flow Builder
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {1 + trunkSteps.length + 1 + ifSteps.length + elseSteps.length} nodes
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Click any <span className="font-mono">+</span> on a connector to insert a step in place
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setConditionMatches((v) => !v);
              setLastRunDone(false);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <GitBranch className="h-3 w-3 text-[#1d93d2]" />
            <span>urgent={String(conditionMatches)}</span>
          </button>

          <button
            type="button"
            onClick={handleTestRun}
            disabled={isTesting}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer disabled:opacity-60"
          >
            {isTesting ? (
              <Zap className="h-3 w-3 animate-pulse" />
            ) : (
              <Play className="h-3 w-3" />
            )}
            <span>{isTesting ? 'Running…' : 'Test run'}</span>
          </button>
        </div>
      </div>

      {/* Top-Down Interactive Canvas */}
      <div className="mt-3 flex flex-col items-center rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] px-3 py-4">
        {/* Trigger Node */}
        <div
          className={cn(
            'w-full max-w-[270px] rounded-xl border px-3 py-2 transition-all',
            triggerState === 'active'
              ? 'border-[#1d93d2] bg-[var(--card)] ring-2 ring-[#1d93d2]/30'
              : triggerState === 'passed'
                ? 'border-emerald-500/50 bg-[var(--card)]'
                : 'border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-[var(--text)]">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--preview)]">
                <BrandLogo name="webhook" size={16} />
              </span>
              <span>Webhook · Ticket Created</span>
            </span>
            <span className="rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[9px] text-[#1d93d2]">
              Trigger
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            POST /hooks/zendesk · payload.json
          </p>
        </div>

        {/* Connector before trunk[0] */}
        {renderConnector(
          'trunk-0',
          { zone: 'trunk', index: 0 },
          isTesting && pulseStepIndex === 0,
          (isTesting && pulseStepIndex > 0) || lastRunDone
        )}

        {/* Trunk Steps */}
        {trunkSteps.map((step, idx) => (
          <React.Fragment key={step.id}>
            {renderStepCard(step, 'trunk', trunkSteps.length > 1)}
            {renderConnector(
              `trunk-${idx + 1}`,
              { zone: 'trunk', index: idx + 1 },
              isTesting && pulseStepIndex === idx + 1,
              (isTesting && pulseStepIndex > idx + 1) || lastRunDone
            )}
          </React.Fragment>
        ))}

        {/* If / Else Branching Node */}
        <div
          className={cn(
            'w-full max-w-[290px] rounded-xl border px-3 py-2 text-center transition-all',
            ifNodeState === 'active'
              ? 'border-[#1d93d2] bg-[var(--accent-soft)] ring-2 ring-[#1d93d2]/30'
              : ifNodeState === 'passed'
                ? 'border-emerald-500/55 bg-[var(--card)]'
                : 'border-amber-500/40 bg-[var(--card)] shadow-[var(--shadow-card)]'
          )}
        >
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text)]">
            <GitBranch className="h-3.5 w-3.5 text-amber-500" />
            <span>If / Else Condition</span>
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            intent.urgent === true || account.arr &gt;= 50k
          </div>
        </div>

        {/* Crisp SVG Fork Lines */}
        <svg viewBox="0 0 420 34" className="w-full max-w-[440px] h-8 overflow-visible" aria-hidden="true">
          {/* Left fork (If) */}
          <path
            d="M 210 0 C 210 18, 105 14, 105 34"
            fill="none"
            stroke={
              conditionMatches && (isTesting || lastRunDone)
                ? isTesting && pulseStepIndex === ifIdx
                  ? '#1d93d2'
                  : '#10b981'
                : 'var(--border)'
            }
            strokeWidth={conditionMatches ? 2 : 1.3}
            strokeDasharray={
              conditionMatches && isTesting && pulseStepIndex >= ifIdx ? '4 3' : undefined
            }
            className={
              conditionMatches && isTesting && pulseStepIndex >= ifIdx
                ? 'animate-aui-dash'
                : undefined
            }
          />
          {/* Right fork (Else) */}
          <path
            d="M 210 0 C 210 18, 315 14, 315 34"
            fill="none"
            stroke={
              !conditionMatches && (isTesting || lastRunDone)
                ? isTesting && pulseStepIndex === ifIdx
                  ? '#1d93d2'
                  : '#10b981'
                : 'var(--border)'
            }
            strokeWidth={!conditionMatches ? 2 : 1.3}
            strokeDasharray={
              !conditionMatches && isTesting && pulseStepIndex >= ifIdx ? '4 3' : undefined
            }
            className={
              !conditionMatches && isTesting && pulseStepIndex >= ifIdx
                ? 'animate-aui-dash'
                : undefined
            }
          />
        </svg>

        {/* Named Fork Columns */}
        <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-3">
          {/* IF Branch */}
          <div className="flex flex-col items-center">
            <span
              className={cn(
                'mb-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium',
                conditionMatches
                  ? 'border-[#1d93d2]/40 bg-[var(--accent-soft)] text-[#1d93d2]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)]'
              )}
            >
              If · High Priority
            </span>
            {renderConnector(
              'if-0',
              { zone: 'ifBranch', index: 0 },
              conditionMatches && isTesting && pulseStepIndex === ifIdx,
              conditionMatches && ((isTesting && pulseStepIndex > ifIdx) || lastRunDone)
            )}
            {ifSteps.map((step, idx) => (
              <React.Fragment key={step.id}>
                {renderStepCard(step, 'ifBranch', ifSteps.length > 1)}
                {renderConnector(
                  `if-${idx + 1}`,
                  { zone: 'ifBranch', index: idx + 1 },
                  conditionMatches && isTesting && pulseStepIndex === ifIdx + idx + 1,
                  conditionMatches &&
                    ((isTesting && pulseStepIndex > ifIdx + idx + 1) || lastRunDone)
                )}
              </React.Fragment>
            ))}
          </div>

          {/* ELSE Branch */}
          <div className="flex flex-col items-center">
            <span
              className={cn(
                'mb-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium',
                !conditionMatches
                  ? 'border-[#1d93d2]/40 bg-[var(--accent-soft)] text-[#1d93d2]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)]'
              )}
            >
              Else · Standard Queue
            </span>
            {renderConnector(
              'else-0',
              { zone: 'elseBranch', index: 0 },
              !conditionMatches && isTesting && pulseStepIndex === ifIdx,
              !conditionMatches && ((isTesting && pulseStepIndex > ifIdx) || lastRunDone)
            )}
            {elseSteps.map((step, idx) => (
              <React.Fragment key={step.id}>
                {renderStepCard(step, 'elseBranch', elseSteps.length > 1)}
                {renderConnector(
                  `else-${idx + 1}`,
                  { zone: 'elseBranch', index: idx + 1 },
                  !conditionMatches && isTesting && pulseStepIndex === ifIdx + idx + 1,
                  !conditionMatches &&
                    ((isTesting && pulseStepIndex > ifIdx + idx + 1) || lastRunDone)
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Test Run Status Footer */}
      {lastRunDone && (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-[11px] animate-aui-fade-up">
          <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            Test pulse completed via{' '}
            <strong>{conditionMatches ? 'If · High Priority' : 'Else · Standard Queue'}</strong>{' '}
            ({activePathIds.length} nodes)
          </span>
          <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 tabular-nums">
            {activePathIds.length * 142}ms
          </span>
        </div>
      )}
    </div>
  );
}

export default function FlowBuilderDemo() {
  return <FlowBuilder />;
}
