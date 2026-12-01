import { describe, expect, it } from 'vitest';
import { request, setupWebWithFakeCluster, STATUS_TIMEOUT_MS } from '../support/web-under-test';

const cluster = await setupWebWithFakeCluster();

describe('BFF cluster status (RF06, RF08)', () => {
  it('reports every node online and the cluster writable', async () => {
    const response = await request('/api/cluster/status');
    expect(response.status).toBe(200);
    expect(response.body.data.nodes.map((node: { nodeId: string; online: boolean }) => [node.nodeId, node.online])).toEqual([
      ['coordinator', true],
      ['replica-1', true],
      ['replica-2', true],
    ]);
    expect(response.body.data.summary).toEqual({ onlineCount: 3, invalidCount: 0, readsAvailable: true, writesAvailable: true });
  });

  it('shows a stopped replica as unavailable (T05)', async () => {
    cluster.replica2.mode = 'offline';
    const response = await request('/api/cluster/status');
    const replica2 = response.body.data.nodes[2];
    expect(replica2).toMatchObject({ nodeId: 'replica-2', online: false, error: 'Nó inacessível' });
    expect(response.body.data.summary.writesAvailable).toBe(true);
  });

  it('points to the tampered replica with block and reason (T08)', async () => {
    cluster.replica1.mode = 'chainInvalid';
    const response = await request('/api/cluster/status');
    expect(response.body.data.nodes[1].integrity).toEqual({
      valid: false,
      invalidIndex: 1,
      reason: 'INVALID_HASH',
      message: 'O hash do bloco 1 não confere com o conteúdo',
    });
    expect(response.body.data.summary.invalidCount).toBe(1);
  });

  it('does not wait for a slow node longer than the status timeout', async () => {
    cluster.coordinator.mode = 'slow';
    cluster.replica1.mode = 'slow';
    const startedAt = Date.now();
    const response = await request('/api/cluster/status');
    expect(Date.now() - startedAt).toBeLessThan(STATUS_TIMEOUT_MS + 700);
    expect(response.body.data.summary).toMatchObject({ onlineCount: 1, writesAvailable: false });
  });
});
