import { Inject, Injectable } from '@nestjs/common';
import {
  ChainParseError,
  deriveState,
  validateChain,
  type Chain,
  type ChainInvalidReason,
  type ChainState,
} from '@sd/chain-core';
import { ApiError } from '../common/api-error';
import { NODE_CONFIG, type NodeConfig, type NodeRole } from '../config/node-config';
import { ChainRepository } from './chain.repository';

export type IntegrityReason = ChainInvalidReason | 'INVALID_JSON';

export type Integrity =
  | { valid: true }
  | { valid: false; invalidIndex: number | null; reason: IntegrityReason; message: string };

export interface NodeStatus {
  nodeId: string;
  role: NodeRole;
  length: number;
  lastHash: string | null;
  integrity: Integrity;
}

export interface ChainSnapshot {
  chain: Chain | null;
  integrity: Integrity;
}

@Injectable()
export class ChainService {
  constructor(
    @Inject(NODE_CONFIG) private readonly config: NodeConfig,
    private readonly repository: ChainRepository,
  ) {}

  /** Re-reads the file from disk and validates it. Never throws for corrupted content. */
  async inspect(): Promise<ChainSnapshot> {
    let chain: Chain;
    try {
      chain = await this.repository.read();
    } catch (error) {
      if (error instanceof ChainParseError) {
        return {
          chain: null,
          integrity: { valid: false, invalidIndex: null, reason: 'INVALID_JSON', message: error.message },
        };
      }
      throw error;
    }
    const validation = validateChain(chain);
    if (validation.valid) return { chain, integrity: { valid: true } };
    return {
      chain,
      integrity: {
        valid: false,
        invalidIndex: validation.invalidIndex,
        reason: validation.reason,
        message: validation.message,
      },
    };
  }

  /** Returns a valid chain or throws `CHAIN_INVALID` (503). */
  async loadValidChain(): Promise<Chain> {
    const { chain, integrity } = await this.inspect();
    if (!integrity.valid || !chain) {
      throw new ApiError('CHAIN_INVALID', `A cadeia local deste nó está inválida (${integrity.valid ? '' : integrity.message})`);
    }
    return chain;
  }

  /** Valid chain plus derived state (properties and history). */
  async loadValidState(): Promise<{ chain: Chain; state: ChainState }> {
    const chain = await this.loadValidChain();
    const derived = deriveState(chain);
    if (!derived.ok) {
      throw new ApiError('CHAIN_INVALID', `A cadeia local deste nó está inválida (${derived.error.message})`);
    }
    return { chain, state: derived.value };
  }

  async status(): Promise<NodeStatus> {
    const { chain, integrity } = await this.inspect();
    const last = chain && chain.length > 0 ? chain[chain.length - 1] : undefined;
    return {
      nodeId: this.config.nodeId,
      role: this.config.role,
      length: chain?.length ?? 0,
      lastHash: last?.hash ?? null,
      integrity,
    };
  }
}
