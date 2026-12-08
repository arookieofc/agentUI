import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileText,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ExtractedField {
  id: string;
  label: string;
  value: string;
  confidence: number;
  pageRef: string;
  suggestedCorrection?: string;
}

export interface FailureCaseRecord {
  fieldId: string;
  label: string;
  wrongValue: string;
  note: string;
}

export interface ExtractionReviewProps {
  documentName?: string;
  fields?: ExtractedField[];
  className?: string;
}

const DEFAULT_FIELDS: ExtractedField[] = [
  {
    id: 'counterparty',
    label: 'Counterparty',
    value: 'Northstar Logistics Inc.',
    confidence: 99,
    pageRef: 'p.1 · §1.1',
  },
  {
    id: 'acv',
    label: 'Annual Contract Value',
    value: '$184,000 USD',
    confidence: 97,
    pageRef: 'p.2 · §3.1',
  },
  {
    id: 'renewal',
    label: 'Renewal Notice Window',
    value: '60 days prior',
    confidence: 94,
    pageRef: 'p.2 · §3.4',
  },
  {
    id: 'liability',
    label: 'Liability Cap',
    value: '$50,000 fixed',
    confidence: 61,
    pageRef: 'p.3 · §7.2',
    suggestedCorrection: '12 months trailing fees (excl. IP indemnity)',
  },
  {
    id: 'jurisdiction',
    label: 'Governing Law',
    value: 'State of Delaware',
    confidence: 98,
    pageRef: 'p.4 · §11.1',
  },
];

