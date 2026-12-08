import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Paperclip,
  Send,
  AtSign,
  FileCode,
  FileText,
  X,
  User,
  MessageSquare,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface StreamAgent {
  id: string;
  handle: string;
  name: string;
  role: string;
  variant: AgentMarkVariant;
  color: string;
}

export interface StreamFileAttachment {
  name: string;
  size: string;
  snippet: string;
}

export type StreamMessageTag = 'Handoff' | 'Question for you' | 'Update' | 'Resolved';

export interface CollaborationMessage {
  id: string;
  fromId: string; // agent id or 'you'
  toId: string; // agent id or 'you'
  timestamp: string;
  tag?: StreamMessageTag;
  body: string;
  attachments?: StreamFileAttachment[];
}

export interface CollaborationStreamProps {
  agents: StreamAgent[];
  messages: CollaborationMessage[];
  onSendMessage?: (text: string, mentionedAgentId?: string) => void;
  className?: string;
}

const DEMO_AGENTS: StreamAgent[] = [
  {
    id: 'planner',
    handle: 'planner',
    name: 'Planner',
    role: 'Architecture & task breakdown',
    variant: 'orbit',
    color: '#8b5cf6',
  },
  {
    id: 'coder',
    handle: 'coder',
    name: 'Coder',
    role: 'TypeScript & SQL implementation',
    variant: 'code',
    color: '#1d93d2',
  },
  {
    id: 'reviewer',
    handle: 'reviewer',
    name: 'Reviewer',
    role: 'Diff audit & edge cases',
    variant: 'shield',
    color: '#059669',
  },
  {
    id: 'qa',
    handle: 'qa',
    name: 'QA Bot',
    role: 'Integration & regression checks',
    variant: 'grid',
    color: '#d97706',
  },
];

const INITIAL_MESSAGES: CollaborationMessage[] = [
  {
    id: 'm-1',
    fromId: 'planner',
    toId: 'coder',
    timestamp: '2:14 PM',
    tag: 'Handoff',
    body: 'Schema spec is locked. Add composite index on (org_id, created_at DESC) before writing the cursor pagination endpoint.',
    attachments: [
      {
        name: '0042_audit_index.sql',
        size: '1.4 KB',
        snippet:
          'CREATE INDEX CONCURRENTLY idx_audit_org_created\n  ON audit_events (org_id, created_at DESC)\n  WHERE deleted_at IS NULL;',
      },
    ],
  },
  {
    id: 'm-2',
    fromId: 'coder',
    toId: 'reviewer',
    timestamp: '2:17 PM',
    tag: 'Handoff',
    body: 'Implemented keyset cursor decoder and updated query builder. Benchmarks dropped P95 from 410ms to 19ms on 2M rows.',
    attachments: [
      {
        name: 'cursor-query.ts',
        size: '3.2 KB',
        snippet:
          'export function decodeCursor(raw: string): Cursor {\n  const { ts, id } = JSON.parse(atob(raw));\n  if (!ts || !id) throw new InvalidCursorError();\n  return { ts: new Date(ts), id };\n}',
      },
      {
        name: 'bench-report.json',
        size: '0.8 KB',
        snippet: '{\n  "p50_ms": 8.2,\n  "p95_ms": 19.1,\n  "rows_scanned": 50\n}',
      },
    ],
  },
  {
    id: 'm-3',
    fromId: 'reviewer',
    toId: 'you',
    timestamp: '2:19 PM',
    tag: 'Question for you',
    body: 'Should expired cursors older than 24h return HTTP 410 Gone or silently reset to page 1? Waiting on your preference before approving.',
  },
];

const TAG_STYLES: Record<StreamMessageTag, string> = {
  Handoff:
    'border-[var(--accent)]/25 bg-[var(--accent-soft)] text-[var(--accent)]',
  'Question for you':
    'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  Update:
    'border-[var(--border)] bg-[var(--muted-bg)] text-[var(--text-muted)]',
  Resolved:
    'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
};

