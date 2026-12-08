import React, { useMemo, useState } from 'react';
import { Command, CornerDownLeft, Search, Sidebar, Sparkles, Undo2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export type KbdPlatform = 'mac' | 'windows';
export type KbdSize = 'sm' | 'md';

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
  keys: string | string[];
  platform?: KbdPlatform;
  size?: KbdSize;
  variant?: 'default' | 'subtle' | 'inverted';
}

const KEY_DISPLAY: Record<string, { mac: string; windows: string; spokenMac: string; spokenWin: string }> = {
  mod: { mac: '⌘', windows: 'Ctrl', spokenMac: 'Command', spokenWin: 'Control' },
  cmd: { mac: '⌘', windows: 'Win', spokenMac: 'Command', spokenWin: 'Windows' },
  ctrl: { mac: '⌃', windows: 'Ctrl', spokenMac: 'Control', spokenWin: 'Control' },
  alt: { mac: '⌥', windows: 'Alt', spokenMac: 'Option', spokenWin: 'Alt' },
  shift: { mac: '⇧', windows: 'Shift', spokenMac: 'Shift', spokenWin: 'Shift' },
  enter: { mac: '↵', windows: 'Enter', spokenMac: 'Return', spokenWin: 'Enter' },
  return: { mac: '↵', windows: 'Enter', spokenMac: 'Return', spokenWin: 'Enter' },
  esc: { mac: 'Esc', windows: 'Esc', spokenMac: 'Escape', spokenWin: 'Escape' },
  escape: { mac: 'Esc', windows: 'Esc', spokenMac: 'Escape', spokenWin: 'Escape' },
  backspace: { mac: '⌫', windows: 'Bksp', spokenMac: 'Delete', spokenWin: 'Backspace' },
  tab: { mac: '⇥', windows: 'Tab', spokenMac: 'Tab', spokenWin: 'Tab' },
  space: { mac: 'Space', windows: 'Space', spokenMac: 'Space', spokenWin: 'Space' },
  up: { mac: '↑', windows: '↑', spokenMac: 'Up Arrow', spokenWin: 'Up Arrow' },
  down: { mac: '↓', windows: '↓', spokenMac: 'Down Arrow', spokenWin: 'Down Arrow' },
  left: { mac: '←', windows: '←', spokenMac: 'Left Arrow', spokenWin: 'Left Arrow' },
  right: { mac: '→', windows: '→', spokenMac: 'Right Arrow', spokenWin: 'Right Arrow' },
};

export function formatShortcutSpoken(keys: string | string[], platform: KbdPlatform): string {
  const list = Array.isArray(keys) ? keys : [keys];
  return list
    .map((raw) => {
      const lower = raw.toLowerCase();
      const mapped = KEY_DISPLAY[lower];
      if (mapped) return platform === 'mac' ? mapped.spokenMac : mapped.spokenWin;
      return raw.length === 1 ? raw.toUpperCase() : raw;
    })
    .join(' + ');
}

export const Kbd: React.FC<KbdProps> = ({
  keys,
  platform = 'mac',
  size = 'md',
  variant = 'default',
  className,
  ...props
}) => {
  const keyList = useMemo(() => (Array.isArray(keys) ? keys : [keys]), [keys]);

  const visualTokens = useMemo(
    () =>
      keyList.map((raw) => {
        const mapped = KEY_DISPLAY[raw.toLowerCase()];
        if (mapped) return platform === 'mac' ? mapped.mac : mapped.windows;
        return raw.length === 1 ? raw.toUpperCase() : raw;
      }),
    [keyList, platform]
  );

  const spokenLabel = useMemo(() => formatShortcutSpoken(keyList, platform), [keyList, platform]);
  const showPlus = platform === 'windows' && visualTokens.length > 1;

  return (
    <kbd
      aria-label={spokenLabel}
      title={spokenLabel}
      className={cn(
        'inline-flex items-center justify-center font-mono font-medium select-none whitespace-nowrap leading-none',
        size === 'sm' ? 'min-h-[19px] min-w-[19px] rounded-[5px] px-1.5 text-[10px]' : 'min-h-[22px] min-w-[22px] rounded-[6px] px-1.5 text-[11px]',
        variant === 'default' &&
          'border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-[0_1px_0_var(--border)]',
        variant === 'subtle' &&
          'border border-[var(--panel-stroke)] bg-[var(--muted-bg)] text-[var(--text-muted)]',
        variant === 'inverted' &&
          'border border-white/15 bg-white/10 text-white dark:border-black/15 dark:bg-black/10 dark:text-neutral-900',
        className
      )}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex items-center gap-[3px]">
        {visualTokens.map((token, idx) => (
          <React.Fragment key={`${token}-${idx}`}>
            {showPlus && idx > 0 && <span className="text-[var(--text-subtle)]">+</span>}
            <span>{token}</span>
          </React.Fragment>
        ))}
      </span>
      <span className="sr-only">{spokenLabel}</span>
    </kbd>
  );
};