export function ExtractionReview({
  documentName = 'MSA_Northstar_2026_Executed.pdf',
  fields = DEFAULT_FIELDS,
  className,
}: ExtractionReviewProps) {
  const [selectedId, setSelectedId] = useState<string>('liability');
  const [verifiedIds, setVerifiedIds] = useState<string[]>(['counterparty', 'acv']);
  const [failures, setFailures] = useState<FailureCaseRecord[]>([
    {
      fieldId: 'liability',
      label: 'Liability Cap',
      wrongValue: '$50,000 fixed',
      note: 'Captured sub-limit for data breach instead of general 12-month fee cap',
    },
  ]);

  const isFlagged = (id: string) => failures.some((f) => f.fieldId === id);
  const isVerified = (id: string) => verifiedIds.includes(id);

  const handleVerify = (id: string) => {
    setFailures((prev) => prev.filter((f) => f.fieldId !== id));
    setVerifiedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setSelectedId(id);
  };

  const handleFlag = (field: ExtractedField) => {
    setVerifiedIds((prev) => prev.filter((v) => v !== field.id));
    setFailures((prev) => {
      if (prev.some((f) => f.fieldId === field.id)) return prev;
      return [
        ...prev,
        {
          fieldId: field.id,
          label: field.label,
          wrongValue: field.value,
          note:
            field.suggestedCorrection ??
            `Incorrect provenance match in ${field.pageRef}`,
        },
      ];
    });
    setSelectedId(field.id);
  };

  const handleUndoFailure = (fieldId: string) => {
    setFailures((prev) => prev.filter((f) => f.fieldId !== fieldId));
  };

  const renderSpan = (fieldId: string, text: string) => {
    const active = selectedId === fieldId;
    const flagged = isFlagged(fieldId);
    const verified = isVerified(fieldId);

    return (
      <button
        type="button"
        onClick={() => setSelectedId(fieldId)}
        className={cn(
          'inline rounded px-1 py-0.5 text-left font-medium transition-all cursor-pointer border',
          active
            ? flagged
              ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/25'
              : 'border-[#1d93d2]/60 bg-[var(--accent-soft)] text-[#1d93d2] ring-1 ring-[#1d93d2]/25'
            : flagged
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : verified
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text)] hover:border-[#1d93d2]/40'
        )}
      >
        {text}
      </button>
    );
  };

  const activeField = fields.find((f) => f.id === selectedId) ?? fields[0];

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
            <AgentPixelMark variant="shield" size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
                Extraction Review
              </span>
              <span className="rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] truncate">
                {documentName}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Click any field to trace exact source provenance or flag wrong lookups
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums">
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-600 dark:text-emerald-400">
            {verifiedIds.length} verified
          </span>
          <span className="rounded-full bg-rose-500/10 px-2 py-0.5 font-medium text-rose-600 dark:text-rose-400">
            {failures.length} flagged
          </span>
        </div>
      </div>

      {/* Main Split: Extracted Fields vs Document Provenance */}
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
        {/* Left: Extracted Fields */}
        <div className="md:col-span-6 space-y-1.5">
          {fields.map((field) => {
            const active = field.id === selectedId;
            const flagged = isFlagged(field.id);
            const verified = isVerified(field.id);
            const lowConfidence = field.confidence < 75;

            return (
              <div
                key={field.id}
                onClick={() => setSelectedId(field.id)}
                className={cn(
                  'group flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-all cursor-pointer',
                  active
                    ? flagged
                      ? 'border-rose-500/60 bg-rose-500/[0.04] ring-1 ring-rose-500/20'
                      : 'border-[#1d93d2]/60 bg-[var(--card)] ring-1 ring-[#1d93d2]/20 shadow-[var(--shadow-card)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--text-subtle)]'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      {field.label}
                    </span>
                    <span className="font-mono text-[9px] text-[var(--text-subtle)]">
                      {field.pageRef}
                    </span>
                  </div>
                  <div
                    className={cn(
                      'mt-0.5 text-[12px] font-semibold truncate',
                      flagged
                        ? 'text-rose-600 dark:text-rose-400 line-through decoration-rose-500/60'
                        : 'text-[var(--text)]'
                    )}
                  >
                    {field.value}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums',
                      lowConfidence
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'bg-[var(--muted-bg)] text-[var(--text-muted)]'
                    )}
                  >
                    {field.confidence}%
                  </span>

                  <button
                    type="button"
                    title="Verify field"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleVerify(field.id);
                    }}
                    className={cn(
                      'flex h-6 w-6 items-center justify-center rounded-md border transition-colors cursor-pointer',
                      verified
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-emerald-600'
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </button>

                  <button
                    type="button"
                    title="Flag wrong lookup"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFlag(field);
                    }}
                    className={cn(
                      'flex h-6 w-6 items-center justify-center rounded-md border transition-colors cursor-pointer',
                      flagged
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-rose-600'
                    )}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Source Document Preview */}
        <div className="md:col-span-6 flex flex-col rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text)]">
              <FileText className="h-3.5 w-3.5 text-[#1d93d2]" />
              <span>Source Provenance</span>
            </div>
            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[#1d93d2]">
              {activeField.pageRef}
            </span>
          </div>

          <div className="p-3 space-y-2.5 text-[11.5px] leading-relaxed text-[var(--text-muted)] flex-1">
            <p>
              <strong className="text-[var(--text)] font-medium">1.1 Parties.</strong> This Master
              Services Agreement is entered into by and between Affect Systems Corp. and{' '}
              {renderSpan('counterparty', 'Northstar Logistics Inc.')} (&ldquo;Customer&rdquo;).
            </p>
            <p>
              <strong className="text-[var(--text)] font-medium">3.1 Fees &amp; Renewal.</strong>{' '}
              Customer agrees to pay an annual subscription fee of{' '}
              {renderSpan('acv', '$184,000 USD')}. Subscription terms renew automatically unless
              either party provides written notice at least{' '}
              {renderSpan('renewal', '60 days prior')} to the end of the current term.
            </p>
            <p>
              <strong className="text-[var(--text)] font-medium">7.2 Limitation of Liability.</strong>{' '}
              Aggregate liability shall not exceed 12 months of trailing fees, except minor
              equipment claims capped at {renderSpan('liability', '$50,000 fixed')}.
            </p>
            <p>
              <strong className="text-[var(--text)] font-medium">11.1 Governing Law.</strong> This
              Agreement is governed by the laws of the{' '}
              {renderSpan('jurisdiction', 'State of Delaware')}.
            </p>
          </div>
        </div>
      </div>

      {/* Failure Cases (Agent Learns From) Tray */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text)]">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            <span>Failure cases (agent learns from)</span>
            <span className="rounded-full bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              {failures.length}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <Sparkles className="h-3 w-3 text-[#1d93d2]" />
            Added to few-shot eval set
          </span>
        </div>

        {failures.length === 0 ? (
          <div className="py-2.5 text-center text-[11px] text-[var(--text-muted)]">
            No flagged lookups — click <span className="font-mono">×</span> on any extracted field
            to record a failure case.
          </div>
        ) : (
          <div className="mt-2 space-y-1.5">
            {failures.map((item) => (
              <div
                key={item.fieldId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-rose-500/[0.05] px-2.5 py-2 animate-aui-fade-up"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-[var(--text)]">{item.label}</span>
                    <span className="font-mono text-[10px] text-rose-600 dark:text-rose-400 line-through">
                      {item.wrongValue}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-[var(--text-muted)]">{item.note}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleUndoFailure(item.fieldId)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[10.5px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer shrink-0"
                >
                  <Undo2 className="h-3 w-3" />
                  <span>Undo</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExtractionReviewDemo() {
  return <ExtractionReview />;
}
