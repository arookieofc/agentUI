import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ScrollAreaProps {
  children: React.ReactNode;
  orientation?: 'vertical' | 'horizontal';
  fadeMasks?: boolean;
  alwaysShowThumb?: boolean;
  className?: string;
  viewportClassName?: string;
}

export const ScrollArea: React.FC<ScrollAreaProps> = ({
  children,
  orientation = 'vertical',
  fadeMasks = true,
  alwaysShowThumb = false,
  className,
  viewportClassName,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [thumbSize, setThumbSize] = useState(0);
  const [thumbOffset, setThumbOffset] = useState(0);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [canStart, setCanStart] = useState(false);
  const [canEnd, setCanEnd] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragOriginRef = useRef({ pointer: 0, scroll: 0 });
  const isVertical = orientation === 'vertical';

  const syncMetrics = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;

    const client = isVertical ? el.clientHeight : el.clientWidth;
    const total = isVertical ? el.scrollHeight : el.scrollWidth;
    const pos = isVertical ? el.scrollTop : el.scrollLeft;

    const overflow = total > client + 1;
    setHasOverflow(overflow);
    setCanStart(pos > 2);
    setCanEnd(pos + client < total - 2);

    if (!overflow) {
      setThumbSize(0);
      setThumbOffset(0);
      return;
    }

    const trackLen = Math.max(client - 8, 24);
    const ratio = client / total;
    const size = Math.max(28, Math.round(trackLen * ratio));
    const maxScroll = total - client;
    const maxOffset = trackLen - size;
    const offset = maxScroll > 0 ? (pos / maxScroll) * maxOffset : 0;

    setThumbSize(size);
    setThumbOffset(offset);
  }, [isVertical]);

  useEffect(() => {
    syncMetrics();
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => syncMetrics());
    ro.observe(el);
    if (el.firstElementChild) {
      ro.observe(el.firstElementChild);
    }
    return () => ro.disconnect();
  }, [syncMetrics, children]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const handleScroll = () => {
    syncMetrics();
    setIsScrolling(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setIsScrolling(false);
    }, 900);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const el = viewportRef.current;
      if (!el) return;

      const client = isVertical ? el.clientHeight : el.clientWidth;
      const total = isVertical ? el.scrollHeight : el.scrollWidth;
      const trackLen = Math.max(client - 8, 24);
      const maxOffset = Math.max(trackLen - thumbSize, 1);
      const maxScroll = Math.max(total - client, 0);

      const deltaPointer =
        (isVertical ? e.clientY : e.clientX) - dragOriginRef.current.pointer;
      const nextScroll =
        dragOriginRef.current.scroll + (deltaPointer / maxOffset) * maxScroll;

      if (isVertical) {
        el.scrollTop = nextScroll;
      } else {
        el.scrollLeft = nextScroll;
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, isVertical, thumbSize]);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== trackRef.current) return;
    const el = viewportRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const rect = track.getBoundingClientRect();
    const clickPos = isVertical ? e.clientY - rect.top : e.clientX - rect.left;
    const trackLen = isVertical ? rect.height : rect.width;
    const ratio = Math.max(0, Math.min(1, (clickPos - thumbSize / 2) / Math.max(trackLen - thumbSize, 1)));

    if (isVertical) {
      el.scrollTo({ top: ratio * (el.scrollHeight - el.clientHeight), behavior: 'smooth' });
    } else {
      el.scrollTo({ left: ratio * (el.scrollWidth - el.clientWidth), behavior: 'smooth' });
    }
  };

  const thumbVisible = hasOverflow && (alwaysShowThumb || isHovered || isScrolling || isDragging);

  const maskImage = (() => {
    if (!fadeMasks || !hasOverflow) return undefined;
    const dir = isVertical ? 'to bottom' : 'to right';
    const startStop = canStart ? 'transparent 0%, black 22px' : 'black 0%';
    const endStop = canEnd ? 'black calc(100% - 22px), transparent 100%' : 'black 100%';
    return `linear-gradient(${dir}, ${startStop}, ${endStop})`;
  })();

  return (
    <div
      className={cn('relative overflow-hidden', className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Native Scroll Viewport with Hidden Native Scrollbar */}
      <div
        ref={viewportRef}
        onScroll={handleScroll}
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitMaskImage: maskImage,
          maskImage,
        }}
        className={cn(
          'h-full w-full [&::-webkit-scrollbar]:hidden',
          isVertical ? 'overflow-y-auto overflow-x-hidden' : 'overflow-x-auto overflow-y-hidden',
          viewportClassName
        )}
      >
        {children}
      </div>

      {/* Slim Floating Custom Scrollbar Track + Draggable Thumb */}
      {hasOverflow && (
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          aria-hidden="true"
          className={cn(
            'absolute z-10 select-none transition-opacity duration-200',
            isVertical ? 'top-1 bottom-1 right-1 w-2.5' : 'left-1 right-1 bottom-1 h-2.5',
            thumbVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          )}
        >
          <div
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const el = viewportRef.current;
              if (!el) return;
              dragOriginRef.current = {
                pointer: isVertical ? e.clientY : e.clientX,
                scroll: isVertical ? el.scrollTop : el.scrollLeft,
              };
              setIsDragging(true);
            }}
            style={
              isVertical
                ? {
                    height: `${thumbSize}px`,
                    transform: `translateY(${thumbOffset}px)`,
                  }
                : {
                    width: `${thumbSize}px`,
                    transform: `translateX(${thumbOffset}px)`,
                  }
            }
            className={cn(
              'rounded-full transition-colors cursor-grab active:cursor-grabbing',
              isVertical ? 'mx-auto w-1.5 hover:w-2' : 'my-auto h-1.5 hover:h-2',
              isDragging
                ? 'bg-[#1d93d2]'
                : 'bg-[var(--text-subtle)] hover:bg-[var(--text-muted)]'
            )}
          />
        </div>
      )}
    </div>
  );
};

