import type { ClusterStatus, ClusterSummary, NodeIntegrity, NodeRole, NodeView } from '#shared/types/api';
import { callNode, type FetchLike } from './node-client';
import type { NodeTarget } from './node-registry';

export interface ClusterStatusOptions {
  timeoutMs: number;
  fetchImpl?: FetchLike;
  now?: () => Date;
}

interface NodeStatusBody {
  nodeId?: string;
  role?: NodeRole;
  length?: number;
  lastHash?: string | null;
  integrity?: NodeIntegrity;
}

function isStatusBody(value: unknown): value is NodeStatusBody {
  return typeof value === 'object' && value !== null && 'integrity' in value;
}

/** Asks one node for `GET /status`; failures become `online: false`, never an exception. */
export async function fetchNodeView(target: NodeTarget, options: ClusterStatusOptions): Promise<NodeView> {
  const startedAt = Date.now();
  const result = await callNode(target, '/status', { timeoutMs: options.timeoutMs, fetchImpl: options.fetchImpl });
  const latencyMs = Date.now() - startedAt;
  if (!result.ok) {
    return { nodeId: target.nodeId, url: target.url, online: false, error: result.message, latencyMs };
  }
  if (result.status !== 200 || !isStatusBody(result.body)) {
    return { nodeId: target.nodeId, url: target.url, online: false, error: `Resposta inesperada (HTTP ${result.status})`, latencyMs };
  }
  const body = result.body;
  const integrity: NodeIntegrity = body.integrity?.valid === false
    ? { valid: false, invalidIndex: body.integrity.invalidIndex ?? null, reason: body.integrity.reason, message: body.integrity.message }
    : { valid: true };
  return {
    nodeId: target.nodeId,
    url: target.url,
    online: true,
    role: body.role ?? target.role,
    length: body.length ?? 0,
    lastHash: body.lastHash ?? null,
    integrity,
    latencyMs,
  };
}

/** Pure: reads stay available with one valid node; writes need a valid coordinator plus one replica (RD05). */
export function summarizeCluster(nodes: NodeView[]): ClusterSummary {
  const online = nodes.filter((node) => node.online);
  const valid = online.filter((node) => node.integrity?.valid !== false);
  const coordinator = valid.find((node) => node.role === 'coordinator');
  const replicasOnline = online.filter((node) => node.role === 'replica').length;
  return {
    onlineCount: online.length,
    invalidCount: online.length - valid.length,
    readsAvailable: valid.length > 0,
    writesAvailable: coordinator !== undefined && replicasOnline > 0,
  };
}

/** All nodes in parallel; the slowest node is capped by the status timeout (RF08). */
export async function fetchClusterStatus(targets: NodeTarget[], options: ClusterStatusOptions): Promise<ClusterStatus> {
  const nodes = await Promise.all(targets.map((target) => fetchNodeView(target, options)));
  return {
    checkedAt: (options.now?.() ?? new Date()).toISOString(),
    nodes,
    summary: summarizeCluster(nodes),
  };
}
