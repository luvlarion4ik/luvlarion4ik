#!/usr/bin/env node
// Order server for /start/: Node.js 22, no npm packages. Settings from .env next to this file or the environment.
//   node server/orders/server.mjs
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import fs from 'node:fs/promises';
import { createOrderHandler, fileStore } from './handler.mjs';

try {
  for (const line of readFileSync(new URL('./.env', import.meta.url), 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !line.trim().startsWith('#') && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch { /* .env is optional */ }

const env = process.env;
const dir = env.ORDERS_DATA_DIR || '/var/lib/devlarion-orders';
mkdirSync(dir, { recursive: true });
const handle = createOrderHandler({ store: fileStore(dir + '/orders.jsonl', fs) });

createServer(async (req, res) => {
  try {
    const chunks = []; let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size > 32000) { res.writeHead(413).end(); return; } chunks.push(chunk); }
    const request = new Request(`http://${req.headers.host || 'localhost'}${req.url}`, {
      method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
    });
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
    const response = await handle(request, env, ip);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
    res.end('{"error":"server"}');
  }
}).listen(Number(env.PORT || 8790), env.HOST || '127.0.0.1', () => console.log('devlarion-orders on', env.PORT || 8790));
