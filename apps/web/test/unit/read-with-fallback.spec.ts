import { describe, expect, it } from 'vitest';
import { buildNodeTargets } from '../../server/utils/node-registry';
import { readWithFallback } from '../../server/utils/read-with-fallback';
import { fakeFetch, type FakeReply } from './fake-fetch';

const targets = buildNodeTargets({ nodeCoordinatorUrl: 'http://c:3000', nodeReplicaUrls: 'http://r1:3000,http://r2:3000' });

function run(replies: { c: FakeReply; r1: FakeReply; r2: FakeReply }) {
  const calls: string[] = [];
  const fetchImpl = fakeFetch({ 'http://c:3000': replies.c, 'http://r1:3000': replies.r1, 'http://r2:3000': replies.r2 }, calls);
  return readWithFallback(targets, '/properties', { timeoutMs: 100, fetchImpl }).then((result) => ({ result, calls }));
}

describe('readWithFallback', () => {
  it('reads from the coordinator first and stops there (Q1)', async () => {
    const { result, calls } = await run({ c: { status: 200, body: [], nodeId: 'coordinator' }, r1: { status: 200 }, r2: { status: 200 } });
    expect(result).toMatchObject({ ok: true, fallback: false, response: { nodeId: 'coordinator' } });
    expect(calls).toEqual(['http://c:3000/properties']);
  });

  it('moves to replica-1 when the coordinator is unreachable (T10)', async () => {
    const { result } = await run({ c: 'network', r1: { status: 200, body: [], nodeId: 'replica-1' }, r2: { status: 200 } });
    expect(result).toMatchObject({ ok: true, fallback: true, response: { nodeId: 'replica-1', status: 200 } });
  });

  it('moves on after a timeout and after 503 CHAIN_INVALID', async () => {
    const { result, calls } = await run({
      c: 'timeout',
      r1: { status: 503, body: { code: 'CHAIN_INVALID', message: 'x' }, nodeId: 'replica-1' },
      r2: { status: 200, body: [], nodeId: 'replica-2' },
    });
    expect(result).toMatchObject({ ok: true, fallback: true, response: { nodeId: 'replica-2' } });
    expect(calls).toHaveLength(3);
  });

  it('stops on a 404 because it is a valid answer (Q5)', async () => {
    const { result, calls } = await run({ c: { status: 404, body: { code: 'PROPERTY_NOT_FOUND', message: 'x' } }, r1: { status: 200 }, r2: { status: 200 } });
    expect(result).toMatchObject({ ok: true, response: { status: 404 } });
    expect(calls).toHaveLength(1);
  });

  it('fails with every attempt when no node answers', async () => {
    const { result } = await run({ c: 'network', r1: 'timeout', r2: { status: 500, body: { code: 'INTERNAL_ERROR', message: 'x' } } });
    expect(result.ok).toBe(false);
    expect(result.attempts).toHaveLength(3);
  });
});
