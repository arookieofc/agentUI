import React from 'react';
import { Moon, Search, Sun } from 'lucide-react';
import { AgentPixelMark } from '../../lib/agent-mark';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  implementedCount: number;
  totalCount: number;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  onOpenSearch,
  implementedCount,
  totalCount,
  onGoHome,
}) => {
  return (
    <header className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-7">
      {/* Mobile brand trigger (hidden on desktop where Sidebar shows it) */}
      <button
        type="button"
        onClick={onGoHome}
        className="inline-flex items-center gap-2 text-left transition-opacity hover:opacity-75 lg:hidden cursor-pointer"
      >
        <AgentPixelMark variant="spark" color="currentColor" size={15} />
        <span className="text-[13px] font-medium tracking-[-0.015em]">affectUI</span>
      </button>

      {/* Quiet status breadcrumb on desktop */}
      <div className="hidden items-center gap-2 lg:flex">
        <span className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
          React + TypeScript
        </span>
        <span style={{ color: 'var(--text-subtle)' }}>·</span>
        <span
          className="rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
          style={{ background: 'var(--muted-bg)', color: 'var(--text-muted)' }}
        >
          {implementedCount} / {totalCount}
        </span>
      </div>

      {/* Right minimal actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex h-[30px] items-center gap-2 rounded-[8px] px-2.5 text-[12.5px] transition-colors lg:hidden cursor-pointer hover:bg-[var(--hover-bg)]"
          style={{
            background: 'var(--card)',
            color: 'var(--text-muted)',
            boxShadow: '0 0 0 1px var(--card-stroke)',
          }}
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="inline-flex h-[30px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--text-muted)' }}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
