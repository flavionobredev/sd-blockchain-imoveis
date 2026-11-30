import { Module, type DynamicModule } from '@nestjs/common';
import { BlocksController } from './blocks/blocks.controller';
import { ChainRepository } from './chain/chain.repository';
import { ChainService } from './chain/chain.service';
import { Mutex } from './common/mutex';
import { NODE_CONFIG, type NodeConfig } from './config/node-config';
import { InternalController } from './internal/internal.controller';
import { PropertiesController } from './properties/properties.controller';
import { WriteService } from './properties/write.service';
import {
  COORDINATOR_CLIENT,
  HttpCoordinatorClient,
  HttpReplicaClient,
  REPLICA_CLIENT,
} from './replication/clients';
import { ReplicationService } from './replication/replication.service';
import { SyncService } from './replication/sync.service';
import { StatusController } from './status/status.controller';

@Module({})
export class AppModule {
  static forRoot(config: NodeConfig): DynamicModule {
    return {
      module: AppModule,
      controllers: [PropertiesController, BlocksController, InternalController, StatusController],
      providers: [
        { provide: NODE_CONFIG, useValue: config },
        { provide: REPLICA_CLIENT, useClass: HttpReplicaClient },
        { provide: COORDINATOR_CLIENT, useClass: HttpCoordinatorClient },
        Mutex,
        ChainRepository,
        ChainService,
        ReplicationService,
        SyncService,
        WriteService,
      ],
    };
  }
}
