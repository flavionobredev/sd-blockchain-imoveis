import { callNode, type FetchLike, type NodeCallResult, type NodeResponse } from './node-client';
import type { NodeTarget } from './node-registry';

export interface ReadOptions {
  timeoutMs: number;
  fetchImpl?: FetchLike;
}

export type ReadResult =
  | { ok: true; response: NodeResponse; fallback: boolean; attempts: NodeCallResult[] }
  | { ok: false; attempts: NodeCallResult[] };

/** Network error, timeout or 5xx (including 503 CHAIN_INVALID) moves on to the next node. */
export function shouldTryNextNode(result: NodeCallResult): boolean {
  return !result.ok || result.status >= 500;
}

/**
 * Reads from the nodes in registry order (coordinator -> replica-1 -> replica-2, Q1).
 * 2xx and 4xx end the search (Q5: a 404 is a valid answer).
 */
export async function readWithFallback(targets: NodeTarget[], path: string, options: ReadOptions): Promise<ReadResult> {
  const attempts: NodeCallResult[] = [];
  for (const [index, target] of targets.entries()) {
    const result = await callNode(target, path, { timeoutMs: options.timeoutMs, fetchImpl: options.fetchImpl });
    attempts.push(result);
    if (result.ok && !shouldTryNextNode(result)) {
      return { ok: true, response: result, fallback: index > 0, attempts };
    }
  }
  return { ok: false, attempts };
}
