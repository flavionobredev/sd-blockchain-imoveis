import { describe, expect, it } from 'vitest';
import { READ_TIMEOUT_MS, request, setupWebWithFakeCluster } from '../support/web-under-test';

const cluster = await setupWebWithFakeCluster();

describe('BFF reads with fallback', () => {
  it('reads from replica-1 when the coordinator is down (T10)', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    cluster.coordinator.mode = 'offline';
    const response = await request('/api/properties');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta).toMatchObject({ nodeId: 'replica-1', fallback: true });
    expect(response.headers.get('x-node-id')).toBe('replica-1');
  });

  it('skips a tampered node (503 CHAIN_INVALID) and a slow node', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    cluster.coordinator.mode = 'slow';
    cluster.coordinator.delayMs = READ_TIMEOUT_MS + 1000;
    cluster.replica1.mode = 'chainInvalid';
    const response = await request('/api/properties/IMV001');
    expect(response.status).toBe(200);
    expect(response.body.meta).toMatchObject({ nodeId: 'replica-2', fallback: true });
  });

  it('ends the search on a 404 instead of asking other nodes (Q5)', async () => {
    cluster.replica1.register('IMV001', 'Rua A, 100', 'Maria Silva');
    const response = await request('/api/properties/IMV001');
    expect(response.status).toBe(404);
    expect(response.body.meta.nodeId).toBe('coordinator');
    expect(cluster.replica1.requests).toHaveLength(0);
  });

  it('answers 503 NO_NODE_AVAILABLE when every node is down', async () => {
    cluster.all.forEach((node) => (node.mode = 'offline'));
    const response = await request('/api/properties');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ code: 'NO_NODE_AVAILABLE', message: 'Nenhum nó da blockchain está disponível' });
  });
});
