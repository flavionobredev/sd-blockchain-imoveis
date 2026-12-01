import { fetch, setup } from '@nuxt/test-utils/e2e';
import { afterAll, beforeEach } from 'vitest';
import { startFakeCluster, type FakeCluster } from './fake-node';
import { INTEGRATION_BUILD_DIR, INTEGRATION_OUTPUT_DIR, WEB_ROOT } from './paths';

export const TEST_SERVER_NAME = 'WEB-TEST';
export const READ_TIMEOUT_MS = 400;
export const WRITE_TIMEOUT_MS = 1500;
export const STATUS_TIMEOUT_MS = 300;

/**
 * Starts 3 fake nodes and the built BFF (already built by globalSetup) pointing at them
 * through the same NUXT_* env vars used in Docker. Nodes are reset before each test.
 */
export async function setupWebWithFakeCluster(): Promise<FakeCluster> {
  const cluster = await startFakeCluster();
  await setup({
    rootDir: WEB_ROOT,
    build: false,
    server: true,
    buildDir: INTEGRATION_BUILD_DIR,
    nuxtConfig: { nitro: { output: { dir: INTEGRATION_OUTPUT_DIR } } },
    env: {
      NUXT_SERVER_NAME: TEST_SERVER_NAME,
      NUXT_NODE_COORDINATOR_URL: cluster.coordinator.url,
      NUXT_NODE_REPLICA_URLS: `${cluster.replica1.url},${cluster.replica2.url}`,
      NUXT_NODE_READ_TIMEOUT_MS: String(READ_TIMEOUT_MS),
      NUXT_NODE_WRITE_TIMEOUT_MS: String(WRITE_TIMEOUT_MS),
      NUXT_NODE_STATUS_TIMEOUT_MS: String(STATUS_TIMEOUT_MS),
    },
  });
  beforeEach(() => cluster.reset());
  afterAll(() => cluster.close());
  return cluster;
}

export interface JsonResponse<T = any> {
  status: number;
  headers: Headers;
  body: T;
}

export async function request<T = any>(path: string, init: { method?: string; body?: unknown; rawBody?: string } = {}): Promise<JsonResponse<T>> {
  const hasBody = init.body !== undefined || init.rawBody !== undefined;
  const response = await fetch(path, {
    method: init.method ?? 'GET',
    headers: hasBody ? { 'content-type': 'application/json' } : undefined,
    body: init.rawBody ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  const text = await response.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // HTML pages stay as text
  }
  return { status: response.status, headers: response.headers, body: body as T };
}
