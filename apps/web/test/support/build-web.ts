import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { INTEGRATION_BUILD_DIR, INTEGRATION_OUTPUT_DIR, WEB_ROOT } from './paths';

/** Vitest globalSetup: builds the Nuxt app once for every integration file. */
export default function buildWebOnce(): void {
  execFileSync(process.execPath, [resolve(WEB_ROOT, 'test/support/build-web.mjs'), WEB_ROOT, INTEGRATION_BUILD_DIR, INTEGRATION_OUTPUT_DIR], {
    cwd: WEB_ROOT,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, NODE_ENV: 'production' },
  });
}
