import { Injectable } from '@nestjs/common';
import { deriveState, findProperty, proposeBlock, type Block, type NewOperation, type Property } from '@sd/chain-core';
import { ChainRepository } from '../chain/chain.repository';
import { ChainService } from '../chain/chain.service';
import { ApiError } from '../common/api-error';
import { Mutex } from '../common/mutex';
import { ReplicationService } from '../replication/replication.service';

export interface WriteResult {
  block: Block;
  property: Property;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/**
 * Coordinator write path (decision D-W1): the block is proposed in memory, replicated,
 * and only persisted locally after the first replica ack.
 */
@Injectable()
export class WriteService {
  constructor(
    private readonly mutex: Mutex,
    private readonly chainService: ChainService,
    private readonly repository: ChainRepository,
    private readonly replication: ReplicationService,
  ) {}

  register(body: unknown): Promise<WriteResult> {
    const input = asRecord(body);
    return this.write({
      operation: 'REGISTRATION',
      propertyId: input.propertyId as string,
      address: input.address as string,
      owner: input.owner as string,
    });
  }

  transfer(propertyId: string, body: unknown): Promise<WriteResult> {
    const input = asRecord(body);
    return this.write({ operation: 'TRANSFER', propertyId, newOwner: input.newOwner as string });
  }

  private write(operation: NewOperation): Promise<WriteResult> {
    return this.mutex.runExclusive(async () => {
      const chain = await this.chainService.loadValidChain();
      const proposed = proposeBlock(chain, operation);
      if (!proposed.ok) throw ApiError.fromOperation(proposed.error);
      const block = proposed.value;

      const { acked } = await this.replication.broadcast(block);
      if (acked === 0) {
        // The block never reached the coordinator's disk: nothing to roll back.
        throw new ApiError('NO_REPLICA_ACK');
      }

      const next = [...chain, block];
      await this.repository.write(next);

      const state = deriveState(next);
      const property = state.ok ? findProperty(state.value, block.data.operation === 'GENESIS' ? '' : block.data.propertyId) : undefined;
      if (!property) throw new ApiError('INTERNAL_ERROR');
      return { block, property };
    });
  }
}
