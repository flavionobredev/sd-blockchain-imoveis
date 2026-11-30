import 'reflect-metadata';
import { createNodeApp } from './bootstrap';
import { loadNodeConfig } from './config/node-config';

async function bootstrap() {
  const config = loadNodeConfig(process.env);
  const app = await createNodeApp(config);
  app.enableShutdownHooks();
  await app.listen(config.port, '0.0.0.0');
}

bootstrap();
