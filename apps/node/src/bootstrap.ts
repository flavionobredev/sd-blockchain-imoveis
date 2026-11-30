import { NestFactory } from '@nestjs/core';
import type { INestApplication, LogLevel } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { ApiExceptionFilter } from './common/api-exception.filter';
import type { NodeConfig } from './config/node-config';

export interface CreateNodeAppOptions {
  logger?: false | LogLevel[];
}

/** Applies the cross-cutting HTTP setup shared by production and tests. */
export function configureNodeApp(app: INestApplication, config: NodeConfig): void {
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Node-Id', config.nodeId);
    next();
  });
  app.useGlobalFilters(new ApiExceptionFilter());
}

/** Builds a node from an explicit config, so tests can run several nodes in one process. */
export async function createNodeApp(config: NodeConfig, options: CreateNodeAppOptions = {}): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule.forRoot(config), {
    logger: options.logger ?? ['log', 'warn', 'error'],
    // Drop keep-alive sockets on close, so a stopped node really goes away (failure demos, tests).
    forceCloseConnections: true,
  });
  configureNodeApp(app, config);
  return app;
}
