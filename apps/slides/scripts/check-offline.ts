// Fails if the built slides (dist/) would load anything from the internet:
// font services, CDNs, or any external URL used as src/href/url().
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TEXT_FILES = ['.html', '.js', '.css', '.json', '.svg', '.webmanifest'];
const FORBIDDEN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'fonts.bunny.net', 'fonts.coollabs.io', 'cdn.jsdelivr.net', 'unpkg.com', 'esm.sh', 'api.iconify.design'];
/** External hosts that only appear as inert strings in bundled code (error links, docs, unused config). */
const INERT_HOSTS = ['www.w3.org', 'vuejs.org', 'sli.dev', 'github.com', 'www.plantuml.com'];
const LOADING_ATTRIBUTE = /(?:src|href)\s*=\s*["']https?:\/\/|url\(\s*["']?https?:\/\//i;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

if (!existsSync(DIST)) {
  console.error('dist/ not found: run `pnpm --filter @sd/slides build` first.');
  process.exit(1);
}

const problems: string[] = [];
let scanned = 0;
for (const file of walk(DIST)) {
  if (!TEXT_FILES.some((extension) => file.endsWith(extension))) continue;
  scanned += 1;
  const text = readFileSync(file, 'utf8');
  const name = relative(DIST, file);
  for (const host of FORBIDDEN_HOSTS) if (text.includes(host)) problems.push(`${name}: references ${host}`);
  if ((file.endsWith('.html') || file.endsWith('.css')) && LOADING_ATTRIBUTE.test(text)) problems.push(`${name}: loads an external URL`);
  for (const match of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    const host = match[1]!.toLowerCase();
    if (host !== 'localhost' && host !== '127.0.0.1' && !INERT_HOSTS.includes(host) && !FORBIDDEN_HOSTS.includes(host)) {
      problems.push(`${name}: unexpected external host ${host}`);
    }
  }
}

if (problems.length > 0) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
console.log(`check:offline ok: ${scanned} files in dist/, no external fonts, CDNs or URLs to load.`);
