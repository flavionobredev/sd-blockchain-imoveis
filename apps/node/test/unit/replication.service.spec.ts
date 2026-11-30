import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGenesisBlock, type Block } from '@sd/chain-core';
import type { ReplicaAck, ReplicaClient } from '../../src/replication/clients';
import { ReplicationService } from '../../src/replication/replication.service';
import { coordinatorConfig } from '../support/config';

const block: Block = createGenesisBlock();

function ackAfter(ms: number, nodeId: string): Promise<ReplicaAck> {
  return new Promise((resolve) => setTimeout(() => resolve({ ack: true, nodeId, length: 2 }), ms));
}

function failAfter(ms: number): Promise<ReplicaAck> {
  return new Promise((_resolve, reject) => setTimeout(() => reject(new Error('ECONNREFUSED')), ms));
}

const never = (): Promise<ReplicaAck> => new Promise(() => undefined);

describe('ReplicationService.broadcast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const service = (client: ReplicaClient) =>
    new ReplicationService(coordinatorConfig('/unused', { ackTimeoutMs: 2000 }), client);

  it('resolves on the first ack without waiting for the slower replica', async () => {
    const client: ReplicaClient = {
      sendBlock: vi.fn((url: string) => (url === 'replica-1' ? ackAfter(500, 'replica-1') : never())),
    };
    const result = service(client).broadcast(block);
    await vi.advanceTimersByTimeAsync(500);
    await expect(result).resolves.toEqual({ acked: 1, ackedBy: 'replica-1' });
    expect(client.sendBlock).toHaveBeenCalledTimes(2);
  });

  it('gives up after the 2 s timeout when no replica answers', async () => {
    const result = service({ sendBlock: never }).broadcast(block);
    let settled = false;
    void result.then(() => (settled = true));

    await vi.advanceTimersByTimeAsync(1999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual({ acked: 0 });
  });

  it('counts a network error as no ack and still accepts the other replica', async () => {
    const client: ReplicaClient = {
      sendBlock: (url: string) => (url === 'replica-1' ? failAfter(10) : ackAfter(800, 'replica-2')),
    };
    const result = service(client).broadcast(block);
    await vi.advanceTimersByTimeAsync(800);
    await expect(result).resolves.toEqual({ acked: 1, ackedBy: 'replica-2' });
  });

  it('fails fast when every replica errors', async () => {
    const result = service({ sendBlock: () => failAfter(5) }).broadcast(block);
    await vi.advanceTimersByTimeAsync(5);
    await expect(result).resolves.toEqual({ acked: 0 });
  });
});
