import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Search,
  X,
} from 'lucide-react';
import { cn, formatCost, formatDuration } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';
import { BrandLogo, resolveBrandKey } from '../../lib/brand-logos';

export type NetworkCallKind = 'llm' | 'tool';

export interface RetryAttempt {
  attempt: number;
  status: number | string;
  delayMs: number;
  reason: string;
}

export interface NetworkCallEntry {
  id: string;
  name: string;
  kind: NetworkCallKind;
  provider: string;
  statusCode: number;
  ok: boolean;
  startMs: number;
  durationMs: number;
  costUsd: number;
  tokens?: number;
  request: Record<string, unknown>;
  response: Record<string, unknown>;
  retries: RetryAttempt[];
}

export interface ToolCallsNetworkProps {
  entries?: NetworkCallEntry[];
  className?: string;
}

const DEFAULT_ENTRIES: NetworkCallEntry[] = [
  {
    id: 'net-1',
    name: 'claude-3.7-sonnet · plan',
    kind: 'llm',
    provider: 'anthropic',
    statusCode: 200,
    ok: true,
    startMs: 0,
    durationMs: 780,
    costUsd: 0.0184,
    tokens: 3420,
    request: {
      model: 'claude-3-7-sonnet',
      temperature: 0.1,
      messages: [{ role: 'user', content: 'Audit Q1 churn drivers and draft memo.' }],
    },
    response: {
      stop_reason: 'tool_use',
      tool_calls: ['sql_query', 'search_kb'],
      usage: { input_tokens: 2890, output_tokens: 530 },
    },
    retries: [],
  },
  {
    id: 'net-2',
    name: 'sql_query · churn_cohorts',
    kind: 'tool',
    provider: 'postgres-ro',
    statusCode: 200,
    ok: true,
    startMs: 810,
    durationMs: 320,
    costUsd: 0.0002,
    request: {
      query: 'SELECT cohort, churn_pct FROM billing_cohorts WHERE quarter = $1',
      params: ['2026-Q1'],
    },
    response: {
      rows: [
        { cohort: 'SMB', churn_pct: 4.8 },
        { cohort: 'Enterprise', churn_pct: 1.1 },
      ],
      rowCount: 2,
    },
    retries: [],
  },
  {
    id: 'net-3',
    name: 'search_kb · renewal_notes',
    kind: 'tool',
    provider: 'vector-db',
    statusCode: 429,
    ok: false,
    startMs: 820,
    durationMs: 690,
    costUsd: 0.0001,
    request: {
      index: 'cs_renewals',
      query: 'Q1 cancellation reasons pricing seats',
      topK: 8,
    },
    response: {
      error: 'rate_limit_exceeded',
      message: 'Quota exceeded for namespace cs_renewals',
      retry_after_ms: 400,
    },
    retries: [
      { attempt: 1, status: 429, delayMs: 200, reason: 'Rate limit burst threshold hit' },
      { attempt: 2, status: 429, delayMs: 400, reason: 'Retry-After header still active' },
    ],
  },
  {
    id: 'net-4',
    name: 'search_kb · renewal_notes (retry)',
    kind: 'tool',
    provider: 'vector-db',
    statusCode: 200,
    ok: true,
    startMs: 1560,
    durationMs: 260,
    costUsd: 0.0002,
    request: {
      index: 'cs_renewals',
      query: 'Q1 cancellation reasons pricing seats',
      topK: 8,
      idempotencyKey: 'kb_882a',
    },
    response: {
      hits: 8,
      topScore: 0.93,
      snippet: 'Primary theme: seat under-utilization on annual Starter plans.',
    },
    retries: [
      { attempt: 1, status: 200, delayMs: 0, reason: 'Succeeded via fallback replica' },
    ],
  },
  {
    id: 'net-5',
    name: 'gpt-5-mini · classify_themes',
    kind: 'llm',
    provider: 'openai',
    statusCode: 200,
    ok: true,
    startMs: 1850,
    durationMs: 540,
    costUsd: 0.0031,
    tokens: 4180,
    request: {
      model: 'gpt-5-mini',
      response_format: { type: 'json_schema' },
      items: 8,
    },
    response: {
      themes: [
        { label: 'Seat utilization', share: 0.44 },
        { label: 'Missing SSO tier', share: 0.31 },
      ],
    },
    retries: [],
  },
  {
    id: 'net-6',
    name: 'claude-3.7-sonnet · synthesize',
    kind: 'llm',
    provider: 'anthropic',
    statusCode: 200,
    ok: true,
    startMs: 2420,
    durationMs: 1490,
    costUsd: 0.0412,
    tokens: 6890,
    request: {
      model: 'claude-3-7-sonnet',
      max_tokens: 1800,
      context_sources: ['sql_query', 'search_kb', 'classify_themes'],
    },
    response: {
      stop_reason: 'end_turn',
      memo_sections: 4,
      usage: { input_tokens: 5120, output_tokens: 1770 },
    },
    retries: [],
  },
];

