import { Inject, Injectable } from '@nestjs/common';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createGenesisBlock, parseChain, serializeChain, type Chain } from '@sd/chain-core';
import { NODE_CONFIG, type NodeConfig } from '../config/node-config';

export const CHAIN_FILE_NAME = 'chain.json';

function isMissingFile(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as NodeJS.ErrnoException).code === 'ENOENT';
}

/** Persists the chain as `${dataDir}/chain.json`. The file on disk is the source of truth (no cache). */
@Injectable()
export class ChainRepository {
  readonly filePath: string;
  private readonly tempPath: string;

  constructor(@Inject(NODE_CONFIG) private readonly config: NodeConfig) {
    this.filePath = join(config.dataDir, CHAIN_FILE_NAME);
    this.tempPath = `${this.filePath}.tmp`;
  }

  /** Returns the raw file content, creating a genesis-only chain when the file does not exist. */
  async readRaw(): Promise<string> {
    try {
      return await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (!isMissingFile(error)) throw error;
      const genesis = [createGenesisBlock()];
      await this.write(genesis);
      return serializeChain(genesis);
    }
  }

  /** Reads and parses the chain. Throws `ChainParseError` when the file is not a chain. */
  async read(): Promise<Chain> {
    return parseChain(await this.readRaw());
  }

  /** Atomic write: write a temporary file, then rename it over the real one. */
  async write(chain: Chain): Promise<void> {
    await mkdir(this.config.dataDir, { recursive: true });
    await writeFile(this.tempPath, serializeChain(chain), 'utf8');
    await rename(this.tempPath, this.filePath);
  }
}
