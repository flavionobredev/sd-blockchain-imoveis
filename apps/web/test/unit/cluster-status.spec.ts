import { describe, expect, it } from 'vitest';
import type { NodeView } from '../../shared/types/api';
import { fetchClusterStatus, summarizeCluster } from '../../server/utils/cluster-status';
import { buildNodeTargets } from '../../server/utils/node-registry';
import { fakeFetch } from './fake-fetch';

const targets = buildNodeTargets({ nodeCoordinatorUrl: 'http://c:3000', nodeReplicaUrls: 'http://r1:3000,http://r2:3000' });
const status = (nodeId: string, role: string, integrity: unknown = { valid: true }) => ({
  status: 200,
  nodeId,
  body: { nodeId, role, length: 3, lastHash: 'abc', integrity },
});

function view(nodeId: string, role: 'coordinator' | 'replica', online = true, valid = true): NodeView {
  return {
    nodeId,
    url: `http://${nodeId}:3000`,
    online,
    role,
    integrity: valid ? { valid: true } : { valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'x' },
  };
}

describe('summarizeCluster', () => {
  it('reports reads and writes available with the whole cluster up', () => {
    const summary = summarizeCluster([view('coordinator', 'coordinator'), view('replica-1', 'replica'), view('replica-2', 'replica')]);
    expect(summary).toEqual({ onlineCount: 3, invalidCount: 0, readsAvailable: true, writesAvailable: true });
  });

  it('keeps writes available with one replica down (T05) and blocks them with both down (T06)', () => {
    expect(summarizeCluster([view('coordinator', 'coordinator'), view('replica-1', 'replica'), view('replica-2', 'replica', false)]).writesAvailable).toBe(true);
    expect(summarizeCluster([view('coordinator', 'coordinator'), view('replica-1', 'replica', false), view('replica-2', 'replica', false)]).writesAvailable).toBe(false);
  });

  it('blocks writes but keeps reads when the coordinator is down (T10)', () => {
    const summary = summarizeCluster([view('coordinator', 'coordinator', false), view('replica-1', 'replica'), view('replica-2', 'replica')]);
    expect(summary).toMatchObject({ onlineCount: 2, readsAvailable: true, writesAvailable: false });
  });

  it('counts tampered chains (T08) and stops reads when no valid node is left', () => {
    expect(summarizeCluster([view('coordinator', 'coordinator'), view('replica-1', 'replica', true, false)]).invalidCount).toBe(1);
    expect(summarizeCluster([view('replica-1', 'replica', true, false)]).readsAvailable).toBe(false);
  });
});

describe('fetchClusterStatus', () => {
  it('asks every node and turns failures into offline cards', async () => {
    const fetchImpl = fakeFetch({
      'http://c:3000': status('coordinator', 'coordinator'),
      'http://r1:3000': status('replica-1', 'replica', { valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'Hash inválido' }),
      'http://r2:3000': 'timeout',
    });
    const result = await fetchClusterStatus(targets, { timeoutMs: 1000, fetchImpl, now: () => new Date('2026-11-30T12:00:00.000Z') });
    expect(result.checkedAt).toBe('2026-11-30T12:00:00.000Z');
    expect(result.nodes.map((node) => [node.nodeId, node.online])).toEqual([['coordinator', true], ['replica-1', true], ['replica-2', false]]);
    expect(result.nodes[1]?.integrity).toEqual({ valid: false, invalidIndex: 1, reason: 'INVALID_HASH', message: 'Hash inválido' });
    expect(result.nodes[2]?.error).toBe('Sem resposta em 1 s');
    expect(result.summary).toEqual({ onlineCount: 2, invalidCount: 1, readsAvailable: true, writesAvailable: true });
  });

  it('calls the nodes in parallel', async () => {
    const slow = (_input: string) => new Promise<Response>((resolve) => setTimeout(() => resolve(new Response(JSON.stringify(status('x', 'replica').body), { status: 200 })), 100));
    const startedAt = Date.now();
    await fetchClusterStatus(targets, { timeoutMs: 1000, fetchImpl: slow });
    expect(Date.now() - startedAt).toBeLessThan(250);
  });

  it('marks unexpected answers as unavailable', async () => {
    const fetchImpl = fakeFetch({ 'http://c:3000': { status: 500, body: { code: 'INTERNAL_ERROR', message: 'x' } } });
    const result = await fetchClusterStatus(targets.slice(0, 1), { timeoutMs: 100, fetchImpl });
    expect(result.nodes[0]).toMatchObject({ online: false, error: 'Resposta inesperada (HTTP 500)' });
  });
});