type FilterTab = 'all' | 'llm' | 'tool' | 'errors';
type SortKey = 'name' | 'status' | 'duration' | 'cost' | 'start';
type InspectorTab = 'request' | 'response' | 'retries';

export const ToolCallsNetwork: React.FC<ToolCallsNetworkProps> = ({
  entries = DEFAULT_ENTRIES,
  className,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('start');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedId, setSelectedId] = useState<string | null>('net-3');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('response');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const totalRunMs = useMemo(
    () => Math.max(...entries.map((e) => e.startMs + e.durationMs), 100),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((e) => {
        if (filter === 'llm' && e.kind !== 'llm') return false;
        if (filter === 'tool' && e.kind !== 'tool') return false;
        if (filter === 'errors' && e.ok) return false;
        if (q && !`${e.name} ${e.provider} ${e.statusCode}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
        else if (sortKey === 'status') cmp = a.statusCode - b.statusCode;
        else if (sortKey === 'duration') cmp = a.durationMs - b.durationMs;
        else if (sortKey === 'cost') cmp = a.costUsd - b.costUsd;
        else cmp = a.startMs - b.startMs;
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [entries, filter, query, sortKey, sortDir]);

  const selectedEntry = entries.find((e) => e.id === selectedId) ?? null;

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const totalCost = entries.reduce((a, e) => a + e.costUsd, 0);
  const errorCount = entries.filter((e) => !e.ok).length;

  const handleCopyInspector = () => {
    if (!selectedEntry) return;
    const payload =
      inspectorTab === 'request'
        ? selectedEntry.request
        : inspectorTab === 'response'
          ? selectedEntry.response
          : selectedEntry.retries;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(JSON.stringify(payload, null, 2)).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1200);
  };

  const SortIndicator = ({ col }: { col: SortKey }) =>
    sortKey === col ? (
      sortDir === 'asc' ? (
        <ArrowUp className="h-3 w-3 text-[#1d93d2]" />
      ) : (
        <ArrowDown className="h-3 w-3 text-[#1d93d2]" />
      )
    ) : null;

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-4 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] border border-[var(--border)]">
            <AgentPixelMark variant="code" size={14} color="#1d93d2" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--text)] tracking-tight">
              Tool Calls Network
            </h3>
            <p className="text-[10.5px] font-mono text-[var(--text-muted)] tabular-nums">
              {entries.length} requests · {formatDuration(totalRunMs)} · {formatCost(totalCost)}
            </p>
          </div>
        </div>

        {/* Filter Chips + Search */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All', count: entries.length },
              { id: 'llm', label: 'LLM', count: entries.filter((e) => e.kind === 'llm').length },
              { id: 'tool', label: 'Tools', count: entries.filter((e) => e.kind === 'tool').length },
              { id: 'errors', label: 'Errors', count: errorCount },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer tabular-nums',
                filter === chip.id
                  ? chip.id === 'errors'
                    ? 'border-rose-500/50 bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    : 'border-[var(--text)] bg-[var(--text)] text-[var(--primary-fg)]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <span>{chip.label}</span>
              <span className="opacity-70">{chip.count}</span>
            </button>
          ))}

          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[var(--text-subtle)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter…"
              className="w-28 sm:w-32 rounded-lg border border-[var(--border)] bg-[var(--card)] pl-6 pr-2 py-1 text-[11px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-soft)]"
            />
          </div>
        </div>
      </div>

      {/* Network Table */}
      <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto aui-scroll">
          <table className="w-full border-collapse text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--preview)] text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2 pl-3 pr-2">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text)]"
                  >
                    Name <SortIndicator col="name" />
                  </button>
                </th>
                <th className="py-2 px-2 w-[72px]">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text)]"
                  >
                    Status <SortIndicator col="status" />
                  </button>
                </th>
                <th className="py-2 px-2 w-[76px] text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('duration')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text)]"
                  >
                    Duration <SortIndicator col="duration" />
                  </button>
                </th>
                <th className="py-2 px-2 w-[74px] text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('cost')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text)]"
                  >
                    Cost <SortIndicator col="cost" />
                  </button>
                </th>
                <th className="py-2 pl-2 pr-3 w-[124px] hidden sm:table-cell">
                  <button
                    type="button"
                    onClick={() => toggleSort('start')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text)]"
                  >
                    Waterfall <SortIndicator col="start" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const isSelected = selectedId === row.id;
                const leftPct = (row.startMs / totalRunMs) * 100;
                const widthPct = Math.max(3, (row.durationMs / totalRunMs) * 100);
                const barColor = !row.ok
                  ? '#e11d48'
                  : row.kind === 'llm'
                    ? '#7c3aed'
                    : '#1d93d2';

                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedId(row.id)}
                    className={cn(
                      'border-b last:border-b-0 border-[var(--border)] transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-[var(--hover-bg)]',
                      !row.ok && !isSelected && 'bg-rose-500/[0.04]'
                    )}
                  >
                    <td className="py-2 pl-3 pr-2 max-w-[220px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <BrandLogo
                          name={resolveBrandKey(row.name) ? row.name : row.provider}
                          size={14}
                          className="text-[var(--text)]"
                        />
                        <span
                          className={cn(
                            'rounded px-1 py-0.5 font-mono text-[9px] font-bold uppercase shrink-0',
                            row.kind === 'llm'
                              ? 'bg-violet-500/12 text-violet-600 dark:text-violet-400'
                              : 'bg-[var(--accent-soft)] text-[#1d93d2]'
                          )}
                        >
                          {row.kind}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-[var(--text)] truncate">
                          {row.name}
                        </span>
                      </div>
                    </td>

                    <td className="py-2 px-2 font-mono text-[11px] tabular-nums">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                          row.ok
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {row.statusCode}
                      </span>
                    </td>

                    <td className="py-2 px-2 text-right font-mono text-[11px] tabular-nums text-[var(--text)]">
                      {formatDuration(row.durationMs)}
                    </td>

                    <td className="py-2 px-2 text-right font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {formatCost(row.costUsd)}
                    </td>

                    <td className="py-2 pl-2 pr-3 hidden sm:table-cell">
                      <div className="relative h-2.5 w-full rounded-full bg-[var(--muted-bg)] overflow-hidden">
                        <div
                          className="absolute top-0.5 bottom-0.5 rounded-full"
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 text-center text-[11.5px] text-[var(--text-muted)]"
                  >
                    No calls match the active filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row Inspector Drawer */}
      {selectedEntry && (
        <div className="mt-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] overflow-hidden animate-aui-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--preview)] px-3 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <BrandLogo
                name={
                  resolveBrandKey(selectedEntry.name)
                    ? selectedEntry.name
                    : selectedEntry.provider
                }
                size={14}
                className="text-[var(--text)]"
              />
              <span className="font-mono text-[11px] font-semibold text-[var(--text)] truncate">
                {selectedEntry.name}
              </span>
              <span className="font-mono text-[10px] text-[var(--text-subtle)]">
                {selectedEntry.provider} · @{selectedEntry.startMs}ms
              </span>
            </div>

            <div className="flex items-center gap-1">
              {(['request', 'response', 'retries'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setInspectorTab(tab)}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10.5px] font-medium capitalize transition-colors cursor-pointer',
                    inspectorTab === tab
                      ? 'bg-[var(--card)] text-[var(--text)] shadow-xs border border-[var(--border)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  )}
                >
                  {tab}
                  {tab === 'retries' && selectedEntry.retries.length > 0 && (
                    <span className="ml-1 rounded-full bg-amber-500/15 px-1 text-[9.5px] text-amber-600 dark:text-amber-400 tabular-nums">
                      {selectedEntry.retries.length}
                    </span>
                  )}
                </button>
              ))}

              <button
                type="button"
                onClick={handleCopyInspector}
                className="ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] cursor-pointer"
                title="Copy JSON"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-500" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--hover-bg)] cursor-pointer"
                aria-label="Close inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 max-h-[175px] overflow-auto aui-scroll">
            {inspectorTab === 'retries' ? (
              selectedEntry.retries.length === 0 ? (
                <div className="text-[11px] text-[var(--text-muted)]">
                  0 retries — succeeded on initial attempt in{' '}
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {formatDuration(selectedEntry.durationMs)}
                  </span>
                  .
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {selectedEntry.retries.map((r) => (
                    <div
                      key={r.attempt}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[var(--text)] tabular-nums">
                          Attempt #{r.attempt}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                            r.status === 200
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          )}
                        >
                          HTTP {r.status}
                        </span>
                        <span className="text-[var(--text-muted)]">{r.reason}</span>
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-[var(--text-subtle)]">
                        backoff {r.delayMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <pre className="m-0 font-mono text-[11px] leading-[1.55] text-[var(--text)] whitespace-pre-wrap break-all">
                {JSON.stringify(
                  inspectorTab === 'request'
                    ? selectedEntry.request
                    : selectedEntry.response,
                  null,
                  2
                )}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function ToolCallsNetworkDemo() {
  return <ToolCallsNetwork />;
}
