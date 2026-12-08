import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Send,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface StarterPrompt {
  id: string;
  label: string;
  prompt: string;
  reply: string;
}

export interface WritingMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface WritingAssistantProps {
  title?: string;
  starters?: StarterPrompt[];
  className?: string;
}

const DEFAULT_STARTERS: StarterPrompt[] = [
  {
    id: 'launch',
    label: 'Tighten launch note',
    prompt: 'Tighten our v2.4 launch note to be crisp and customer-focused.',
    reply:
      'v2.4 is live today: workspace search is 3x faster, streaming citations link directly to source passages, and teams can now approve agent actions inline without leaving the thread.',
  },
  {
    id: 'memo',
    label: 'Turn bullets into memo',
    prompt: 'Turn our Q3 reliability notes into a short executive summary.',
    reply:
      'In Q3 we cut p95 API latency from 640ms to 210ms while holding 99.98% uptime. Two database index migrations eliminated our primary checkout bottleneck, freeing the platform team to focus on multi-region failover in Q4.',
  },
  {
    id: 'apology',
    label: 'Calm incident update',
    prompt: 'Draft a transparent, calm status update for a 14-minute webhook delay.',
    reply:
      'Between 14:08 and 14:22 UTC, webhook deliveries were delayed while a queue worker scaled up. No events were lost—all queued payloads have now been delivered, and we added automated headroom alerts to prevent a repeat.',
  },
];

const DICTATION_SAMPLE =
  'Rewrite our onboarding welcome email so it sounds warm, concise, and highlights keyboard shortcuts in two bullets.';

const DICTATION_REPLY =
  'Welcome aboard! Your workspace is ready—here are two quick shortcuts to save time right away:\n• Press ⌘K to jump between threads, models, and connected tools.\n• Press ⌘↵ inside any prompt to send immediately without leaving the keyboard.';

const MIC_BARS = [0.3, 0.7, 0.95, 0.55, 0.85, 0.4, 0.9, 0.6, 0.75, 0.45, 0.8, 0.35];

