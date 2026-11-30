import { Test, type TestingModule } from '@nestjs/testing';
import type { Chain } from '@sd/chain-core';
import { AppModule } from '../../src/app.module';
import { ChainRepository } from '../../src/chain/chain.repository';
import { ChainService } from '../../src/chain/chain.service';
import type { NodeConfig } from '../../src/config/node-config';
import { WriteService } from '../../src/properties/write.service';
import { COORDINATOR_CLIENT, REPLICA_CLIENT } from '../../src/replication/clients';
import { SyncService } from '../../src/replication/sync.service';
import { coordinatorConfig, replicaConfig } from './config';
import { InMemoryCoordinatorClient, InMemoryReplicaClient } from './in-memory-clients';
import { createTempDir, removeTempDir } from './temp-dir';

export interface InProcessNode {
  config: NodeConfig;
  module: TestingModule;
  repository: ChainRepository;
  chainService: ChainService;
}

export async function compileNode(
  config: NodeConfig,
  clients: { replica?: InMemoryReplicaClient; coordinator?: InMemoryCoordinatorClient },
): Promise<InProcessNode> {
  let builder = Test.createTestingModule({ imports: [AppModule.forRoot(config)] });
  if (clients.replica) builder = builder.overrideProvider(REPLICA_CLIENT).useValue(clients.replica);
  if (clients.coordinator) builder = builder.overrideProvider(COORDINATOR_CLIENT).useValue(clients.coordinator);
  const module = await builder.compile();
  return { config, module, repository: module.get(ChainRepository), chainService: module.get(ChainService) };
}

/**
 * Coordinator + 2 replicas wired with real Nest services and real files in temp dirs;
 * only the network is replaced by direct calls.
 */
export async function createInProcessCluster() {
  const dirs = await Promise.all([createTempDir(), createTempDir(), createTempDir()]);
  const replicaClient = new InMemoryReplicaClient();
  const coordinator = await compileNode(coordinatorConfig(dirs[0]), { replica: replicaClient });
  const coordinatorClient = new InMemoryCoordinatorClient((): Promise<Chain> => coordinator.chainService.loadValidChain());
  const replicas = await Promise.all(
    (['replica-1', 'replica-2'] as const).map((id, position) =>
      compileNode(replicaConfig(id, dirs[position + 1]), { coordinator: coordinatorClient }),
    ),
  );
  replicas.forEach((replica) => {
    const sync = replica.module.get(SyncService);
    replicaClient.register(replica.config.nodeId, (block) => sync.receiveBlock(block));
  });

  return {
    coordinator,
    replicas,
    replicaClient,
    coordinatorClient,
    writes: coordinator.module.get(WriteService),
    async close() {
      await Promise.all([coordinator, ...replicas].map((node) => node.module.close()));
      await Promise.all(dirs.map(removeTempDir));
    },
  };
}
