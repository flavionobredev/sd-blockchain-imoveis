import { describe, expect, it } from 'vitest';
import { request, setupWebWithFakeCluster, TEST_SERVER_NAME } from '../support/web-under-test';

const cluster = await setupWebWithFakeCluster();

describe('BFF properties routes (T01, T02)', () => {
  it('registers through the coordinator and returns { data, meta } with headers (T01)', async () => {
    const response = await request('/api/properties', { method: 'POST', body: { propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' } });
    expect(response.status).toBe(201);
    expect(response.body.data.block.index).toBe(1);
    expect(response.body.data.property.currentOwner).toBe('Maria Silva');
    expect(response.body.meta).toEqual({ servedBy: TEST_SERVER_NAME, nodeId: 'coordinator', fallback: false });
    expect(response.headers.get('x-node-id')).toBe('coordinator');
    expect(response.headers.get('x-served-by')).toBe(TEST_SERVER_NAME);
    expect(cluster.coordinator.requests).toContainEqual({ method: 'POST', path: '/properties', body: { propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' } });
    expect(cluster.replica1.requests).toHaveLength(0);
  });

  it('lists properties from the coordinator', async () => {
    cluster.registerEverywhere('IMV001', 'Rua A, 100', 'Maria Silva');
    const response = await request('/api/properties');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([expect.objectContaining({ propertyId: 'IMV001', currentOwner: 'Maria Silva' })]);
    expect(response.body.data[0]).not.toHaveProperty('history');
    expect(response.body.meta.nodeId).toBe('coordinator');
  });

  it('transfers and shows the history in order (T02)', async () => {
    await request('/api/properties', { method: 'POST', body: { propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' } });
    const transfer = await request('/api/properties/IMV001/transfers', { method: 'POST', body: { newOwner: 'João Souza' } });
    expect(transfer.status).toBe(201);
    expect(transfer.body.data.block.index).toBe(2);
    const detail = await request('/api/properties/IMV001');
    expect(detail.status).toBe(200);
    expect(detail.body.data.history.map((entry: { owner: string }) => entry.owner)).toEqual(['Maria Silva', 'João Souza']);
  });

  it('passes node errors through: 409, 404, 422 and 400', async () => {
    await request('/api/properties', { method: 'POST', body: { propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' } });

    const duplicate = await request('/api/properties', { method: 'POST', body: { propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Outro' } });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toMatchObject({ code: 'DUPLICATE_PROPERTY', message: 'O imóvel IMV001 já está cadastrado', meta: { nodeId: 'coordinator' } });

    const missing = await request('/api/properties/IMV999');
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('PROPERTY_NOT_FOUND');

    const sameOwner = await request('/api/properties/IMV001/transfers', { method: 'POST', body: { newOwner: 'Maria Silva' } });
    expect(sameOwner.status).toBe(422);
    expect(sameOwner.body.code).toBe('SAME_OWNER');

    const invalid = await request('/api/properties', { method: 'POST', body: { propertyId: 'IMV002' } });
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe('INVALID_DATA');
  });

  it('rejects a malformed JSON body without calling the coordinator', async () => {
    const response = await request('/api/properties', { method: 'POST', rawBody: '{not json' });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'INVALID_DATA', message: 'O corpo da requisição não é um JSON válido' });
    expect(cluster.coordinator.requests).toHaveLength(0);
  });
});
