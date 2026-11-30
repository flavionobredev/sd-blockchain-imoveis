import { Controller, Get, Inject } from '@nestjs/common';
import { ChainService, type NodeStatus } from '../chain/chain.service';
import { NODE_CONFIG, type NodeConfig, type NodeRole } from '../config/node-config';

@Controller()
export class StatusController {
  constructor(
    @Inject(NODE_CONFIG) private readonly config: NodeConfig,
    private readonly chainService: ChainService,
  ) {}

  /** Liveness only: does not touch the disk. */
  @Get('health')
  health(): { status: 'ok'; nodeId: string; role: NodeRole } {
    return { status: 'ok', nodeId: this.config.nodeId, role: this.config.role };
  }

  /** Node situation and integrity, re-reading chain.json (RF06 / RF08). */
  @Get('status')
  status(): Promise<NodeStatus> {
    return this.chainService.status();
  }
}
