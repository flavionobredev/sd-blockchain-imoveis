import { Inject, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import {
  appendBlock,
  canReplaceChain,
  detectGap,
  serializeChain,
  validateChain,
  type Block,
  type Chain,
} from '@sd/chain-core';
import { ChainRepository } from '../chain/chain.repository';
import { ApiError } from '../common/api-error';
import { Mutex } from '../common/mutex';
import { NODE_CONFIG, type NodeConfig } from '../config/node-config';
import { COORDINATOR_CLIENT, type CoordinatorClient, type ReplicaAck } from './clients';

/** Timeout used when a replica downloads the coordinator's chain. */
export const RESYNC_TIMEOUT_MS = 2000;

function looksLikeBlock(value: unknown): value is Block {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as Block).index === 'number' &&
    typeof (value as Block).hash === 'string'
  );
}

/** Replica side of the replication: receives blocks and recovers the chain from the coordinator. */
@Injectable()
export class SyncService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @Inject(NODE_CONFIG) private readonly config: NodeConfig,
    private readonly repository: ChainRepository,
    private readonly mutex: Mutex,
    @Inject(COORDINATOR_CLIENT) private readonly coordinator: CoordinatorClient,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.role !== 'replica') return;
    // Make sure the local file exists (genesis) before trying to sync.
    await this.repository.readRaw();
    const synced = await this.resync();
    this.logger.log(synced ? 'startup sync with the coordinator done' : 'startup sync skipped: keeping the local chain');
  }

  /** Downloads the full chain from the coordinator and replaces the local one if it is valid. */
  resync(): Promise<boolean> {
    return this.mutex.runExclusive(async () => (await this.resyncLocked()) !== null);
  }

  receiveBlock(block: unknown): Promise<ReplicaAck> {
    return this.mutex.runExclusive(async () => {
      if (!looksLikeBlock(block)) {
        throw new ApiError('BLOCK_REJECTED', 'O corpo não é um bloco válido', 'INVALID_DATA');
      }

      let chain = await this.readLocal();
      let resynced = false;
      if (!chain || !validateChain(chain).valid) {
        chain = await this.resyncLocked();
        resynced = true;
      }

      let attempt = chain ? this.tryAppend(chain, block) : null;
      if ((!attempt || !attempt.ok) && !resynced) {
        // GAP, CONFLICT or a chaining mismatch: the coordinator is the authority (D3).
        chain = await this.resyncLocked();
        attempt = chain ? this.tryAppend(chain, block) : null;
      }

      if (!attempt) {
        throw new ApiError('BLOCK_REJECTED', 'Não foi possível sincronizar com o coordenador para aceitar o bloco', 'GAP');
      }
      if (!attempt.ok) {
        throw new ApiError('BLOCK_REJECTED', attempt.message, attempt.reason);
      }
      if (attempt.changed) await this.repository.write(attempt.chain);
      return { ack: true, nodeId: this.config.nodeId, length: attempt.chain.length };
    });
  }

  private tryAppend(
    chain: Chain,
    block: Block,
  ): { ok: true; chain: Chain; changed: boolean } | { ok: false; reason: string; message: string } {
    if (detectGap(chain, block) === 'ALREADY_EXISTS') return { ok: true, chain, changed: false };
    const appended = appendBlock(chain, block);
    if (!appended.ok) return { ok: false, reason: appended.error.reason, message: appended.error.message };
    return { ok: true, chain: appended.value, changed: true };
  }

  private async readLocal(): Promise<Chain | null> {
    try {
      return await this.repository.read();
    } catch {
      return null;
    }
  }

  /** Must run while holding the mutex. Returns the adopted chain, or null when the sync failed. */
  private async resyncLocked(): Promise<Chain | null> {
    let remote: Chain;
    try {
      remote = await this.coordinator.getChain(RESYNC_TIMEOUT_MS);
    } catch (error) {
      this.logger.warn(`resync failed: ${error instanceof Error ? error.message : error}`);
      return null;
    }
    const check = canReplaceChain(remote);
    if (!check.ok) {
      this.logger.warn('resync refused: the coordinator chain is invalid');
      return null;
    }
    const local = await this.readLocal();
    if (!local || serializeChain(local) !== serializeChain(remote)) {
      await this.repository.write(remote);
      this.logger.log(`local chain replaced by the coordinator chain (length ${remote.length})`);
    }
    return remote;
  }
}
