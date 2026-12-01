import type { NuxtApp } from '#app';
import type { ResponseMeta } from '#shared/types/api';

/**
 * Who answered the last BFF request (RF07). Seeded during SSR with the instance
 * that rendered the page, then updated from every `/api/*` response `meta`.
 */
export function useServedBy() {
  return useState<ResponseMeta>('served-by', () => ({
    servedBy: import.meta.server ? String(useRuntimeConfig().serverName || 'WEB-LOCAL') : '—',
    nodeId: null,
    fallback: false,
  }));
}

const pendingByApp = new WeakMap<NuxtApp, Set<Promise<unknown>>>();

/**
 * SSR only: page fetches register here so the RF07 badge (rendered after the page)
 * can wait for them and show the node that actually answered.
 */
export function trackServedByFetch(promise: Promise<unknown>): void {
  if (!import.meta.server) return;
  const nuxtApp = useNuxtApp();
  const pending = pendingByApp.get(nuxtApp) ?? new Set<Promise<unknown>>();
  pendingByApp.set(nuxtApp, pending);
  pending.add(promise);
}

export async function waitForServedByFetches(): Promise<void> {
  if (!import.meta.server) return;
  const pending = pendingByApp.get(useNuxtApp());
  if (pending?.size) await Promise.allSettled([...pending]);
}
