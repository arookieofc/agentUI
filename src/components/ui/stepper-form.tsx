import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface StepDefinition {
  id: string;
  title: string;
  subtitle: string;
}

export interface StepperFormProps {
  steps: StepDefinition[];
  activeStep: number;
  completedSteps: number[];
  onStepClick?: (index: number) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const StepperForm: React.FC<StepperFormProps> = ({
  steps,
  activeStep,
  completedSteps,
  onStepClick,
  children,
  footer,
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Top Step Indicator Pills */}
      <nav aria-label="Progress" className="mb-5">
        <ol className="flex items-center gap-2">
          {steps.map((step, idx) => {
            const isCompleted = completedSteps.includes(idx);
            const isCurrent = idx === activeStep;
            const canClick = isCompleted || idx < activeStep;
            return (
              <li key={step.id} className="flex flex-1 items-center gap-2 min-w-0">
                <button
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && onStepClick?.(idx)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-full border px-2.5 py-1.5 text-left transition-all duration-200 min-w-0',
                    isCurrent
                      ? 'border-[var(--accent)]/40 bg-[var(--card)] shadow-[var(--shadow-card)]'
                      : isCompleted
                        ? 'border-emerald-500/30 bg-emerald-500/[0.06] cursor-pointer hover:bg-emerald-500/10'
                        : 'border-[var(--border)] bg-[var(--muted-bg)] opacity-70 cursor-default'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-all duration-200',
                      isCompleted
                        ? 'bg-emerald-500 text-white'
                        : isCurrent
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--card)] text-[var(--text-muted)] border border-[var(--border)]'
                    )}
                  >
                    {isCompleted ? <Check className="h-3 w-3 stroke-[2.75]" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      'truncate text-xs font-medium',
                      isCurrent
                        ? 'text-[var(--text)]'
                        : isCompleted
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[var(--text-muted)]'
                    )}
                  >
                    {step.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Subtle progress rail */}
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[var(--muted-bg)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300 ease-out"
            style={{
              width: `${Math.min(100, ((activeStep + 1) / steps.length) * 100)}%`,
            }}
          />
        </div>
      </nav>

      {/* Step Body */}
      <div key={activeStep} className="animate-aui-fade-up">
        {children}
      </div>

      {/* Footer */}
      {footer && (
        <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between gap-2">
          {footer}
        </div>
      )}
    </div>
  );
};

const ONBOARDING_STEPS: StepDefinition[] = [
  { id: 'workspace', title: 'Workspace', subtitle: 'Name & URL slug' },
  { id: 'agent', title: 'Agent', subtitle: 'Model & guardrail' },
  { id: 'review', title: 'Launch', subtitle: 'Confirm setup' },
];

const AGENT_PRESETS = [
  {
    id: 'balanced',
    name: 'Balanced',
    desc: 'Sonnet 4.5 · Auto-approve read tools',
    icon: Sparkles,
  },
  {
    id: 'deep',
    name: 'Deep Architect',
    desc: 'Opus 4.1 · Ask before mutating files',
    icon: Cpu,
  },
  {
    id: 'strict',
    name: 'Strict Sandbox',
    desc: 'Approval required for every tool call',
    icon: Shield,
  },
];

