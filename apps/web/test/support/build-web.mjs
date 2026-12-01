// Builds the Nuxt app for the integration tests into .nuxt/integration (separate from
// `nuxt dev` and the production .output). Runs in its own process, started by build-web.ts.
import { buildNuxt, loadNuxt } from 'nuxt/kit';

const [rootDir, buildDir, outputDir] = process.argv.slice(2);
const nuxt = await loadNuxt({
  cwd: rootDir,
  dev: false,
  overrides: { buildDir, nitro: { output: { dir: outputDir } } },
});
await buildNuxt(nuxt);
await nuxt.close();