export const CollaborationStream: React.FC<CollaborationStreamProps> = ({
  agents,
  messages,
  onSendMessage,
  className,
}) => {
  const [filter, setFilter] = useState<'all' | 'handoff' | 'question'>('all');
  const [draft, setDraft] = useState('');
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [openFile, setOpenFile] = useState<{ msgId: string; file: StreamFileAttachment } | null>(
    null
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const agentById = (id: string) => agents.find((a) => a.id === id);

  const filteredMessages = messages.filter((m) => {
    if (filter === 'handoff') return m.tag === 'Handoff';
    if (filter === 'question') return m.tag === 'Question for you';
    return true;
  });

  const matchingAgents =
    mentionQuery === null
      ? []
      : agents.filter(
          (a) =>
            a.handle.toLowerCase().includes(mentionQuery.toLowerCase()) ||
            a.name.toLowerCase().includes(mentionQuery.toLowerCase())
        );

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    const match = value.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (agent: StreamAgent) => {
    const replaced = draft.replace(/(?:^|\s)@[a-zA-Z0-9_-]*$/, (m) => {
      const leadingSpace = m.startsWith(' ') ? ' ' : '';
      return `${leadingSpace}@${agent.handle} `;
    });
    const nextVal = replaced === draft ? `${draft}@${agent.handle} ` : replaced;
    setDraft(nextVal);
    setMentionQuery(null);
    inputRef.current?.focus();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    const mentionMatch = trimmed.match(/@([a-zA-Z0-9_-]+)/);
    const mentioned = mentionMatch
      ? agents.find((a) => a.handle.toLowerCase() === mentionMatch[1].toLowerCase())
      : undefined;
    onSendMessage?.(trimmed, mentioned?.id);
    setDraft('');
    setMentionQuery(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (mentionQuery !== null && matchingAgents.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % matchingAgents.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((i) => (i - 1 + matchingAgents.length) % matchingAgents.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(matchingAgents[mentionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }
  };

  const renderParticipant = (id: string) => {
    if (id === 'you') {
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text)]">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--muted-bg)] border border-[var(--border)]">
            <User className="h-2.5 w-2.5 text-[var(--text-muted)]" />
          </span>
          You
        </span>
      );
    }
    const agent = agentById(id);
    if (!agent) return <span className="text-[var(--text-muted)]">{id}</span>;
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text)]">
        <AgentPixelMark variant={agent.variant} color={agent.color} size={14} />
        {agent.name}
      </span>
    );
  };

  return (
    <div
      className={cn(
        'w-full rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] shadow-[var(--shadow-card)] overflow-hidden flex flex-col',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
          <h3 className="text-[13px] font-semibold tracking-tight text-[var(--text)]">
            Agent Collaboration
          </h3>
          <div className="flex -space-x-1 ml-1">
            {agents.map((a) => (
              <span
                key={a.id}
                title={`${a.name} · ${a.role}`}
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--panel)]"
              >
                <AgentPixelMark variant={a.variant} color={a.color} size={11} />
              </span>
            ))}
          </div>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1 rounded-lg bg-[var(--muted-bg)] p-0.5 text-[11px]">
          {(['all', 'handoff', 'question'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                'rounded-md px-2 py-0.5 font-medium transition-all cursor-pointer',
                filter === key
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              {key === 'all' ? 'All' : key === 'handoff' ? 'Handoffs' : 'Questions'}
            </button>
          ))}
        </div>
      </div>

      {/* Quiet message stream */}
      <div
        ref={listRef}
        className="aui-scroll max-h-[340px] overflow-y-auto divide-y divide-[var(--border)]/70"
      >
        {filteredMessages.map((msg) => {
          const isQuestion = msg.tag === 'Question for you';
          return (
            <div
              key={msg.id}
              className={cn(
                'px-4 py-3 transition-colors animate-aui-fade-up',
                isQuestion ? 'bg-amber-500/[0.035]' : 'hover:bg-[var(--hover-bg)]/50'
              )}
            >
              {/* From -> To header */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {renderParticipant(msg.fromId)}
                  <ArrowRight className="h-3 w-3 text-[var(--text-subtle)]" />
                  {renderParticipant(msg.toId)}
                  {msg.tag && (
                    <span
                      className={cn(
                        'ml-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
                        TAG_STYLES[msg.tag]
                      )}
                    >
                      {msg.tag}
                    </span>
                  )}
                </div>
                <span className="text-[11px] tabular-nums text-[var(--text-subtle)]">
                  {msg.timestamp}
                </span>
              </div>

              {/* Body */}
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
                {msg.body.split(/(@[a-zA-Z0-9_-]+)/g).map((part, idx) =>
                  part.startsWith('@') ? (
                    <span
                      key={idx}
                      className="rounded bg-[var(--accent-soft)] px-1 py-0.5 font-mono text-[11.5px] font-medium text-[var(--accent)]"
                    >
                      {part}
                    </span>
                  ) : (
                    <React.Fragment key={idx}>{part}</React.Fragment>
                  )
                )}
              </p>

              {/* Attachments */}
              {msg.attachments && msg.attachments.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {msg.attachments.map((file) => {
                    const isSelected =
                      openFile?.msgId === msg.id && openFile.file.name === file.name;
                    return (
                      <button
                        key={file.name}
                        type="button"
                        onClick={() =>
                          setOpenFile(isSelected ? null : { msgId: msg.id, file })
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-mono transition-colors cursor-pointer',
                          isSelected
                            ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
                        )}
                      >
                        {file.name.endsWith('.json') ? (
                          <FileText className="h-3 w-3 shrink-0" />
                        ) : (
                          <FileCode className="h-3 w-3 shrink-0" />
                        )}
                        <span>{file.name}</span>
                        <span className="text-[10px] text-[var(--text-subtle)] tabular-nums">
                          {file.size}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Inline file snippet preview */}
              {openFile?.msgId === msg.id && (
                <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--preview)] p-2.5 animate-aui-fade-up">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-mono font-medium text-[var(--text)]">
                      {openFile.file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenFile(null)}
                      className="text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {openFile.file.snippet}
                  </pre>
                </div>
              )}

              {/* Quick reply chip for Question for you */}
              {isQuestion && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft('@reviewer Return 410 Gone with a fresh cursor hint.');
                      inputRef.current?.focus();
                    }}
                    className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)]/40 hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                  >
                    Reply: Return 410 Gone
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft('@reviewer Silently reset to page 1.');
                      inputRef.current?.focus();
                    }}
                    className="rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
                  >
                    Reply: Reset to page 1
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Composer with @ mention autocomplete */}
      <div className="relative border-t border-[var(--border)] bg-[var(--card)] p-2.5">
        {mentionQuery !== null && matchingAgents.length > 0 && (
          <div className="absolute bottom-full left-2.5 right-2.5 mb-1.5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-1 shadow-[var(--shadow-pop)] z-20 animate-aui-fade-up">
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
              Mention an agent
            </div>
            {matchingAgents.map((agent, idx) => (
              <button
                key={agent.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertMention(agent);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer',
                  idx === mentionIndex
                    ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                    : 'hover:bg-[var(--hover-bg)] text-[var(--text-muted)]'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AgentPixelMark variant={agent.variant} color={agent.color} size={14} />
                  <span className="font-mono text-[12px] font-medium text-[var(--text)]">
                    @{agent.handle}
                  </span>
                  <span className="truncate text-[11.5px] text-[var(--text-muted)]">
                    {agent.role}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[var(--text-subtle)]">Enter</span>
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = draft.endsWith(' ') || draft === '' ? `${draft}@` : `${draft} @`;
              handleDraftChange(next);
              inputRef.current?.focus();
            }}
            title="Mention an agent"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--hover-bg)] transition-colors cursor-pointer"
          >
            <AtSign className="h-3.5 w-3.5" />
          </button>

          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Step in or type @ to address an agent…"
              className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--preview)] px-3 text-[12.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setDraft((prev) => `${prev}${prev ? ' ' : ''}@coder Please check ` + 'schema.sql');
              inputRef.current?.focus();
            }}
            title="Reference file"
            className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <Paperclip className="h-3.5 w-3.5" />
          </button>

          <button
            type="submit"
            disabled={!draft.trim()}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium transition-all',
              draft.trim()
                ? 'aui-btn-primary cursor-pointer'
                : 'bg-[var(--muted-bg)] text-[var(--text-subtle)] cursor-not-allowed'
            )}
          >
            <Send className="h-3 w-3" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default function CollaborationStreamDemo() {
  const [messages, setMessages] = useState<CollaborationMessage[]>(INITIAL_MESSAGES);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleSend = (text: string, mentionedAgentId?: string) => {
    const targetId = mentionedAgentId ?? 'reviewer';
    const userMsg: CollaborationMessage = {
      id: `m-${Date.now()}`,
      fromId: 'you',
      toId: targetId,
      timestamp: 'just now',
      tag: 'Resolved',
      body: text,
    };

    setMessages((prev) => [...prev, userMsg]);

    const tid = window.setTimeout(() => {
      const target = DEMO_AGENTS.find((a) => a.id === targetId) ?? DEMO_AGENTS[2];
      const reply: CollaborationMessage = {
        id: `m-reply-${Date.now()}`,
        fromId: target.id,
        toId: 'coder',
        timestamp: 'just now',
        tag: 'Handoff',
        body: `Got it — updating PR #419 per human guidance and re-running the cursor test suite.`,
      };
      setMessages((prev) => [...prev, reply]);
    }, 850);
    timersRef.current.push(tid);
  };

  return (
    <div className="w-full max-w-[660px] mx-auto">
      <CollaborationStream
        agents={DEMO_AGENTS}
        messages={messages}
        onSendMessage={handleSend}
      />
    </div>
  );
}
