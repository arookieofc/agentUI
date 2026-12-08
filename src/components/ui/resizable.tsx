import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Columns2,
  GripHorizontal,
  GripVertical,
  Maximize2,
  Minimize2,
  RotateCcw,
  Rows2,
  Terminal,
  FileCode,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export type ResizableOrientation = 'horizontal' | 'vertical';

export interface ResizableProps {
  orientation?: ResizableOrientation;
  defaultSize?: number; // percentage 0..100 for first pane
  minSize?: number;
  maxSize?: number;
  firstPane: React.ReactNode;
  secondPane: React.ReactNode;
  firstLabel?: string;
  secondLabel?: string;
  className?: string;
  onResize?: (firstPct: number) => void;
}

export const ResizablePanelGroup: React.FC<ResizableProps> = ({
  orientation = 'horizontal',
  defaultSize = 44,
  minSize = 18,
  maxSize = 82,
  firstPane,
  secondPane,
  firstLabel = 'Pane A',
  secondLabel = 'Pane B',
  className,
  onResize,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState(defaultSize);
  const [collapsed, setCollapsed] = useState<'none' | 'first' | 'second'>('none');
  const lastSizeRef = useRef(defaultSize);
  const [isDragging, setIsDragging] = useState(false);

  const clamp = useCallback(
    (val: number) => Math.max(minSize, Math.min(maxSize, val)),
    [minSize, maxSize]
  );

  const effectiveSize = collapsed === 'first' ? 0 : collapsed === 'second' ? 100 : size;

  const updateSize = useCallback(
    (next: number) => {
      const clamped = Math.round(clamp(next) * 10) / 10;
      setCollapsed('none');
      setSize(clamped);
      lastSizeRef.current = clamped;
      onResize?.(clamped);
    },
    [clamp, onResize]
  );

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (orientation === 'horizontal') {
        const pct = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
        updateSize(pct);
      } else {
        const pct = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
        updateSize(pct);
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
  }, [isDragging, orientation, updateSize]);

  const toggleCollapse = (target: 'first' | 'second') => {
    if (collapsed === target) {
      setCollapsed('none');
      setSize(lastSizeRef.current);
      onResize?.(lastSizeRef.current);
    } else {
      if (collapsed === 'none') {
        lastSizeRef.current = size;
      }
      setCollapsed(target);
      onResize?.(target === 'first' ? 0 : 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 3;
    if (orientation === 'horizontal') {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateSize((collapsed === 'first' ? minSize : effectiveSize) - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateSize((collapsed === 'second' ? maxSize : effectiveSize) + step);
      }
    } else {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateSize((collapsed === 'first' ? minSize : effectiveSize) - step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateSize((collapsed === 'second' ? maxSize : effectiveSize) + step);
      }
    }
    if (e.key === 'Home') {
      e.preventDefault();
      updateSize(minSize);
    } else if (e.key === 'End') {
      e.preventDefault();
      updateSize(maxSize);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      updateSize(50);
    }
  };

  const isHorizontal = orientation === 'horizontal';
  const firstPctRounded = Math.round(effectiveSize);
  const secondPctRounded = 100 - firstPctRounded;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)]',
        isHorizontal ? 'flex-row h-[270px]' : 'flex-col h-[320px]',
        isDragging && 'select-none',
        className
      )}
    >
      {/* First Pane */}
      <div
        style={
          isHorizontal
            ? { width: `${effectiveSize}%` }
            : { height: `${effectiveSize}%` }
        }
        className={cn(
          'relative flex flex-col overflow-hidden bg-[var(--panel)]',
          !isDragging && 'transition-[width,height] duration-200 ease-out',
          collapsed === 'first' && 'pointer-events-none opacity-0'
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--panel-stroke)] px-3 py-1.5 bg-[var(--preview)]">
          <span className="truncate text-[11px] font-medium text-[var(--text)]">
            {firstLabel}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
              {firstPctRounded}%
            </span>
            <button
              type="button"
              onClick={() => toggleCollapse('first')}
              className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              title={`Collapse ${firstLabel}`}
              aria-label={`Collapse ${firstLabel}`}
            >
              <Minimize2 className="h-3 w-3" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3 aui-scroll">{firstPane}</div>
      </div>

      {/* Draggable Divider Handle */}
      <div
        role="separator"
        tabIndex={0}
        aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
        aria-label="Resize panes"
        aria-valuemin={minSize}
        aria-valuemax={maxSize}
        aria-valuenow={firstPctRounded}
        onPointerDown={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDoubleClick={() => updateSize(50)}
        onKeyDown={handleKeyDown}
        className={cn(
          'group relative z-10 flex shrink-0 items-center justify-center bg-[var(--border)] outline-none transition-colors',
          isHorizontal
            ? 'w-[1px] cursor-col-resize hover:bg-[#1d93d2] focus-visible:bg-[#1d93d2]'
            : 'h-[1px] cursor-row-resize hover:bg-[#1d93d2] focus-visible:bg-[#1d93d2]',
          isDragging && 'bg-[#1d93d2]'
        )}
      >
        {/* Expanded hit zone */}
        <div
          className={cn(
            'absolute',
            isHorizontal ? '-inset-x-2 inset-y-0' : 'inset-x-0 -inset-y-2'
          )}
        />

        {/* Crisp pill grip */}
        <div
          className={cn(
            'relative flex items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--text-subtle)] shadow-xs transition-all group-hover:border-[#1d93d2]/50 group-hover:text-[#1d93d2] group-focus-visible:border-[#1d93d2] group-focus-visible:ring-2 group-focus-visible:ring-[#1d93d2]/25',
            isHorizontal ? 'h-8 w-3.5' : 'h-3.5 w-8',
            isDragging && 'border-[#1d93d2] bg-[#1d93d2] text-white'
          )}
        >
          {isHorizontal ? (
            <GripVertical className="h-3 w-3" />
          ) : (
            <GripHorizontal className="h-3 w-3" />
          )}
        </div>

        {/* Floating live % badge while dragging */}
        {isDragging && (
          <div className="pointer-events-none absolute z-20 -translate-y-7 rounded-md border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text)] shadow-[var(--shadow-pop)] tabular-nums whitespace-nowrap">
            {firstPctRounded}% / {secondPctRounded}%
          </div>
        )}
      </div>

      {/* Second Pane */}
      <div
        style={
          isHorizontal
            ? { width: `${100 - effectiveSize}%` }
            : { height: `${100 - effectiveSize}%` }
        }
        className={cn(
          'relative flex flex-col overflow-hidden bg-[var(--card)]',
          !isDragging && 'transition-[width,height] duration-200 ease-out',
          collapsed === 'second' && 'pointer-events-none opacity-0'
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--panel-stroke)] px-3 py-1.5 bg-[var(--preview)]">
          <div className="flex items-center gap-1.5 min-w-0">
            {collapsed === 'first' && (
              <button
                type="button"
                onClick={() => toggleCollapse('first')}
                className="inline-flex h-5 items-center gap-1 rounded border border-[var(--border)] bg-[var(--card)] px-1.5 text-[10px] font-medium text-[var(--text)] hover:bg-[var(--hover-bg)]"
              >
                <Maximize2 className="h-2.5 w-2.5" />
                {firstLabel}
              </button>
            )}
            <span className="truncate text-[11px] font-medium text-[var(--text)]">
              {secondLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
              {secondPctRounded}%
            </span>
            <button
              type="button"
              onClick={() => toggleCollapse('second')}
              className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--hover-bg)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              title={`Collapse ${secondLabel}`}
              aria-label={`Collapse ${secondLabel}`}
            >
              <Minimize2 className="h-3 w-3" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3 aui-scroll">{secondPane}</div>
      </div>

      {/* Floating restore pill when second pane is collapsed */}
      {collapsed === 'second' && (
        <button
          type="button"
          onClick={() => toggleCollapse('second')}
          className="absolute right-2.5 bottom-2.5 z-20 inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-medium text-[var(--text)] shadow-[var(--shadow-pop)] hover:bg-[var(--hover-bg)]"
        >
          <Maximize2 className="h-3 w-3" />
          Restore {secondLabel}
        </button>
      )}
    </div>
  );
};

