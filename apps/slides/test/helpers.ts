import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SLIDES_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const REPO_ROOT = resolve(SLIDES_ROOT, '..', '..');

export function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

/** Lists files below `dir` (recursively) whose names end with one of `extensions`. */
export function listFiles(dir: string, extensions: string[]): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) found.push(...listFiles(path, extensions));
    else if (extensions.some((extension) => entry.endsWith(extension))) found.push(path);
  }
  return found;
}

/** Reads the `colors:` map from the YAML front-matter of DESIGN.md. */
export function designColors(): Map<string, string> {
  const text = readText(join(REPO_ROOT, 'DESIGN.md'));
  const block = /^colors:\n((?: {2}[\w-]+: "#[0-9a-fA-F]{6}"\n)+)/m.exec(text);
  if (!block) throw new Error('DESIGN.md has no colors block');
  const colors = new Map<string, string>();
  for (const match of block[1].matchAll(/^ {2}([\w-]+): "(#[0-9a-fA-F]{6})"$/gm)) {
    colors.set(match[1], match[2].toLowerCase());
  }
  return colors;
}

/** Top-level service names and published host ports from docker-compose.yml. */
export function composeInfo(): { services: Set<string>; hostPorts: Set<number> } {
  const text = readText(join(REPO_ROOT, 'docker-compose.yml'));
  const servicesBlock = /^services:\n([\s\S]*?)(?=^\S|$(?![\s\S]))/m.exec(text);
  if (!servicesBlock) throw new Error('docker-compose.yml has no services block');
  const services = new Set([...servicesBlock[1].matchAll(/^ {2}([a-z0-9-]+):\s*$/gm)].map((match) => match[1]));
  const hostPorts = new Set([...text.matchAll(/["']?(\d{2,5}):\d{2,5}["']?/g)].map((match) => Number(match[1])));
  return { services, hostPorts };
}

/** Concatenated source of the web app and the nodes, where UI texts and error codes live. */
export function productSource(): string {
  const dirs = ['apps/web/components', 'apps/web/pages', 'apps/web/layouts', 'apps/web/utils', 'apps/web/server', 'apps/node/src'];
  return dirs
    .flatMap((dir) => listFiles(join(REPO_ROOT, dir), ['.vue', '.ts']))
    .filter((path) => !path.includes('.spec.'))
    .map(readText)
    .join('\n');
}
