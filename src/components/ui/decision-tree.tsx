import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CornerDownLeft,
  GitBranch,
  Pause,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface TreeBranch {
  id: string;
  title: string;
  summary: string;
  recommended?: boolean;
  confidence: number;
  risk: 'low' | 'medium' | 'high';
  riskLabel?: string;
  consequences: string[];
  eta: string;
}

export interface DecisionTreeProps {
  promptContext?: string;
  branches?: TreeBranch[];
  onSelectBranch?: (branchId: string, customOverride?: string) => void;
  className?: string;
}

const DEFAULT_BRANCHES: TreeBranch[] = [
  {
    id: 'dual-write',
    title: 'Expand & Dual-Write',
    summary: 'Add `invoice_total_cents`, backfill in chunks, switch reads, then drop old column.',
    recommended: true,
    confidence: 88,
    risk: 'low',
    consequences: [
      'Zero downtime across 14 replicas',
      'Clean instant rollback during backfill',
      'Adds ~2m migration window',
    ],
    eta: '2m 15s',
  },
  {
    id: 'rename-lock',
    title: 'Direct ALTER RENAME',
    summary: 'Run transactional `ALTER TABLE RENAME COLUMN` directly on primary.',
    confidence: 9,
    risk: 'high',
    riskLabel: 'High risk · Table lock',
    consequences: [
      'Acquires AccessExclusiveLock (~18s)',
      'In-flight checkout writes will fail',
      'Breaks older worker containers',
    ],
    eta: '24s',
  },
  {
    id: 'view-shim',
    title: 'Compatibility View Shim',
    summary: 'Rename base table and expose legacy column alias through a writable view.',
    confidence: 3,
    risk: 'medium',
    riskLabel: 'Medium risk · Planner drift',
    consequences: [
      'No immediate client breakage',
      'Degrades index-only scans on reports',
      'Requires follow-up cleanup PR',
    ],
    eta: '1m 05s',
  },
];