export const WritingAssistant: React.FC<WritingAssistantProps> = ({
  title = 'Writing Assistant',
  starters = DEFAULT_STARTERS,
  className,
}) => {
  const [messages, setMessages] = useState<WritingMessage[]>([]);
  const [input, setInput] = useState('');
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tone, setTone] = useState<'Crisp' | 'Warm' | 'Executive'>('Crisp');

  const streamTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) window.clearInterval(streamTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Simulated voice dictation
  useEffect(() => {
    if (!dictating) return;
    const words = DICTATION_SAMPLE.split(' ');
    let idx = 0;

    const wordId = window.setInterval(() => {
      if (idx < words.length) {
        const nextWord = words[idx];
        idx += 1;
        setInput((prev) => (prev ? `${prev} ${nextWord}` : nextWord));
      } else {
        setDictating(false);
      }
    }, 210);

    return () => {
      window.clearInterval(wordId);
    };
  }, [dictating]);

  const streamAssistantReply = (fullReply: string) => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
    }

    const aiId = `ai-${Date.now()}`;
    setStreamingId(aiId);
    setMessages((prev) => [...prev, { id: aiId, role: 'assistant', text: '' }]);

    let pos = 0;
    streamTimerRef.current = window.setInterval(() => {
      pos = Math.min(fullReply.length, pos + 3);
      const slice = fullReply.slice(0, pos);
      setMessages((prev) =>
        prev.map((m) => (m.id === aiId ? { ...m, text: slice } : m))
      );
      if (pos >= fullReply.length) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }
        setStreamingId(null);
      }
    }, 16);
  };

  const submitPrompt = (promptText: string, presetReply?: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || streamingId) return;
    if (dictating) setDictating(false);

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
    ]);
    setInput('');

    const reply =
      presetReply ??
      (trimmed.toLowerCase().includes('onboarding')
        ? DICTATION_REPLY
        : `[${tone} draft] ${trimmed.replace(/\?$/, '')} — refined for clarity, tightened sentence structure by ~35%, and front-loaded the key takeaway so readers grasp the action in under five seconds.`);

    streamAssistantReply(reply);
  };

  const handleCopy = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleReset = () => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingId(null);
    setDictating(false);
    setMessages([]);
    setInput('');
  };

  const isBusy = Boolean(streamingId) || dictating;

  return (
    <div className={cn('relative w-full p-[1.5px] rounded-[20px]', className)}>
      {/* Subtle soft gradient glow rim */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 rounded-[20px] transition-opacity duration-500',
          isBusy ? 'opacity-90' : 'opacity-55'
        )}
        style={{
          background:
            'linear-gradient(135deg, rgba(29,147,210,0.45) 0%, rgba(94,62,224,0.38) 50%, rgba(221,6,116,0.34) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -inset-1 -z-10 rounded-[24px] blur-xl transition-opacity duration-500',
          isBusy ? 'opacity-35' : 'opacity-18'
        )}
        style={{
          background:
            'linear-gradient(135deg, rgba(29,147,210,0.5) 0%, rgba(94,62,224,0.45) 55%, rgba(221,6,116,0.4) 100%)',
        }}
      />

      {/* Inner Card */}
      <div className="relative rounded-[18.5px] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] bg-[var(--panel)] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
              <AgentPixelMark variant="spark" size={15} active={Boolean(streamingId)} />
            </div>
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--text)]">{title}</h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Draft, tighten, or dictate with live polish
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(['Crisp', 'Warm', 'Executive'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors',
                  tone === t
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                )}
              >
                {t}
              </button>
            ))}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                title="Clear conversation"
                className="ml-1 flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Message / Starter Area */}
        <div
          ref={scrollRef}
          className="min-h-[190px] max-h-[290px] overflow-y-auto p-4 space-y-3 aui-scroll"
        >
          {messages.length === 0 ? (
            <div className="space-y-3 py-1">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Try a starter prompt or dictate with your voice</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {starters.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => submitPrompt(s.prompt, s.reply)}
                    className="group flex flex-col justify-between gap-2 rounded-[11px] border border-[var(--border)] bg-[var(--preview)] p-3 text-left transition-all hover:border-[var(--accent)]/40 hover:bg-[var(--accent-soft)]/50"
                  >
                    <p className="text-[12px] font-medium text-[var(--text)]">
                      {s.label}
                    </p>
                    <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
                      <span className="line-clamp-2">{s.prompt}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 opacity-40 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isStreamingThis = streamingId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    'flex flex-col gap-1 animate-aui-fade-up',
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[90%] rounded-[12px] px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line',
                      msg.role === 'user'
                        ? 'bg-[var(--muted-bg)] text-[var(--text)]'
                        : 'border border-[var(--border)] bg-[var(--preview)] text-[var(--text)]'
                    )}
                  >
                    {msg.text}
                    {isStreamingThis && (
                      <span
                        className="ml-0.5 inline-block h-[13px] w-[2px] translate-y-[2px] bg-[var(--accent)] animate-pulse"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {msg.role === 'assistant' && !isStreamingThis && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="inline-flex items-center gap-1 px-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Copied draft
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy draft</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Live Voice Dictation Banner */}
        {dictating && (
          <div className="mx-3.5 mb-2.5 flex items-center justify-between gap-3 rounded-[11px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-2 animate-aui-fade-up">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                <span className="absolute inset-0 rounded-full bg-[var(--accent)] animate-ping opacity-40" />
                <Mic className="relative h-3 w-3" />
              </span>
              <span className="text-[12px] font-medium text-[var(--accent)]">
                Dictating…
              </span>
              <div className="flex h-5 items-center gap-[3px]" aria-hidden="true">
                {MIC_BARS.map((base, i) => (
                  <span
                    key={i}
                    className="w-[2.5px] rounded-full bg-[var(--accent)] animate-aui-eq"
                    style={{
                      height: `${Math.round(50 + base * 50)}%`,
                      transformOrigin: 'center',
                      animationDelay: `${-((i * 0.09) % 0.84).toFixed(2)}s`,
                      animationDuration: `${(0.54 + (i % 5) * 0.09).toFixed(2)}s`,
                    }}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDictating(false)}
              className="rounded-md bg-[var(--card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)] shadow-2xs hover:bg-[var(--hover-bg)]"
            >
              Done
            </button>
          </div>
        )}

        {/* Composer Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="border-t border-[var(--panel-stroke)] bg-[var(--panel)] p-3"
        >
          <div className="flex items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--focus-ring)]">
            <button
              type="button"
              onClick={() => setDictating((d) => !d)}
              aria-label={dictating ? 'Stop dictation' : 'Start voice dictation'}
              className={cn(
                'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all',
                dictating
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
              )}
            >
              {dictating ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Write a prompt, paste rough notes, or click the mic…"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
            />

            <button
              type="submit"
              disabled={!input.trim() || Boolean(streamingId)}
              aria-label="Send writing prompt"
              className="aui-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium disabled:opacity-40"
            >
              <span>Draft</span>
              <Send className="h-3 w-3" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function WritingAssistantDemo() {
  return (
    <div className="w-full max-w-[640px] mx-auto">
      <WritingAssistant />
    </div>
  );
}