export default function ResizableDemo() {
  const [orientation, setOrientation] = useState<ResizableOrientation>('horizontal');
  const [ratio, setRatio] = useState(44);
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="w-full space-y-2.5">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--preview)] p-0.5">
            <button
              type="button"
              onClick={() => setOrientation('horizontal')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-all',
                orientation === 'horizontal'
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Horizontal
            </button>
            <button
              type="button"
              onClick={() => setOrientation('vertical')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-all',
                orientation === 'vertical'
                  ? 'bg-[var(--card)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              )}
            >
              <Rows2 className="h-3.5 w-3.5" />
              Vertical
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setRatio(44);
              setResetKey((k) => k + 1);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
          Split: {Math.round(ratio)}% / {100 - Math.round(ratio)}% · Focus handle + Arrows
        </span>
      </div>

      {/* Split Panes */}
      <ResizablePanelGroup
        key={`${orientation}-${resetKey}`}
        orientation={orientation}
        defaultSize={44}
        minSize={20}
        maxSize={80}
        firstLabel="Agent Trace"
        secondLabel="Generated Patch"
        onResize={setRatio}
        firstPane={
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <AgentPixelMark variant="code" size={16} color="#1d93d2" />
              <span className="text-[12px] font-medium text-[var(--text)]">
                planner-v2 · run_94f2
              </span>
            </div>
            <div className="space-y-1.5 text-[11.5px]">
              {[
                { step: 'Read metering-chart.tsx', ms: '42ms', ok: true },
                { step: 'Inspect token stream hooks', ms: '118ms', ok: true },
                { step: 'Synthesize SVG gradient patch', ms: '640ms', ok: true },
                { step: 'Type-check strict mode', ms: '210ms', ok: true },
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--panel-stroke)] bg-[var(--card)] px-2.5 py-1.5"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Terminal className="h-3 w-3 shrink-0 text-[#1d93d2]" />
                    <span className="truncate text-[var(--text)]">{item.step}</span>
                  </div>
                  <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums shrink-0">
                    {item.ms}
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
        secondPane={
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 font-mono text-[var(--text)]">
                <FileCode className="h-3.5 w-3.5 text-emerald-500" />
                src/hooks/use-stream.ts
              </span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">+12 -3</span>
            </div>
            <pre className="rounded-lg border border-[var(--panel-stroke)] bg-[var(--preview)] p-2.5 font-mono text-[11px] leading-relaxed text-[var(--text)] overflow-x-auto">
              <code>
                <span className="block text-[var(--text-muted)]">  const controller = new AbortController();</span>
                <span className="block bg-rose-500/10 text-rose-600 dark:text-rose-400">- const res = await fetch(endpoint);</span>
                <span className="block bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">+ const res = await fetch(endpoint, {'{'}</span>
                <span className="block bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">+   signal: controller.signal,</span>
                <span className="block bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">+   headers: {'{'} Accept: &apos;text/event-stream&apos; {'}'},</span>
                <span className="block bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">+ {'}'});</span>
                <span className="block text-[var(--text-muted)]">  return parseEventStream(res.body);</span>
              </code>
            </pre>
          </div>
        }
      />
    </div>
  );
}
