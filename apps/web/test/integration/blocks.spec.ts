import { describe, expect, it } from 'vitest';
import { request, setupWebWithFakeCluster } from '../support/web-under-test';

const cluster = await setupWebWithFakeCluster();

describe('BFF blocks route (RF05, T08)', () => {
  it('returns the blocks of the first available node', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    const response = await request('/api/blocks');
    expect(response.status).toBe(200);
    expect(response.body.data.map((block: { index: number }) => block.index)).toEqual([0, 1]);
    expect(response.body.meta).toMatchObject({ nodeId: 'coordinator', fallback: false });
  });

  it('reads only the chosen node, without fallback', async () => {
    cluster.replica1.register('IMV001', 'Rua A, 100', 'Adulterado');
    const response = await request('/api/blocks?node=replica-1');
    expect(response.status).toBe(200);
    expect(response.body.data[1].data.owner).toBe('Adulterado');
    expect(response.body.meta).toMatchObject({ nodeId: 'replica-1', fallback: false });
    expect(cluster.coordinator.requests).toHaveLength(0);
  });

  it('answers 503 when the chosen node is down instead of reading another one', async () => {
    cluster.replica2.mode = 'offline';
    const response = await request('/api/blocks?node=replica-2');
    expect(response.status).toBe(503);
    expect(response.body.code).toBe('NO_NODE_AVAILABLE');
    expect(cluster.coordinator.requests).toHaveLength(0);
  });

  it('rejects an unknown node id', async () => {
    const response = await request('/api/blocks?node=replica-9');
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'UNKNOWN_NODE', message: 'Nó desconhecido: replica-9' });
  });
});
