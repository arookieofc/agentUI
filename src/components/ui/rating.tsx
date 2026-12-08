import React, { useState } from 'react';
import { Star, ThumbsUp, ThumbsDown, Check } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

const STAR_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Exceptional'];

export interface StarRatingProps {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  label?: string;
  className?: string;
}

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  max = 5,
  label = 'Rate response quality',
  className,
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const displayValue = hovered !== null ? hovered : value;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(max, value + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(0, value - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(1);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      onChange(0);
    }
  };

  const handleClick = (star: number) => {
    // Clicking the active star again clears the rating
    onChange(value === star ? 0 : star);
  };

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text)]">{label}</span>
        <span className="text-xs text-[var(--text-muted)] tabular-nums min-w-[78px] text-right">
          {displayValue > 0 ? (
            <span className="font-medium text-[var(--text)]">
              {displayValue}/{max} · {STAR_LABELS[displayValue] ?? ''}
            </span>
          ) : (
            'Click or ← →'
          )}
        </span>
      </div>

      {/* Single tab stop slider/radiogroup */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={value > 0 ? `${value} out of ${max} stars` : 'Not rated'}
        onKeyDown={handleKeyDown}
        onMouseLeave={() => setHovered(null)}
        className="inline-flex w-fit items-center gap-1 rounded-[11px] border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 shadow-[var(--shadow-card)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:border-[var(--accent)]"
      >
        {Array.from({ length: max }, (_, idx) => {
          const starNum = idx + 1;
          const active = starNum <= displayValue;
          const isPreview = hovered !== null && starNum <= hovered && starNum > value;
          return (
            <button
              key={starNum}
              type="button"
              tabIndex={-1}
              onMouseEnter={() => setHovered(starNum)}
              onClick={() => handleClick(starNum)}
              aria-label={`Set ${starNum} star${starNum > 1 ? 's' : ''}`}
              className="group p-0.5 rounded-md transition-transform duration-150 hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
            >
              <Star
                className={cn(
                  'h-5 w-5 transition-colors duration-150',
                  active
                    ? isPreview
                      ? 'fill-amber-400/60 text-amber-500 dark:text-amber-400'
                      : 'fill-amber-400 text-amber-500 dark:text-amber-400'
                    : 'fill-transparent text-[var(--border)] group-hover:text-amber-400/70'
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface ReadOnlyStarRatingProps {
  rating: number;
  max?: number;
  reviewCount?: number;
  className?: string;
}

export const ReadOnlyStarRating: React.FC<ReadOnlyStarRatingProps> = ({
  rating,
  max = 5,
  reviewCount,
  className,
}) => {
  const clamped = Math.max(0, Math.min(max, rating));
  return (
    <div
      className={cn('inline-flex items-center gap-2', className)}
      aria-label={`${clamped.toFixed(1)} out of ${max} stars`}
    >
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: max }, (_, idx) => {
          const fillFraction = Math.max(0, Math.min(1, clamped - idx));
          const clipId = `half-star-clip-${idx}-${Math.round(clamped * 10)}`;
          return (
            <svg
              key={idx}
              width="16"
              height="16"
              viewBox="0 0 24 24"
              className="shrink-0"
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y="0" width={24 * fillFraction} height="24" />
                </clipPath>
              </defs>
              {/* Empty outline */}
              <path
                d="M12 2.5l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.4l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.5z"
                className="fill-transparent stroke-[var(--border)]"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Filled portion (full or half) */}
              {fillFraction > 0 && (
                <path
                  d="M12 2.5l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.4l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.5z"
                  clipPath={`url(#${clipId})`}
                  className="fill-amber-400 stroke-amber-500 dark:stroke-amber-400"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          );
        })}
      </div>
      <span className="text-xs font-semibold tabular-nums text-[var(--text)]">
        {clamped.toFixed(1)} out of {max}
      </span>
      {reviewCount !== undefined && (
        <span className="text-xs tabular-nums text-[var(--text-muted)]">
          ({reviewCount.toLocaleString()})
        </span>
      )}
    </div>
  );
};

export type ThumbVote = 'up' | 'down' | null;

export interface ThumbsRatingProps {
  value: ThumbVote;
  onChange: (next: ThumbVote) => void;
  className?: string;
}

const DOWN_REASONS = ['Inaccurate', 'Too verbose', 'Missed context'];

export const ThumbsRating: React.FC<ThumbsRatingProps> = ({
  value,
  onChange,
  className,
}) => {
  const [reason, setReason] = useState<string | null>(null);

  const toggle = (vote: 'up' | 'down') => {
    const next = value === vote ? null : vote;
    onChange(next);
    if (next !== 'down') setReason(null);
  };

  return (
    <div className={cn('space-y-2.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-muted)]">
          {value === 'up'
            ? 'Marked helpful — thanks for the signal'
            : value === 'down'
              ? reason
                ? `Flagged: ${reason}`
                : 'What missed the mark?'
              : 'Was this answer helpful?'}
        </span>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggle('up')}
            aria-pressed={value === 'up'}
            aria-label="Helpful answer"
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-150 cursor-pointer',
              value === 'up'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-[var(--shadow-card)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => toggle('down')}
            aria-pressed={value === 'down'}
            aria-label="Unhelpful answer"
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-150 cursor-pointer',
              value === 'down'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 shadow-[var(--shadow-card)]'
                : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
            )}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {value === 'down' && (
        <div className="flex flex-wrap items-center gap-1.5 animate-aui-fade-up">
          {DOWN_REASONS.map((item) => {
            const active = reason === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setReason(active ? null : item)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                  active
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {active && <Check className="h-3 w-3" />}
                {item}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default function RatingDemo() {
  const [stars, setStars] = useState(4);
  const [thumb, setThumb] = useState<ThumbVote>(null);

  return (
    <div className="w-full max-w-lg mx-auto rounded-[var(--radius-panel)] border border-[var(--panel-stroke)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] space-y-4">
      {/* AI Answer Snippet + Thumbs Rating */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)]">
            <AgentPixelMark variant="spark" color="#1d93d2" size={14} />
          </div>
          <p className="text-xs leading-relaxed text-[var(--text)]">
            Switch the index to <code className="font-mono text-[11px] rounded bg-[var(--muted-bg)] px-1 py-0.5">(org_id, created_at DESC)</code> so the planner avoids a full sort on the trailing 30-day window.
          </p>
        </div>

        <div className="pt-2.5 border-t border-[var(--border)]">
          <ThumbsRating value={thumb} onChange={setThumb} />
        </div>
      </div>

      {/* Interactive 5-Star Rating */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--preview)] p-3.5">
        <StarRating
          value={stars}
          onChange={setStars}
          label="Overall accuracy"
        />
      </div>

      {/* Read-only Half-Star Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-0.5">
        <span className="text-xs text-[var(--text-muted)]">Model benchmark avg</span>
        <ReadOnlyStarRating rating={4.5} reviewCount={1284} />
      </div>
    </div>
  );
}
