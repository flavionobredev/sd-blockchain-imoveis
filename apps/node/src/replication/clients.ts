import { Inject, Injectable } from '@nestjs/common';
import type { Block, Chain } from '@sd/chain-core';
import { NODE_CONFIG, type NodeConfig } from '../config/node-config';

export interface ReplicaAck {
  ack: true;
  nodeId: string;
  length: number;
}

/** Coordinator → replica transport. */
export interface ReplicaClient {
  sendBlock(replicaUrl: string, block: Block, timeoutMs: number): Promise<ReplicaAck>;
}

/** Replica → coordinator transport. */
export interface CoordinatorClient {
  getChain(timeoutMs: number): Promise<Chain>;
}

export const REPLICA_CLIENT = Symbol('REPLICA_CLIENT');
export const COORDINATOR_CLIENT = Symbol('COORDINATOR_CLIENT');

export class TransportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TransportError';
  }
}

@Injectable()
export class HttpReplicaClient implements ReplicaClient {
  async sendBlock(replicaUrl: string, block: Block, timeoutMs: number): Promise<ReplicaAck> {
    const response = await fetch(`${replicaUrl}/internal/blocks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(block),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await response.json().catch(() => null)) as Partial<ReplicaAck> | null;
    if (response.status !== 200 || body?.ack !== true) {
      throw new TransportError(`replica ${replicaUrl} did not ack (HTTP ${response.status})`);
    }
    return { ack: true, nodeId: String(body.nodeId ?? replicaUrl), length: Number(body.length ?? 0) };
  }
}

@Injectable()
export class HttpCoordinatorClient implements CoordinatorClient {
  constructor(@Inject(NODE_CONFIG) private readonly config: NodeConfig) {}

  async getChain(timeoutMs: number): Promise<Chain> {
    if (!this.config.coordinatorUrl) throw new TransportError('coordinator URL is not configured');
    const response = await fetch(`${this.config.coordinatorUrl}/internal/chain`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status !== 200) {
      throw new TransportError(`coordinator answered HTTP ${response.status} on /internal/chain`);
    }
    return (await response.json()) as Chain;
  }
}
