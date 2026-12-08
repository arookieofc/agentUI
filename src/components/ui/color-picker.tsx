import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AgentPixelMark } from '../../lib/agent-mark';

export interface ColorPreset {
  name: string;
  hex: string;
}

export interface ColorPickerProps {
  value: string; // #rrggbb
  alpha?: number; // 0..1
  onChange: (hex: string, alpha: number) => void;
  showAlpha?: boolean;
  presets?: ColorPreset[];
  label?: string;
  defaultOpen?: boolean;
  className?: string;
}

interface HSV {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
}

const DEFAULT_PRESETS: ColorPreset[] = [
  { name: 'Signal Blue', hex: '#1d93d2' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Violet', hex: '#7c3aed' },
  { name: 'Magenta', hex: '#dd0674' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Coral', hex: '#f43f5e' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Graphite', hex: '#27272a' },
];

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsv(r: number, g: number, b: number): HSV {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const hh = ((h % 360) + 360) % 360;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vn - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hh < 60) [r1, g1, b1] = [c, x, 0];
  else if (hh < 120) [r1, g1, b1] = [x, c, 0];
  else if (hh < 180) [r1, g1, b1] = [0, c, x];
  else if (hh < 240) [r1, g1, b1] = [0, x, c];
  else if (hh < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function parseColorInput(raw: string): { hex: string; alpha?: number } | null {
  const trimmed = raw.trim();
  const hexParsed = hexToRgb(trimmed);
  if (hexParsed) {
    return { hex: rgbToHex(hexParsed.r, hexParsed.g, hexParsed.b) };
  }
  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i
  );
  if (rgbMatch) {
    const r = clamp(Number(rgbMatch[1]), 0, 255);
    const g = clamp(Number(rgbMatch[2]), 0, 255);
    const b = clamp(Number(rgbMatch[3]), 0, 255);
    const a = rgbMatch[4] !== undefined ? clamp(Number(rgbMatch[4]), 0, 1) : undefined;
    return { hex: rgbToHex(r, g, b), alpha: a };
  }
  return null;
}

const CHECKER_BG =
  'repeating-conic-gradient(rgba(128,128,128,0.18) 0% 25%, transparent 0% 50%) 50% / 8px 8px';

export const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  alpha = 1,
  onChange,
  showAlpha = true,
  presets = DEFAULT_PRESETS,
  label = 'Accent color',
  defaultOpen = true,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [hsv, setHsv] = useState<HSV>(() => {
    const rgb = hexToRgb(value) ?? { r: 29, g: 147, b: 210 };
    return rgbToHsv(rgb.r, rgb.g, rgb.b);
  });
  const [inputText, setInputText] = useState(value.toLowerCase());
  const [inputError, setInputError] = useState(false);
  const [copied, setCopied] = useState(false);

  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const alphaRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setInputText(value.toLowerCase());
    setInputError(false);
    const rgb = hexToRgb(value);
    if (rgb) {
      setHsv((prev) => {
        const next = rgbToHsv(rgb.r, rgb.g, rgb.b);
        // Preserve hue if color is achromatic so slider doesn't jump
        return {
          h: next.s === 0 ? prev.h : next.h,
          s: next.s,
          v: next.v,
        };
      });
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const commitHsv = useCallback(
    (nextHsv: HSV, nextAlpha = alpha) => {
      setHsv(nextHsv);
      const { r, g, b } = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v);
      const hex = rgbToHex(r, g, b);
      setInputText(hex);
      setInputError(false);
      onChange(hex, nextAlpha);
    },
    [alpha, onChange]
  );

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
    commitHsv({ ...hsv, s, v });
  };

  const updateHueFromPointer = (clientX: number) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect) return;
    const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 360);
    commitHsv({ ...hsv, h });
  };

  const updateAlphaFromPointer = (clientX: number) => {
    const rect = alphaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nextAlpha = Math.round(clamp((clientX - rect.left) / rect.width, 0, 1) * 100) / 100;
    onChange(value, nextAlpha);
  };

  const handleInputCommit = () => {
    const parsed = parseColorInput(inputText);
    if (!parsed) {
      setInputError(true);
      return;
    }
    setInputError(false);
    const rgb = hexToRgb(parsed.hex)!;
    const nextHsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    setHsv(nextHsv);
    setInputText(parsed.hex);
    onChange(parsed.hex, parsed.alpha ?? alpha);
  };

  const rgb = hexToRgb(value) ?? { r: 29, g: 147, b: 210 };
  const rgbaString =
    alpha < 1 ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})` : value.toLowerCase();

  const handleCopy = () => {
    navigator.clipboard?.writeText(rgbaString).catch(() => {});
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
  };

  const matchedPreset = presets.find((p) => p.hex.toLowerCase() === value.toLowerCase());

  return (
    <div className={cn('w-full max-w-[300px]', className)}>
      {/* Swatch trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-left shadow-[var(--shadow-card)] transition hover:bg-[var(--hover-bg)]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="relative h-6 w-6 shrink-0 overflow-hidden rounded-md border border-black/10 dark:border-white/15"
            style={{ background: CHECKER_BG }}
          >
            <span
              className="absolute inset-0"
              style={{ backgroundColor: value, opacity: alpha }}
            />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-[var(--text)] truncate">
              {matchedPreset ? matchedPreset.name : label}
            </div>
            <div className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums truncate">
              {value.toUpperCase()}
              {showAlpha && alpha < 1 ? ` · ${Math.round(alpha * 100)}%` : ''}
            </div>
          </div>
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150',
            open && 'rotate-180'
          )}
        />
      </button>

      {/* Popover color card */}
      {open && (
        <div className="mt-2 animate-aui-fade-up rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3 shadow-[var(--shadow-pop)] space-y-3">
          {/* 2D Saturation / Brightness canvas */}
          <div
            ref={svRef}
            role="slider"
            aria-label="Color saturation and brightness"
            aria-valuetext={`Saturation ${Math.round(hsv.s)}%, Brightness ${Math.round(hsv.v)}%`}
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateSvFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons !== 1) return;
              updateSvFromPointer(e.clientX, e.clientY);
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 10 : 2;
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                commitHsv({ ...hsv, s: clamp(hsv.s + step, 0, 100) });
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                commitHsv({ ...hsv, s: clamp(hsv.s - step, 0, 100) });
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                commitHsv({ ...hsv, v: clamp(hsv.v + step, 0, 100) });
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                commitHsv({ ...hsv, v: clamp(hsv.v - step, 0, 100) });
              }
            }}
            className="relative h-36 w-full cursor-crosshair select-none touch-none overflow-hidden rounded-lg border border-black/10 dark:border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{
              backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
              backgroundImage:
                'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
            }}
          >
            <div
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45),0_2px_4px_rgba(0,0,0,0.3)]"
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: value,
              }}
            />
          </div>

          {/* Hue slider */}
          <div className="space-y-2">
            <div
              ref={hueRef}
              role="slider"
              aria-label="Hue"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
              tabIndex={0}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                updateHueFromPointer(e.clientX);
              }}
              onPointerMove={(e) => {
                if (e.buttons !== 1) return;
                updateHueFromPointer(e.clientX);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  commitHsv({ ...hsv, h: clamp(hsv.h + 5, 0, 360) });
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  commitHsv({ ...hsv, h: clamp(hsv.h - 5, 0, 360) });
                }
              }}
              className="relative h-3 w-full cursor-ew-resize select-none touch-none rounded-full border border-black/10 dark:border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{
                background:
                  'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
              }}
            >
              <div
                className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_1px_3px_rgba(0,0,0,0.25)]"
                style={{
                  left: `${(hsv.h / 360) * 100}%`,
                  backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                }}
              />
            </div>

            {/* Opacity slider */}
            {showAlpha && (
              <div
                ref={alphaRef}
                role="slider"
                aria-label="Opacity"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(alpha * 100)}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateAlphaFromPointer(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (e.buttons !== 1) return;
                  updateAlphaFromPointer(e.clientX);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    onChange(value, clamp(Math.round((alpha + 0.05) * 100) / 100, 0, 1));
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    onChange(value, clamp(Math.round((alpha - 0.05) * 100) / 100, 0, 1));
                  }
                }}
                className="relative h-3 w-full cursor-ew-resize select-none touch-none rounded-full border border-black/10 dark:border-white/10 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{ background: CHECKER_BG }}
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `linear-gradient(to right, rgba(${rgb.r},${rgb.g},${rgb.b},0), rgb(${rgb.r},${rgb.g},${rgb.b}))`,
                  }}
                />
                <div
                  className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_1px_3px_rgba(0,0,0,0.25)]"
                  style={{
                    left: `${alpha * 100}%`,
                    backgroundColor: value,
                  }}
                />
              </div>
            )}
          </div>

          {/* Hex / rgb(...) input + opacity readout + copy */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                setInputError(false);
              }}
              onBlur={handleInputCommit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleInputCommit();
              }}
              aria-label="Hex or RGB color value"
              placeholder="#1d93d2 or rgb(29, 147, 210)"
              className={cn(
                'min-w-0 flex-1 rounded-lg border bg-[var(--preview)] px-2.5 py-1.5 font-mono text-[11.5px] text-[var(--text)] outline-none transition',
                inputError
                  ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                  : 'border-[var(--border)] focus:border-[var(--accent)]'
              )}
            />
            {showAlpha && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--preview)] px-2 py-1.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {Math.round(alpha * 100)}%
              </div>
            )}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy color value"
              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--preview)] text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Preset swatches */}
          <div className="border-t border-[var(--border)] pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-[var(--text-subtle)]">
              <span className="font-medium uppercase tracking-wider">Presets</span>
              <span>Parses hex &amp; rgb(...)</span>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {presets.map((preset) => {
                const active = preset.hex.toLowerCase() === value.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={`${preset.name} (${preset.hex})`}
                    aria-label={`${preset.name} ${preset.hex}`}
                    onClick={() => onChange(preset.hex, alpha)}
                    className={cn(
                      'relative flex h-6 w-full items-center justify-center rounded-md border border-black/10 dark:border-white/10 transition hover:scale-105',
                      active && 'ring-2 ring-[var(--text)] ring-offset-1 ring-offset-[var(--card)]'
                    )}
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <Check className="h-3 w-3 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ColorPickerDemo() {
  const [hex, setHex] = useState('#1d93d2');
  const [alpha, setAlpha] = useState(1);

  return (
    <div className="w-full max-w-[520px] mx-auto flex flex-col sm:flex-row items-start justify-center gap-4">
      <ColorPicker
        value={hex}
        alpha={alpha}
        onChange={(nextHex, nextAlpha) => {
          setHex(nextHex);
          setAlpha(nextAlpha);
        }}
        label="Agent badge accent"
        defaultOpen
      />

      {/* Live tinted agent preview */}
      <div className="w-full sm:w-[196px] rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-[var(--shadow-card)] space-y-2.5">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
          Live Preview
        </div>
        <div
          className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] p-2.5 transition"
          style={{
            backgroundColor: `${hex}${Math.round(alpha * 22)
              .toString(16)
              .padStart(2, '0')}`,
          }}
        >
          <AgentPixelMark variant="spark" color={hex} size={22} />
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold text-[var(--text)] truncate">
              Triage Agent
            </div>
            <div className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
              {hex.toUpperCase()} · {Math.round(alpha * 100)}%
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium text-white shadow-xs"
            style={{ backgroundColor: hex, opacity: alpha }}
          >
            Active tag
          </span>
        </div>
      </div>
    </div>
  );
}
