import type { H3Event } from 'h3';
import type { NodeRole } from '#shared/types/api';

export interface NodeTarget {
  nodeId: string;
  url: string;
  role: NodeRole;
}

export interface NodeRegistryConfig {
  nodeCoordinatorUrl?: unknown;
  nodeReplicaUrls?: unknown;
}

function normalizeUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function splitUrls(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map(normalizeUrl).filter(Boolean);
  if (typeof value !== 'string') return [];
  return value.split(',').map(normalizeUrl).filter(Boolean);
}

/**
 * Ordered node list: the coordinator first, then `replica-1`, `replica-2`, …
 * following the order of `nodeReplicaUrls`. The order is also the read order (Q1).
 */
export function buildNodeTargets(config: NodeRegistryConfig): NodeTarget[] {
  const targets: NodeTarget[] = [];
  const coordinatorUrl = typeof config.nodeCoordinatorUrl === 'string' ? normalizeUrl(config.nodeCoordinatorUrl) : '';
  if (coordinatorUrl) targets.push({ nodeId: 'coordinator', url: coordinatorUrl, role: 'coordinator' });
  splitUrls(config.nodeReplicaUrls).forEach((url, index) => {
    targets.push({ nodeId: `replica-${index + 1}`, url, role: 'replica' });
  });
  return targets;
}

export function findNodeTarget(targets: NodeTarget[], nodeId: string): NodeTarget | undefined {
  return targets.find((target) => target.nodeId === nodeId);
}

/** Node targets read from runtimeConfig at request time (NUXT_* env vars). */
export function getNodeTargets(event: H3Event): NodeTarget[] {
  return buildNodeTargets(useRuntimeConfig(event));
}

export interface NodeTimeouts {
  readTimeoutMs: number;
  writeTimeoutMs: number;
  statusTimeoutMs: number;
}

function toPositiveNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function resolveNodeTimeouts(config: Record<string, unknown>): NodeTimeouts {
  return {
    readTimeoutMs: toPositiveNumber(config.nodeReadTimeoutMs, 1500),
    writeTimeoutMs: toPositiveNumber(config.nodeWriteTimeoutMs, 5000),
    statusTimeoutMs: toPositiveNumber(config.nodeStatusTimeoutMs, 1000),
  };
}

export function getNodeTimeouts(event: H3Event): NodeTimeouts {
  return resolveNodeTimeouts(useRuntimeConfig(event));
}
