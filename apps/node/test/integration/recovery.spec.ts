import { afterEach, describe, expect, it, vi } from 'vitest';
import { canReplaceChain, type Chain } from '@sd/chain-core';
import { buildChain, registration, transfer } from '../support/chains';
import { replicaConfig } from '../support/config';
import { InMemoryCoordinatorClient } from '../support/in-memory-clients';
import { compileNode, createInProcessCluster, type InProcessNode } from '../support/node-modules';
import { createTempDir, removeTempDir } from '../support/temp-dir';

describe('replica recovery', () => {
  const cleanups: Array<() => Promise<unknown>> = [];
  afterEach(async () => {
    await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
  });

  const startReplica = async (coordinatorChain: () => Chain, offline = false) => {
    const dir = await createTempDir();
    const client = new InMemoryCoordinatorClient(coordinatorChain);
    client.offline = offline;
    const replica: InProcessNode = await compileNode(replicaConfig('replica-2', dir), { coordinator: client });
    cleanups.push(async () => {
      await replica.module.close();
      await removeTempDir(dir);
    });
    return { replica, client };
  };

  it('syncs a stale replica with the coordinator chain on bootstrap', async () => {
    const coordinatorChain = buildChain(registration('IMV001'), transfer('IMV001', 'João Souza'));
    const { replica } = await startReplica(() => coordinatorChain);

    await replica.module.init(); // runs onApplicationBootstrap

    expect(await replica.repository.read()).toEqual(coordinatorChain);
    expect(canReplaceChain(await replica.repository.read()).ok).toBe(true);
  });

  it('keeps the local chain when the coordinator is down at startup', async () => {
    const { replica, client } = await startReplica(() => [], true);
    await replica.module.init();

    expect((await replica.repository.read()).length).toBe(1);
    expect(client.calls).toBe(1);
  });

  it('catches up through a gap after missing writes while offline', async () => {
    const cluster = await createInProcessCluster();
    cleanups.push(() => cluster.close());

    cluster.replicaClient.offline.add('replica-2');
    await cluster.writes.register({ propertyId: 'IMV001', address: 'Rua A, 100', owner: 'Maria Silva' });
    await cluster.writes.register({ propertyId: 'IMV002', address: 'Rua B, 200', owner: 'Ana Lima' });
    expect((await cluster.replicas[1].repository.read()).length).toBe(1);

    cluster.replicaClient.offline.delete('replica-2');
    await cluster.writes.transfer('IMV001', { newOwner: 'João Souza' });

    // replica-2 may answer after replica-1's ack, so wait for its background catch-up.
    const coordinatorChain = await cluster.coordinator.repository.read();
    await vi.waitFor(async () => expect(await cluster.replicas[1].repository.read()).toEqual(coordinatorChain));
  });
});
