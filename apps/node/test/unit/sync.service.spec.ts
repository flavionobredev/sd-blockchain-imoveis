import { beforeEach, describe, expect, it } from 'vitest';
import { serializeChain, parseChain, type Chain } from '@sd/chain-core';
import type { ChainRepository } from '../../src/chain/chain.repository';
import { ApiError } from '../../src/common/api-error';
import { Mutex } from '../../src/common/mutex';
import { SyncService } from '../../src/replication/sync.service';
import { buildChain, registration, transfer } from '../support/chains';
import { replicaConfig } from '../support/config';
import { InMemoryCoordinatorClient } from '../support/in-memory-clients';

/** Repository double that keeps the "file" content in memory. */
class MemoryRepository {
  content: string;
  writes = 0;
  constructor(chain: Chain) {
    this.content = serializeChain(chain);
  }
  async readRaw() {
    return this.content;
  }
  async read() {
    return parseChain(this.content);
  }
  async write(chain: Chain) {
    this.writes += 1;
    this.content = serializeChain(chain);
  }
  get chain() {
    return parseChain(this.content);
  }
}

// Coordinator history: IMV001 registered, IMV002 registered, IMV001 transferred.
const full = buildChain(registration('IMV001'), registration('IMV002', 'Ana Lima'), transfer('IMV001', 'João Souza'));

describe('SyncService.receiveBlock', () => {
  let coordinatorChain: Chain;
  let coordinator: InMemoryCoordinatorClient;

  beforeEach(() => {
    coordinatorChain = full.slice(0, 3);
    coordinator = new InMemoryCoordinatorClient(() => coordinatorChain);
  });

  const createService = (local: Chain) => {
    const repository = new MemoryRepository(local);
    const service = new SyncService(
      replicaConfig('replica-1', '/unused'),
      repository as unknown as ChainRepository,
      new Mutex(),
      coordinator,
    );
    return { service, repository };
  };

  it('appends the next block and acks (NEXT)', async () => {
    const { service, repository } = createService(full.slice(0, 3));
    await expect(service.receiveBlock(full[3])).resolves.toEqual({ ack: true, nodeId: 'replica-1', length: 4 });
    expect(repository.chain).toEqual(full);
    expect(coordinator.calls).toBe(0);
  });

  it('acks a block it already has without writing (ALREADY_EXISTS)', async () => {
    const { service, repository } = createService(full);
    await expect(service.receiveBlock(full[2])).resolves.toMatchObject({ ack: true, length: 4 });
    expect(repository.writes).toBe(0);
  });

  it('downloads the full chain on a gap and then appends (GAP)', async () => {
    const { service, repository } = createService(full.slice(0, 1));
    await expect(service.receiveBlock(full[3])).resolves.toMatchObject({ ack: true, length: 4 });
    expect(coordinator.calls).toBe(1);
    expect(repository.chain).toEqual(full);
  });

  it('adopts the coordinator chain even when it is shorter (CONFLICT)', async () => {
    // The replica kept a block the coordinator never confirmed (late ack after a 503).
    const unconfirmed = buildChain(registration('IMV001'), registration('IMV999', 'Zé Ninguém'));
    coordinatorChain = full.slice(0, 2);
    const { service, repository } = createService(unconfirmed);

    await expect(service.receiveBlock(full[2])).resolves.toMatchObject({ ack: true, length: 3 });
    expect(repository.chain).toEqual(full.slice(0, 3));
  });

  it('repairs a tampered local chain before appending', async () => {
    const tampered = structuredClone(full.slice(0, 3));
    (tampered[1].data as { owner: string }).owner = 'Mallory';
    const { service, repository } = createService(tampered);

    await expect(service.receiveBlock(full[3])).resolves.toMatchObject({ ack: true, length: 4 });
    expect(repository.chain).toEqual(full);
  });

  it('rejects the block when the coordinator chain is invalid or unreachable', async () => {
    const broken = structuredClone(full.slice(0, 3));
    broken[2].hash = 'f'.repeat(64);
    coordinatorChain = broken;
    const { service } = createService(full.slice(0, 1));
    await expect(service.receiveBlock(full[3])).rejects.toMatchObject({ code: 'BLOCK_REJECTED' });

    coordinator.offline = true;
    await expect(service.receiveBlock(full[3])).rejects.toBeInstanceOf(ApiError);
  });
});
