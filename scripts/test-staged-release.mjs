#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const release = resolve(process.argv[2]);
const manifest = JSON.parse(await readFile(join(release, 'manifest.json'), 'utf8'));
const scratch = await mkdtemp(join(tmpdir(), 'devlarion-runtime-test-'));
const cases = {
  portal: ['/account/', 200, /<html lang="ru">/],
  orders: ['/api/order', 404, /"error":"not_found"/],
  growthMap: ['/health', 200, /"ok":true/],
};

async function unusedPort() {
  const listener = createServer();
  await new Promise((ok, fail) => listener.once('error', fail).listen(0, '127.0.0.1', ok));
  const port = listener.address().port;
  await new Promise(ok => listener.close(ok));
  return port;
}

async function check(name, entry) {
  const port = await unusedPort();
  const child = spawn(process.execPath, [join(release, entry)], {
    cwd: scratch,
    env: {
      HOST: '127.0.0.1', PORT: String(port), PORTAL_PORT: String(port), PORTAL_ADMIN_PORT: '0',
      PORTAL_DATA: join(scratch, 'portal'), ORDERS_DATA_DIR: join(scratch, 'orders'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { log += data; });
  const done = new Promise((ok, fail) => child.once('error', fail).once('exit', ok));
  try {
    const [path, status, content] = cases[name];
    for (let attempt = 0; attempt < 120; attempt++) {
      if (child.exitCode !== null || child.signalCode) throw new Error(name + ' stopped: ' + log);
      if (log) {
        let response;
        try {
          response = await fetch('http://127.0.0.1:' + port + path, { signal: AbortSignal.timeout(2000) });
        } catch (error) {
          if (error.cause?.code !== 'ECONNREFUSED') throw error;
        }
        if (!response) { await sleep(50); continue; }
        assert.equal(response.status, status, name);
        assert.match(await response.text(), content, name);
        console.log(name + ' ' + path + ' → ' + status);
        return;
      }
      await sleep(50);
    }
    throw new Error('Timed out waiting for ' + name + ': ' + log);
  } finally {
    child.kill();
    await done;
  }
}

try {
  assert.deepEqual(Object.keys(manifest.services).sort(), Object.keys(cases).sort());
  for (const [name, entry] of Object.entries(manifest.services)) await check(name, entry);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
