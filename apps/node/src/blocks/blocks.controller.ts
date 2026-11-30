import { Controller, Get } from '@nestjs/common';
import { ChainParseError, type Chain } from '@sd/chain-core';
import { ChainRepository } from '../chain/chain.repository';
import { ApiError } from '../common/api-error';

@Controller('blocks')
export class BlocksController {
  constructor(private readonly repository: ChainRepository) {}

  /** Raw blocks from disk, even when tampered (RF05 / T08). */
  @Get()
  async list(): Promise<Chain> {
    try {
      return await this.repository.read();
    } catch (error) {
      if (error instanceof ChainParseError) throw new ApiError('INTERNAL_ERROR', error.message);
      throw error;
    }
  }
}
