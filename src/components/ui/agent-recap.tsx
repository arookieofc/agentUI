import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export type RecapSection = 'needs_you' | 'failed' | 'done';

export interface RecapItem {
  id: string;
  section: RecapSection;
  title: string;
  detail: string;
  time: string;
  source?: string;
  peakIndex?: number;
  agent: {
    name: string;
    variant: AgentMarkVariant;
    color: string;
  };
}

export interface NightPeak {
  index: number;
  time: string;
  value: number; // 0..100
  label?: string;
  tone?: 'accent' | 'amber' | 'rose' | 'emerald';
}

export interface AgentRecapProps {
  windowLabel?: string;
  items?: RecapItem[];
  className?: string;
}

const NIGHT_SERIES: NightPeak[] = [
  { index: 0, time: '23:00', value: 14 },
  { index: 1, time: '23:45', value: 22 },
  { index: 2, time: '00:30', value: 68, label: 'Nightly deps PR', tone: 'emerald' },
  { index: 3, time: '01:15', value: 30 },
  { index: 4, time: '02:00', value: 84, label: 'Schema lock gate', tone: 'amber' },
  { index: 5, time: '02:45', value: 42 },
  { index: 6, time: '03:30', value: 26 },
  { index: 7, time: '04:15', value: 76, label: 'Stripe 429 burst', tone: 'rose' },
  { index: 8, time: '05:00', value: 34 },
  { index: 9, time: '05:45', value: 58, label: 'Cache prewarm', tone: 'accent' },
  { index: 10, time: '06:30', value: 24 },
  { index: 11, time: '07:15', value: 18 },
];

const INITIAL_ITEMS: RecapItem[] = [
  {
    id: 'rc-1',
    section: 'needs_you',
    title: 'Approve prod index migration on invoices',
    detail: 'Staged & verified in 140ms on replica · waiting for your OK.',
    time: '02:00',
    source: 'Postgres',
    peakIndex: 4,
    agent: { name: 'Schema Bot', variant: 'grid', color: '#d97706' },
  },
  {
    id: 'rc-2',
    section: 'needs_you',
    title: 'Confirm $420 credit note for Acme Corp',
    detail: 'Drafted from SLA downtime window · Stripe draft ready.',
    time: '05:45',
    source: 'Stripe',
    peakIndex: 9,
    agent: { name: 'Billing Agent', variant: 'orbit', color: '#1d93d2' },
  },
  {
    id: 'rc-3',
    section: 'failed',
    title: 'Sync March metered usage batch #14',
    detail: 'Stripe API returned 429 after 3 retries · checkpoint saved.',
    time: '04:15',
    source: 'Stripe',
    peakIndex: 7,
    agent: { name: 'Usage Syncer', variant: 'shield', color: '#e11d48' },
  },
  {
    id: 'rc-4',
    section: 'done',
    title: 'Merged 3 zero-risk dependency patches',
    detail: 'All 186 CI checks green · deployed to staging.',
    time: '00:30',
    source: 'GitHub',
    peakIndex: 2,
    agent: { name: 'Dep Guard', variant: 'code', color: '#059669' },
  },
  {
    id: 'rc-5',
    section: 'done',
    title: 'Synced 6 triaged tickets & posted ops digest',
    detail: 'Linked PR #1425–1427 in Linear and posted summary to #ops-alerts.',
    time: '05:45',
    source: 'Linear',
    peakIndex: 9,
    agent: { name: 'Perf Scout', variant: 'spark', color: '#7c3aed' },
  },
  {
    id: 'rc-6',
    section: 'done',
    title: 'Posted morning latency brief to #ops-alerts',
    detail: 'Hit ratio improved from 81% to 96.4% before morning traffic.',
    time: '06:30',
    source: 'Slack',
    peakIndex: 10,
    agent: { name: 'Ops Notifier', variant: 'bot', color: '#059669' },
  },
];

function inferRecapSource(item: RecapItem): string {
  if (item.source) return item.source;
  const text = `${item.title} ${item.detail}`.toLowerCase();
  if (text.includes('stripe') || text.includes('credit')) return 'Stripe';
  if (text.includes('linear') || text.includes('ticket')) return 'Linear';
  if (text.includes('slack') || text.includes('#')) return 'Slack';
  if (text.includes('pr') || text.includes('merged') || text.includes('github')) return 'GitHub';
  return 'Postgres';
}

const TONE_COLOR: Record<NonNullable<NightPeak['tone']>, string> = {
  accent: '#1d93d2',
  amber: '#d97706',
  rose: '#e11d48',
  emerald: '#059669',
};

