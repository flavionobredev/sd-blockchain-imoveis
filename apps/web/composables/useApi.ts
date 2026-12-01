import type { BffError, ResponseMeta } from '#shared/types/api';

const EMPTY_META: ResponseMeta = { servedBy: '—', nodeId: null, fallback: false };

function isMeta(value: unknown): value is ResponseMeta {
  return typeof value === 'object' && value !== null && typeof (value as ResponseMeta).servedBy === 'string';
}

function pickMeta(body: unknown): ResponseMeta | null {
  const meta = (body as { meta?: unknown } | null | undefined)?.meta;
  return isMeta(meta) ? meta : null;
}

/** Turns any fetch failure into a BFF error with a pt-BR message. */
export function toApiError(error: unknown): BffError {
  const data = (error as { data?: unknown } | null | undefined)?.data as Partial<BffError> | undefined;
  if (data && typeof data.code === 'string' && typeof data.message === 'string') {
    return { code: data.code, message: data.message, meta: isMeta(data.meta) ? data.meta : EMPTY_META };
  }
  return { code: 'NETWORK_ERROR', message: 'Não foi possível falar com o servidor web', meta: EMPTY_META };
}

export interface ApiFetchOptions {
  query?: MaybeRefOrGetter<Record<string, string>>;
  /** Set to false for side fetches that should not change the RF07 badge. */
  updateBadge?: boolean;
}

/** `useFetch` for pages (also runs during SSR); keeps the RF07 badge in sync. */
export function useApiFetch<T>(url: MaybeRefOrGetter<string>, options: ApiFetchOptions = {}) {
  const servedBy = useServedBy();
  const updateBadge = options.updateBadge ?? true;
  const result = useFetch<T>(() => toValue(url), {
    query: options.query,
    onResponse({ response }) {
      const meta = pickMeta(response._data);
      if (meta && updateBadge) servedBy.value = meta;
    },
  });
  if (updateBadge) trackServedByFetch(Promise.resolve(result));
  return result;
}

/** `$fetch` for actions (forms, buttons); keeps the RF07 badge in sync. */
export function useApiRequest() {
  const servedBy = useServedBy();
  return async function apiRequest<T>(url: string, options: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}): Promise<T> {
    return await $fetch<T>(url, {
      method: options.method ?? 'GET',
      body: options.body,
      onResponse({ response }) {
        const meta = pickMeta(response._data);
        if (meta) servedBy.value = meta;
      },
    });
  };
}
