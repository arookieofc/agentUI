import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  LayoutGrid,
  Moon,
  Search,
  Sun,
  Bot,
  MessageSquare,
  SlidersHorizontal,
  BarChart3,
  Compass,
  Bell,
  SquareStack,
  MousePointerClick,
} from 'lucide-react';
import { CATEGORIES, CATALOG, type CategoryId } from '../../data/catalog';
import { AgentPixelMark } from '../../lib/agent-mark';
import { cn } from '../../lib/utils';

interface SidebarProps {
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  activeSlug: string | null;
  onSelectSlug: (slug: string) => void;
  onOpenSearch: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGoHome: () => void;
}

const CAT_ICONS: Record<Exclude<CategoryId, 'all'>, React.FC<{ className?: string }>> = {
  agents: Bot,
  chat: MessageSquare,
  inputs: SlidersHorizontal,
  'data-display': BarChart3,
  navigation: Compass,
  feedback: Bell,
  cards: SquareStack,
  buttons: MousePointerClick,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeCategory,
  onSelectCategory,
  activeSlug,
  onSelectSlug,
  onOpenSearch,
  theme,
  onToggleTheme,
  onGoHome,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    agents: false,
    chat: false,
    inputs: false,
    'data-display': false,
    navigation: false,
    feedback: false,
    cards: false,
    buttons: false,
  });

  const grouped = useMemo(() => {
    const map: Record<string, typeof CATALOG> = {};
    for (const item of CATALOG) {
      (map[item.category] ||= []).push(item);
    }
    return map;
  }, []);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-[100dvh] w-[256px] shrink-0 py-2 select-none">
      {/* Top brand bar */}
      <div className="flex h-[38px] items-center justify-between pl-[17px] pr-[10px]">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 rounded-md py-1 text-left transition-opacity hover:opacity-75 cursor-pointer"
        >
          <AgentPixelMark variant="spark" color="currentColor" size={15} />
          <span className="text-[13px] font-medium tracking-[-0.015em]">
            affectUI
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
          className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer hover:bg-[var(--hover-bg)]"
          style={{ color: 'var(--text-muted)' }}
        >
          {theme === 'dark' ? <Sun className="h-[14px] w-[14px]" /> : <Moon className="h-[14px] w-[14px]" />}
        </button>
      </div>

      {/* Floating pill search trigger matching affectUI */}
      <div className="px-[10px] pt-[6px] pb-[6px]">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-[32px] w-full items-center justify-between gap-2 rounded-[8px] px-[10px] text-[13px] transition-shadow cursor-pointer"
          style={{
            background: 'var(--card)',
            color: 'var(--text-muted)',
            boxShadow: '0 0 0 1px var(--card-stroke), 0 1px 1.5px rgba(0, 0, 0, 0.04)',
          }}
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-[13.5px] w-[13.5px] shrink-0 opacity-65" />
            <span>Search</span>
          </span>
          <span className="flex items-center gap-[3px]">
            <kbd
              className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] px-1 font-sans text-[10.5px] font-medium"
              style={{ background: 'var(--muted-bg)', color: 'var(--text-subtle)' }}
            >
              ⌘
            </kbd>
            <kbd
              className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] px-1 font-sans text-[10.5px] font-medium"
              style={{ background: 'var(--muted-bg)', color: 'var(--text-subtle)' }}
            >
              K
            </kbd>
          </span>
        </button>
      </div>

      {/* Scrollable tree with smooth edge fade */}
      <div className="aui-sidebar-scroll flex-1 overflow-y-auto px-[10px] pt-[8px] pb-[36px]">
        {/* All Components */}
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className={cn(
            'flex w-full items-center gap-2 rounded-[8px] px-[8px] py-[5.5px] text-[13px] transition-colors cursor-pointer',
            activeCategory === 'all' && !activeSlug ? 'font-medium' : ''
          )}
          style={{
            background: activeCategory === 'all' && !activeSlug ? 'var(--hover-bg)' : 'transparent',
            color: activeCategory === 'all' && !activeSlug ? 'var(--text)' : 'var(--text-muted)',
          }}
        >
          <LayoutGrid className="h-[14px] w-[14px] shrink-0 opacity-80" />
          <span className="flex-1 truncate text-left">All Components</span>
          <span
            className="rounded-full px-[6px] text-[11px] font-medium leading-[17px] tabular-nums"
            style={{ background: 'var(--muted-bg)', color: 'var(--text-subtle)' }}
          >
            {CATALOG.length}
          </span>
        </button>

        {/* Categories label */}
        <div
          className="px-[8px] pt-[18px] pb-[5px] text-[11.5px] font-normal"
          style={{ color: 'var(--text-subtle)' }}
        >
          Categories
        </div>

        {/* Collapsible category trees */}
        <div className="flex flex-col gap-[2px]">
          {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => {
            const catId = cat.id as Exclude<CategoryId, 'all'>;
            const items = grouped[catId] ?? [];
            const Icon = CAT_ICONS[catId];
            const isActiveCat = activeCategory === catId && !activeSlug;
            const hasActiveChild = items.some((i) => i.slug === activeSlug);
            const isOpen = openGroups[catId] || hasActiveChild;

            return (
              <div key={catId} className="flex flex-col">
                <div
                  className="group flex items-center rounded-[8px] transition-colors"
                  style={{
                    background: isActiveCat ? 'var(--hover-bg)' : 'transparent',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(catId)}
                    aria-expanded={isOpen}
                    aria-label={`Toggle ${cat.label}`}
                    className="flex h-[28px] w-[22px] shrink-0 items-center justify-center rounded-[6px] transition-colors cursor-pointer hover:bg-[var(--hover-bg)]"
                    style={{ color: 'var(--text-subtle)' }}
                  >
                    <ChevronRight
                      className={cn(
                        'h-[12px] w-[12px] transition-transform duration-200',
                        isOpen && 'rotate-90'
                      )}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectCategory(catId)}
                    className={cn(
                      'flex min-w-0 flex-1 items-center gap-[7px] py-[5px] pr-[8px] pl-[2px] text-left text-[13px] transition-colors cursor-pointer',
                      isActiveCat || hasActiveChild ? 'font-medium' : 'hover:text-[var(--text)]'
                    )}
                    style={{
                      color: isActiveCat || hasActiveChild ? 'var(--text)' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="h-[13.5px] w-[13.5px] shrink-0 opacity-75" />
                    <span className="flex-1 truncate">{cat.label}</span>
                    <span
                      className="text-[11px] tabular-nums"
                      style={{ color: 'var(--text-subtle)' }}
                    >
                      {items.length}
                    </span>
                  </button>
                </div>

                {/* Animated collapsible subnav */}
                <div
                  className="grid transition-[grid-template-rows] duration-200 ease-out"
                  style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                >
                  <div className="overflow-hidden">
                    <div className="flex flex-col gap-[1px] py-[2px]">
                      {items.map((item) => {
                        const active = activeSlug === item.slug;
                        return (
                          <button
                            key={item.slug}
                            type="button"
                            onClick={() => onSelectSlug(item.slug)}
                            className={cn(
                              'truncate rounded-[7px] py-[4.5px] pl-[30px] pr-[8px] text-left text-[12.5px] transition-colors cursor-pointer',
                              active ? 'font-medium' : 'hover:bg-[var(--hover-bg)] hover:text-[var(--text)]'
                            )}
                            style={{
                              background: active ? 'var(--hover-bg)' : 'transparent',
                              color: active ? 'var(--text)' : 'var(--text-muted)',
                            }}
                          >
                            {item.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