export function DecisionTree({
  promptContext = 'Migration PR #1408 detected breaking rename on `billing_invoices.total` (48M rows)',
  branches = DEFAULT_BRANCHES,
  onSelectBranch,
  className,
}: DecisionTreeProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [overrideText, setOverrideText] = useState('');
  const [submittedOverride, setSubmittedOverride] = useState<string | null>(null);

  const activeChoiceId = submittedOverride ? 'override' : selectedId;
  const chosenBranch = branches.find((b) => b.id === selectedId);

  const handleChoose = (id: string) => {
    setSubmittedOverride(null);
    setSelectedId(id);
    onSelectBranch?.(id);
  };

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = overrideText.trim();
    if (!trimmed) return;
    setSelectedId(null);
    setSubmittedOverride(trimmed);
    onSelectBranch?.('override', trimmed);
  };

  const handleReset = () => {
    setSelectedId(null);
    setSubmittedOverride(null);
    setOverrideText('');
  };

  const activeLineTarget = hoveredId ?? selectedId ?? branches.find((b) => b.recommended)?.id;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--panel-shadow)]',
        className
      )}
    >
      {/* Root Paused Agent Node */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
            <AgentPixelMark
              variant="orbit"
              size={16}
              color={activeChoiceId ? '#10b981' : '#1d93d2'}
              active={!activeChoiceId}
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Migration Planner
              </span>
              {activeChoiceId ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Resumed on selected path
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                  <Pause className="h-2.5 w-2.5" />
                  Paused at branch
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{promptContext}</p>
          </div>
        </div>

        {activeChoiceId && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Change branch
          </button>
        )}
      </div>

      {/* Crisp SVG Tree Connector from Root to 3 Branches */}
      <div className="hidden md:block w-full px-6">
        <svg viewBox="0 0 600 44" className="w-full h-11 overflow-visible" aria-hidden="true">
          {branches.map((branch, idx) => {
            const xTarget = idx === 0 ? 100 : idx === 1 ? 300 : 500;
            const isHighlighted = activeLineTarget === branch.id;
            const isChosen = selectedId === branch.id;
            const strokeColor = isChosen
              ? '#10b981'
              : isHighlighted
                ? branch.risk === 'high'
                  ? '#e11d48'
                  : branch.risk === 'medium'
                    ? '#d97706'
                    : '#1d93d2'
                : 'var(--border)';

            return (
              <g key={branch.id}>
                <path
                  d={`M 300 0 C 300 22, ${xTarget} 20, ${xTarget} 44`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isHighlighted || isChosen ? 2 : 1.4}
                  strokeDasharray={isChosen ? undefined : isHighlighted ? '4 3' : undefined}
                  className={isHighlighted && !isChosen ? 'animate-aui-dash' : undefined}
                />
                <circle
                  cx={xTarget}
                  cy={42}
                  r={isHighlighted || isChosen ? 3.5 : 2.5}
                  fill={strokeColor}
                />
              </g>
            );
          })}
          <circle cx="300" cy="2" r="3.5" fill={activeChoiceId ? '#10b981' : '#1d93d2'} />
        </svg>
      </div>

      {/* Branch Cards */}
      <div className="mt-3 md:mt-0 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {branches.map((branch) => {
          const isChosen = selectedId === branch.id;
          const isDimmed = Boolean(activeChoiceId && !isChosen);

          return (
            <div
              key={branch.id}
              onMouseEnter={() => setHoveredId(branch.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                'flex flex-col justify-between rounded-[var(--radius-card)] border p-3 transition-all',
                isChosen
                  ? 'border-emerald-500/60 bg-emerald-500/[0.04] ring-1 ring-emerald-500/20'
                  : branch.recommended
                    ? 'border-[#1d93d2]/45 bg-[var(--card)] shadow-[var(--shadow-card)] ring-1 ring-[#1d93d2]/12'
                    : 'border-[var(--border)] bg-[var(--card)]',
                isDimmed && 'opacity-45'
              )}
            >
              <div>
                {/* Top badges */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  {branch.recommended ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[#1d93d2]">
                      <Sparkles className="h-2.5 w-2.5" />
                      Recommended
                    </span>
                  ) : branch.risk === 'high' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      {branch.riskLabel ?? 'High risk'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      {branch.riskLabel ?? 'Medium risk'}
                    </span>
                  )}

                  <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {branch.confidence}% fit
                  </span>
                </div>

                <h4 className="mt-2 text-[12px] font-semibold text-[var(--text)] flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                  <span>{branch.title}</span>
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {branch.summary}
                </p>

                {/* Predicted Consequences */}
                <div className="mt-2.5 border-t border-[var(--border)] pt-2">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    Predicted consequences
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {branch.consequences.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-1.5 text-[11px] text-[var(--text)]"
                      >
                        <span
                          className={cn(
                            'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                            branch.risk === 'high'
                              ? 'bg-rose-500'
                              : branch.risk === 'medium'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          )}
                        />
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  ETA {branch.eta}
                </span>
                <button
                  type="button"
                  onClick={() => handleChoose(branch.id)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                    isChosen
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : branch.recommended
                        ? 'aui-btn-primary'
                        : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <span>{isChosen ? 'Selected' : 'Choose path'}</span>
                  {!isChosen && <ArrowRight className="h-3 w-3" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom Override Input */}
      <form
        onSubmit={handleOverrideSubmit}
        className="mt-3 flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2"
      >
        <div className="flex items-center gap-1.5 pl-1 text-[11px] font-medium text-[var(--text-muted)] shrink-0">
          <Shield className="h-3.5 w-3.5" />
          <span>Override</span>
        </div>
        <input
          type="text"
          value={overrideText}
          onChange={(e) => setOverrideText(e.target.value)}
          placeholder="Or instruct a custom branch (e.g., defer migration to Sunday 02:00 UTC)…"
          className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-[12px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!overrideText.trim()}
          className={cn(
            'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-opacity cursor-pointer',
            overrideText.trim()
              ? 'aui-btn-primary'
              : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] opacity-50 cursor-not-allowed'
          )}
        >
          <span>Apply</span>
          <CornerDownLeft className="h-3 w-3" />
        </button>
      </form>

      {/* Active Choice Feedback */}
      {(chosenBranch || submittedOverride) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2 text-[11px] animate-aui-fade-up">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="text-[var(--text)] truncate">
              {submittedOverride ? (
                <>
                  Custom override dispatched:{' '}
                  <strong className="font-medium">&ldquo;{submittedOverride}&rdquo;</strong>
                </>
              ) : (
                <>
                  Agent resumed on <strong>{chosenBranch?.title}</strong> — generating execution plan
                </>
              )}
            </span>
          </div>
          <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 shrink-0">
            running
          </span>
        </div>
      )}
    </div>
  );
}

export default function DecisionTreeDemo() {
  return <DecisionTree />;
}
