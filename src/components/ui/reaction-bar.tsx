import React, { useEffect, useRef, useState } from 'react';
import { Check, Heart, MessageSquare, Repeat2, Share2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

interface RollingNumberProps {
  value: number;
  className?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const RollingNumber: React.FC<RollingNumberProps> = ({ value, className }) => {
  const formatted = value.toLocaleString('en-US');

  return (
    <span
      className={cn('inline-flex items-center tabular-nums leading-none overflow-hidden', className)}
      aria-label={formatted}
    >
      {formatted.split('').map((char, idx) => {
        const isDigit = char >= '0' && char <= '9';
        if (!isDigit) {
          return (
            <span key={`sep-${idx}`} aria-hidden="true" className="inline-block">
              {char}
            </span>
          );
        }
        const digit = Number(char);
        return (
          <span
            key={`pos-${formatted.length - idx}`}
            aria-hidden="true"
            className="relative inline-block h-[1.15em] w-[0.64em] overflow-hidden"
          >
            <span
              className="flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateY(-${digit * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="flex h-[1.15em] items-center justify-center">
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
};

export interface ReactionBarProps {
  likes?: number;
  comments?: number;
  reposts?: number;
  liked?: boolean;
  reposted?: boolean;
  commentActive?: boolean;
  onLikeChange?: (liked: boolean, nextCount: number) => void;
  onCommentClick?: () => void;
  onRepostChange?: (reposted: boolean, nextCount: number) => void;
  onShare?: () => void;
  className?: string;
}

export const ReactionBar: React.FC<ReactionBarProps> = ({
  likes = 99,
  comments = 14,
  reposts = 28,
  liked: controlledLiked,
  reposted: controlledReposted,
  commentActive = false,
  onLikeChange,
  onCommentClick,
  onRepostChange,
  onShare,
  className,
}) => {
  const [internalLiked, setInternalLiked] = useState(false);
  const [internalReposted, setInternalReposted] = useState(false);
  const [likePop, setLikePop] = useState(false);
  const [repostPop, setRepostPop] = useState(false);
  const [copied, setCopied] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const isLiked = controlledLiked ?? internalLiked;
  const isReposted = controlledReposted ?? internalReposted;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  };

  const handleLike = () => {
    const next = !isLiked;
    if (controlledLiked === undefined) setInternalLiked(next);
    if (next) {
      setLikePop(true);
      schedule(() => setLikePop(false), 320);
    }
    onLikeChange?.(next, likes + (next ? 1 : -1));
  };

  const handleRepost = () => {
    const next = !isReposted;
    if (controlledReposted === undefined) setInternalReposted(next);
    if (next) {
      setRepostPop(true);
      schedule(() => setRepostPop(false), 320);
    }
    onRepostChange?.(next, reposts + (next ? 1 : -1));
  };

  const handleShare = () => {
    setCopied(true);
    onShare?.();
    schedule(() => setCopied(false), 1600);
  };

  const displayLikes = controlledLiked !== undefined ? likes : likes + (internalLiked ? 1 : 0);
  const displayReposts = controlledReposted !== undefined ? reposts : reposts + (internalReposted ? 1 : 0);

  return (
    <div
      role="group"
      aria-label="Post reactions"
      className={cn(
        'inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--card)] p-1 shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* Like */}
      <button
        type="button"
        onClick={handleLike}
        aria-pressed={isLiked}
        aria-label={isLiked ? 'Unlike' : 'Like'}
        className={cn(
          'relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer select-none',
          isLiked
            ? 'bg-rose-500/10 text-[#dd0674] dark:text-rose-400'
            : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
        )}
      >
        <span className="relative inline-flex items-center justify-center">
          <Heart
            className={cn(
              'h-3.5 w-3.5 transition-transform duration-200',
              isLiked && 'fill-current',
              likePop && 'scale-125'
            )}
          />
          {likePop && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border border-rose-500/70"
              style={{ animation: 'aui-pulse-ring 0.36s ease-out forwards' }}
            />
          )}
        </span>
        <RollingNumber value={displayLikes} />
      </button>

      <span className="mx-0.5 h-3.5 w-px bg-[var(--panel-stroke)]" aria-hidden="true" />

      {/* Comment */}
      <button
        type="button"
        onClick={onCommentClick}
        aria-pressed={commentActive}
        aria-label="Comment"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer select-none',
          commentActive
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
        )}
      >
        <MessageSquare className={cn('h-3.5 w-3.5 transition-transform', commentActive && 'fill-current scale-105')} />
        <RollingNumber value={comments} />
      </button>

      <span className="mx-0.5 h-3.5 w-px bg-[var(--panel-stroke)]" aria-hidden="true" />

      {/* Repost */}
      <button
        type="button"
        onClick={handleRepost}
        aria-pressed={isReposted}
        aria-label={isReposted ? 'Undo repost' : 'Repost'}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer select-none',
          isReposted
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
        )}
      >
        <Repeat2
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-300',
            repostPop && 'rotate-180 scale-115'
          )}
        />
        <RollingNumber value={displayReposts} />
      </button>

      <span className="mx-0.5 h-3.5 w-px bg-[var(--panel-stroke)]" aria-hidden="true" />

      {/* Share */}
      <button
        type="button"
        onClick={handleShare}
        aria-label="Share link"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer select-none',
          copied
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
        )}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            <span>Copied</span>
          </>
        ) : (
          <Share2 className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
};

export default function ReactionBarDemo() {
  const [likes, setLikes] = useState(99);
  const [liked, setLiked] = useState(false);
  const [reposts, setReposts] = useState(19);
  const [reposted, setReposted] = useState(false);
  const [comments, setComments] = useState(12);
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setComments((c) => c + 1);
    setReplyText('');
    setShowReply(false);
  };

  return (
    <div className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
      {/* Compact context snippet */}
      <div className="mb-3.5 flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--panel-stroke)] bg-[var(--preview)]">
          <AgentPixelMark variant="spark" size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[var(--text)]">Release Agent</span>
            <span className="text-[11px] text-[var(--text-subtle)]">· 2m ago</span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
            Shipped streaming compaction v2.4 — median context size dropped by 38% across 4,120 runs with zero recall loss.
          </p>
        </div>
      </div>

      {/* Pill & utility trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReactionBar
          likes={likes}
          liked={liked}
          comments={comments}
          commentActive={showReply}
          reposts={reposts}
          reposted={reposted}
          onLikeChange={(nextLiked, nextCount) => {
            setLiked(nextLiked);
            setLikes(nextCount);
          }}
          onCommentClick={() => setShowReply((v) => !v)}
          onRepostChange={(nextReposted, nextCount) => {
            setReposted(nextReposted);
            setReposts(nextCount);
          }}
        />

        <button
          type="button"
          onClick={() => setLikes((n) => n + 10)}
          className="rounded-[7px] border border-[var(--border)] bg-[var(--preview)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer tabular-nums"
        >
          +10 likes
        </button>
      </div>

      {/* Inline quick reply when Comment clicked */}
      {showReply && (
        <form
          onSubmit={handleSendReply}
          className="mt-3 flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--preview)] p-1.5 animate-aui-fade-up"
        >
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a quick reply..."
            className="min-w-0 flex-1 bg-transparent px-2 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!replyText.trim()}
            className="aui-btn-primary rounded-[7px] px-2.5 py-1 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            Reply
          </button>
        </form>
      )}
    </div>
  );
}
