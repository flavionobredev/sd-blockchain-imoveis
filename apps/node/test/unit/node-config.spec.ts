import { describe, expect, it } from 'vitest';
import { loadNodeConfig, NodeConfigError } from '../../src/config/node-config';

describe('loadNodeConfig', () => {
  it('applies defaults for a replica', () => {
    const config = loadNodeConfig({ ROLE: 'replica', NODE_ID: 'replica-1', NODE_COORDINATOR_URL: 'http://node-coordinator:3000/' });
    expect(config).toEqual({
      role: 'replica',
      nodeId: 'replica-1',
      port: 3000,
      dataDir: '/data',
      coordinatorUrl: 'http://node-coordinator:3000',
      replicaUrls: [],
      ackTimeoutMs: 2000,
    });
  });

  it('parses the comma-separated replica list of the coordinator', () => {
    const config = loadNodeConfig({
      ROLE: 'coordinator',
      NODE_REPLICA_URLS: ' http://node-replica-1:3000 , http://node-replica-2:3000,',
      ACK_TIMEOUT_MS: '500',
      DATA_DIR: '/tmp/chain',
    });
    expect(config.replicaUrls).toEqual(['http://node-replica-1:3000', 'http://node-replica-2:3000']);
    expect(config.ackTimeoutMs).toBe(500);
    expect(config.dataDir).toBe('/tmp/chain');
    expect(config.nodeId).toBe('coordinator');
  });

  it('rejects an invalid role or a missing required URL', () => {
    expect(() => loadNodeConfig({ ROLE: 'leader' })).toThrow(NodeConfigError);
    expect(() => loadNodeConfig({ ROLE: 'coordinator' })).toThrow(/NODE_REPLICA_URLS/);
    expect(() => loadNodeConfig({ ROLE: 'replica' })).toThrow(/NODE_COORDINATOR_URL/);
    expect(() => loadNodeConfig({ ROLE: 'replica', NODE_COORDINATOR_URL: 'http://c:3000', PORT: 'abc' })).toThrow(/PORT/);
  });
});
