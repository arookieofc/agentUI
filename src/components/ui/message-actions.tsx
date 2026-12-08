import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type FeedbackReason = string;

export interface MessageActionsProps {
  messageText: string;
  versionIndex: number;
  totalVersions: number;
  showVersionSwitcher?: boolean;
  onVersionChange?: (nextIndex: number) => void;
  onRegenerate?: () => void;
  onFeedback?: (vote: 'up' | 'down' | null, reason?: FeedbackReason) => void;
  onReadingChange?: (reading: boolean) => void;
  className?: string;
}

const POSITIVE_REASONS = ['Accurate', 'Concise', 'Great tone', 'Helpful example'];
const NEGATIVE_REASONS = ['Inaccurate', 'Too verbose', 'Missed context', 'Outdated'];
const EQ_BARS = [
  { delay: '-0.12s', duration: '0.62s' },
  { delay: '-0.38s', duration: '0.76s' },
  { delay: '-0.24s', duration: '0.58s' },
  { delay: '-0.48s', duration: '0.82s' },
];

export const MessageActions: React.FC<MessageActionsProps> = ({
  messageText,
  versionIndex,
  totalVersions,
  showVersionSwitcher = false,
  onVersionChange,
  onRegenerate,
  onFeedback,
  onReadingChange,
  className,
}) => {
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [switcherVisible, setSwitcherVisible] = useState(showVersionSwitcher);
  const [vote, setVote] = useState<'up' | 'down' | null>(null);
  const [popping, setPopping] = useState<'up' | 'down' | null>(null);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const timersRef = useRef<number[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(messageText).catch(() => {});
    }
    setCopied(true);
    schedule(() => setCopied(false), 1800);
  };

  const handleRegenerate = () => {
    if (regenerating) return;
    setRegenerating(true);
    schedule(() => {
      setRegenerating(false);
      setSwitcherVisible(true);
      onRegenerate?.();
    }, 620);
  };

  const handleVote = (next: 'up' | 'down') => {
    const resolved = vote === next ? null : next;
    setVote(resolved);
    setSelectedReason(null);
    if (resolved) {
      setPopping(resolved);
      schedule(() => setPopping(null), 240);
    }
    onFeedback?.(resolved);
  };

  const handleReasonClick = (reason: string) => {
    setSelectedReason(reason);
    onFeedback?.(vote, reason);
  };

  const toggleReadAloud = () => {
    const next = !reading;
    setReading(next);
    onReadingChange?.(next);
  };

  const reasons = vote === 'up' ? POSITIVE_REASONS : NEGATIVE_REASONS;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center gap-1">
        {/* Copy morphing to checkmark */}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Copied' : 'Copy message'}
          className={cn(
            'group inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[12px] transition-all duration-150',
            copied
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
          )}
        >
          <span className="relative flex h-3.5 w-3.5 items-center justify-center">
            <Copy
              className={cn(
                'absolute h-3.5 w-3.5 transition-all duration-200',
                copied ? 'scale-50 opacity-0 rotate-12' : 'scale-100 opacity-100 rotate-0'
              )}
            />
            <Check
              className={cn(
                'absolute h-3.5 w-3.5 transition-all duration-200',
                copied ? 'scale-100 opacity-100 rotate-0' : 'scale-50 opacity-0 -rotate-12'
              )}
            />
          </span>
          <span className="text-[11.5px] font-medium">
            {copied ? 'Copied' : 'Copy'}
          </span>
        </button>

        {/* Regenerate with unfolding < 2 / 3 > switcher */}
        <div className="inline-flex items-center">
          <button
            type="button"
            onClick={handleRegenerate}
            aria-label="Regenerate response"
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[12px] text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-300',
                regenerating && 'animate-spin text-[var(--accent)]'
              )}
            />
            <span className="text-[11.5px] font-medium">
              {regenerating ? 'Regenerating' : 'Regenerate'}
            </span>
          </button>

          {switcherVisible && totalVersions > 1 && (
            <div className="ml-0.5 inline-flex h-7 items-center rounded-lg border border-[var(--border)] bg-[var(--preview)] px-1 animate-aui-fade-up">
              <button
                type="button"
                onClick={() => onVersionChange?.(Math.max(0, versionIndex - 1))}
                disabled={versionIndex <= 0}
                aria-label="Previous version"
                className="flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-35"
              >
                <ChevronLeft className="h-3 w-3" />
              </button>
              <span className="px-1.5 font-mono text-[11px] font-medium text-[var(--text)] tabular-nums">
                {versionIndex + 1} / {totalVersions}
              </span>
              <button
                type="button"
                onClick={() =>
                  onVersionChange?.(Math.min(totalVersions - 1, versionIndex + 1))
                }
                disabled={versionIndex >= totalVersions - 1}
                aria-label="Next version"
                className="flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-35"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <span className="mx-0.5 h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />

        {/* Thumbs up & down */}
        <button
          type="button"
          onClick={() => handleVote('up')}
          aria-label="Good response"
          aria-pressed={vote === 'up'}
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-150',
            vote === 'up'
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]',
            popping === 'up' && 'scale-125'
          )}
        >
          <ThumbsUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleVote('down')}
          aria-label="Poor response"
          aria-pressed={vote === 'down'}
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-150',
            vote === 'down'
              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
              : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]',
            popping === 'down' && 'scale-125'
          )}
        >
          <ThumbsDown className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />

        {/* Read Aloud / Animated Equalizer */}
        <button
          type="button"
          onClick={toggleReadAloud}
          aria-label={reading ? 'Stop reading aloud' : 'Read aloud'}
          aria-pressed={reading}
          className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[11.5px] font-medium transition-all duration-150',
            reading
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
          )}
        >
          {reading ? (
            <>
              <span
                className="flex h-3.5 w-4 items-end justify-center gap-[2px]"
                aria-hidden="true"
              >
                {EQ_BARS.map((bar, i) => (
                  <span
                    key={i}
                    className="h-full w-[2.5px] rounded-full bg-[var(--accent)] animate-aui-eq"
                    style={{
                      animationDelay: bar.delay,
                      animationDuration: bar.duration,
                    }}
                  />
                ))}
              </span>
              <span>Playing</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              <span>Read aloud</span>
            </>
          )}
        </button>
      </div>

      {/* Quick "Why?" Reason Pill Bar */}
      {vote && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--preview)] px-3 py-2 animate-aui-fade-up">
          <span className="text-[11.5px] font-medium text-[var(--text-muted)]">
            {selectedReason ? 'Thanks for the feedback:' : 'Why?'}
          </span>

          {selectedReason ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
              <Check className="h-3 w-3" />
              {selectedReason}
            </span>
          ) : (
            reasons.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => handleReasonClick(reason)}
                className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
              >
                {reason}
              </button>
            ))
          )}

          <button
            type="button"
            onClick={() => {
              setVote(null);
              setSelectedReason(null);
            }}
            aria-label="Dismiss feedback prompt"
            className="ml-auto flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-subtle)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
};

