import React from 'react';

type ComponentModule = { default: React.ComponentType };

const componentLoaders = import.meta.glob<ComponentModule>('../components/ui/*.tsx');
const rawSourceLoaders = import.meta.glob<string>('../components/ui/*.tsx', {
  query: '?raw',
  import: 'default',
});

const lazyCache = new Map<string, React.LazyExoticComponent<React.ComponentType>>();

function getModuleKey(slug: string): string {
  return `../components/ui/${slug}.tsx`;
}

export function hasComponent(slug: string): boolean {
  return getModuleKey(slug) in componentLoaders;
}

export function getLazyComponent(
  slug: string
): React.LazyExoticComponent<React.ComponentType> | null {
  const key = getModuleKey(slug);
  const loader = componentLoaders[key];
  if (!loader) return null;
  let cached = lazyCache.get(slug);
  if (!cached) {
    cached = React.lazy(loader);
    lazyCache.set(slug, cached);
  }
  return cached;
}

export async function loadComponentSource(slug: string): Promise<string | null> {
  const key = getModuleKey(slug);
  const loader = rawSourceLoaders[key];
  if (!loader) return null;
  try {
    return await loader();
  } catch {
    return null;
  }
}

export function getImplementedCount(): number {
  return Object.keys(componentLoaders).length;
}
