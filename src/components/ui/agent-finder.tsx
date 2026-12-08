import React, { useEffect, useState } from 'react';
import {
  Search,
  Eye,
  X,
  Copy,
  Check,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { cn, formatDuration, formatCompactNumber } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';
import { BrandLogo } from '../../lib/brand-logos';

export interface FinderToolCall {
  id: string;
  name: string;
  tool?: string;
  subtitle: string;
  durationMs: number;
  tokens: number;
  status: 'ok' | 'warn';
  timestamp: string;
  requestJson: string;
  responseJson: string;
}

export interface FinderAgentFolder {
  id: string;
  name: string;
  role: string;
  color: string;
  variant: AgentMarkVariant;
  calls: FinderToolCall[];
}

export interface AgentFinderProps {
  runName: string;
  folders: FinderAgentFolder[];
  className?: string;
}

export const AgentFinder: React.FC<AgentFinderProps> = ({
  runName,
  folders,
  className,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string>(folders[0]?.id ?? '');
  const [selectedCallId, setSelectedCallId] = useState<string>(
    folders[0]?.calls[0]?.id ?? ''
  );
  const [quickLookOpen, setQuickLookOpen] = useState<boolean>(true);
  const [query, setQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const activeFolder =
    folders.find((f) => f.id === selectedFolderId) ?? folders[0];

  const filteredCalls = activeFolder.calls.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  const activeCall =
    filteredCalls.find((c) => c.id === selectedCallId) ??
    filteredCalls[0] ??
    activeFolder.calls[0];

  const handleSelectFolder = (folder: FinderAgentFolder) => {
    setSelectedFolderId(folder.id);
    if (folder.calls[0]) {
      setSelectedCallId(folder.calls[0].id);
    }
  };

  // Spacebar toggles Quick Look when container is focused
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.code === 'Space') {
      e.preventDefault();
      setQuickLookOpen((v) => !v);
    } else if (e.key === 'Escape') {
      setQuickLookOpen(false);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = filteredCalls.findIndex((c) => c.id === activeCall?.id);
      if (idx === -1) return;
      const next =
        e.key === 'ArrowDown'
          ? filteredCalls[(idx + 1) % filteredCalls.length]
          : filteredCalls[(idx - 1 + filteredCalls.length) % filteredCalls.length];
      if (next) setSelectedCallId(next.id);
    }
  };

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);

  const copyPayload = () => {
    if (!activeCall) return;
    const text = `// Request\n${activeCall.requestJson}\n\n// Response\n${activeCall.responseJson}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn(
        'w-full rounded-[16px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden text-[var(--text)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
        className
      )}
    >
      {/* macOS Finder Titlebar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-3 min-w-0">
          {/* Traffic lights */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57] border border-black/10" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e] border border-black/10" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28c840] border border-black/10" />
          </div>

          {/* Breadcrumb path */}
          <div className="flex items-center gap-1 text-[11.5px] font-medium min-w-0 truncate">
            <span className="text-[var(--text-muted)] font-mono">{runName}</span>
            <ChevronRight className="w-3 h-3 text-[var(--text-subtle)] shrink-0" />
            <span className="text-[var(--text)] truncate">{activeFolder.name}</span>
            {activeCall && (
              <>
                <ChevronRight className="w-3 h-3 text-[var(--text-subtle)] shrink-0 hidden sm:inline" />
                <span className="font-mono text-[var(--accent)] truncate hidden sm:inline">
                  {activeCall.name}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3 h-3 text-[var(--text-subtle)] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter calls..."
              className="pl-6 pr-2 py-1 w-32 sm:w-40 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <button
            type="button"
            onClick={() => setQuickLookOpen((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer',
              quickLookOpen
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
            title="Toggle Quick Look (Space)"
          >
            <Eye className="w-3 h-3" />
            <span className="hidden sm:inline">Quick Look</span>
            <kbd className="font-mono text-[9.5px] px-1 rounded bg-[var(--muted-bg)] text-[var(--text-muted)]">
              Space
            </kbd>
          </button>
        </div>
      </div>

      {/* Finder Columns */}
      <div
        className={cn(
          'grid divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] min-h-[290px]',
          quickLookOpen
            ? 'grid-cols-1 sm:grid-cols-[155px_1fr_1.15fr]'
            : 'grid-cols-1 sm:grid-cols-[180px_1fr]'
        )}
      >
        {/* Column 1: Agent Folders */}
        <div className="p-2 bg-[var(--panel)] flex flex-col gap-0.5">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Agents
          </div>
          {folders.map((folder) => {
            const isSelected = folder.id === activeFolder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => handleSelectFolder(folder)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-[var(--accent-soft)] text-[var(--text)] font-medium'
                    : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <BrandLogo name="finder-folder" size={17} />
                  <span className="text-[12px] truncate">{folder.name}</span>
                </div>
                <span className="text-[10.5px] font-mono tabular-nums text-[var(--text-subtle)] shrink-0">
                  {folder.calls.length}
                </span>
              </button>
            );
          })}

          <div className="mt-auto pt-3 px-2 border-t border-[var(--border)] flex items-center gap-2">
            <AgentPixelMark
              variant={activeFolder.variant}
              color={activeFolder.color}
              size={14}
            />
            <div className="min-w-0">
              <div className="text-[11px] font-medium truncate">
                {activeFolder.name}
              </div>
              <div className="text-[10px] text-[var(--text-subtle)] truncate">
                {activeFolder.role}
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Tool Call Document Rows */}
        <div className="p-2 bg-[var(--card)] overflow-y-auto max-h-[340px] aui-scroll">
          <div className="px-2 py-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            <span>Tool Calls</span>
            <span>Duration</span>
          </div>

          {filteredCalls.length === 0 ? (
            <div className="py-10 text-center text-[12px] text-[var(--text-subtle)]">
              No matching tool calls
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {filteredCalls.map((call) => {
                const isSelected = activeCall?.id === call.id;
                return (
                  <button
                    key={call.id}
                    type="button"
                    onClick={() => {
                      setSelectedCallId(call.id);
                      setQuickLookOpen(true);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-left transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[var(--accent)] text-white'
                        : 'hover:bg-[var(--hover-bg)] text-[var(--text)]'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                          isSelected
                            ? 'bg-white/95 text-neutral-900 shadow-xs'
                            : 'bg-[var(--muted-bg)] text-[var(--text)]'
                        )}
                      >
                        <BrandLogo name={call.tool ?? call.name} size={15} />
                      </span>
                      <div className="min-w-0">
                        <div className="font-mono text-[11.5px] font-medium truncate">
                          {call.name}
                        </div>
                        <div
                          className={cn(
                            'text-[10.5px] truncate',
                            isSelected ? 'text-white/75' : 'text-[var(--text-muted)]'
                          )}
                        >
                          {call.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10.5px] tabular-nums">
                      {call.status === 'warn' ? (
                        <AlertTriangle
                          className={cn(
                            'w-3 h-3',
                            isSelected ? 'text-amber-200' : 'text-amber-500'
                          )}
                        />
                      ) : (
                        <CheckCircle2
                          className={cn(
                            'w-3 h-3',
                            isSelected ? 'text-emerald-200' : 'text-emerald-500'
                          )}
                        />
                      )}
                      <span className={isSelected ? 'text-white/90' : 'text-[var(--text-muted)]'}>
                        {formatDuration(call.durationMs)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 3: Quick Look Preview Pane */}
        {quickLookOpen && activeCall && (
          <div className="p-3 bg-[var(--preview)] flex flex-col gap-2.5 animate-aui-fade-up min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <BrandLogo name={activeCall.tool ?? activeCall.name} size={15} />
                  <span className="font-mono text-[12px] font-semibold truncate">
                    {activeCall.name}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--muted-bg)] text-[var(--text-muted)] tabular-nums">
                    {activeCall.timestamp}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[10.5px] font-mono tabular-nums text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {formatDuration(activeCall.durationMs)}
                  </span>
                  <span>·</span>
                  <span>{formatCompactNumber(activeCall.tokens)} tokens</span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={copyPayload}
                  className="p-1 rounded-md hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  title="Copy JSON"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickLookOpen(false)}
                  className="p-1 rounded-md hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  title="Close Quick Look"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-1">
                Request Payload
              </div>
              <pre className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] font-mono text-[10.5px] leading-relaxed text-[var(--text-muted)] overflow-x-auto max-h-[115px] aui-scroll">
                {activeCall.requestJson}
              </pre>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-1">
                Response
              </div>
              <pre className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] font-mono text-[10.5px] leading-relaxed text-[var(--text)] overflow-x-auto max-h-[125px] aui-scroll">
                {activeCall.responseJson}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const DEMO_FOLDERS: FinderAgentFolder[] = [
  {
    id: 'f-research',
    name: 'ResearchAgent',
    role: 'Docs & telemetry',
    color: '#1d93d2',
    variant: 'orbit',
    calls: [
      {
        id: 'tc-1',
        name: 'stripe.docs_search',
        tool: 'stripe',
        subtitle: 'Query Stripe webhook retry policy',
        durationMs: 310,
        tokens: 640,
        status: 'ok',
        timestamp: '10:42:08',
        requestJson: JSON.stringify(
          { index: 'api-docs-v4', query: 'webhook idempotency key ttl', topK: 4 },
          null,
          2
        ),
        responseJson: JSON.stringify(
          {
            hits: 4,
            topScore: 0.94,
            snippet: 'Idempotency keys are retained for 24 hours per merchant account.',
          },
          null,
          2
        ),
      },
      {
        id: 'tc-2',
        name: 'sentry.tail_errors',
        tool: 'sentry',
        subtitle: 'Last 15m 5xx traces on checkout-api',
        durationMs: 740,
        tokens: 1420,
        status: 'warn',
        timestamp: '10:42:11',
        requestJson: JSON.stringify(
          { service: 'checkout-api', status: '>=500', window: '15m' },
          null,
          2
        ),
        responseJson: JSON.stringify(
          { count: 14, rootCause: 'Duplicate key violation on stripe_event_id' },
          null,
          2
        ),
      },
    ],
  },
  {
    id: 'f-coder',
    name: 'PatchAgent',
    role: 'Code edits',
    color: '#10b981',
    variant: 'code',
    calls: [
      {
        id: 'tc-3',
        name: 'github.read_file',
        tool: 'github',
        subtitle: 'src/webhooks/stripe.handler.ts',
        durationMs: 42,
        tokens: 910,
        status: 'ok',
        timestamp: '10:42:15',
        requestJson: JSON.stringify(
          { path: 'src/webhooks/stripe.handler.ts', lines: [40, 95] },
          null,
          2
        ),
        responseJson: JSON.stringify(
          { linesRead: 56, checksum: 'sha256:88ac1e' },
          null,
          2
        ),
      },
      {
        id: 'tc-4',
        name: 'postgres.upsert_patch',
        tool: 'postgres',
        subtitle: 'Add ON CONFLICT DO NOTHING upsert',
        durationMs: 185,
        tokens: 1120,
        status: 'ok',
        timestamp: '10:42:18',
        requestJson: JSON.stringify(
          { file: 'src/webhooks/stripe.handler.ts', hunks: 1, mode: 'atomic' },
          null,
          2
        ),
        responseJson: JSON.stringify(
          { applied: true, linesAdded: 6, linesRemoved: 2 },
          null,
          2
        ),
      },
    ],
  },
  {
    id: 'f-verify',
    name: 'TestAgent',
    role: 'Verification',
    color: '#8b5cf6',
    variant: 'shield',
    calls: [
      {
        id: 'tc-5',
        name: 'shell.vitest',
        tool: 'terminal',
        subtitle: 'tests/webhooks/idempotency.spec.ts',
        durationMs: 1640,
        tokens: 520,
        status: 'ok',
        timestamp: '10:42:22',
        requestJson: JSON.stringify(
          { cmd: 'vitest run tests/webhooks/idempotency.spec.ts' },
          null,
          2
        ),
        responseJson: JSON.stringify(
          { passed: 12, failed: 0, durationMs: 1588 },
          null,
          2
        ),
      },
    ],
  },
];

export default function AgentFinderDemo() {
  return <AgentFinder runName="run_88a1" folders={DEMO_FOLDERS} />;
}
