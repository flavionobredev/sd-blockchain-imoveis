import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { GENESIS_HASH } from '@sd/chain-core';
import { chainLength, http, registration, startCluster, stopCluster, type Cluster } from '../support/cluster';

describe('reads (RF02, RF05, RF06, RF08)', () => {
  let cluster: Cluster;
  beforeAll(async () => {
    cluster = await startCluster();
    await http(cluster.coordinator).post('/properties').send(registration('IMV001')).expect(201);
    await http(cluster.coordinator).post('/properties').send(registration('IMV002', 'Ana Lima', 'Rua B, 200')).expect(201);
    for (const node of cluster.nodes) await vi.waitFor(async () => expect(await chainLength(node)).toBe(3));
  });
  afterAll(() => stopCluster(cluster));

  it('RF02: lists the properties with their current owners on every node', async () => {
    for (const node of cluster.nodes) {
      const response = await http(node).get('/properties').expect(200);
      expect(response.headers['x-node-id']).toBe(node.name);
      expect(response.body).toEqual([
        expect.objectContaining({ propertyId: 'IMV001', currentOwner: 'Maria Silva', address: 'Rua A, 100' }),
        expect.objectContaining({ propertyId: 'IMV002', currentOwner: 'Ana Lima' }),
      ]);
      expect(response.body[0].history).toBeUndefined();
    }
  });

  it('RF04: answers 404 for an unknown property', async () => {
    const response = await http(cluster.replica1).get('/properties/IMV404');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'PROPERTY_NOT_FOUND', message: 'O imóvel IMV404 não está cadastrado' });
  });

  it('RF05: returns the raw blocks with their hashes', async () => {
    const response = await http(cluster.replica2).get('/blocks').expect(200);
    expect(response.body).toHaveLength(3);
    expect(response.body[0].hash).toBe(GENESIS_HASH);
    expect(response.body[1].previousHash).toBe(GENESIS_HASH);
    expect(response.body[2].previousHash).toBe(response.body[1].hash);
  });

  it('RF06/RF08: reports node status and integrity', async () => {
    for (const node of cluster.nodes) {
      const response = await http(node).get('/status').expect(200);
      expect(response.body).toMatchObject({
        nodeId: node.name,
        role: node.name === 'coordinator' ? 'coordinator' : 'replica',
        length: 3,
        integrity: { valid: true },
      });
      const health = await http(node).get('/health').expect(200);
      expect(health.body).toEqual({ status: 'ok', nodeId: node.name, role: response.body.role });
    }
  });

  it('keeps the internal routes on the right role', async () => {
    const chain = await http(cluster.coordinator).get('/internal/chain').expect(200);
    expect(chain.body).toHaveLength(3);
    expect((await http(cluster.replica1).get('/internal/chain')).body.code).toBe('NOT_COORDINATOR');
    expect((await http(cluster.coordinator).post('/internal/blocks').send(chain.body[1])).body.code).toBe('NOT_REPLICA');
  });
});
