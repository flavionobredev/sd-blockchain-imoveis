import { describe, expect, it } from 'vitest';
import { buildNodeTargets, findNodeTarget, resolveNodeTimeouts } from '../../server/utils/node-registry';

describe('buildNodeTargets', () => {
  it('lists the coordinator first, then replica-1 and replica-2 in config order', () => {
    const targets = buildNodeTargets({
      nodeCoordinatorUrl: 'http://node-coordinator:3000',
      nodeReplicaUrls: 'http://node-replica-1:3000,http://node-replica-2:3000',
    });
    expect(targets).toEqual([
      { nodeId: 'coordinator', url: 'http://node-coordinator:3000', role: 'coordinator' },
      { nodeId: 'replica-1', url: 'http://node-replica-1:3000', role: 'replica' },
      { nodeId: 'replica-2', url: 'http://node-replica-2:3000', role: 'replica' },
    ]);
  });

  it('keeps only the coordinator when there are no replica URLs', () => {
    expect(buildNodeTargets({ nodeCoordinatorUrl: 'http://c:3000', nodeReplicaUrls: '' })).toHaveLength(1);
    expect(buildNodeTargets({ nodeCoordinatorUrl: 'http://c:3000' })).toHaveLength(1);
  });

  it('trims spaces, empty items and trailing slashes', () => {
    const targets = buildNodeTargets({ nodeCoordinatorUrl: 'http://c:3000/', nodeReplicaUrls: ' http://r1:3000/ , ,http://r2:3000' });
    expect(targets.map((target) => target.url)).toEqual(['http://c:3000', 'http://r1:3000', 'http://r2:3000']);
  });

  it('finds a target by node id', () => {
    const targets = buildNodeTargets({ nodeCoordinatorUrl: 'http://c:3000', nodeReplicaUrls: 'http://r1:3000' });
    expect(findNodeTarget(targets, 'replica-1')?.url).toBe('http://r1:3000');
    expect(findNodeTarget(targets, 'replica-9')).toBeUndefined();
  });
});

describe('resolveNodeTimeouts', () => {
  it('uses the defaults and accepts numeric strings from env vars', () => {
    expect(resolveNodeTimeouts({})).toEqual({ readTimeoutMs: 1500, writeTimeoutMs: 5000, statusTimeoutMs: 1000 });
    expect(resolveNodeTimeouts({ nodeReadTimeoutMs: '400', nodeWriteTimeoutMs: 'abc', nodeStatusTimeoutMs: 0 })).toEqual({
      readTimeoutMs: 400,
      writeTimeoutMs: 5000,
      statusTimeoutMs: 1000,
    });
  });
});
