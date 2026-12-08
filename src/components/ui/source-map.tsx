import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { CheckCircle2, Code2, FileText, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ExtractionField {
  id: string;
  key: string;
  label: string;
  type: 'string' | 'currency' | 'date' | 'id';
  value: string | null;
  confidence: number | null;
  sourceQuote?: string;
  color: string;
  abstainReason?: string;
}

export interface DocumentSegment {
  text: string;
  fieldId?: string;
}

export interface SourceMapProps {
  documentTitle?: string;
  segments?: DocumentSegment[];
  fields?: ExtractionField[];
  className?: string;
}

const DEFAULT_FIELDS: ExtractionField[] = [
  {
    id: 'vendor',
    key: 'vendor_name',
    label: 'Vendor',
    type: 'string',
    value: 'Northstar Compute Labs, Inc.',
    confidence: 0.99,
    sourceQuote: 'Northstar Compute Labs, Inc.',
    color: '#1d93d2',
  },
  {
    id: 'invoice_id',
    key: 'invoice_number',
    label: 'Invoice ID',
    type: 'id',
    value: 'INV-2026-0841',
    confidence: 0.98,
    sourceQuote: 'INV-2026-0841',
    color: '#7c3aed',
  },
  {
    id: 'amount',
    key: 'total_amount_usd',
    label: 'Amount Due',
    type: 'currency',
    value: '$18,420.00',
    confidence: 0.99,
    sourceQuote: '$18,420.00 USD',
    color: '#10b981',
  },
  {
    id: 'due_date',
    key: 'payment_due_date',
    label: 'Due Date',
    type: 'date',
    value: '2026-05-15',
    confidence: 0.96,
    sourceQuote: 'May 15, 2026',
    color: '#f59e0b',
  },
  {
    id: 'po_number',
    key: 'purchase_order_id',
    label: 'PO Number',
    type: 'id',
    value: null,
    confidence: null,
    color: '#737373',
    abstainReason: 'No purchase order reference exists anywhere in the source text; abstained instead of guessing.',
  },
  {
    id: 'discount',
    key: 'early_pay_discount',
    label: 'Early Discount',
    type: 'string',
    value: null,
    confidence: null,
    color: '#737373',
    abstainReason: 'Payment terms mention Net 30 only; no early-payment discount clause is present.',
  },
];

const DEFAULT_SEGMENTS: DocumentSegment[] = [
  { text: 'INVOICE STATEMENT — ' },
  { text: 'Northstar Compute Labs, Inc.', fieldId: 'vendor' },
  { text: '\n440 Terry Ave N, Suite 300 · Seattle, WA\n\nReference: ' },
  { text: 'INV-2026-0841', fieldId: 'invoice_id' },
  { text: ' · Billing Period: Apr 1 – Apr 30, 2026\n\nLine Items:\n• Dedicated H200 Inference Cluster (412 hrs) — $16,480.00\n• Vector Storage & Snapshot Egress — $1,940.00\n\nTotal Balance Payable: ' },
  { text: '$18,420.00 USD', fieldId: 'amount' },
  { text: '\nRemit via ACH under standard Net 30 terms no later than ' },
  { text: 'May 15, 2026', fieldId: 'due_date' },
  { text: '. Wire confirmation should cite the reference above.' },
];

interface ConnectorPath {
  fieldId: string;
  color: string;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export const SourceMap: React.FC<SourceMapProps> = ({
  documentTitle = 'invoice_apr_2026.txt',
  segments = DEFAULT_SEGMENTS,
  fields = DEFAULT_FIELDS,
  className,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>('amount');
  const [viewMode, setViewMode] = useState<'form' | 'json'>('form');
  const [connectors, setConnectors] = useState<ConnectorPath[]>([]);
  const [svgSize, setSvgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const spanRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const fieldRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeId = hoveredId ?? selectedId;

  const computeConnectors = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    setSvgSize({ w: cRect.width, h: cRect.height });

    const next: ConnectorPath[] = [];
    for (const f of fields) {
      if (f.value === null) continue;
      const srcEl = spanRefs.current[f.id];
      const dstEl = fieldRefs.current[f.id];
      if (!srcEl || !dstEl) continue;

      const sRect = srcEl.getBoundingClientRect();
      const dRect = dstEl.getBoundingClientRect();

      // Only draw clean horizontal bridges when side-by-side
      if (dRect.left <= sRect.right - 8) continue;

      const x1 = sRect.right - cRect.left + 2;
      const y1 = sRect.top + sRect.height / 2 - cRect.top;
      const x2 = dRect.left - cRect.left - 2;
      const y2 = dRect.top + dRect.height / 2 - cRect.top;

      const dx = Math.max(24, (x2 - x1) * 0.52);
      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      next.push({ fieldId: f.id, color: f.color, d, x1, y1, x2, y2 });
    }
    setConnectors(next);
  }, [fields]);

  useLayoutEffect(() => {
    computeConnectors();
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => computeConnectors());
    ro.observe(container);
    window.addEventListener('resize', computeConnectors);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeConnectors);
    };
  }, [computeConnectors, viewMode]);

  const activeField = fields.find((f) => f.id === activeId) ?? null;
  const groundedCount = fields.filter((f) => f.value !== null).length;
  const abstainedCount = fields.length - groundedCount;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="spark" size={16} color="#1d93d2" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
                Source Map
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                <CheckCircle2 className="h-3 w-3" />
                {groundedCount} grounded
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
                {abstainedCount} abstained
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Hover or select any extracted field to trace exact source tokens
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setViewMode('form')}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
              viewMode === 'form'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            <FileText className="h-3 w-3" />
            Fields
          </button>
          <button
            type="button"
            onClick={() => setViewMode('json')}
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
              viewMode === 'json'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            <Code2 className="h-3 w-3" />
            JSON
          </button>
        </div>
      </div>

      {/* Main split pane with SVG overlay */}
      <div
        ref={containerRef}
        className="relative mt-3 grid grid-cols-1 md:grid-cols-[1.05fr_0.95fr] gap-4 md:gap-8"
      >
        {/* Curved SVG connectors */}
        {svgSize.w > 0 && connectors.length > 0 && (
          <svg
            className="pointer-events-none absolute inset-0 z-10 overflow-visible hidden md:block"
            width={svgSize.w}
            height={svgSize.h}
            viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
            aria-hidden="true"
          >
            {connectors.map((c) => {
              const isActive = activeId === c.fieldId;
              const isDimmed = activeId !== null && !isActive;
              return (
                <g key={c.fieldId} style={{ transition: 'opacity 160ms ease' }} opacity={isDimmed ? 0.14 : isActive ? 1 : 0.35}>
                  <path
                    d={c.d}
                    fill="none"
                    stroke={c.color}
                    strokeWidth={isActive ? 2.2 : 1.25}
                    strokeDasharray={isActive ? undefined : '3 3'}
                  />
                  <circle cx={c.x1} cy={c.y1} r={isActive ? 3.5 : 2.2} fill={c.color} />
                  <circle cx={c.x2} cy={c.y2} r={isActive ? 3.5 : 2.2} fill={c.color} />
                </g>
              );
            })}
          </svg>
        )}

        {/* Left: Raw Document */}
        <div className="flex flex-col rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--preview)] px-3 py-1.5">
            <span className="font-mono text-[11px] font-medium text-[var(--text)] truncate">
              {documentTitle}
            </span>
            <span className="text-[10px] font-mono text-[var(--text-subtle)] uppercase">
              raw input
            </span>
          </div>
          <div className="p-3.5 text-[12px] leading-[1.72] text-[var(--text-muted)] whitespace-pre-wrap font-mono">
            {segments.map((seg, idx) => {
              if (!seg.fieldId) {
                return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
              }
              const field = fields.find((f) => f.id === seg.fieldId);
              if (!field) return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
              const isActive = activeId === field.id;
              return (
                <span
                  key={idx}
                  ref={(el) => {
                    spanRefs.current[field.id] = el;
                  }}
                  onMouseEnter={() => setHoveredId(field.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId((cur) => (cur === field.id ? null : field.id))}
                  style={{
                    backgroundColor: isActive ? `${field.color}2e` : `${field.color}16`,
                    borderBottomColor: field.color,
                    color: 'var(--text)',
                  }}
                  className={cn(
                    'inline rounded-[4px] border-b-2 px-1 py-0.5 font-semibold cursor-pointer transition-all duration-150',
                    isActive && 'ring-2 ring-offset-1 ring-offset-[var(--card)]'
                  )}
                >
                  {seg.text}
                </span>
              );
            })}
          </div>
        </div>

        {/* Right: Extracted Structured Fields */}
        <div className="flex flex-col rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--preview)] px-3 py-1.5">
            <span className="font-mono text-[11px] font-medium text-[var(--text)]">
              extracted_schema
            </span>
            <span className="text-[10px] font-mono text-[var(--text-subtle)] tabular-nums">
              {fields.length} fields
            </span>
          </div>

          <div className="p-2.5 flex flex-col gap-1.5">
            {viewMode === 'json' && (
              <div className="px-1.5 font-mono text-[11px] text-[var(--text-subtle)]">{'{'}</div>
            )}

            {fields.map((field) => {
              const isActive = activeId === field.id;
              const isMissing = field.value === null;
              return (
                <button
                  key={field.id}
                  ref={(el) => {
                    fieldRefs.current[field.id] = el;
                  }}
                  type="button"
                  onMouseEnter={() => setHoveredId(field.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId((cur) => (cur === field.id ? null : field.id))}
                  style={{
                    borderColor: isActive
                      ? isMissing
                        ? 'var(--text-subtle)'
                        : field.color
                      : 'var(--border)',
                    backgroundColor:
                      isActive && !isMissing ? `${field.color}10` : undefined,
                  }}
                  className={cn(
                    'w-full text-left rounded-lg border px-2.5 py-2 transition-all duration-150 cursor-pointer',
                    !isActive && 'bg-[var(--preview)] hover:bg-[var(--hover-bg)]'
                  )}
                >
                  {viewMode === 'form' ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: isMissing ? 'var(--text-subtle)' : field.color,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-medium text-[var(--text-muted)]">
                              {field.label}
                            </span>
                            <span className="text-[9px] font-mono text-[var(--text-subtle)]">
                              {field.type}
                            </span>
                          </div>
                          {isMissing ? (
                            <span className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                              <ShieldAlert className="h-3 w-3 text-amber-500" />
                              Not in input
                            </span>
                          ) : (
                            <div className="text-[12px] font-semibold text-[var(--text)] truncate">
                              {field.value}
                            </div>
                          )}
                        </div>
                      </div>

                      {field.confidence !== null && (
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                          {Math.round(field.confidence * 100)}%
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <div className="truncate">
                        <span className="text-[var(--text-muted)]">"{field.key}"</span>
                        <span className="text-[var(--text-subtle)]">: </span>
                        {isMissing ? (
                          <span className="text-[var(--text-subtle)] italic">null</span>
                        ) : (
                          <span className="font-semibold" style={{ color: field.color }}>
                            "{field.value}"
                          </span>
                        )}
                      </div>
                      {isMissing && (
                        <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-sans text-[9px] font-medium text-[var(--text-muted)]">
                          Not in input
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}

            {viewMode === 'json' && (
              <div className="px-1.5 font-mono text-[11px] text-[var(--text-subtle)]">{'}'}</div>
            )}
          </div>
        </div>
      </div>

      {/* Provenance Inspector Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 text-[11px]">
        {activeField ? (
          activeField.value === null ? (
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span>
                <strong className="text-[var(--text)]">{activeField.label}:</strong>{' '}
                {activeField.abstainReason}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: activeField.color }}
                />
                <span className="font-medium text-[var(--text)]">{activeField.label}</span>
                <span className="text-[var(--text-subtle)]">←</span>
                <code className="rounded bg-[var(--card)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text)] truncate">
                  "{activeField.sourceQuote}"
                </code>
              </div>
              <span className="font-mono text-[10px] tabular-nums text-emerald-600 dark:text-emerald-400">
                Verified span · {Math.round((activeField.confidence ?? 0) * 100)}% confidence
              </span>
            </div>
          )
        ) : (
          <span className="text-[var(--text-muted)]">
            Select a field to inspect extraction provenance or refusal reasoning.
          </span>
        )}
      </div>
    </div>
  );
};

export default function SourceMapDemo() {
  return <SourceMap />;
}
