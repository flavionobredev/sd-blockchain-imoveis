import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInProcessCluster } from '../support/node-modules';

type Cluster = Awaited<ReturnType<typeof createInProcessCluster>>;

describe('write flow across coordinator and replicas', () => {
  let cluster: Cluster;

  beforeEach(async () => {
    cluster = await createInProcessCluster();
  });
  afterEach(() => cluster.close());

  const lengths = async () =>
    Promise.all([cluster.coordinator, ...cluster.replicas].map(async (node) => (await node.repository.read()).length));

  it('persists a confirmed block on the coordinator and on both replicas', async () => {
    const result = await cluster.writes.register({ propertyId: 'imv001', address: 'Rua A, 100', owner: 'Maria Silva' });

    expect(result.block.index).toBe(1);
    expect(result.property).toMatchObject({ propertyId: 'IMV001', currentOwner: 'Maria Silva' });
    // The second replica may still be writing when the coordinator answers.
    await vi.waitFor(async () => expect(await lengths()).toEqual([2, 2, 2]));
  });

  it('answers NO_REPLICA_ACK and leaves the coordinator file untouched without replicas', async () => {
    cluster.replicaClient.offline.add('replica-1');
    cluster.replicaClient.offline.add('replica-2');
    const before = await cluster.coordinator.repository.readRaw();

    await expect(
      cluster.writes.register({ propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' }),
    ).rejects.toMatchObject({ code: 'NO_REPLICA_ACK', status: 503 });
    expect(await cluster.coordinator.repository.readRaw()).toBe(before);
  });

  it('serializes concurrent writes into consecutive blocks', async () => {
    const [first, second] = await Promise.all([
      cluster.writes.register({ propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' }),
      cluster.writes.register({ propertyId: 'IMV002', address: 'Rua B, 200', owner: 'Ana Lima' }),
    ]);

    expect([first.block.index, second.block.index]).toEqual([1, 2]);
    expect(second.block.previousHash).toBe(first.block.hash);
    await vi.waitFor(async () => expect(await lengths()).toEqual([3, 3, 3]));
  });

  it('rejects business rule violations without creating blocks', async () => {
    await cluster.writes.register({ propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' });

    await expect(
      cluster.writes.register({ propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Outra Pessoa' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_PROPERTY' });
    await expect(cluster.writes.transfer('IMV001', { newOwner: 'Maria Silva' })).rejects.toMatchObject({
      code: 'SAME_OWNER',
    });
    await vi.waitFor(async () => expect(await lengths()).toEqual([2, 2, 2]));
  });
});