export const AgentRecap: React.FC<AgentRecapProps> = ({
  windowLabel = '23:00 → 07:30 · 8h 30m away',
  items: initialPropItems = INITIAL_ITEMS,
  className,
}) => {
  const [items, setItems] = useState<RecapItem[]>(initialPropItems);
  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});
  const [selectedPeak, setSelectedPeak] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const handleApprove = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, section: 'done', detail: 'Approved and completed right now.' }
          : item
      )
    );
  };

  const handleRetry = (id: string) => {
    setRetryingIds((prev) => ({ ...prev, [id]: true }));
    const t = window.setTimeout(() => {
      setRetryingIds((prev) => ({ ...prev, [id]: false }));
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, section: 'done', detail: 'Retried from checkpoint — synced cleanly.' }
            : item
        )
      );
    }, 1100);
    timersRef.current.push(t);
  };

  const handleDismiss = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleReset = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setItems(initialPropItems);
    setRetryingIds({});
    setSelectedPeak(null);
  };

  // Build compact overnight SVG activity chart
  const svgW = 680;
  const svgH = 112;
  const padX = 28;
  const baseY = 92;
  const pts = NIGHT_SERIES.map((p, idx) => {
    const x = padX + (idx / (NIGHT_SERIES.length - 1)) * (svgW - padX * 2);
    const y = baseY - (p.value / 100) * 62;
    return { ...p, x, y };
  });

  // Smooth cubic path through points
  const curvePath = pts.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = pts[i - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');
  const fillPath = `${curvePath} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;

  const visibleItems =
    selectedPeak === null
      ? items
      : items.filter((item) => item.peakIndex === selectedPeak);

  const sections: {
    key: RecapSection;
    title: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      key: 'needs_you',
      title: 'Needs you',
      icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />,
      accentClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    },
    {
      key: 'failed',
      title: 'Failed',
      icon: <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />,
      accentClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    },
    {
      key: 'done',
      title: 'Done',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />,
      accentClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    },
  ];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <span className="text-[13px] font-semibold text-[var(--text)] tracking-[-0.01em]">
            While you were away
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--muted-bg)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
            <Clock className="h-2.5 w-2.5" />
            {windowLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {selectedPeak !== null && (
            <button
              type="button"
              onClick={() => setSelectedPeak(null)}
              className="rounded-md border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent)] cursor-pointer"
            >
              Show all events
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Overnight Activity Chart with Labeled Event Peaks */}
      <div className="border-b border-[var(--border)] bg-[var(--preview)] px-4 pt-3 pb-2">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[106px] overflow-visible">
          <defs>
            <linearGradient id="recap-night-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d93d2" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1d93d2" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <line x1={padX} y1={baseY} x2={svgW - padX} y2={baseY} stroke="var(--border)" />
          <path d={fillPath} fill="url(#recap-night-grad)" />
          <path
            d={curvePath}
            fill="none"
            stroke="#1d93d2"
            strokeWidth={2}
            strokeLinecap="round"
          />

          {/* Labeled Event Peaks */}
          {pts.map((pt) => {
            if (!pt.label || !pt.tone) return null;
            const color = TONE_COLOR[pt.tone];
            const isSel = selectedPeak === pt.index;
            return (
              <g
                key={pt.index}
                onClick={() => setSelectedPeak(isSel ? null : pt.index)}
                className="cursor-pointer"
              >
                <line
                  x1={pt.x}
                  y1={pt.y}
                  x2={pt.x}
                  y2={baseY}
                  stroke={color}
                  strokeWidth={1}
                  strokeDasharray="2 3"
                  opacity={isSel ? 0.9 : 0.45}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSel ? 6 : 4.5}
                  fill="var(--card)"
                  stroke={color}
                  strokeWidth={2.4}
                />
                <text
                  x={pt.x}
                  y={pt.y - 11}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={isSel ? 700 : 600}
                  fill={color}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}

          {/* Time axis ticks */}
          {[pts[0], pts[4], pts[7], pts[11]].map((pt) => (
            <text
              key={`tick-${pt.index}`}
              x={pt.x}
              y={baseY + 14}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily="var(--font-mono)"
              fill="var(--text-subtle)"
            >
              {pt.time}
            </text>
          ))}
        </svg>
      </div>

      {/* 3-Section Board: Needs you / Failed / Done */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
        {sections.map((sec) => {
          const secItems = visibleItems.filter((i) => i.section === sec.key);
          return (
            <div key={sec.key} className="p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text)]">
                  {sec.icon}
                  <span>{sec.title}</span>
                </div>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums',
                    sec.accentClass
                  )}
                >
                  {secItems.length}
                </span>
              </div>

              {secItems.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border)] px-3 py-6 text-center text-[11px] text-[var(--text-subtle)]">
                  Nothing here
                </div>
              ) : (
                <div className="space-y-2">
                  {secItems.map((item) => {
                    const isRetrying = Boolean(retryingIds[item.id]);
                    const sourceSystem = inferRecapSource(item);
                    return (
                      <div
                        key={item.id}
                        className="rounded-[var(--radius-preview)] border border-[var(--border)] bg-[var(--preview)] p-2.5 transition-colors hover:bg-[var(--card)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <AgentPixelMark
                              variant={item.agent.variant}
                              color={item.agent.color}
                              size={12}
                              active={isRetrying}
                            />
                            <span className="text-[10.5px] font-medium text-[var(--text-muted)] truncate">
                              {item.agent.name}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-[var(--text-subtle)] tabular-nums shrink-0">
                            {item.time}
                          </span>
                        </div>

                        <div className="mt-1.5 text-[12px] font-medium text-[var(--text)] leading-snug">
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-relaxed">
                          {item.detail}
                        </p>

                        {/* Source System Badge & Inline Card Actions */}
                        <div className="mt-2.5 flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]">
                            <BrandLogo name={sourceSystem} size={14} />
                            <span>{sourceSystem}</span>
                          </span>
                          <div className="flex items-center justify-end gap-1">
                          {item.section === 'needs_you' && (
                            <button
                              type="button"
                              onClick={() => handleApprove(item.id)}
                              className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-medium cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              Approve
                            </button>
                          )}
                          {item.section === 'failed' && (
                            <button
                              type="button"
                              disabled={isRetrying}
                              onClick={() => handleRetry(item.id)}
                              className="aui-btn-primary inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-medium disabled:opacity-60 cursor-pointer"
                            >
                              {isRetrying ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3 w-3" />
                              )}
                              {isRetrying ? 'Retrying...' : 'Retry'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDismiss(item.id)}
                            className="inline-flex items-center gap-0.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[10.5px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            Dismiss
                          </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function AgentRecapDemo() {
  return (
    <div className="w-full max-w-[780px] mx-auto">
      <AgentRecap />
    </div>
  );
}
