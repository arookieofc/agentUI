import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Mic,
  Square,
  CornerDownLeft,
  Shield,
  Check,
  X,
  Sparkles,
  Paperclip,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../../lib/brand-logos';

export interface ComposerModel {
  id: string;
  name: string;
  badge: string;
  context: string;
}

export interface AppConnection {
  id: string;
  name: string;
  icon: 'github' | 'linear' | 'postgres' | 'slack' | string;
  connected: boolean;
  detail: string;
}

export interface ApprovalRequest {
  id: string;
  tool: string;
  summary: string;
  risk: 'medium' | 'high';
  status: 'pending' | 'approved' | 'denied';
}

export interface ChatComposerProps {
  models?: ComposerModel[];
  initialConnections?: AppConnection[];
  initialApproval?: ApprovalRequest | null;
  onSend?: (payload: {
    text: string;
    modelId: string;
    activeApps: string[];
  }) => void;
  className?: string;
}

const DEFAULT_MODELS: ComposerModel[] = [
  { id: 'sonnet-4', name: 'Claude Sonnet 4', badge: 'Balanced', context: '200k' },
  { id: 'opus-4', name: 'Claude Opus 4', badge: 'Reasoning', context: '200k' },
  { id: 'gpt-4.1', name: 'GPT-4.1', badge: 'Fast', context: '1M' },
  { id: 'gemini-2.5', name: 'Gemini 2.5 Pro', badge: 'Multimodal', context: '1M' },
  { id: 'o3-mini', name: 'o3-mini', badge: 'Thinking', context: '128k' },
];

const DEFAULT_CONNECTIONS: AppConnection[] = [
  { id: 'github', name: 'GitHub', icon: 'github', connected: true, detail: 'acme/web' },
  { id: 'linear', name: 'Linear', icon: 'linear', connected: true, detail: 'ENG sprint' },
  { id: 'postgres', name: 'Postgres', icon: 'postgres', connected: false, detail: 'read-only' },
  { id: 'slack', name: 'Slack', icon: 'slack', connected: false, detail: '#eng-ops' },
];

const VOICE_SCRIPT =
  'Summarize the open Linear blockers in ENG sprint and draft a GitHub PR checklist for the auth middleware refactor.';

const WAVE_BARS = [0.35, 0.72, 0.55, 0.95, 0.62, 0.85, 0.42, 0.78, 0.5, 0.66];

const AppIcon: React.FC<{ kind: AppConnection['icon']; className?: string }> = ({
  kind,
  className,
}) => {
  return <BrandLogo name={kind} size={14} className={className} />;
};

