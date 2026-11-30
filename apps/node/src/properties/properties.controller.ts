import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { findProperty, normalizePropertyId, type Property } from '@sd/chain-core';
import { ChainService } from '../chain/chain.service';
import { ApiError } from '../common/api-error';
import { assertRole } from '../common/assert-role';
import { NODE_CONFIG, type NodeConfig } from '../config/node-config';
import { WriteService, type WriteResult } from './write.service';

export type PropertySummary = Omit<Property, 'history'>;

@Controller('properties')
export class PropertiesController {
  constructor(
    @Inject(NODE_CONFIG) private readonly config: NodeConfig,
    private readonly chainService: ChainService,
    private readonly writeService: WriteService,
  ) {}

  @Get()
  async list(): Promise<PropertySummary[]> {
    const { state } = await this.chainService.loadValidState();
    return state.properties.map(({ history: _history, ...summary }) => summary);
  }

  @Get(':propertyId')
  async findOne(@Param('propertyId') propertyId: string): Promise<Property> {
    const { state } = await this.chainService.loadValidState();
    const property = findProperty(state, propertyId);
    if (!property) {
      throw new ApiError('PROPERTY_NOT_FOUND', `O imóvel ${normalizePropertyId(propertyId)} não está cadastrado`);
    }
    return property;
  }

  @Post()
  @HttpCode(201)
  register(@Body() body: unknown): Promise<WriteResult> {
    assertRole(this.config, 'coordinator');
    return this.writeService.register(body);
  }

  @Post(':propertyId/transfers')
  @HttpCode(201)
  transfer(@Param('propertyId') propertyId: string, @Body() body: unknown): Promise<WriteResult> {
    assertRole(this.config, 'coordinator');
    return this.writeService.transfer(propertyId, body);
  }
}
