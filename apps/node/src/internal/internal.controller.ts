import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common';
import type { Chain } from '@sd/chain-core';
import { ChainService } from '../chain/chain.service';
import { assertRole } from '../common/assert-role';
import { NODE_CONFIG, type NodeConfig } from '../config/node-config';
import type { ReplicaAck } from '../replication/clients';
import { SyncService } from '../replication/sync.service';

/** Node-to-node replication endpoints. */
@Controller('internal')
export class InternalController {
  constructor(
    @Inject(NODE_CONFIG) private readonly config: NodeConfig,
    private readonly chainService: ChainService,
    private readonly syncService: SyncService,
  ) {}

  @Post('blocks')
  @HttpCode(200)
  receiveBlock(@Body() block: unknown): Promise<ReplicaAck> {
    assertRole(this.config, 'replica');
    return this.syncService.receiveBlock(block);
  }

  /** Confirmed chain of the coordinator. Deliberately does not take the write mutex. */
  @Get('chain')
  getChain(): Promise<Chain> {
    assertRole(this.config, 'coordinator');
    return this.chainService.loadValidChain();
  }
}
