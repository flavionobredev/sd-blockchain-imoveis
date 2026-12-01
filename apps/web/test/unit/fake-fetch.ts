import type { FetchLike } from '../../server/utils/node-client';

export type FakeReply =
  | { status: number; body?: unknown; nodeId?: string | null }
  | 'network'
  | 'timeout';

/** In-memory fetch: maps a URL prefix (node base URL) to a canned reply. */
export function fakeFetch(replies: Record<string, FakeReply>, calls: string[] = []): FetchLike {
  return async (input) => {
    calls.push(input);
    const key = Object.keys(replies).find((prefix) => input.startsWith(prefix));
    const reply = key ? replies[key]! : 'network';
    if (reply === 'network') throw new TypeError('fetch failed');
    if (reply === 'timeout') throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    const headers = new Headers({ 'content-type': 'application/json' });
    if (reply.nodeId !== null) headers.set('x-node-id', reply.nodeId ?? 'from-header');
    return new Response(reply.body === undefined ? '' : JSON.stringify(reply.body), { status: reply.status, headers });
  };
}
