import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chainLength, http, registration, startCluster, stopCluster, type Cluster } from '../support/cluster';

describe('writes (RF01, RF03, RF04)', () => {
  let cluster: Cluster;
  beforeEach(async () => {
    cluster = await startCluster();
  });
  afterEach(() => stopCluster(cluster));

  it('T01: registers a property and confirms the block on all nodes', async () => {
    const response = await http(cluster.coordinator).post('/properties').send(registration('imv001'));

    expect(response.status).toBe(201);
    expect(response.headers['x-node-id']).toBe('coordinator');
    expect(response.body.block).toMatchObject({
      index: 1,
      data: { operation: 'REGISTRATION', propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' },
    });
    expect(response.body.property).toMatchObject({ propertyId: 'IMV001', currentOwner: 'Maria Silva' });

    for (const node of cluster.nodes) {
      await vi.waitFor(async () => expect(await chainLength(node)).toBe(2));
      const blocks = await http(node).get('/blocks');
      expect(blocks.body[1].hash).toBe(response.body.block.hash);
    }
  });

  it('maps business errors to HTTP with { code, message } and creates no block', async () => {
    await http(cluster.coordinator).post('/properties').send(registration('IMV001')).expect(201);

    const duplicate = await http(cluster.coordinator).post('/properties').send(registration('IMV001', 'Outra Pessoa'));
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ code: 'DUPLICATE_PROPERTY', message: 'O imóvel IMV001 já está cadastrado' });

    const missing = await http(cluster.coordinator).post('/properties/IMV999/transfers').send({ newOwner: 'João Souza' });
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('PROPERTY_NOT_FOUND');

    const sameOwner = await http(cluster.coordinator).post('/properties/IMV001/transfers').send({ newOwner: 'Maria Silva' });
    expect(sameOwner.status).toBe(422);
    expect(sameOwner.body.code).toBe('SAME_OWNER');

    const empty = await http(cluster.coordinator).post('/properties').send({ propertyId: 'IMV002', address: '', owner: 'Ana' });
    expect(empty.status).toBe(400);
    expect(empty.body.code).toBe('INVALID_DATA');

    const malformed = await http(cluster.coordinator)
      .post('/properties')
      .set('content-type', 'application/json')
      .send('{ "propertyId": ');
    expect(malformed.status).toBe(400);
    expect(malformed.body.code).toBe('INVALID_DATA');

    for (const node of cluster.nodes) expect(await chainLength(node)).toBe(2);
  });

  it('T02: transfers a property and keeps the history on every node', async () => {
    await http(cluster.coordinator).post('/properties').send(registration('IMV001')).expect(201);
    const transfer = await http(cluster.coordinator).post('/properties/imv001/transfers').send({ newOwner: 'João Souza' });

    expect(transfer.status).toBe(201);
    expect(transfer.body.block.data).toMatchObject({
      operation: 'TRANSFER',
      address: 'Rua A, 100',
      previousOwner: 'Maria Silva',
      newOwner: 'João Souza',
    });

    for (const node of cluster.nodes) {
      await vi.waitFor(async () => {
        const property = await http(node).get('/properties/IMV001');
        expect(property.status).toBe(200);
        expect(property.body.currentOwner).toBe('João Souza');
        expect(property.body.history.map((entry: { owner: string }) => entry.owner)).toEqual(['Maria Silva', 'João Souza']);
      });
    }
  });
});