const ACTIVITY_LOGS = [
  { id: 'ev-108', time: '14:22:09', title: 'Tool call: search_codebase("token_limit")', status: 'ok', ms: '84ms' },
  { id: 'ev-107', time: '14:22:07', title: 'Context window compacted (128k → 42k)', status: 'info', ms: '310ms' },
  { id: 'ev-106', time: '14:21:58', title: 'Model switched to claude-3.7-sonnet', status: 'info', ms: '12ms' },
  { id: 'ev-105', time: '14:21:54', title: 'Policy guard: approved workspace write', status: 'ok', ms: '19ms' },
  { id: 'ev-104', time: '14:21:49', title: 'Retry backoff triggered (429 rate limit)', status: 'warn', ms: '1.2s' },
  { id: 'ev-103', time: '14:21:42', title: 'Generated 3 patch hunks in metering-chart.tsx', status: 'ok', ms: '890ms' },
  { id: 'ev-102', time: '14:21:35', title: 'Verified TypeScript AST diagnostics', status: 'ok', ms: '240ms' },
  { id: 'ev-101', time: '14:21:29', title: 'Indexed 14 workspace files into memory', status: 'ok', ms: '156ms' },
  { id: 'ev-100', time: '14:21:18', title: 'Session hydrated from checkpoint #08', status: 'info', ms: '62ms' },
  { id: 'ev-099', time: '14:21:05', title: 'Sandbox container warmed and verified', status: 'ok', ms: '420ms' },
];