interface ShortcutRow {
  id: string;
  label: string;
  keys: string[];
  icon: React.ReactNode;
}

const DEMO_SHORTCUTS: ShortcutRow[] = [
  { id: 'cmd', label: 'Open command menu', keys: ['mod', 'k'], icon: <Search className="h-3.5 w-3.5" /> },
  { id: 'run', label: 'Send & run agent', keys: ['mod', 'enter'], icon: <CornerDownLeft className="h-3.5 w-3.5" /> },
  { id: 'undo', label: 'Undo last edit', keys: ['mod', 'z'], icon: <Undo2 className="h-3.5 w-3.5" /> },
  { id: 'sidebar', label: 'Toggle inspector', keys: ['mod', 'shift', 'b'], icon: <Sidebar className="h-3.5 w-3.5" /> },
  { id: 'ai', label: 'Ask AI inline', keys: ['mod', 'alt', 'a'], icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'esc', label: 'Dismiss overlay', keys: ['esc'], icon: <Command className="h-3.5 w-3.5" /> },
];

export default function KbdDemo() {
  const [platform, setPlatform] = useState<KbdPlatform>('mac');
  const [selectedId, setSelectedId] = useState<string>('cmd');

  const selected = DEMO_SHORTCUTS.find((s) => s.id === selectedId) ?? DEMO_SHORTCUTS[0];

  return (
    <div className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
      {/* Platform switcher */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--panel-stroke)] pb-3">
        <div>
          <div className="text-xs font-medium text-[var(--text)]">Adaptive mod key</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            One <code className="rounded bg-[var(--muted-bg)] px-1 font-mono text-[10px]">mod</code> token adapts by OS
          </div>
        </div>

        <div className="inline-flex items-center rounded-[9px] border border-[var(--border)] bg-[var(--muted-bg)] p-0.5">
          <button
            type="button"
            onClick={() => setPlatform('mac')}
            className={cn(
              'rounded-[7px] px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
              platform === 'mac'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            macOS ⌘
          </button>
          <button
            type="button"
            onClick={() => setPlatform('windows')}
            className={cn(
              'rounded-[7px] px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
              platform === 'windows'
                ? 'bg-[var(--card)] text-[var(--text)] shadow-[var(--shadow-card)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            )}
          >
            Windows / Linux
          </button>
        </div>
      </div>

      {/* Shortcut rows */}
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {DEMO_SHORTCUTS.map((row) => {
          const isSelected = row.id === selectedId;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelectedId(row.id)}
              className={cn(
                'flex items-center justify-between gap-2 rounded-[9px] border px-2.5 py-2 text-left transition-all cursor-pointer',
                isSelected
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
                  : 'border-[var(--panel-stroke)] bg-[var(--preview)] hover:bg-[var(--hover-bg)]'
              )}
            >
              <span className="flex min-w-0 items-center gap-2 text-xs text-[var(--text)]">
                <span className="text-[var(--text-muted)]">{row.icon}</span>
                <span className="truncate">{row.label}</span>
              </span>
              <Kbd keys={row.keys} platform={platform} size="md" />
            </button>
          );
        })}
      </div>

      {/* Screen-reader readout */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-[var(--panel-stroke)] bg-[var(--preview)] px-3 py-2 text-[11px]">
        <span className="text-[var(--text-muted)]">Screen-reader label:</span>
        <span className="font-mono font-medium text-[var(--text)]">
          &ldquo;{formatShortcutSpoken(selected.keys, platform)}&rdquo;
        </span>
      </div>
    </div>
  );
}