export const ChatComposer: React.FC<ChatComposerProps> = ({
  models = DEFAULT_MODELS,
  initialConnections = DEFAULT_CONNECTIONS,
  initialApproval = {
    id: 'apr-204',
    tool: 'Postgres · staging',
    summary: 'EXPLAIN ANALYZE SELECT * FROM agent_runs WHERE latency_ms > 1500',
    risk: 'medium',
    status: 'pending',
  },
  onSend,
  className,
}) => {
  const [text, setText] = useState('');
  const [selectedModel, setSelectedModel] = useState<ComposerModel>(models[0]);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [connections, setConnections] = useState<AppConnection[]>(initialConnections);
  const [approval, setApproval] = useState<ApprovalRequest | null>(initialApproval);
  const [listening, setListening] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [sentMessages, setSentMessages] = useState<
    Array<{ id: number; text: string; model: string; apps: string[] }>
  >([]);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Close model dropdown on outside click
  useEffect(() => {
    if (!modelMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [modelMenuOpen]);

  // Voice simulation live transcript + timer
  useEffect(() => {
    if (!listening) return;
    const words = VOICE_SCRIPT.split(' ');
    let idx = 0;
    setVoiceSeconds(0);

    const secTimer = window.setInterval(() => {
      setVoiceSeconds((s) => s + 1);
    }, 1000);

    const wordTimer = window.setInterval(() => {
      if (idx < words.length) {
        const nextWord = words[idx];
        idx += 1;
        setText((prev) => (prev ? `${prev} ${nextWord}` : nextWord));
      } else {
        setListening(false);
      }
    }, 240);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(wordTimer);
    };
  }, [listening]);

  const toggleConnection = (id: string) => {
    setConnections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, connected: !c.connected } : c))
    );
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (listening) setListening(false);

    const activeApps = connections.filter((c) => c.connected).map((c) => c.name);
    setSentMessages((prev) => [
      ...prev.slice(-2),
      { id: Date.now(), text: trimmed, model: selectedModel.name, apps: activeApps },
    ]);
    onSend?.({ text: trimmed, modelId: selectedModel.id, activeApps });
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  const activeCount = connections.filter((c) => c.connected).length;

  return (
    <div className={cn('w-full space-y-2.5', className)}>
      {/* Mini sent feedback strip */}
      {sentMessages.length > 0 && (
        <div className="space-y-1.5">
          {sentMessages.map((msg) => (
            <div
              key={msg.id}
              className="animate-aui-fade-up flex items-start justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--panel)] px-3.5 py-2.5 text-[12.5px]"
            >
              <div className="min-w-0">
                <p className="text-[var(--text)]">{msg.text}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Dispatched to <span className="font-medium text-[var(--text)]">{msg.model}</span>
                  {msg.apps.length > 0 && ` · Tools: ${msg.apps.join(', ')}`}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
                Sent
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Composer Card */}
      <div className="rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] transition-shadow focus-within:border-[var(--focus-ring)] focus-within:shadow-[0_0_0_3px_var(--focus-ring-soft)]">
        {/* Inline Approval Request Banner */}
        {approval && (
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--panel-stroke)] px-3.5 py-2.5 rounded-t-[calc(var(--radius-panel)-1px)] transition-colors',
              approval.status === 'pending' && 'bg-amber-500/10',
              approval.status === 'approved' && 'bg-emerald-500/10',
              approval.status === 'denied' && 'bg-rose-500/10'
            )}
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Shield
                className={cn(
                  'mt-0.5 h-3.5 w-3.5 shrink-0',
                  approval.status === 'pending' && 'text-amber-600 dark:text-amber-400',
                  approval.status === 'approved' && 'text-emerald-600 dark:text-emerald-400',
                  approval.status === 'denied' && 'text-rose-600 dark:text-rose-400'
                )}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--text)]">
                  <span>
                    {approval.status === 'pending'
                      ? 'Approval requested'
                      : approval.status === 'approved'
                        ? 'Approved execution'
                        : 'Execution denied'}
                  </span>
                  <span className="text-[var(--text-subtle)]">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                    <BrandLogo name={approval.tool} size={13} />
                    {approval.tool}
                  </span>
                </div>
                <p className="truncate font-mono text-[11px] text-[var(--text-muted)] mt-0.5">
                  {approval.summary}
                </p>
              </div>
            </div>

            {approval.status === 'pending' ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setApproval({ ...approval, status: 'denied' })}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
                >
                  <X className="h-3 w-3" />
                  Deny
                </button>
                <button
                  type="button"
                  onClick={() => setApproval({ ...approval, status: 'approved' })}
                  className="aui-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-medium"
                >
                  <Check className="h-3 w-3" />
                  Approve
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setApproval({ ...approval, status: 'pending' })}
                className="text-[11px] font-medium text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text)] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        )}

        {/* App Connection Chips Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {connections.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => toggleConnection(app.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-all',
                  app.connected
                    ? 'border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    app.connected ? 'bg-emerald-500' : 'bg-[var(--text-subtle)]'
                  )}
                />
                <AppIcon kind={app.icon} />
                <span>{app.name}</span>
                <span className="hidden sm:inline text-[10.5px] font-normal text-[var(--text-muted)]">
                  {app.detail}
                </span>
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[var(--text-subtle)] tabular-nums">
            {activeCount}/{connections.length} active
          </span>
        </div>

        {/* Textarea */}
        <div className="px-3.5 pt-2.5 pb-2">
          <textarea
            ref={textareaRef}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything, attach context, or press the mic to dictate…"
            className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
        </div>

        {/* Live Voice Waveform Strip */}
        {listening && (
          <div className="mx-3.5 mb-2.5 flex items-center justify-between gap-3 rounded-[10px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 animate-aui-fade-up">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
              </span>
              <span className="text-[12px] font-medium text-[var(--accent)]">
                Listening…
              </span>
              <div className="flex h-5 items-center gap-[3px]" aria-hidden="true">
                {WAVE_BARS.map((base, i) => (
                  <span
                    key={i}
                    className="w-[2.5px] rounded-full bg-[var(--accent)] animate-aui-eq"
                    style={{
                      height: `${Math.round(52 + base * 48)}%`,
                      transformOrigin: 'center',
                      animationDelay: `${-((i * 0.11) % 0.85).toFixed(2)}s`,
                      animationDuration: `${(0.56 + (i % 4) * 0.11).toFixed(2)}s`,
                    }}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                0:{String(voiceSeconds).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setListening(false)}
                className="rounded-md bg-[var(--card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)] shadow-xs hover:bg-[var(--hover-bg)]"
              >
                Stop
              </button>
            </div>
          </div>
        )}

        {/* Bottom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--panel-stroke)] bg-[var(--panel)] px-3 py-2 rounded-b-[calc(var(--radius-panel)-1px)]">
          <div className="flex items-center gap-1.5">
            {/* Model Picker Dropdown */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setModelMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text)] shadow-2xs transition-colors hover:bg-[var(--hover-bg)]"
              >
                <BrandLogo name={selectedModel.name} size={14} />
                <span>{selectedModel.name}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform',
                    modelMenuOpen && 'rotate-180'
                  )}
                />
              </button>

              {modelMenuOpen && (
                <div className="absolute bottom-full left-0 z-20 mb-1.5 w-60 rounded-[12px] border border-[var(--border)] bg-[var(--card)] p-1 shadow-[var(--shadow-pop)] animate-aui-fade-up">
                  {models.map((m) => {
                    const active = m.id === selectedModel.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(m);
                          setModelMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors',
                          active
                            ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                            : 'text-[var(--text)] hover:bg-[var(--hover-bg)]'
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <BrandLogo name={m.name} size={14} />
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-medium">{m.name}</p>
                            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              {m.badge} · {m.context} ctx
                            </p>
                          </div>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Attach button */}
            <button
              type="button"
              onClick={() =>
                setText((prev) =>
                  prev
                    ? prev
                    : 'Audit recent checkout errors in Postgres and link the failing GitHub commit.'
                )
              }
              title="Insert sample prompt"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            {/* Voice toggle */}
            <button
              type="button"
              onClick={() => setListening((v) => !v)}
              aria-label={listening ? 'Stop voice input' : 'Start voice input'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] font-medium transition-colors',
                listening
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              {listening ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  <span className="hidden sm:inline">Stop</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  <span className="hidden sm:inline">Voice</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--text-subtle)] font-mono">
              <Sparkles className="h-3 w-3" />
              ⌘↵
            </span>
            <button
              type="button"
              onClick={handleSend}
              disabled={!text.trim()}
              className={cn(
                'aui-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium disabled:cursor-not-allowed disabled:opacity-45'
              )}
            >
              <span>Send</span>
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ChatComposerDemo() {
  return (
    <div className="w-full max-w-[660px] mx-auto">
      <ChatComposer />
    </div>
  );
}