export default function StepperFormDemo() {
  const [step, setStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);

  // Form fields
  const [workspaceName, setWorkspaceName] = useState('Acme Research');
  const [slug, setSlug] = useState('acme-research');
  const [preset, setPreset] = useState('balanced');
  const [monthlyCap, setMonthlyCap] = useState('250');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateStep = (idx: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (idx === 0) {
      if (workspaceName.trim().length < 2) {
        nextErrors.workspaceName = 'Workspace name must be at least 2 characters.';
      }
      if (!/^[a-z0-9-]+$/.test(slug.trim())) {
        nextErrors.slug = 'Use lowercase letters, numbers, and hyphens only.';
      }
    } else if (idx === 1) {
      const num = Number(monthlyCap);
      if (!monthlyCap.trim() || Number.isNaN(num) || num < 10 || num > 10000) {
        nextErrors.monthlyCap = 'Enter a monthly budget cap between $10 and $10,000.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setCompleted((prev) => (prev.includes(step) ? prev : [...prev, step]));
    if (step < ONBOARDING_STEPS.length - 1) {
      setStep(step + 1);
    } else {
      setSubmitted(true);
    }
  };

  const handleBack = () => {
    setErrors({});
    if (step > 0) setStep(step - 1);
  };

  const handleReset = () => {
    setStep(0);
    setCompleted([]);
    setSubmitted(false);
    setErrors({});
  };

  if (submitted) {
    const activePreset = AGENT_PRESETS.find((p) => p.id === preset);
    return (
      <div className="w-full max-w-lg mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-6 shadow-[var(--shadow-card)] text-center animate-aui-fade-up">
        <div className="relative mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Check className="h-6 w-6 stroke-[2.5]" />
        </div>

        <h3 className="text-base font-semibold text-[var(--text)]">
          Workspace ready
        </h3>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          <span className="font-medium text-[var(--text)]">{workspaceName}</span> is provisioned at{' '}
          <span className="font-mono text-[var(--text)]">{slug}.affectui.com</span>
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-xs font-medium text-[var(--text)]">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={12} />
            {activePreset?.name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 font-mono text-xs tabular-nums text-[var(--text-muted)]">
            Cap: ${Number(monthlyCap).toLocaleString()}/mo
          </span>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border)] flex justify-center">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--text)] shadow-[var(--shadow-card)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset setup
          </button>
        </div>
      </div>
    );
  }

  const activePreset = AGENT_PRESETS.find((p) => p.id === preset);

  return (
    <StepperForm
      className="max-w-lg mx-auto"
      steps={ONBOARDING_STEPS}
      activeStep={step}
      completedSteps={completed}
      onStepClick={(idx) => {
        setErrors({});
        setStep(idx);
      }}
      footer={
        <>
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 0}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--text)] shadow-[var(--shadow-card)] transition-colors',
              step === 0
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:bg-[var(--hover-bg)] cursor-pointer'
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            Step {step + 1} of {ONBOARDING_STEPS.length}
          </span>

          <button
            type="button"
            onClick={handleNext}
            className="aui-btn-primary inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-medium cursor-pointer"
          >
            <span>{step === ONBOARDING_STEPS.length - 1 ? 'Create workspace' : 'Continue'}</span>
            {step === ONBOARDING_STEPS.length - 1 ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" />
            )}
          </button>
        </>
      }
    >
      {step === 0 && (
        <div className="space-y-3.5">
          <div>
            <h4 className="text-sm font-semibold text-[var(--text)]">Create your workspace</h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose a display name and URL slug for your agent runs.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text)] mb-1">
              Workspace name
            </label>
            <input
              type="text"
              value={workspaceName}
              onChange={(e) => {
                setWorkspaceName(e.target.value);
                if (errors.workspaceName) setErrors((p) => ({ ...p, workspaceName: '' }));
              }}
              placeholder="e.g. Acme Research"
              className={cn(
                'w-full rounded-[10px] border bg-[var(--card)] px-3 py-2 text-xs text-[var(--text)] outline-none transition-all shadow-[var(--shadow-card)]',
                errors.workspaceName
                  ? 'border-rose-500/70 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-[var(--border)] focus:border-[var(--accent)] focus:ring-[3px] focus:ring-[var(--accent-soft)]'
              )}
            />
            {errors.workspaceName && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-3 w-3 shrink-0" />
                {errors.workspaceName}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text)] mb-1">
              Workspace slug
            </label>
            <div
              className={cn(
                'flex items-center rounded-[10px] border bg-[var(--card)] overflow-hidden transition-all shadow-[var(--shadow-card)]',
                errors.slug
                  ? 'border-rose-500/70 focus-within:ring-2 focus-within:ring-rose-500/20'
                  : 'border-[var(--border)] focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent-soft)]'
              )}
            >
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  if (errors.slug) setErrors((p) => ({ ...p, slug: '' }));
                }}
                placeholder="acme-research"
                className="w-full bg-transparent px-3 py-2 font-mono text-xs text-[var(--text)] outline-none"
              />
              <span className="shrink-0 border-l border-[var(--border)] bg-[var(--muted-bg)] px-2.5 py-2 font-mono text-[11px] text-[var(--text-muted)]">
                .affectui.com
              </span>
            </div>
            {errors.slug && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-3 w-3 shrink-0" />
                {errors.slug}
              </p>
            )}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3.5">
          <div>
            <h4 className="text-sm font-semibold text-[var(--text)]">Agent policy & budget</h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Select the default autonomy profile and hard spend guardrail.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {AGENT_PRESETS.map((item) => {
              const Icon = item.icon;
              const selected = preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-[11px] border p-3 text-left transition-all cursor-pointer',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 shadow-[var(--shadow-card)]'
                      : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)]',
                        selected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text)]">{item.name}</p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">{item.desc}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border)]'
                    )}
                  >
                    {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text)] mb-1">
              Monthly spend cap (USD)
            </label>
            <div
              className={cn(
                'flex items-center rounded-[10px] border bg-[var(--card)] overflow-hidden transition-all shadow-[var(--shadow-card)]',
                errors.monthlyCap
                  ? 'border-rose-500/70'
                  : 'border-[var(--border)] focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent-soft)]'
              )}
            >
              <span className="border-r border-[var(--border)] bg-[var(--muted-bg)] px-2.5 py-2 font-mono text-xs text-[var(--text-muted)]">
                $
              </span>
              <input
                type="number"
                min={10}
                max={10000}
                value={monthlyCap}
                onChange={(e) => {
                  setMonthlyCap(e.target.value);
                  if (errors.monthlyCap) setErrors((p) => ({ ...p, monthlyCap: '' }));
                }}
                className="w-full bg-transparent px-3 py-2 font-mono text-xs tabular-nums text-[var(--text)] outline-none"
              />
            </div>
            {errors.monthlyCap && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-3 w-3 shrink-0" />
                {errors.monthlyCap}
              </p>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3.5">
          <div>
            <h4 className="text-sm font-semibold text-[var(--text)]">Review & launch</h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Everything looks good. You can adjust guardrails anytime in Settings.
            </p>
          </div>

          <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)] text-xs">
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-[var(--text-muted)]">Workspace</span>
              <span className="font-medium text-[var(--text)]">{workspaceName}</span>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-[var(--text-muted)]">Endpoint</span>
              <span className="font-mono text-[var(--text)]">{slug}.affectui.com</span>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-[var(--text-muted)]">Autonomy preset</span>
              <span className="font-medium text-[var(--accent)]">{activePreset?.name}</span>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-[var(--text-muted)]">Monthly spend cap</span>
              <span className="font-mono tabular-nums font-medium text-[var(--text)]">
                ${Number(monthlyCap).toLocaleString()} / mo
              </span>
            </div>
          </div>
        </div>
      )}
    </StepperForm>
  );
}