const SNAPSHOT_CARDS = [
  { id: 'snap-1', label: 'Checkpoint #04', tokens: '18.4k', model: 'Sonnet 3.7', score: '98%' },
  { id: 'snap-2', label: 'Checkpoint #05', tokens: '24.1k', model: 'Sonnet 3.7', score: '99%' },
  { id: 'snap-3', label: 'Checkpoint #06', tokens: '31.9k', model: 'GPT-4o', score: '95%' },
  { id: 'snap-4', label: 'Checkpoint #07', tokens: '38.2k', model: 'Sonnet 3.7', score: '99%' },
  { id: 'snap-5', label: 'Checkpoint #08', tokens: '42.0k', model: 'Sonnet 3.7', score: '100%' },
  { id: 'snap-6', label: 'Checkpoint #09', tokens: '49.6k', model: 'Gemini 2.5', score: '97%' },
];

export default function ScrollAreaDemo() {
  const [fadeMasks, setFadeMasks] = useState(true);
  const [alwaysShowThumb, setAlwaysShowThumb] = useState(false);

  return (
    <div className="w-full space-y-3">
      {/* Demo Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text)]">
          Hover, scroll, or drag the slim thumb
        </span>
        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setFadeMasks((v) => !v)}
            className={cn(
              'rounded-md border px-2 py-1 font-medium transition-colors',
              fadeMasks
                ? 'border-[#1d93d2]/40 bg-[var(--accent-soft)] text-[#1d93d2]'
                : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)]'
            )}
          >
            Edge fade: {fadeMasks ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setAlwaysShowThumb((v) => !v)}
            className={cn(
              'rounded-md border px-2 py-1 font-medium transition-colors',
              alwaysShowThumb
                ? 'border-[#1d93d2]/40 bg-[var(--accent-soft)] text-[#1d93d2]'
                : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)]'
            )}
          >
            Thumb: {alwaysShowThumb ? 'Pinned' : 'Auto-hide'}
          </button>
        </div>
      </div>

      {/* Vertical Scroll Area */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--panel-stroke)] bg-[var(--preview)] px-3.5 py-2">
          <span className="text-[11.5px] font-medium text-[var(--text)]">
            Vertical · Agent Execution Feed
          </span>
          <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
            {ACTIVITY_LOGS.length} events
          </span>
        </div>

        <ScrollArea
          orientation="vertical"
          fadeMasks={fadeMasks}
          alwaysShowThumb={alwaysShowThumb}
          className="h-[188px]"
          viewportClassName="p-2.5 pr-4"
        >
          <div className="space-y-1.5">
            {ACTIVITY_LOGS.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2.5 rounded-lg border border-[var(--panel-stroke)] bg-[var(--panel)] px-2.5 py-2 text-[12px] hover:bg-[var(--hover-bg)] transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {log.status === 'ok' && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  )}
                  {log.status === 'warn' && (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  )}
                  {log.status === 'info' && (
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1d93d2]" />
                  )}
                  <span className="truncate text-[var(--text)]">{log.title}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                  <span>{log.ms}</span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[var(--text-subtle)]">
                    <Clock className="h-2.5 w-2.5" />
                    {log.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Horizontal Scroll Area */}
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--panel-stroke)] bg-[var(--preview)] px-3.5 py-2">
          <span className="text-[11.5px] font-medium text-[var(--text)]">
            Horizontal · Context Checkpoints
          </span>
          <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
            Shift + wheel or drag thumb
          </span>
        </div>

        <ScrollArea
          orientation="horizontal"
          fadeMasks={fadeMasks}
          alwaysShowThumb={alwaysShowThumb}
          className="h-[92px]"
          viewportClassName="px-3 pt-2.5 pb-4"
        >
          <div className="flex w-max items-center gap-2.5">
            {SNAPSHOT_CARDS.map((card) => (
              <div
                key={card.id}
                className="w-[146px] shrink-0 rounded-lg border border-[var(--panel-stroke)] bg-[var(--panel)] p-2.5 hover:border-[#1d93d2]/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-[var(--text)]">
                    {card.label}
                  </span>
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {card.score}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[var(--text-muted)] tabular-nums">
                  <span>{card.model}</span>
                  <span className="font-mono">{card.tokens}</span>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
