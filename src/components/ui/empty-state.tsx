import React, { useState } from 'react';
import {
  Check,
  Folder,
  Layers,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type EmptyStateVariant = 'card' | 'bare';

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  variant?: EmptyStateVariant;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  variant = 'card',
  compact = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex w-full flex-col items-center justify-center text-center transition-all duration-200',
        variant === 'card'
          ? 'rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]'
          : 'bg-transparent',
        compact ? 'px-5 py-8' : 'px-6 py-11',
        className
      )}
    >
      {/* Icon on soft tile */}
      <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-muted)] shadow-[var(--shadow-card)]">
        {icon}
      </div>

      {/* Title */}
      <h3 className="text-[14.5px] font-semibold tracking-tight text-[var(--text)]">
        {title}
      </h3>

      {/* Quiet description line */}
      <p className="mt-1.5 max-w-[34ch] text-[13px] leading-relaxed text-[var(--text-muted)]">
        {description}
      </p>

      {/* Primary CTA + optional secondary */}
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className="aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-medium cursor-pointer"
            >
              {action.icon}
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
            >
              {secondaryAction.icon}
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

interface ScenarioConfig {
  id: string;
  label: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  ctaLabel: string;
  secondaryLabel?: string;
}

const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'workflows',
    label: 'Automations',
    icon: <Sparkles className="h-5 w-5" />,
    title: 'No automations yet',
    description: 'Create your first workflow to triage incoming issues and summarize PRs automatically.',
    ctaLabel: 'New automation',
    secondaryLabel: 'Browse templates',
  },
  {
    id: 'datasets',
    label: 'Eval sets',
    icon: <Layers className="h-5 w-5" />,
    title: 'Your evaluation suite is empty',
    description: 'Upload prompt fixtures or capture traces from recent sessions to benchmark changes.',
    ctaLabel: 'Create eval set',
  },
  {
    id: 'search',
    label: 'Filter match',
    icon: <Search className="h-5 w-5" />,
    title: 'No matching runs',
    description: 'Nothing matched "deploy-v3" in the last 7 days. Try clearing filters or widening the range.',
    ctaLabel: 'Clear filters',
  },
];

export default function EmptyStateDemo() {
  const [variant, setVariant] = useState<EmptyStateVariant>('card');
  const [scenarioId, setScenarioId] = useState<string>('workflows');
  const [triggered, setTriggered] = useState<string | null>(null);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  return (
    <div className="w-full max-w-[580px] mx-auto space-y-3.5">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Variant toggle: Framed card vs Bare */}
        <div
          role="tablist"
          aria-label="Empty state style"
          className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--muted-bg)] p-0.5"
        >
          {(['card', 'bare'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={variant === v}
              onClick={() => setVariant(v)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[12px] font-medium transition-all cursor-pointer',
                variant === v
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {v === 'card' ? 'Framed card' : 'Bare'}
            </button>
          ))}
        </div>

        {/* Context switcher */}
        <div className="flex items-center gap-1">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setScenarioId(s.id);
                setTriggered(null);
              }}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer',
                scenarioId === s.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stage container (subtle dashed guide when bare so contrast is clear) */}
      <div
        className={cn(
          'rounded-[16px] transition-colors',
          variant === 'bare'
            ? 'border border-dashed border-[var(--border)] bg-[var(--preview)]/70 p-2'
            : 'p-0'
        )}
      >
        <EmptyState
          variant={variant}
          icon={scenario.icon}
          title={scenario.title}
          description={scenario.description}
          action={{
            label: scenario.ctaLabel,
            icon: scenario.id === 'search' ? undefined : <Plus className="h-3.5 w-3.5" />,
            onClick: () => setTriggered(`Action triggered: ${scenario.ctaLabel}`),
          }}
          secondaryAction={
            scenario.secondaryLabel
              ? {
                  label: scenario.secondaryLabel,
                  icon: <Folder className="h-3.5 w-3.5" />,
                  onClick: () => setTriggered(`Opened: ${scenario.secondaryLabel}`),
                }
              : undefined
          }
        />
      </div>

      {triggered && (
        <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3.5 py-2 text-[12px] text-[var(--text-muted)] animate-aui-fade-up">
          <span className="inline-flex items-center gap-2">
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {triggered}
          </span>
          <button
            type="button"
            onClick={() => setTriggered(null)}
            className="text-[11px] text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
