import React, { useState } from 'react';
import {
  GitCommit,
  GitMerge,
  ChevronRight,
  ChevronDown,
  FileCode,
  User,
  Copy,
  Check,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export type CommitType = 'feat' | 'fix' | 'refactor' | 'chore' | 'merge';

export interface CommitEntry {
  id: string;
  sha: string;
  type: CommitType;
  scope?: string;
  message: string;
  relativeTime: string;
  authorName: string;
  authorIsAgent?: boolean;
  agentVariant?: AgentMarkVariant;
  agentColor?: string;
  additions: number;
  deletions: number;
  files: string[];
  branch?: string;
  children?: CommitEntry[]; // commits brought in by a merge commit
}

export interface CommitTrailProps {
  branchName?: string;
  commits: CommitEntry[];
  className?: string;
}

const TYPE_STYLES: Record<CommitType, { label: string; className: string }> = {
  feat: {
    label: 'feat',
    className: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25',
  },
  fix: {
    label: 'fix',
    className: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
  },
  refactor: {
    label: 'refactor',
    className: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/25',
  },
  chore: {
    label: 'chore',
    className: 'bg-[var(--muted-bg)] text-[var(--text-muted)] border-[var(--border)]',
  },
  merge: {
    label: 'merge',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  },
};

const DEMO_COMMITS: CommitEntry[] = [
  {
    id: 'c-1',
    sha: 'e94a21c',
    type: 'feat',
    scope: 'stream',
    message: 'add token-bucket backpressure to SSE event emitter',
    relativeTime: '6m ago',
    authorName: 'Coder Agent',
    authorIsAgent: true,
    agentVariant: 'code',
    agentColor: '#1d93d2',
    additions: 148,
    deletions: 23,
    files: ['src/stream/emitter.ts', 'src/stream/bucket.ts', 'tests/emitter.test.ts'],
  },
  {
    id: 'c-2',
    sha: 'b71c08d',
    type: 'merge',
    message: "Merge pull request #412 from feat/pkce-refresh",
    relativeTime: '28m ago',
    authorName: 'Reviewer Agent',
    authorIsAgent: true,
    agentVariant: 'shield',
    agentColor: '#059669',
    branch: 'feat/pkce-refresh',
    additions: 286,
    deletions: 64,
    files: ['src/auth/pkce.ts', 'src/auth/refresh.ts', 'src/auth/pkce.test.ts'],
    children: [
      {
        id: 'c-2a',
        sha: '4d19fa0',
        type: 'feat',
        scope: 'auth',
        message: 'generate S256 PKCE verifier using WebCrypto subtle',
        relativeTime: '52m ago',
        authorName: 'Coder Agent',
        authorIsAgent: true,
        agentVariant: 'code',
        agentColor: '#1d93d2',
        additions: 164,
        deletions: 12,
        files: ['src/auth/pkce.ts'],
      },
      {
        id: 'c-2b',
        sha: '9a2c41e',
        type: 'fix',
        scope: 'auth',
        message: 'prevent concurrent refresh-token race across tabs',
        relativeTime: '41m ago',
        authorName: 'Coder Agent',
        authorIsAgent: true,
        agentVariant: 'code',
        agentColor: '#1d93d2',
        additions: 82,
        deletions: 38,
        files: ['src/auth/refresh.ts'],
      },
      {
        id: 'c-2c',
        sha: '1c80f7b',
        type: 'chore',
        scope: 'tests',
        message: 'add clock-skew regression cases for refresh lock',
        relativeTime: '34m ago',
        authorName: 'QA Bot',
        authorIsAgent: true,
        agentVariant: 'grid',
        agentColor: '#d97706',
        additions: 40,
        deletions: 14,
        files: ['src/auth/pkce.test.ts'],
      },
    ],
  },
  {
    id: 'c-3',
    sha: '7f03b92',
    type: 'refactor',
    scope: 'tools',
    message: 'extract typed schema validator from MCP tool dispatcher',
    relativeTime: '1h ago',
    authorName: 'Alex Rivera',
    authorIsAgent: false,
    additions: 94,
    deletions: 118,
    files: ['src/mcp/validator.ts', 'src/mcp/dispatch.ts'],
  },
  {
    id: 'c-4',
    sha: '3a55d19',
    type: 'fix',
    scope: 'memory',
    message: 'clamp context compaction summary to 2,048 tokens max',
    relativeTime: '2h ago',
    authorName: 'Coder Agent',
    authorIsAgent: true,
    agentVariant: 'orbit',
    agentColor: '#8b5cf6',
    additions: 31,
    deletions: 9,
    files: ['src/context/compact.ts'],
  },
  {
    id: 'c-5',
    sha: '0d8e6c4',
    type: 'chore',
    scope: 'deps',
    message: 'bump vitest to 3.1.2 and enable isolated worker pool',
    relativeTime: '3h ago',
    authorName: 'Maintainer',
    authorIsAgent: true,
    agentVariant: 'bot',
    agentColor: '#737373',
    additions: 14,
    deletions: 11,
    files: ['package.json', 'vitest.config.ts'],
  },
];

export const CommitTrail: React.FC<CommitTrailProps> = ({
  branchName = 'main',
  commits,
  className,
}) => {
  const [filter, setFilter] = useState<'all' | CommitType>('all');
  const [expandedCommitIds, setExpandedCommitIds] = useState<Record<string, boolean>>({});
  const [expandedMergeIds, setExpandedMergeIds] = useState<Record<string, boolean>>({
    'c-2': true,
  });
  const [copiedSha, setCopiedSha] = useState<string | null>(null);

  const toggleCommitDetails = (id: string) => {
    setExpandedCommitIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleMergeFold = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedMergeIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopySha = (sha: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(sha).catch(() => {});
    setCopiedSha(sha);
    window.setTimeout(() => {
      setCopiedSha((prev) => (prev === sha ? null : prev));
    }, 1200);
  };

  const visibleCommits = commits.filter((c) => {
    if (filter === 'all') return true;
    if (c.type === filter) return true;
    if (c.children?.some((ch) => ch.type === filter)) return true;
    return false;
  });

  const renderCommitRow = (commit: CommitEntry, isChild = false, isLastChild = false) => {
    const tag = TYPE_STYLES[commit.type];
    const isExpanded = Boolean(expandedCommitIds[commit.id]);
    const hasChildren = Boolean(commit.children && commit.children.length > 0);
    const isMergeOpen = Boolean(expandedMergeIds[commit.id]);

    return (
      <div key={commit.id} className="relative">
        <div
          onClick={() => toggleCommitDetails(commit.id)}
          className={cn(
            'group relative flex items-center gap-2.5 rounded-lg py-2 pr-3 transition-colors cursor-pointer',
            isChild ? 'pl-11' : 'pl-8',
            isExpanded ? 'bg-[var(--card)] shadow-[var(--shadow-card)]' : 'hover:bg-[var(--hover-bg)]'
          )}
        >
          {/* Vertical blue rail node */}
          {!isChild ? (
            <span
              className={cn(
                'absolute left-[13px] top-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full border-2 border-[var(--panel)]',
                hasChildren
                  ? 'h-4 w-4 -ml-[3px] bg-[var(--accent)] text-white'
                  : 'h-2.5 w-2.5 bg-[var(--accent)]'
              )}
            >
              {hasChildren && <GitMerge className="h-2.5 w-2.5" />}
            </span>
          ) : (
            <>
              {/* Secondary branch rail curve + dot */}
              <svg
                className="pointer-events-none absolute left-[17px] top-0 h-full w-6 overflow-visible"
                aria-hidden="true"
              >
                <line
                  x1="12"
                  y1="0"
                  x2="12"
                  y2={isLastChild ? '50%' : '100%'}
                  stroke="#1d93d2"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                {isLastChild && (
                  <path
                    d="M 12 18 C 12 28, 0 26, 0 34"
                    fill="none"
                    stroke="#1d93d2"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />
                )}
              </svg>
              <span className="absolute left-[25px] top-1/2 -translate-y-1/2 z-10 h-2 w-2 rounded-full border border-[var(--panel)] bg-[var(--accent)]/80" />
            </>
          )}

          {/* Conventional commit pill */}
          <span
            className={cn(
              'shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none',
              tag.className
            )}
          >
            {tag.label}
          </span>

          {/* One clean line message */}
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[var(--text)]">
            {commit.scope && (
              <span className="font-mono text-[11.5px] text-[var(--text-muted)] mr-1">
                ({commit.scope})
              </span>
            )}
            {commit.message}
          </span>

          {/* Collapsible merge commit pill */}
          {hasChildren && (
            <button
              type="button"
              onClick={(e) => toggleMergeFold(commit.id, e)}
              className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors tabular-nums cursor-pointer"
            >
              {isMergeOpen ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
              {commit.children?.length} commits
            </button>
          )}

          {/* Relative time & hash */}
          <div className="shrink-0 flex items-center gap-2 text-[11px] text-[var(--text-subtle)] tabular-nums">
            <span className="hidden sm:inline font-mono text-[10.5px]">{commit.sha}</span>
            <span>{commit.relativeTime}</span>
          </div>
        </div>

        {/* Expandable commit details */}
        {isExpanded && (
          <div
            className={cn(
              'mb-1.5 mr-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] p-2.5 text-[11.5px] animate-aui-fade-up',
              isChild ? 'ml-11' : 'ml-8'
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {commit.authorIsAgent ? (
                  <AgentPixelMark
                    variant={commit.agentVariant ?? 'code'}
                    color={commit.agentColor ?? '#1d93d2'}
                    size={13}
                  />
                ) : (
                  <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
                <span className="font-medium text-[var(--text)]">{commit.authorName}</span>
                <button
                  type="button"
                  onClick={(e) => handleCopySha(commit.sha, e)}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  {commit.sha}
                  {copiedSha === commit.sha ? (
                    <Check className="h-2.5 w-2.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-2.5 w-2.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                <span className="text-emerald-600 dark:text-emerald-400">+{commit.additions}</span>
                <span className="text-rose-600 dark:text-rose-400">-{commit.deletions}</span>
                <span className="text-[var(--text-subtle)]">
                  {commit.files.length} {commit.files.length === 1 ? 'file' : 'files'}
                </span>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {commit.files.map((file) => (
                <span
                  key={file}
                  className="inline-flex items-center gap-1 rounded bg-[var(--card)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]"
                >
                  <FileCode className="h-2.5 w-2.5 text-[var(--accent)]" />
                  {file}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Folded/unfolded merge children */}
        {hasChildren && isMergeOpen && commit.children && (
          <div className="relative py-0.5">
            {/* Fork curve from main rail into branch rail */}
            <svg
              className="pointer-events-none absolute left-[17px] -top-2 h-5 w-6 overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M 0 0 C 0 10, 12 8, 12 18"
                fill="none"
                stroke="#1d93d2"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
            </svg>
            {commit.children.map((child, idx) =>
              renderCommitRow(child, true, idx === (commit.children?.length ?? 0) - 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitCommit className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
            Commit Trail
          </h3>
          <span className="rounded-full border border-[var(--border)] bg-[var(--preview)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
            {branchName}
          </span>
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-1 rounded-lg bg-[var(--muted-bg)] p-0.5 text-[11px]">
          {(['all', 'feat', 'fix', 'refactor', 'chore'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={cn(
                'rounded-md px-2 py-0.5 font-medium transition-all cursor-pointer',
                filter === t
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {t === 'all' ? 'All' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Rail container */}
      <div className="relative px-2 py-2.5">
        {/* Continuous vertical blue rail */}
        <div
          className="pointer-events-none absolute left-[25px] top-5 bottom-5 w-[2px] rounded-full bg-[var(--accent)]/35"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          {visibleCommits.map((commit) => renderCommitRow(commit))}
        </div>
      </div>
    </div>
  );
};

export default function CommitTrailDemo() {
  return (
    <div className="w-full max-w-[680px] mx-auto">
      <CommitTrail branchName="main" commits={DEMO_COMMITS} />
    </div>
  );
}
