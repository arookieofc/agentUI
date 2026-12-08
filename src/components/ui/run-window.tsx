import React, { useRef, useState } from 'react';
import { Clock, CheckCircle2, PauseCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark, type AgentMarkVariant } from '../../lib/agent-mark';

export interface RunWindowProps {
  agentName?: string;
  agentVariant?: AgentMarkVariant;
  initialStartHour?: number;
  initialEndHour?: number;
  /** Current time in fractional hours (0..24) */
  nowHour?: number;
  timezone?: string;
  className?: string;
}

type DragMode = 'move' | 'resize-start' | 'resize-end';

function formatClock(hourVal: number): string {
  const clamped = Math.max(0, Math.min(24, hourVal));
  if (clamped === 24) return '24:00';
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const RunWindow: React.FC<RunWindowProps> = ({
  agentName = 'Nightly Indexer',
  agentVariant = 'grid',
  initialStartHour = 1,
  initialEndHour = 7,
  nowHour: initialNow = 14.5,
  timezone = 'UTC',
  className,
}) => {
  const [startHour, setStartHour] = useState<number>(initialStartHour);
  const [endHour, setEndHour] = useState<number>(initialEndHour);
  const [nowHour, setNowHour] = useState<number>(initialNow);
  const [activeDrag, setActiveDrag] = useState<DragMode | null>(null);

  const rulerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mode: DragMode;
    clientX: number;
    initStart: number;
    initEnd: number;
    width: number;
  } | null>(null);

  const isInsideWindow = nowHour >= startHour && nowHour <= endHour;
  const durationHours = Math.max(0.5, endHour - startHour);

  const beginDrag = (e: React.PointerEvent<HTMLElement>, mode: DragMode) => {
    e.stopPropagation();
    const ruler = rulerRef.current;
    if (!ruler) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveDrag(mode);
    dragRef.current = {
      mode,
      clientX: e.clientX,
      initStart: startHour,
      initEnd: endHour,
      width: ruler.getBoundingClientRect().width || 1,
    };
  };

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const rawDelta = ((e.clientX - d.clientX) / d.width) * 24;
    // Snap to 0.5h (30-minute) increments
    const snapped = Math.round(rawDelta * 2) / 2;

    if (d.mode === 'move') {
      const span = d.initEnd - d.initStart;
      const nextStart = Math.max(0, Math.min(24 - span, d.initStart + snapped));
      setStartHour(nextStart);
      setEndHour(nextStart + span);
    } else if (d.mode === 'resize-start') {
      const nextStart = Math.max(0, Math.min(d.initEnd - 1, d.initStart + snapped));
      setStartHour(nextStart);
    } else if (d.mode === 'resize-end') {
      const nextEnd = Math.min(24, Math.max(d.initStart + 1, d.initEnd + snapped));
      setEndHour(nextEnd);
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // already released
      }
      dragRef.current = null;
      setActiveDrag(null);
    }
  };

  const leftPct = (startHour / 24) * 100;
  const widthPct = ((endHour - startHour) / 24) * 100;
  const nowPct = (nowHour / 24) * 100;

  return (
    <div
      className={cn(
        'w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] overflow-hidden',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)]">
            <AgentPixelMark
              variant={agentVariant}
              color={isInsideWindow ? '#10b981' : '#1d93d2'}
              size={15}
              active={isInsideWindow}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-[var(--text)]">
                {agentName}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium',
                  isInsideWindow
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                )}
              >
                {isInsideWindow ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Active now
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-3 w-3" /> Waiting for window
                  </>
                )}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Drag block or pull handles to change allowed execution hours.
            </p>
          </div>
        </div>

        {/* Live Formatted Window Readout */}
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2.5 py-1 font-mono text-[11.5px] font-semibold text-[var(--text)] tabular-nums">
          <Clock className="h-3.5 w-3.5 text-[#1d93d2]" />
          <span>
            {formatClock(startHour)} – {formatClock(endHour)}
          </span>
          <span className="text-[10px] font-normal text-[var(--text-muted)]">
            {timezone} ({durationHours}h)
          </span>
        </div>
      </div>

      {/* 24h Interactive Time Ruler */}
      <div className="p-4 space-y-3">
        <div className="relative pt-6 pb-6 select-none">
          {/* "Now" Top Label */}
          <div
            style={{ left: `${nowPct}%` }}
            className="pointer-events-none absolute top-0 -translate-x-1/2 z-30 flex flex-col items-center"
          >
            <span className="rounded-full bg-[#1d93d2] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white leading-none tabular-nums shadow-sm">
              Now {formatClock(nowHour)}
            </span>
          </div>

          {/* Ruler Track */}
          <div
            ref={rulerRef}
            className="relative h-14 w-full rounded-[10px] border border-[var(--border)] bg-[var(--preview)] overflow-visible"
          >
            {/* 24 Hourly Tick Marks */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[10px]">
              {Array.from({ length: 25 }).map((_, h) => {
                const isMajor = h % 3 === 0;
                return (
                  <div
                    key={h}
                    style={{ left: `${(h / 24) * 100}%` }}
                    className="absolute top-0 bottom-0"
                  >
                    <div
                      className={cn(
                        'w-px',
                        isMajor
                          ? 'h-3 bg-[var(--text-subtle)]/65'
                          : 'h-1.5 bg-[var(--border)]'
                      )}
                    />
                    <div
                      className={cn(
                        'absolute bottom-0 w-px',
                        isMajor
                          ? 'h-3 bg-[var(--text-subtle)]/65'
                          : 'h-1.5 bg-[var(--border)]'
                      )}
                    />
                  </div>
                );
              })}
            </div>

            {/* Draggable & Resizable Shaded Window Block */}
            <div
              onPointerDown={(e) => beginDrag(e, 'move')}
              onPointerMove={handleMove}
              onPointerUp={endDrag}
              style={{
                left: `${leftPct}%`,
                width: `${widthPct}%`,
              }}
              className={cn(
                'absolute top-1.5 bottom-1.5 z-10 flex items-center justify-center rounded-[8px] border touch-none select-none transition-colors',
                isInsideWindow
                  ? 'border-emerald-500/70 bg-emerald-500/15'
                  : 'border-[#1d93d2]/70 bg-[#1d93d2]/14',
                activeDrag === 'move' ? 'cursor-grabbing shadow-sm' : 'cursor-grab'
              )}
            >
              {/* Left Resize Handle Grip */}
              <div
                role="slider"
                aria-label="Window start hour"
                aria-valuemin={0}
                aria-valuemax={endHour - 1}
                aria-valuenow={startHour}
                onPointerDown={(e) => beginDrag(e, 'resize-start')}
                onPointerMove={handleMove}
                onPointerUp={endDrag}
                className="group absolute -left-1.5 top-1 bottom-1 flex w-3 cursor-ew-resize items-center justify-center touch-none"
              >
                <div
                  className={cn(
                    'h-6 w-1.5 rounded-full border bg-[var(--card)] shadow-sm transition-transform group-hover:scale-110',
                    isInsideWindow ? 'border-emerald-500' : 'border-[#1d93d2]'
                  )}
                />
              </div>

              {/* Center Agent Pixel Mark + Time Label */}
              <div className="pointer-events-none flex items-center gap-1.5 px-3 overflow-hidden">
                <AgentPixelMark
                  variant={agentVariant}
                  color={isInsideWindow ? '#10b981' : '#1d93d2'}
                  size={14}
                />
                {widthPct >= 18 && (
                  <span
                    className={cn(
                      'truncate font-mono text-[10.5px] font-semibold tabular-nums',
                      isInsideWindow
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-[#1d93d2]'
                    )}
                  >
                    {formatClock(startHour)}–{formatClock(endHour)}
                  </span>
                )}
              </div>

              {/* Right Resize Handle Grip */}
              <div
                role="slider"
                aria-label="Window end hour"
                aria-valuemin={startHour + 1}
                aria-valuemax={24}
                aria-valuenow={endHour}
                onPointerDown={(e) => beginDrag(e, 'resize-end')}
                onPointerMove={handleMove}
                onPointerUp={endDrag}
                className="group absolute -right-1.5 top-1 bottom-1 flex w-3 cursor-ew-resize items-center justify-center touch-none"
              >
                <div
                  className={cn(
                    'h-6 w-1.5 rounded-full border bg-[var(--card)] shadow-sm transition-transform group-hover:scale-110',
                    isInsideWindow ? 'border-emerald-500' : 'border-[#1d93d2]'
                  )}
                />
              </div>
            </div>

            {/* Thin Vertical "Now" Accent Line */}
            <div
              style={{ left: `${nowPct}%` }}
              className="pointer-events-none absolute -top-1.5 -bottom-1.5 z-20 w-[1.5px] bg-[#1d93d2]"
            >
              <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#1d93d2]" />
            </div>
          </div>

          {/* Major Hour Axis Labels */}
          <div className="relative mt-1.5 h-3.5">
            {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => (
              <span
                key={h}
                style={{ left: `${(h / 24) * 100}%` }}
                className={cn(
                  'absolute font-mono text-[9.5px] text-[var(--text-muted)] tabular-nums',
                  h === 0
                    ? 'translate-x-0'
                    : h === 24
                      ? '-translate-x-full'
                      : '-translate-x-1/2'
                )}
              >
                {String(h).padStart(2, '0')}h
              </span>
            ))}
          </div>
        </div>

        {/* Presets & Simulate Current Time */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[var(--text-muted)]">Presets:</span>
            {[
              { label: 'Off-peak (01–07)', s: 1, e: 7 },
              { label: 'Workday (09–17)', s: 9, e: 17 },
              { label: 'Evening (18–23)', s: 18, e: 23 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setStartHour(p.s);
                  setEndHour(p.e);
                }}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer',
                  startHour === p.s && endHour === p.e
                    ? 'border-[#1d93d2]/50 bg-[var(--accent-soft)] text-[#1d93d2]'
                    : 'border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-[10.5px] text-[var(--text-muted)]">
            <span>Test “Now”</span>
            <input
              type="range"
              min={0}
              max={23.5}
              step={0.5}
              value={nowHour}
              onChange={(e) => setNowHour(Number(e.target.value))}
              className="w-20 accent-[#1d93d2] cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default function RunWindowDemo() {
  return <RunWindow />;
}
