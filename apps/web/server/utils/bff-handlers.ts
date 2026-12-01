import type { H3Event } from 'h3';
import type { BffError, BffSuccess } from '#shared/types/api';
import { buildMeta, sendBffError, sendNodeResponse } from './bff-error';
import { callNode } from './node-client';
import { getNodeTargets, getNodeTimeouts, type NodeTarget } from './node-registry';
import { readWithFallback } from './read-with-fallback';
import { getServerName } from './server-name';

/** Read route: coordinator -> replicas, first 2xx/4xx wins (FR-007). */
export async function handleFallbackRead(event: H3Event, path: string, targets?: NodeTarget[]): Promise<BffSuccess<unknown> | BffError> {
  const servedBy = getServerName(event);
  const result = await readWithFallback(targets ?? getNodeTargets(event), path, { timeoutMs: getNodeTimeouts(event).readTimeoutMs });
  if (!result.ok) return sendBffError(event, 'NO_NODE_AVAILABLE', buildMeta(servedBy));
  return sendNodeResponse(event, result.response, buildMeta(servedBy, result.response.nodeId, result.fallback));
}

/** Write route: coordinator only, no retry (FR-006). */
export async function handleCoordinatorWrite(event: H3Event, path: string): Promise<BffSuccess<unknown> | BffError> {
  const servedBy = getServerName(event);
  const body = await readBody(event).catch(() => undefined);
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return sendBffError(event, 'INVALID_DATA', buildMeta(servedBy));
  }
  const coordinator = getNodeTargets(event).find((target) => target.role === 'coordinator');
  if (!coordinator) return sendBffError(event, 'COORDINATOR_UNAVAILABLE', buildMeta(servedBy));
  const result = await callNode(coordinator, path, { method: 'POST', body, timeoutMs: getNodeTimeouts(event).writeTimeoutMs });
  if (!result.ok) return sendBffError(event, 'COORDINATOR_UNAVAILABLE', buildMeta(servedBy));
  return sendNodeResponse(event, result, buildMeta(servedBy, result.nodeId, false));
}
