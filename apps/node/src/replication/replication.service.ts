import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Block } from '@sd/chain-core';
import { NODE_CONFIG, type NodeConfig } from '../config/node-config';
import { REPLICA_CLIENT, type ReplicaClient } from './clients';

export interface BroadcastResult {
  /** 1 when at least one replica acked within the timeout, otherwise 0. */
  acked: number;
  /** Replica that produced the first ack, when there is one. */
  ackedBy?: string;
}

/** Coordinator side of the replication: sends a block to every replica and waits for the first ack. */
@Injectable()
export class ReplicationService {
  private readonly logger = new Logger(ReplicationService.name);

  constructor(
    @Inject(NODE_CONFIG) private readonly config: NodeConfig,
    @Inject(REPLICA_CLIENT) private readonly client: ReplicaClient,
  ) {}

  broadcast(block: Block): Promise<BroadcastResult> {
    const urls = this.config.replicaUrls;
    const timeoutMs = this.config.ackTimeoutMs;

    return new Promise<BroadcastResult>((resolve) => {
      if (urls.length === 0) {
        resolve({ acked: 0 });
        return;
      }
      let settled = false;
      let failures = 0;
      const finish = (result: BroadcastResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(result);
      };
      const timer = setTimeout(() => finish({ acked: 0 }), timeoutMs);

      for (const url of urls) {
        this.client.sendBlock(url, block, timeoutMs).then(
          (ack) => {
            if (settled) {
              this.logger.log(`late ack for block ${block.index} from ${ack.nodeId}`);
              return;
            }
            finish({ acked: 1, ackedBy: ack.nodeId });
          },
          (error: unknown) => {
            failures += 1;
            this.logger.warn(`block ${block.index} not acked by ${url}: ${error instanceof Error ? error.message : error}`);
            // Every replica already failed: no need to wait for the timeout.
            if (failures === urls.length) finish({ acked: 0 });
          },
        );
      }
    });
  }
}
