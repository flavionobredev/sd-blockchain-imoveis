import type { Block, Chain } from '@sd/chain-core';
import type { CoordinatorClient, ReplicaAck, ReplicaClient } from '../../src/replication/clients';

/** Routes `sendBlock(url)` to an in-process handler (usually a replica's SyncService). */
export class InMemoryReplicaClient implements ReplicaClient {
  readonly handlers = new Map<string, (block: Block) => Promise<ReplicaAck>>();
  readonly offline = new Set<string>();

  register(url: string, handler: (block: Block) => Promise<ReplicaAck>): void {
    this.handlers.set(url, handler);
  }

  async sendBlock(url: string, block: Block): Promise<ReplicaAck> {
    const handler = this.handlers.get(url);
    if (!handler || this.offline.has(url)) throw new Error(`${url} is offline`);
    // Simulate the JSON round trip of the network.
    return handler(JSON.parse(JSON.stringify(block)) as Block);
  }
}

/** Returns whatever chain the provider gives, or fails when offline. */
export class InMemoryCoordinatorClient implements CoordinatorClient {
  offline = false;
  calls = 0;

  constructor(private provider: () => Promise<Chain> | Chain) {}

  setProvider(provider: () => Promise<Chain> | Chain): void {
    this.provider = provider;
  }

  async getChain(): Promise<Chain> {
    this.calls += 1;
    if (this.offline) throw new Error('coordinator is offline');
    return JSON.parse(JSON.stringify(await this.provider())) as Chain;
  }
}
