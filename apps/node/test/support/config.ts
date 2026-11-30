import type { NodeConfig } from '../../src/config/node-config';

export function coordinatorConfig(dataDir: string, overrides: Partial<NodeConfig> = {}): NodeConfig {
  return {
    role: 'coordinator',
    nodeId: 'coordinator',
    port: 0,
    dataDir,
    replicaUrls: ['replica-1', 'replica-2'],
    ackTimeoutMs: 300,
    ...overrides,
  };
}

export function replicaConfig(nodeId: string, dataDir: string, overrides: Partial<NodeConfig> = {}): NodeConfig {
  return {
    role: 'replica',
    nodeId,
    port: 0,
    dataDir,
    coordinatorUrl: 'coordinator',
    replicaUrls: [],
    ackTimeoutMs: 300,
    ...overrides,
  };
}
