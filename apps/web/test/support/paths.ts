import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEB_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
/** Separate build dir so integration builds never clash with `nuxt dev` or the production `.output`. */
export const INTEGRATION_BUILD_DIR = resolve(WEB_ROOT, '.nuxt/integration');
export const INTEGRATION_OUTPUT_DIR = resolve(INTEGRATION_BUILD_DIR, 'output');
