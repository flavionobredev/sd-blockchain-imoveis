import { defineVitestProject } from '@nuxt/test-utils/config';
import { defineConfig } from 'vitest/config';

// Test pyramid (spec 004, D-T1):
//   unit             -> pure server/utils logic, no network (node environment)
//   unit:components  -> Vue components mounted inside a Nuxt runtime (mountSuspended)
//   integration      -> the real built BFF against fake HTTP nodes (@nuxt/test-utils/e2e)
// The Docker e2e smoke lives outside Vitest: `pnpm smoke` (scripts/smoke-web.mjs).
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/unit/**/*.spec.ts'],
          exclude: ['test/unit/components/**'],
        },
      },
      await defineVitestProject({
        test: {
          name: 'unit:components',
          environment: 'nuxt',
          include: ['test/unit/components/**/*.spec.ts'],
        },
      }),
      {
        test: {
          name: 'integration',
          environment: 'node',
          include: ['test/integration/**/*.spec.ts'],
          globalSetup: ['test/support/build-web.ts'],
          fileParallelism: false,
          testTimeout: 20_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
