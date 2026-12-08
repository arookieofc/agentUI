import React, { useState, useEffect } from 'react';
import {
  Layers,
  Minimize2,
  Play,
  Pause,
  RotateCcw,
  Plus,
  ChevronDown,
  ChevronRight,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { cn, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface CompactionTurn {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  label: string;
  tokens: number;
  bucket: 'old' | 'recent';
}

export interface ContextCompactionProps {
  maxTokens?: number;
  systemTokens?: number;
  toolsTokens?: number;
  filesTokens?: number;
  initialTurns?: CompactionTurn[];
  className?: string;
}

const INITIAL_TURNS: CompactionTurn[] = [
  { id: 't1', role: 'user', label: 'Audit billing webhook retries and idempotency keys', tokens: 6400, bucket: 'old' },
  { id: 't2', role: 'tool', label: 'grep_search("stripe.webhooks") → 42 matches', tokens: 12800, bucket: 'old' },
  { id: 't3', role: 'assistant', label: 'Identified missing dedupe table lock on replay path', tokens: 9600, bucket: 'old' },
  { id: 't4', role: 'tool', label: 'read_file("src/billing/webhook-handler.ts")', tokens: 14200, bucket: 'old' },
  { id: 't5', role: 'assistant', label: 'Drafted migration + advisory lock patch', tokens: 11400, bucket: 'old' },
  { id: 't6', role: 'user', label: 'Also check edge case when two events share invoice_id', tokens: 4800, bucket: 'recent' },
  { id: 't7', role: 'assistant', label: 'Updating lock key to composite (event_id, invoice_id)…', tokens: 9200, bucket: 'recent' },
];

const EXTRA_TURN_POOL: Array<{ role: 'user' | 'assistant' | 'tool'; label: string; tokens: number }> = [
  { role: 'tool', label: 'run_tests("billing/webhook.spec.ts") → 18 passed', tokens: 7400 },
  { role: 'assistant', label: 'Refining exponential backoff jitter bounds', tokens: 6200 },
  { role: 'user', label: 'Emit structured OpenTelemetry span on duplicate drop', tokens: 4100 },
  { role: 'tool', label: 'read_file("src/telemetry/spans.ts")', tokens: 8300 },
];

export const ContextCompaction: React.FC<ContextCompactionProps> = ({
  maxTokens = 128_000,
  systemTokens = 8_200,
  toolsTokens = 11_400,
  filesTokens = 18_600,
  initialTurns = INITIAL_TURNS,
  className,
}) => {
  const [turns, setTurns] = useState<CompactionTurn[]>(initialTurns);
  const [summaryBlock, setSummaryBlock] = useState<{
    foldedCount: number;
    tokens: number;
    reclaimed: number;
    notes: string[];
  } | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [autoFill, setAutoFill] = useState(false);
  const [isCompacting, setIsCompacting] = useState(false);
  const [turnCounter, setTurnCounter] = useState(0);

  const oldTurns = turns.filter((t) => t.bucket === 'old');
  const recentTurns = turns.filter((t) => t.bucket === 'recent');

  const oldTokens =
    oldTurns.reduce((acc, t) => acc + t.tokens, 0) + (summaryBlock ? summaryBlock.tokens : 0);
  const recentTokens = recentTurns.reduce((acc, t) => acc + t.tokens, 0);
  const usedTokens = systemTokens + toolsTokens + filesTokens + oldTokens + recentTokens;
  const pct = Math.min(100, (usedTokens / maxTokens) * 100);
  const isWarning = pct >= 80;

  const addTurn = () => {
    setTurns((prev) => {
      const template = EXTRA_TURN_POOL[turnCounter % EXTRA_TURN_POOL.length];
      // Demote oldest recent turn to old if more than 2 recent
      const recentList = prev.filter((t) => t.bucket === 'recent');
      const demoteId = recentList.length >= 2 ? recentList[0].id : null;
      const updated = prev.map((t) =>
        t.id === demoteId ? { ...t, bucket: 'old' as const } : t
      );
      return [
        ...updated,
        {
          id: `t-extra-${Date.now()}-${turnCounter}`,
          role: template.role,
          label: template.label,
          tokens: template.tokens,
          bucket: 'recent',
        },
      ];
    });
    setTurnCounter((c) => c + 1);
  };

  useEffect(() => {
    if (!autoFill) return;
    if (usedTokens >= maxTokens * 0.94) {
      setAutoFill(false);
      return;
    }
    const id = window.setInterval(() => {
      addTurn();
    }, 1150);
    return () => window.clearInterval(id);
  }, [autoFill, usedTokens, maxTokens, turnCounter]);

  const handleCompact = () => {
    if (oldTurns.length === 0 || isCompacting) return;
    setAutoFill(false);
    setIsCompacting(true);
    const oldSum = oldTurns.reduce((acc, t) => acc + t.tokens, 0);
    const compressedTokens = Math.max(1_600, Math.round(oldSum * 0.065));

    window.setTimeout(() => {
      setSummaryBlock((prev) => ({
        foldedCount: (prev?.foldedCount ?? 0) + oldTurns.length,
        tokens: (prev?.tokens ?? 0) + compressedTokens,
        reclaimed: (prev?.reclaimed ?? 0) + (oldSum - compressedTokens),
        notes: [
          'Webhook handler missing advisory lock on duplicate invoice replay.',
          'Added migration 0043 + composite lock key (event_id, invoice_id).',
          'All existing idempotency fixtures verified; recent turns preserved verbatim.',
        ],
      }));
      setTurns((prev) => prev.filter((t) => t.bucket === 'recent'));
      setIsCompacting(false);
    }, 380);
  };

  const handleReset = () => {
    setAutoFill(false);
    setIsCompacting(false);
    setTurns(initialTurns);
    setSummaryBlock(null);
    setSummaryOpen(false);
    setTurnCounter(0);
  };

  const segments = [
    { key: 'system', label: 'System', tokens: systemTokens, color: '#64748b' },
    { key: 'tools', label: 'Tools', tokens: toolsTokens, color: '#8b5cf6' },
    { key: 'files', label: 'Files', tokens: filesTokens, color: '#d97706' },
    { key: 'old', label: summaryBlock && oldTurns.length === 0 ? 'Summary' : 'Old turns', tokens: oldTokens, color: '#ec4899' },
    { key: 'recent', label: 'Recent', tokens: recentTokens, color: '#1d93d2' },
  ];

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20">
            <AgentPixelMark variant="orbit" color="#1d93d2" size={15} active={autoFill || isCompacting} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[13.5px] font-semibold tracking-tight text-[var(--text)]">
                Context Compaction
              </h3>
              {isWarning && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10.5px] font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3 w-3" />
                  Near limit
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {formatCompactNumber(usedTokens)} / {formatCompactNumber(maxTokens)} tokens ({pct.toFixed(1)}%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoFill((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors cursor-pointer',
              autoFill
                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            {autoFill ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            Auto-fill
          </button>

          <button
            type="button"
            disabled={oldTurns.length === 0 || isCompacting}
            onClick={handleCompact}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition-all',
              oldTurns.length > 0 && !isCompacting
                ? 'aui-btn-primary cursor-pointer'
                : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            <Minimize2 className="h-3 w-3" />
            {isCompacting ? 'Compacting…' : 'Compact now'}
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset context"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Segmented Token Bar */}
      <div className="p-4 space-y-3">
        <div>
          <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-[var(--muted-bg)] flex gap-[2px] p-[2px]">
            {segments.map((seg) => {
              const widthPct = (seg.tokens / maxTokens) * 100;
              if (widthPct <= 0.2) return null;
              return (
                <div
                  key={seg.key}
                  style={{ width: `${widthPct}%`, backgroundColor: seg.color }}
                  title={`${seg.label}: ${formatCompactNumber(seg.tokens)} tokens`}
                  className={cn(
                    'h-full rounded-full transition-all duration-500 ease-out',
                    seg.key === 'old' && isCompacting && 'opacity-40 animate-pulse'
                  )}
                />
              );
            })}
            {/* 80% compaction threshold tick */}
            <div
              style={{ left: '80%' }}
              title="80% auto-compaction threshold"
              className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-amber-500/70"
            />
          </div>

          {/* Segment legend */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              {segments.map((seg) => (
                <span key={seg.key} className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span>{seg.label}</span>
                  <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-subtle)]">
                    {formatCompactNumber(seg.tokens)}
                  </span>
                </span>
              ))}
            </div>
            <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-subtle)]">
              Free: {formatCompactNumber(Math.max(0, maxTokens - usedTokens))}
            </span>
          </div>
        </div>

        {/* Reclaimed banner */}
        {summaryBlock && (
          <div className="rounded-[var(--radius-preview)] border border-emerald-500/30 bg-emerald-500/[0.06] overflow-hidden animate-aui-fade-up">
            <button
              type="button"
              onClick={() => setSummaryOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="truncate text-[12px] font-medium text-[var(--text)]">
                  Compacted summary ({summaryBlock.foldedCount} older turns →{' '}
                  <span className="font-mono tabular-nums">{formatCompactNumber(summaryBlock.tokens)}</span>)
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  +{formatCompactNumber(summaryBlock.reclaimed)} freed
                </span>
                {summaryOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
              </div>
            </button>

            {summaryOpen && (
              <div className="border-t border-emerald-500/20 px-3 py-2 space-y-1 text-[11.5px] text-[var(--text-muted)]">
                {summaryBlock.notes.map((n, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-500">•</span>
                    <span>{n}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Turn stack */}
        <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
          <div className="flex items-center justify-between px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Layers className="h-3 w-3" />
              Active conversation turns ({turns.length})
            </span>
            <button
              type="button"
              onClick={addTurn}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Add turn
            </button>
          </div>

          <div className="aui-scroll max-h-[210px] overflow-y-auto divide-y divide-[var(--border)]/60">
            {turns.map((turn) => {
              const isOld = turn.bucket === 'old';
              return (
                <div
                  key={turn.id}
                  className={cn(
                    'flex items-center justify-between gap-2 px-3 py-2 text-[12px] transition-all duration-300',
                    isOld && isCompacting && 'opacity-30 scale-[0.98]',
                    !isOld && 'bg-[var(--accent-soft)]/35'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'h-2 w-2 shrink-0 rounded-full',
                        isOld ? 'bg-[#ec4899]' : 'bg-[#1d93d2]'
                      )}
                    />
                    <span className="shrink-0 rounded bg-[var(--muted-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      {turn.role}
                    </span>
                    <span className="truncate text-[var(--text)]">{turn.label}</span>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <span className="text-[10px] text-[var(--text-subtle)]">
                      {isOld ? 'compactable' : 'pinned recent'}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {formatCompactNumber(turn.tokens)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ContextCompactionDemo() {
  return (
    <div className="w-full max-w-[680px] mx-auto">
      <ContextCompaction />
    </div>
  );
}
