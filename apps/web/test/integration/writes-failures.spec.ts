import { describe, expect, it } from 'vitest';
import { request, setupWebWithFakeCluster, WRITE_TIMEOUT_MS } from '../support/web-under-test';

const cluster = await setupWebWithFakeCluster();
const body = { propertyId: 'IMV010', address: 'Rua J, 10', owner: 'Ana Costa' };

describe('BFF writes under failures', () => {
  it('keeps writing with one replica down: the coordinator decides (T05)', async () => {
    cluster.replica2.mode = 'offline';
    const response = await request('/api/properties', { method: 'POST', body });
    expect(response.status).toBe(201);
  });

  it('passes 503 NO_REPLICA_ACK through when no replica confirms (T06)', async () => {
    cluster.coordinator.mode = 'noReplicaAck';
    const response = await request('/api/properties', { method: 'POST', body });
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      code: 'NO_REPLICA_ACK',
      message: 'Nenhuma réplica confirmou o bloco em 2 s; a escrita não foi confirmada',
      meta: { nodeId: 'coordinator' },
    });
  });

  it('answers 503 COORDINATOR_UNAVAILABLE and never writes to a replica (T10)', async () => {
    cluster.coordinator.mode = 'offline';
    const response = await request('/api/properties', { method: 'POST', body });
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ code: 'COORDINATOR_UNAVAILABLE', message: 'Coordenador indisponível: escritas bloqueadas', meta: { nodeId: null } });
    expect(response.headers.get('x-node-id')).toBeNull();
    expect(cluster.replica1.requests).toHaveLength(0);
    expect(cluster.replica2.requests).toHaveLength(0);
  });

  it('gives up after the write timeout, without retrying', async () => {
    cluster.coordinator.mode = 'slow';
    cluster.coordinator.delayMs = WRITE_TIMEOUT_MS + 1500;
    const startedAt = Date.now();
    const response = await request('/api/properties/IMV010/transfers', { method: 'POST', body: { newOwner: 'Pedro' } });
    expect(response.status).toBe(503);
    expect(response.body.code).toBe('COORDINATOR_UNAVAILABLE');
    expect(Date.now() - startedAt).toBeLessThan(WRITE_TIMEOUT_MS + 1000);
    expect(cluster.coordinator.requests.filter((entry) => entry.method === 'POST')).toHaveLength(1);
  });
});
