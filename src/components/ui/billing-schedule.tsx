import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Percent,
  Plus,
  Trash2,
  ShieldCheck,
  Repeat2,
  Clock,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { cn, formatCost } from '../../lib/utils';

export type BillingCadence = 'monthly' | 'quarterly' | 'annually' | 'one-time';
export type BillingTiming = 'advance' | 'arrears';

export interface BillingLineItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  cadence: BillingCadence;
  timing: BillingTiming;
}

export interface BillingPhase {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  durationMonths: number;
  discountPercent: number;
  minimumSpend: number;
  items: BillingLineItem[];
}

export interface BillingScheduleProps {
  value: BillingPhase;
  onChange: (next: BillingPhase) => void;
  className?: string;
}

const CADENCE_LABELS: Record<BillingCadence, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annually: 'Annually',
  'one-time': 'One-time',
};

const DURATION_PRESETS = [3, 6, 12, 24];

function addMonthsIso(isoDate: string, months: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setMonth(d.getMonth() + months);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function cyclesInPhase(cadence: BillingCadence, durationMonths: number): number {
  switch (cadence) {
    case 'monthly':
      return Math.max(1, durationMonths);
    case 'quarterly':
      return Math.max(1, Math.ceil(durationMonths / 3));
    case 'annually':
      return Math.max(1, Math.ceil(durationMonths / 12));
    case 'one-time':
      return 1;
  }
}

export const BillingSchedule: React.FC<BillingScheduleProps> = ({
  value,
  onChange,
  className,
}) => {
  const endDate = useMemo(
    () => addMonthsIso(value.startDate, value.durationMonths),
    [value.startDate, value.durationMonths]
  );

  const summary = useMemo(() => {
    let grossSubtotal = 0;
    let advanceTotal = 0;
    let arrearsTotal = 0;

    for (const item of value.items) {
      const cycles = cyclesInPhase(item.cadence, value.durationMonths);
      const lineTotal = Math.max(0, item.quantity) * Math.max(0, item.unitPrice) * cycles;
      grossSubtotal += lineTotal;
      if (item.timing === 'advance') {
        advanceTotal += lineTotal;
      } else {
        arrearsTotal += lineTotal;
      }
    }

    const clampedDiscount = Math.min(100, Math.max(0, value.discountPercent));
    const discountAmount = grossSubtotal * (clampedDiscount / 100);
    const discountedSubtotal = grossSubtotal - discountAmount;
    const minimumFloor = Math.max(0, value.minimumSpend);
    const minSpendAdjustment = Math.max(0, minimumFloor - discountedSubtotal);
    const finalTotal = discountedSubtotal + minSpendAdjustment;
    const monthlyEffective = value.durationMonths > 0 ? finalTotal / value.durationMonths : finalTotal;

    return {
      grossSubtotal,
      discountAmount,
      discountedSubtotal,
      minSpendAdjustment,
      finalTotal,
      monthlyEffective,
      advanceTotal,
      arrearsTotal,
    };
  }, [value]);

  const updateItem = (id: string, patch: Partial<BillingLineItem>) => {
    onChange({
      ...value,
      items: value.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const removeItem = (id: string) => {
    onChange({
      ...value,
      items: value.items.filter((item) => item.id !== id),
    });
  };

  const addItem = () => {
    const newItem: BillingLineItem = {
      id: `item-${Date.now().toString(36)}`,
      name: 'Dedicated Inference Nodes',
      quantity: 1,
      unitPrice: 450,
      cadence: 'monthly',
      timing: 'advance',
    };
    onChange({
      ...value,
      items: [...value.items, newItem],
    });
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Receipt className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--text)] truncate">
                {value.name}
              </span>
              <span className="rounded-full bg-[var(--muted-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] tabular-nums">
                {value.durationMonths} mo
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {formatShortDate(value.startDate)} → {formatShortDate(endDate)}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-subtle)] font-medium">
            Phase Total
          </div>
          <div className="text-[15px] font-semibold text-[var(--text)] tabular-nums">
            {formatCost(summary.finalTotal)}
          </div>
        </div>
      </div>

      {/* Phase timing controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-[var(--border)] px-4 py-3 bg-[var(--preview)]">
        <label className="block">
          <span className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Calendar className="h-3 w-3" />
            Start date
          </span>
          <input
            type="date"
            value={value.startDate}
            onChange={(e) => onChange({ ...value, startDate: e.target.value })}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] text-[var(--text)] tabular-nums outline-none transition focus:border-[var(--accent)]"
          />
        </label>

        <div>
          <span className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Clock className="h-3 w-3" />
            Phase duration
          </span>
          <div className="flex items-center gap-1">
            {DURATION_PRESETS.map((months) => {
              const active = value.durationMonths === months;
              return (
                <button
                  key={months}
                  type="button"
                  onClick={() => onChange({ ...value, durationMonths: months })}
                  className={cn(
                    'flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium tabular-nums transition',
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                  )}
                >
                  {months}m
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Line items */}
      <div className="px-4 py-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Line Items ({value.items.length})
          </span>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
          >
            <Plus className="h-3 w-3" />
            Add item
          </button>
        </div>

        <div className="space-y-2">
          {value.items.map((item) => {
            const cycles = cyclesInPhase(item.cadence, value.durationMonths);
            const itemSubtotal = Math.max(0, item.quantity) * Math.max(0, item.unitPrice) * cycles;
            return (
              <div
                key={item.id}
                className="group rounded-xl border border-[var(--border)] bg-[var(--panel)] p-2.5 transition hover:border-[var(--focus-ring)]"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                    aria-label="Product name"
                    className="min-w-0 flex-1 bg-transparent text-[12.5px] font-medium text-[var(--text)] outline-none placeholder:text-[var(--text-subtle)]"
                    placeholder="Product or usage tier"
                  />
                  <span className="text-[12.5px] font-semibold text-[var(--text)] tabular-nums shrink-0">
                    {formatCost(itemSubtotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-md p-1 text-[var(--text-subtle)] opacity-70 transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {/* Qty & Unit price */}
                  <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px]">
                    <span className="text-[var(--text-subtle)] mr-1">Qty</span>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, { quantity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-10 bg-transparent text-right font-medium text-[var(--text)] tabular-nums outline-none"
                    />
                  </div>

                  <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px]">
                    <span className="text-[var(--text-subtle)] mr-0.5">$</span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(item.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-16 bg-transparent text-right font-medium text-[var(--text)] tabular-nums outline-none"
                    />
                  </div>

                  {/* Cadence */}
                  <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] text-[var(--text-muted)]">
                    <Repeat2 className="h-3 w-3 text-[var(--text-subtle)]" />
                    <select
                      value={item.cadence}
                      onChange={(e) =>
                        updateItem(item.id, { cadence: e.target.value as BillingCadence })
                      }
                      aria-label="Repeat cadence"
                      className="bg-transparent font-medium text-[var(--text)] outline-none cursor-pointer"
                    >
                      {(Object.keys(CADENCE_LABELS) as BillingCadence[]).map((c) => (
                        <option key={c} value={c} className="bg-[var(--card)] text-[var(--text)]">
                          {CADENCE_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Timing pill toggle */}
                  <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5 text-[10.5px]">
                    {(['advance', 'arrears'] as BillingTiming[]).map((timing) => {
                      const active = item.timing === timing;
                      return (
                        <button
                          key={timing}
                          type="button"
                          onClick={() => updateItem(item.id, { timing })}
                          className={cn(
                            'rounded-md px-2 py-0.5 font-medium transition',
                            active
                              ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                          )}
                        >
                          {timing === 'advance' ? 'In advance' : 'In arrears'}
                        </button>
                      );
                    })}
                  </div>

                  <span className="ml-auto text-[10.5px] text-[var(--text-subtle)] tabular-nums">
                    ×{cycles} {cycles === 1 ? 'cycle' : 'cycles'}
                  </span>
                </div>
              </div>
            );
          })}

          {value.items.length === 0 && (
            <div className="rounded-xl border border-dashed border-[var(--border)] py-5 text-center text-[12px] text-[var(--text-muted)]">
              No billing items yet. Click “Add item” to build this phase.
            </div>
          )}
        </div>

        {/* Discount & Minimum Spend */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--text-muted)]">
              <Percent className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
              Phase discount
            </span>
            <div className="inline-flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={value.discountPercent}
                onChange={(e) =>
                  onChange({
                    ...value,
                    discountPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="w-12 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-right text-[12px] font-semibold text-[var(--text)] tabular-nums outline-none focus:border-[var(--accent)]"
              />
              <span className="text-[11px] text-[var(--text-subtle)]">%</span>
            </div>
          </label>

          <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--preview)] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--text-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
              Minimum spend
            </span>
            <div className="inline-flex items-center gap-1">
              <span className="text-[11px] text-[var(--text-subtle)]">$</span>
              <input
                type="number"
                min={0}
                step={500}
                value={value.minimumSpend}
                onChange={(e) =>
                  onChange({
                    ...value,
                    minimumSpend: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-right text-[12px] font-semibold text-[var(--text)] tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
          </label>
        </div>
      </div>

      {/* Live Totals Footer */}
      <div className="border-t border-[var(--border)] bg-[var(--panel)] px-4 py-3 space-y-1.5">
        <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
          <span>Gross subtotal</span>
          <span className="tabular-nums font-medium text-[var(--text)]">
            {formatCost(summary.grossSubtotal)}
          </span>
        </div>

        {summary.discountAmount > 0 && (
          <div className="flex items-center justify-between text-[12px] text-emerald-600 dark:text-emerald-400">
            <span>Volume discount ({value.discountPercent}%)</span>
            <span className="tabular-nums font-medium">−{formatCost(summary.discountAmount)}</span>
          </div>
        )}

        {summary.minSpendAdjustment > 0 && (
          <div className="flex items-center justify-between text-[12px] text-amber-600 dark:text-amber-400">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Minimum spend commitment floor
            </span>
            <span className="tabular-nums font-medium">+{formatCost(summary.minSpendAdjustment)}</span>
          </div>
        )}

        <div className="my-1.5 border-t border-[var(--border)]" />

        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-[12.5px] font-semibold text-[var(--text)]">
              Committed total
            </span>
            <span className="ml-2 text-[11px] text-[var(--text-muted)] tabular-nums">
              ≈ {formatCost(summary.monthlyEffective)}/mo
            </span>
          </div>
          <span className="text-[16px] font-semibold text-[var(--text)] tabular-nums">
            {formatCost(summary.finalTotal)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[10.5px] text-[var(--text-subtle)] tabular-nums">
          <span>In advance: {formatCost(summary.advanceTotal)}</span>
          <span>•</span>
          <span>In arrears: {formatCost(summary.arrearsTotal)}</span>
        </div>
      </div>
    </div>
  );
};

const INITIAL_PHASE: BillingPhase = {
  id: 'phase-1',
  name: 'Phase 1 · Enterprise Ramp',
  startDate: '2026-04-01',
  durationMonths: 12,
  discountPercent: 15,
  minimumSpend: 18000,
  items: [
    {
      id: 'item-platform',
      name: 'Agent Orchestration Platform',
      quantity: 1,
      unitPrice: 1200,
      cadence: 'monthly',
      timing: 'advance',
    },
    {
      id: 'item-tokens',
      name: 'Metered Token Pool (100M)',
      quantity: 2,
      unitPrice: 650,
      cadence: 'quarterly',
      timing: 'arrears',
    },
    {
      id: 'item-onboarding',
      name: 'SOC2 & SSO Onboarding',
      quantity: 1,
      unitPrice: 2400,
      cadence: 'one-time',
      timing: 'advance',
    },
  ],
};

export default function BillingScheduleDemo() {
  const [phase, setPhase] = useState<BillingPhase>(INITIAL_PHASE);

  return (
    <div className="w-full max-w-[600px] mx-auto">
      <BillingSchedule value={phase} onChange={setPhase} />
    </div>
  );
}
