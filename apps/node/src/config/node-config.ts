export type NodeRole = 'coordinator' | 'replica';

export interface NodeConfig {
  role: NodeRole;
  nodeId: string;
  port: number;
  dataDir: string;
  /** Base URL of the coordinator (required for replicas). */
  coordinatorUrl?: string;
  /** Base URLs of the replicas (required for the coordinator). */
  replicaUrls: string[];
  /** How long the coordinator waits for the first replica ack. */
  ackTimeoutMs: number;
}

/** DI token for the node configuration. */
export const NODE_CONFIG = Symbol('NODE_CONFIG');

export class NodeConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NodeConfigError';
  }
}

function parsePositiveInt(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new NodeConfigError(`${name} must be a positive integer (got "${value}")`);
  }
  return parsed;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

/** Builds the node configuration from environment variables, failing fast on invalid values. */
export function loadNodeConfig(env: NodeJS.ProcessEnv): NodeConfig {
  const role = (env.ROLE ?? '').trim();
  if (role !== 'coordinator' && role !== 'replica') {
    throw new NodeConfigError(`ROLE must be "coordinator" or "replica" (got "${env.ROLE ?? ''}")`);
  }
  const nodeId = (env.NODE_ID ?? '').trim() || role;
  const replicaUrls = (env.NODE_REPLICA_URLS ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter((url) => url !== '')
    .map(stripTrailingSlash);
  const coordinatorUrl = env.NODE_COORDINATOR_URL?.trim() ? stripTrailingSlash(env.NODE_COORDINATOR_URL.trim()) : undefined;

  if (role === 'coordinator' && replicaUrls.length === 0) {
    throw new NodeConfigError('NODE_REPLICA_URLS is required for the coordinator');
  }
  if (role === 'replica' && !coordinatorUrl) {
    throw new NodeConfigError('NODE_COORDINATOR_URL is required for replicas');
  }

  return {
    role,
    nodeId,
    port: parsePositiveInt(env.PORT, 3000, 'PORT'),
    dataDir: env.DATA_DIR?.trim() || '/data',
    coordinatorUrl,
    replicaUrls,
    ackTimeoutMs: parsePositiveInt(env.ACK_TIMEOUT_MS, 2000, 'ACK_TIMEOUT_MS'),
  };
}
