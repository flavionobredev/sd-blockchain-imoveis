#!/usr/bin/env node
// E2E smoke test (spec 004) against the real Docker cluster, through HAProxy (:8080).
// Covers T01–T10 plus SC-004 (HAProxy keeps balancing after the web containers are
// recreated, without restarting HAProxy). Outside `pnpm test` because it needs Docker.
//
// Usage: docker compose up --build -d && pnpm smoke
//   SMOKE_BASE_URL  (default http://localhost:8080)
//
// Safe for demo data: never runs `down -v`, uses unique property ids (SMOKE-…),
// heals the tampered replica with a restart and always starts every service at the end.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = (process.env.SMOKE_BASE_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
const SERVICES = ['haproxy', 'web-01', 'web-02', 'node-coordinator', 'node-replica-1', 'node-replica-2'];
const RUN_ID = Date.now().toString(36).toUpperCase();
const ids = { a: `SMOKE-${RUN_ID}-A`, b: `SMOKE-${RUN_ID}-B`, c: `SMOKE-${RUN_ID}-C`, d: `SMOKE-${RUN_ID}-D` };

const results = [];
const startedAt = Date.now();

function log(message) {
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1).padStart(5);
  console.log(`[${seconds}s] ${message}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function compose(...args) {
  log(`$ docker compose ${args.join(' ')}`);
  execFileSync('docker', ['compose', ...args], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
}

function sleep(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

async function api(method, path, body) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON
  }
  return { status: response.status, body: json, servedBy: response.headers.get('x-served-by'), nodeId: response.headers.get('x-node-id') };
}

async function waitFor(description, check, timeoutMs = 60_000, intervalMs = 1000) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    try {
      last = await check();
      if (last) return last;
    } catch (error) {
      last = error;
    }
    await sleep(intervalMs);
  }
  throw new Error(`Timed out waiting for: ${description}${last instanceof Error ? ` (${last.message})` : ''}`);
}

async function clusterStatus() {
  const response = await api('GET', '/api/cluster/status');
  assert(response.status === 200, `GET /api/cluster/status -> ${response.status}`);
  return response.body.data;
}

function node(status, nodeId) {
  return status.nodes.find((item) => item.nodeId === nodeId);
}

async function waitForHealthyCluster() {
  return waitFor('3 nodes online, valid and in sync', async () => {
    const status = await clusterStatus();
    const online = status.nodes.filter((item) => item.online && item.integrity?.valid);
    const inSync = new Set(online.map((item) => `${item.length}:${item.lastHash}`)).size === 1;
    return online.length === 3 && inSync ? status : null;
  });
}

async function instances(count) {
  const seen = [];
  for (let i = 0; i < count; i++) {
    const response = await api('GET', `/api/instance?n=${i}`);
    assert(response.status === 200, `GET /api/instance -> ${response.status}`);
    seen.push(response.body.serverName);
  }
  return seen;
}

async function scenario(id, title, run) {
  log(`▶ ${id} — ${title}`);
  try {
    const detail = await run();
    results.push({ id, title, ok: true, detail });
    log(`✔ ${id}${detail ? ` — ${detail}` : ''}`);
  } catch (error) {
    results.push({ id, title, ok: false, detail: error.message });
    log(`✘ ${id} — ${error.message}`);
    throw error;
  }
}

async function main() {
  log(`Smoke run ${RUN_ID} against ${BASE_URL}`);
  await waitFor('web health through HAProxy', async () => (await api('GET', '/api/health')).status === 200);
  await waitForHealthyCluster();

  await scenario('T03', 'HAProxy Round Robin alternates WEB-01/WEB-02', async () => {
    const seen = await instances(10);
    const count = (name) => seen.filter((item) => item === name).length;
    assert(count('WEB-01') >= 3 && count('WEB-02') >= 3, `unbalanced: ${seen.join(',')}`);
    return `WEB-01=${count('WEB-01')} WEB-02=${count('WEB-02')} (${seen.join(' ')})`;
  });

  let registrationIndex;
  await scenario('T01', 'register a property through the BFF', async () => {
    const response = await api('POST', '/api/properties', { propertyId: ids.a, address: 'Rua Smoke, 1', owner: 'Maria Silva' });
    assert(response.status === 201, `POST /api/properties -> ${response.status} ${JSON.stringify(response.body)}`);
    assert(response.body.meta.nodeId === 'coordinator' && response.nodeId === 'coordinator', 'write not answered by the coordinator');
    registrationIndex = response.body.data.block.index;
    const list = await api('GET', '/api/properties');
    assert(list.status === 200 && list.body.data.some((item) => item.propertyId === ids.a), 'property missing from the list');
    const duplicate = await api('POST', '/api/properties', { propertyId: ids.a, address: 'Rua Smoke, 1', owner: 'Outro' });
    assert(duplicate.status === 409 && duplicate.body.code === 'DUPLICATE_PROPERTY', `duplicate -> ${duplicate.status}`);
    return `block #${registrationIndex}, served by ${response.servedBy}; duplicate -> 409`;
  });

  await scenario('T02', 'transfer and history; block replicated to every node', async () => {
    const response = await api('POST', `/api/properties/${ids.a}/transfers`, { newOwner: 'João Souza' });
    assert(response.status === 201, `transfer -> ${response.status} ${JSON.stringify(response.body)}`);
    const detail = await api('GET', `/api/properties/${ids.a}`);
    const owners = detail.body.data.history.map((entry) => entry.owner);
    assert(owners.join(' -> ') === 'Maria Silva -> João Souza', `history: ${owners.join(' -> ')}`);
    for (const nodeId of ['coordinator', 'replica-1', 'replica-2']) {
      const blocks = await waitFor(`transfer block on ${nodeId}`, async () => {
        const result = await api('GET', `/api/blocks?node=${nodeId}`);
        return result.body?.data?.some((block) => block.index === response.body.data.block.index) ? result : null;
      }, 10_000, 500);
      assert(blocks.body.meta.nodeId === nodeId, `blocks not read from ${nodeId}`);
    }
    return `history ${owners.join(' -> ')}; block #${response.body.data.block.index} on 3 nodes`;
  });

  await scenario('T05', 'one replica down: writes continue', async () => {
    compose('stop', 'node-replica-2');
    const response = await api('POST', '/api/properties', { propertyId: ids.b, address: 'Rua Smoke, 2', owner: 'Ana Costa' });
    assert(response.status === 201, `POST with replica-2 down -> ${response.status} ${JSON.stringify(response.body)}`);
    const status = await clusterStatus();
    assert(node(status, 'replica-2').online === false && status.summary.writesAvailable, 'dashboard did not show replica-2 down');
    return 'POST 201; dashboard: replica-2 unavailable, writes available';
  });

  await scenario('T06', 'both replicas down: write rejected', async () => {
    compose('stop', 'node-replica-1');
    const response = await api('POST', '/api/properties', { propertyId: ids.c, address: 'Rua Smoke, 3', owner: 'Pedro' });
    assert(response.status === 503 && response.body.code === 'NO_REPLICA_ACK', `expected 503 NO_REPLICA_ACK, got ${response.status} ${response.body?.code}`);
    const status = await clusterStatus();
    assert(status.summary.writesAvailable === false, 'dashboard still says writes available');
    return `503 NO_REPLICA_ACK — "${response.body.message}"`;
  });

  await scenario('T07', 'replicas come back and resync', async () => {
    compose('start', 'node-replica-1', 'node-replica-2');
    const status = await waitForHealthyCluster();
    const missing = await api('GET', `/api/properties/${ids.c}`);
    assert(missing.status === 404, 'rejected write (T06) should not exist');
    return `3 nodes with length ${status.nodes[0].length}, same lastHash`;
  });

  await scenario('T08', 'tampered replica detected, inspected and healed', async () => {
    execFileSync(resolve(ROOT, 'scripts/tamper-replica.sh'), ['node-replica-1', String(registrationIndex), 'Adulterado'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
    const status = await clusterStatus();
    const replica1 = node(status, 'replica-1');
    assert(replica1.integrity?.valid === false && replica1.integrity.invalidIndex === registrationIndex, `integrity: ${JSON.stringify(replica1.integrity)}`);
    assert(status.summary.invalidCount === 1, `invalidCount ${status.summary.invalidCount}`);
    const raw = await api('GET', '/api/blocks?node=replica-1');
    assert(raw.body.data[registrationIndex].data.owner === 'Adulterado', 'tampered block not visible on the blockchain viewer');
    const reads = await api('GET', '/api/properties');
    assert(reads.status === 200, 'reads should still work');
    compose('restart', 'node-replica-1');
    await waitForHealthyCluster();
    return `replica-1 invalid at block ${registrationIndex} (${replica1.integrity.reason}); healed after restart`;
  });

  await scenario('T09', 'data preserved after restarting every node', async () => {
    compose('restart', 'node-coordinator', 'node-replica-1', 'node-replica-2');
    await waitForHealthyCluster();
    const detail = await api('GET', `/api/properties/${ids.a}`);
    assert(detail.status === 200 && detail.body.data.history.length === 2, 'history lost after restart');
    return 'history intact, 3 nodes valid and in sync';
  });

  await scenario('T10', 'coordinator down: reads from a replica, writes blocked', async () => {
    compose('stop', 'node-coordinator');
    const list = await api('GET', '/api/properties');
    assert(list.status === 200 && list.body.meta.fallback === true && list.body.meta.nodeId.startsWith('replica-'), `read: ${list.status} ${JSON.stringify(list.body?.meta)}`);
    const write = await api('POST', '/api/properties', { propertyId: ids.d, address: 'Rua Smoke, 4', owner: 'Lucas' });
    assert(write.status === 503 && write.body.code === 'COORDINATOR_UNAVAILABLE', `write: ${write.status} ${write.body?.code}`);
    compose('start', 'node-coordinator');
    await waitForHealthyCluster();
    return `read from ${list.body.meta.nodeId} (fallback); write 503 COORDINATOR_UNAVAILABLE`;
  });

  await scenario('T04', 'one web instance down: HAProxy serves only WEB-02', async () => {
    compose('stop', 'web-01');
    await sleep(3000); // health checks: inter 1s, fall 2
    const seen = await instances(6);
    assert(seen.every((name) => name === 'WEB-02'), `answered by ${seen.join(',')}`);
    compose('start', 'web-01');
    await waitFor('WEB-01 back in the rotation', async () => (await instances(4)).includes('WEB-01'), 60_000);
    return `6/6 answered by WEB-02; WEB-01 back after start`;
  });

  await scenario('SC-004', 'web containers recreated: HAProxy re-resolves DNS (no HAProxy restart)', async () => {
    compose('up', '-d', '--force-recreate', '--no-deps', 'web-01', 'web-02');
    const seen = await waitFor('WEB-01 and WEB-02 alternating again', async () => {
      const sample = await instances(6);
      return sample.includes('WEB-01') && sample.includes('WEB-02') ? sample : null;
    }, 90_000, 2000);
    return `alternating again: ${seen.join(' ')}`;
  });
}

let failed = false;
try {
  await main();
} catch {
  failed = true;
} finally {
  try {
    compose('start', ...SERVICES);
  } catch (error) {
    log(`warning: could not start every service: ${error.message}`);
  }
}

console.log('\nSummary');
for (const result of results) console.log(`  ${result.ok ? 'PASS' : 'FAIL'}  ${result.id.padEnd(6)} ${result.title}${result.detail ? ` — ${result.detail}` : ''}`);
console.log(`\n${results.filter((result) => result.ok).length}/${results.length} scenarios passed in ${((Date.now() - startedAt) / 1000).toFixed(1)}s (run ${RUN_ID})`);
process.exit(failed ? 1 : 0);
