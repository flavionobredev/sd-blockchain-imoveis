import { describe, expect, it } from 'vitest';
import { callNode, formatSeconds } from '../../server/utils/node-client';
import type { NodeTarget } from '../../server/utils/node-registry';
import { fakeFetch } from './fake-fetch';

const target: NodeTarget = { nodeId: 'coordinator', url: 'http://c:3000', role: 'coordinator' };

describe('callNode', () => {
  it('returns status, parsed body and the X-Node-Id header for 2xx answers', async () => {
    const result = await callNode(target, '/properties', { timeoutMs: 100, fetchImpl: fakeFetch({ 'http://c:3000': { status: 200, body: [], nodeId: 'coordinator' } }) });
    expect(result).toEqual({ ok: true, status: 200, body: [], nodeId: 'coordinator' });
  });

  it('treats 4xx and 5xx as answers (the node is reachable)', async () => {
    const fetchImpl = fakeFetch({ 'http://c:3000': { status: 503, body: { code: 'CHAIN_INVALID', message: 'x' } } });
    const result = await callNode(target, '/properties', { timeoutMs: 100, fetchImpl });
    expect(result).toMatchObject({ ok: true, status: 503, body: { code: 'CHAIN_INVALID' } });
  });

  it('falls back to the registry id when the node does not send X-Node-Id', async () => {
    const result = await callNode(target, '/status', { timeoutMs: 100, fetchImpl: fakeFetch({ 'http://c:3000': { status: 200, body: {}, nodeId: null } }) });
    expect(result).toMatchObject({ ok: true, nodeId: 'coordinator' });
  });

  it('reports network errors without throwing', async () => {
    const result = await callNode(target, '/status', { timeoutMs: 100, fetchImpl: fakeFetch({ 'http://c:3000': 'network' }) });
    expect(result).toEqual({ ok: false, kind: 'network', nodeId: 'coordinator', message: 'Nó inacessível' });
  });

  it('reports timeouts with a pt-BR message', async () => {
    const result = await callNode(target, '/status', { timeoutMs: 1500, fetchImpl: fakeFetch({ 'http://c:3000': 'timeout' }) });
    expect(result).toEqual({ ok: false, kind: 'timeout', nodeId: 'coordinator', message: 'Sem resposta em 1,5 s' });
  });

  it('aborts a real slow request after the timeout', async () => {
    const neverAnswers = (_input: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason)));
    const startedAt = Date.now();
    const result = await callNode(target, '/status', { timeoutMs: 50, fetchImpl: neverAnswers });
    expect(result).toMatchObject({ ok: false, kind: 'timeout' });
    expect(Date.now() - startedAt).toBeLessThan(1000);
  });

  it('sends JSON bodies on writes', async () => {
    let seen: RequestInit | undefined;
    const fetchImpl = async (_input: string, init?: RequestInit) => {
      seen = init;
      return new Response('{}', { status: 201 });
    };
    await callNode(target, '/properties', { method: 'POST', body: { propertyId: 'IMV001' }, timeoutMs: 100, fetchImpl });
    expect(seen?.method).toBe('POST');
    expect(seen?.body).toBe('{"propertyId":"IMV001"}');
  });
});

describe('formatSeconds', () => {
  it('formats milliseconds as pt-BR seconds', () => {
    expect(formatSeconds(1000)).toBe('1 s');
    expect(formatSeconds(1500)).toBe('1,5 s');
  });
});
