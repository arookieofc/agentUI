import React, { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, CATALOG, CATALOG_BY_SLUG, type CategoryId } from './data/catalog';
import { getImplementedCount } from './registry';
import { Header } from './components/showcase/Header';
import { Sidebar } from './components/showcase/Sidebar';
import { ComponentCard } from './components/showcase/ComponentCard';
import { ComponentDetailModal } from './components/showcase/ComponentDetailModal';
import { SearchModal } from './components/showcase/SearchModal';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [activeSlug, setActiveSlug] = useState<string | null>(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    if (hash.startsWith('components/')) {
      const slug = hash.slice('components/'.length);
      return CATALOG_BY_SLUG[slug] ? slug : null;
    }
    return null;
  });
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (hash.startsWith('components/')) {
        const slug = hash.slice('components/'.length);
        setActiveSlug(CATALOG_BY_SLUG[slug] ? slug : null);
      } else {
        setActiveSlug(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectSlug = (slug: string | null) => {
    setActiveSlug(slug);
    window.location.hash = slug ? `/components/${slug}` : '/components';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sections = useMemo(() => {
    if (activeCategory !== 'all') {
      const cat = CATEGORIES.find((c) => c.id === activeCategory)!;
      return [
        {
          id: cat.id,
          label: cat.label,
          items: CATALOG.filter((c) => c.category === activeCategory),
        },
      ];
    }
    return CATEGORIES.filter((c) => c.id !== 'all').map((cat) => ({
      id: cat.id,
      label: cat.label,
      items: CATALOG.filter((c) => c.category === cat.id),
    }));
  }, [activeCategory]);

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];
  const activeComponent = activeSlug ? CATALOG_BY_SLUG[activeSlug] : null;
  const implementedCount = getImplementedCount();
  const visibleCount = sections.reduce((sum, s) => sum + s.items.length, 0);

  return (
    <div className="aui-shell">
      {/* Frameless left sidebar directly on --bg canvas */}
      <Sidebar
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          if (activeSlug) selectSlug(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        activeSlug={activeSlug}
        onSelectSlug={(slug) => selectSlug(slug)}
        onOpenSearch={() => setSearchOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onGoHome={() => {
          selectSlug(null);
          setActiveCategory('all');
        }}
      />

      {/* Right floating rounded 18px panel */}
      <div className="min-w-0 pt-[8px]">
        <div className="aui-panel">
          <Header
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onOpenSearch={() => setSearchOpen(true)}
            implementedCount={implementedCount}
            totalCount={CATALOG.length}
            onGoHome={() => {
              selectSlug(null);
              setActiveCategory('all');
            }}
          />

          <main className="min-w-0">
            {activeComponent ? (
              <ComponentDetailModal
                meta={activeComponent}
                globalTheme={theme}
                onClose={() => selectSlug(null)}
              />
            ) : (
              <div className="px-5 pt-9 pb-24 sm:px-7">
                {/* affectUI clean editorial page header */}
                <div className="pb-[22px]">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h1
                      className="text-[24px] font-medium leading-[30px] tracking-[-0.025em]"
                      style={{ color: 'var(--text)' }}
                    >
                      {activeCategory === 'all' ? 'Components' : activeCategoryMeta.label}
                    </h1>
                    <span
                      className="text-[13px] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {visibleCount}
                    </span>
                  </div>
                  <p
                    className="mt-2 max-w-[600px] text-[14px] leading-[22px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {activeCategoryMeta.description}
                  </p>
                </div>

                {/* Mobile category strip */}
                <div className="mb-6 flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
                  {CATEGORIES.map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className="shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer"
                        style={{
                          background: active ? 'var(--primary)' : 'var(--card)',
                          color: active ? 'var(--primary-fg)' : 'var(--text-muted)',
                          boxShadow: active ? 'none' : '0 0 0 1px var(--card-stroke)',
                        }}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                {/* Grouped Swiss 3-column sections matching affectUI */}
                <div className="flex flex-col">
                  {sections.map((section, idx) => (
                    <section
                      key={section.id}
                      className={idx > 0 ? 'pt-[52px]' : undefined}
                    >
                      {activeCategory === 'all' && (
                        <div className="flex items-center gap-2 pb-[12px]">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCategory(section.id as CategoryId);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="text-[13px] font-medium transition-colors hover:text-[var(--text)] cursor-pointer"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {section.label}
                          </button>
                          <span
                            className="rounded-full px-[6px] text-[11px] font-medium leading-[17px] tabular-nums"
                            style={{ background: 'var(--muted-bg)', color: 'var(--text-subtle)' }}
                          >
                            {section.items.length}
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-[14px] md:grid-cols-2 xl:grid-cols-3">
                        {section.items.map((meta) => (
                          <ComponentCard
                            key={meta.slug}
                            meta={meta}
                            onInspect={(slug) => selectSlug(slug)}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(slug) => selectSlug(slug)}
      />
    </div>
  );
}