const SAMPLE_VERSIONS = [
  'Rate-limit keys should combine tenant ID and route template rather than raw IP addresses. Using a sliding-window counter in Redis keeps burst tolerance predictable while avoiding shared-NAT false positives.',
  'Prefer a tenant-scoped sliding window in Redis (e.g. `rl:{tenant}:{route}`) instead of per-IP buckets. That prevents office NAT collisions and lets you attach tiered burst allowances cleanly per plan.',
  'For multi-tenant APIs, key your rate limiter on `tenant_id + endpoint` with a Redis token bucket. Pair it with `Retry-After` headers so SDK clients back off smoothly without hammering retries.',
];

export default function MessageActionsDemo() {
  const [versions, setVersions] = useState<string[]>(SAMPLE_VERSIONS.slice(0, 2));
  const [versionIdx, setVersionIdx] = useState(1);
  const [isReading, setIsReading] = useState(false);

  const currentText = versions[versionIdx] ?? versions[0];

  const handleRegenerate = () => {
    setVersions((prev) => {
      if (prev.length < SAMPLE_VERSIONS.length) {
        const next = [...prev, SAMPLE_VERSIONS[prev.length]];
        setVersionIdx(next.length - 1);
        return next;
      }
      const nextIdx = (versionIdx + 1) % prev.length;
      setVersionIdx(nextIdx);
      return prev;
    });
  };

  return (
    <div className="w-full max-w-[600px] mx-auto">
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
            <AgentPixelMark variant="bot" size={15} active={isReading} />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-semibold text-[var(--text)]">
                Assistant
              </span>
              <span className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                v{versionIdx + 1}
              </span>
              {isReading && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--accent)] animate-aui-fade-up">
                  Speaking…
                </span>
              )}
            </div>
            <p
              className={cn(
                'text-[13.5px] leading-relaxed text-[var(--text)] transition-opacity duration-200',
                isReading && 'text-[var(--text)]'
              )}
            >
              {currentText}
            </p>
          </div>
        </div>

        <div className="border-t border-[var(--panel-stroke)] pt-2.5 pl-10">
          <MessageActions
            messageText={currentText}
            versionIndex={versionIdx}
            totalVersions={versions.length}
            showVersionSwitcher={versions.length > 1}
            onVersionChange={setVersionIdx}
            onRegenerate={handleRegenerate}
            onReadingChange={setIsReading}
          />
        </div>
      </div>
    </div>
  );
}
