import React, { useState, useRef } from 'react';
import {
  Check,
  X,
  ChevronDown,
  ChevronRight,
  CornerDownLeft,
  Edit3,
  Send,
  Shield,
  RotateCcw,
  FileCode,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface DecisionOption {
  id: string;
  keyHint: string;
  title: string;
  description: string;
  recommended?: boolean;
  risk: 'Low' | 'Medium' | 'High';
  impactFiles: string[];
  impactSummary: string;
}

export interface DecisionCardProps {
  agentName?: string;
  question: string;
  contextNote?: string;
  options: DecisionOption[];
  onApprove?: (optionId: string) => void;
  onDecline?: () => void;
  onCustomAnswer?: (text: string) => void;
  className?: string;
}

const DEMO_OPTIONS: DecisionOption[] = [
  {
    id: 'opt-1',
    keyHint: '1',
    title: 'Dual-write with background backfill',
    description: 'Write to both v1 and v2 tables for 48h, then cut over reads once parity hits 100%.',
    recommended: true,
    risk: 'Low',
    impactFiles: ['src/db/orders-repo.ts', 'migrations/0044_orders_v2.sql'],
    impactSummary: 'Zero downtime · +4ms write latency during 48h window · instant rollback.',
  },
  {
    id: 'opt-2',
    keyHint: '2',
    title: 'In-place ALTER TABLE during maintenance window',
    description: 'Lock orders table for ~90 seconds at 03:00 UTC and run single-step column rename.',
    risk: 'Medium',
    impactFiles: ['migrations/0044_rename_col.sql'],
    impactSummary: 'Simplest schema history · brief write pause (~90s) · requires status page notice.',
  },
  {
    id: 'opt-3',
    keyHint: '3',
    title: 'Keep legacy column and add view alias',
    description: 'Avoid data migration entirely by exposing new field name through a Postgres view.',
    risk: 'Low',
    impactFiles: ['migrations/0044_orders_view.sql', 'src/types/order.ts'],
    impactSummary: 'Fastest ship (<5m) · retains legacy column naming debt in physical table.',
  },
];

export const DecisionCard: React.FC<DecisionCardProps> = ({
  agentName = 'Planner Agent',
  question,
  contextNote = 'Blocked before generating migration SQL',
  options,
  onApprove,
  onDecline,
  onCustomAnswer,
  className,
}) => {
  const [selectedId, setSelectedId] = useState<string>(options[0]?.id ?? '');
  const [impactOpen, setImpactOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [resolution, setResolution] = useState<
    | { type: 'approved'; label: string }
    | { type: 'declined' }
    | { type: 'custom'; label: string }
    | null
  >(null);

  const composerRef = useRef<HTMLInputElement>(null);
  const selectedOption = options.find((o) => o.id === selectedId) ?? options[0];

  const handleApprove = () => {
    if (!selectedOption) return;
    setResolution({ type: 'approved', label: selectedOption.title });
    onApprove?.(selectedOption.id);
  };

  const handleDecline = () => {
    setResolution({ type: 'declined' });
    onDecline?.();
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed) return;
    setResolution({ type: 'custom', label: trimmed });
    onCustomAnswer?.(trimmed);
    setComposerText('');
    setCustomMode(false);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (resolution || document.activeElement === composerRef.current) return;
    const match = options.find((o) => o.keyHint === e.key);
    if (match) {
      e.preventDefault();
      setSelectedId(match.id);
      setCustomMode(false);
    } else if (e.key === 'Enter' && !customMode) {
      e.preventDefault();
      handleApprove();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleDecline();
    }
  };

  const handleReset = () => {
    setResolution(null);
    setSelectedId(options[0]?.id ?? '');
    setCustomMode(false);
    setComposerText('');
  };

  return (
    <div className={cn('w-full space-y-2.5', className)} onKeyDown={handleCardKeyDown}>
      {/* Floating Decision Card */}
      {resolution ? (
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-[var(--shadow-card)] flex items-center justify-between gap-3 animate-aui-fade-up">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                resolution.type === 'declined'
                  ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
              )}
            >
              {resolution.type === 'declined' ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--text)] truncate">
                {resolution.type === 'approved' && `Approved: ${resolution.label}`}
                {resolution.type === 'declined' && 'Declined — agent paused awaiting direction'}
                {resolution.type === 'custom' && `Custom directive: “${resolution.label}”`}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {resolution.type === 'declined'
                  ? 'No files modified'
                  : `${agentName} resumed execution with your choice`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Undo
          </button>
        </div>
      ) : (
        <div
          tabIndex={0}
          className="rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-pop)] overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30"
        >
          {/* Card Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] border border-[var(--accent)]/20">
                <AgentPixelMark variant="spark" color="#1d93d2" size={14} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-[var(--accent)]">
                    {agentName}
                  </span>
                  <span className="text-[10.5px] text-[var(--text-subtle)]">· {contextNote}</span>
                </div>
                <h3 className="mt-0.5 text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
                  {question}
                </h3>
              </div>
            </div>
            <span className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded border border-[var(--border)] bg-[var(--preview)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-subtle)]">
              1–{options.length}
            </span>
          </div>

          {/* Numbered Selectable Options */}
          <div className="p-2.5 space-y-1.5">
            {options.map((opt) => {
              const isSelected = !customMode && selectedId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(opt.id);
                    setCustomMode(false);
                  }}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-[var(--radius-preview)] border p-2.5 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)]/55'
                      : 'border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-semibold tabular-nums transition-colors',
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)]'
                    )}
                  >
                    {opt.keyHint}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12.5px] font-semibold text-[var(--text)]">
                        {opt.title}
                      </span>
                      {opt.recommended && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                          <Sparkles className="h-2.5 w-2.5" />
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-muted)]">
                      {opt.description}
                    </p>
                  </div>
                </button>
              );
            })}

            {/* Write your own custom answer row */}
            <button
              type="button"
              onClick={() => {
                setCustomMode(true);
                composerRef.current?.focus();
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-[var(--radius-preview)] border border-dashed px-2.5 py-2 text-left text-[12px] transition-colors cursor-pointer',
                customMode
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40 text-[var(--accent)] font-medium'
                  : 'border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--text-subtle)] hover:text-[var(--text)]'
              )}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)]">
                <Edit3 className="h-3 w-3" />
              </span>
              <span>Write your own…</span>
            </button>
          </div>

          {/* Expandable Impact Preview */}
          {selectedOption && !customMode && (
            <div className="border-t border-[var(--border)] bg-[var(--preview)] px-4 py-2">
              <button
                type="button"
                onClick={() => setImpactOpen((v) => !v)}
                className="flex w-full items-center justify-between text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {impactOpen ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  <Shield className="h-3 w-3 text-[var(--accent)]" />
                  Impact preview (Option {selectedOption.keyHint})
                </span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-medium',
                    selectedOption.risk === 'Low'
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                      : 'bg-amber-500/12 text-amber-700 dark:text-amber-400'
                  )}
                >
                  {selectedOption.risk} risk
                </span>
              </button>

              {impactOpen && (
                <div className="mt-2 space-y-1.5 pb-1 text-[11.5px] animate-aui-fade-up">
                  <p className="text-[var(--text-muted)]">{selectedOption.impactSummary}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedOption.impactFiles.map((file) => (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]"
                      >
                        <FileCode className="h-2.5 w-2.5 text-[var(--accent)]" />
                        {file}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--card)] px-4 py-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[var(--text-subtle)]">
              <kbd className="rounded border border-[var(--border)] bg-[var(--preview)] px-1 py-0.5 font-mono text-[10px]">
                Esc
              </kbd>
              decline ·
              <kbd className="rounded border border-[var(--border)] bg-[var(--preview)] px-1 py-0.5 font-mono text-[10px]">
                ↵
              </kbd>
              approve
            </span>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleDecline}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Decline
              </button>
              <button
                type="button"
                disabled={customMode}
                onClick={handleApprove}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all',
                  customMode
                    ? 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
                    : 'aui-btn-primary cursor-pointer'
                )}
              >
                <Check className="h-3.5 w-3.5" />
                Approve option {selectedOption?.keyHint}
                <CornerDownLeft className="h-3 w-3 opacity-70" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calm Chat Composer anchored right below the floating Decision Card */}
      <form
        onSubmit={handleComposerSubmit}
        className={cn(
          'flex items-center gap-2 rounded-[var(--radius-card)] border bg-[var(--card)] px-3 py-2 shadow-[var(--shadow-card)] transition-colors',
          customMode ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20' : 'border-[var(--border)]'
        )}
      >
        <input
          ref={composerRef}
          type="text"
          value={composerText}
          onFocus={() => setCustomMode(true)}
          onChange={(e) => setComposerText(e.target.value)}
          placeholder={
            customMode
              ? 'Type your custom instruction for Planner Agent…'
              : 'Or reply directly in the thread…'
          }
          className="flex-1 bg-transparent text-[12.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!composerText.trim()}
          className={cn(
            'inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11.5px] font-medium transition-all',
            composerText.trim()
              ? 'aui-btn-primary cursor-pointer'
              : 'bg-[var(--muted-bg)] text-[var(--text-subtle)] cursor-not-allowed'
          )}
        >
          <Send className="h-3 w-3" />
          Send
        </button>
      </form>
    </div>
  );
};

export default function DecisionCardDemo() {
  return (
    <div className="w-full max-w-[640px] mx-auto">
      <DecisionCard
        question="How should we migrate the orders.customer_ref column?"
        options={DEMO_OPTIONS}
      />
    </div>
  );
}
