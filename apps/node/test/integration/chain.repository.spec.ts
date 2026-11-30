import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ChainParseError, createGenesisBlock, GENESIS_HASH } from '@sd/chain-core';
import { ChainRepository } from '../../src/chain/chain.repository';
import { buildChain, registration } from '../support/chains';
import { replicaConfig } from '../support/config';
import { createTempDir, removeTempDir } from '../support/temp-dir';

describe('ChainRepository (temp dir)', () => {
  let dir: string;
  let repository: ChainRepository;

  beforeEach(async () => {
    dir = await createTempDir();
    repository = new ChainRepository(replicaConfig('replica-1', dir));
  });
  afterEach(() => removeTempDir(dir));

  it('creates a genesis-only chain when the file does not exist', async () => {
    const chain = await repository.read();
    expect(chain).toEqual([createGenesisBlock()]);
    expect(chain[0].hash).toBe(GENESIS_HASH);
    expect(await readdir(dir)).toEqual(['chain.json']);
  });

  it('writes atomically and reads back the same chain', async () => {
    const chain = buildChain(registration('IMV001'));
    await repository.write(chain);

    expect(await repository.read()).toEqual(chain);
    // No temporary file is left behind after the rename.
    expect(await readdir(dir)).toEqual(['chain.json']);
    expect(await readFile(join(dir, 'chain.json'), 'utf8')).toMatch(/\n {2}\{/);
  });

  it('survives a new repository instance (restart)', async () => {
    const chain = buildChain(registration('IMV001'), registration('IMV002'));
    await repository.write(chain);
    const restarted = new ChainRepository(replicaConfig('replica-1', dir));
    expect(await restarted.read()).toEqual(chain);
  });

  it('raises ChainParseError when the file is not valid JSON', async () => {
    await writeFile(join(dir, 'chain.json'), '{ not json', 'utf8');
    await expect(repository.read()).rejects.toBeInstanceOf(ChainParseError);
  });
});
