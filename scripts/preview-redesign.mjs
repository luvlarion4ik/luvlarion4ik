// Loopback preview of the two site builds and the real local API handlers.
import { spawn, spawnSync } from 'node:child_process';
import { createServer, request } from 'node:http';
import { access, mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makePasswordHash } from '../portal/password-auth.mjs';

const site = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const demo = args.includes('--demo');
const studio = resolve(args.find(arg => !arg.startsWith('--')) || join(site, '../studio'));
const host = '127.0.0.1';
const origin = port => 'http://' + host + ':' + port;
const ports = { ru:4821, en:4822, studio:4823, order:4824, account:4825, admin:4826, studioAccount:4827, growth:4828 };
const studioOrigin = 'http://localhost:' + ports.studio;
const directory = await mkdtemp(join(tmpdir(), 'devlarion-review-'));
const shell = { PATH: process.env.PATH, LANG: 'en_US.UTF-8' };
const portalData = join(directory, 'portal');
const ordersData = join(directory, 'orders');
if (demo) {
  const sample = JSON.parse(await readFile(new URL('fixtures/redesign/account.json', import.meta.url), 'utf8'));
  const user = sample.clients[0];
  const password = 'ReviewOnly2026';
  user.passwordHash = await makePasswordHash(password);
  const folder = join(portalData, 'files', sample.projects[0].id);
  await mkdir(folder, {recursive:true});
  await writeFile(join(portalData,'data.json'), JSON.stringify(sample));
  await writeFile(join(folder,'review-brief.txt'), 'Devlarion. Синтетический бриф для локального ревью.\n');
  console.log('Local sample account:', origin(ports.ru) + '/account/', user.login, '/', password);
}
const buildEnv = {
  ...shell, DEVLARION_PREVIEW_DIR:join(directory,"site"), DEVLARION_RU_URL: origin(ports.ru) + '/', DEVLARION_EN_URL: origin(ports.en) + '/',
  DEVLARION_STUDIO_URL: studioOrigin, DEVLARION_PORTAL_URL: origin(ports.ru) + '/account/',
};
await access(join(studio, 'node_modules/vite/bin/vite.js'));
const generated = spawnSync(process.execPath, ['scripts/build.mjs', '--preview'], { cwd:site, env:buildEnv, stdio:'inherit' });
if (generated.status !== 0) process.exit(generated.status || 1);

const children = [];
function start(script, env, cwd = site, args = []) {
  const child = spawn(process.execPath, [script, ...args], { cwd, env: { ...shell, ...env }, stdio:'inherit' });
  child.on('exit', code => { if (code) console.error(script, 'exited with', code); });
  children.push(child);
}
start('server/orders/server.mjs', {
  HOST: host, PORT: String(ports.order), ORDERS_DATA_DIR: ordersData,
  ALLOWED_ORIGINS: [origin(ports.ru), origin(ports.en)].join(','),
  PAYMENT_PROVIDER_RU:'manual', PAYMENT_PROVIDER_EN:'manual',
  TELEGRAM_BOT_TOKEN:'', OWNER_CHAT_ID:'', YOOKASSA_SHOP_ID:'', YOOKASSA_SECRET_KEY:'', XROCKET_API_KEY:'',
});
start('portal/server.mjs', {
  PORTAL_DEV:'1', PORTAL_ORIGIN:origin(ports.ru), PORTAL_SITE:origin(ports.ru),
  PORTAL_PORT:String(ports.account), PORTAL_ADMIN_PORT:String(ports.admin), PORTAL_DATA:portalData, PORTAL_ORDERS_DATA_DIR:ordersData,
  PORTAL_STUDIO_ORIGIN:studioOrigin, PORTAL_STUDIO_PORT:String(ports.studioAccount),
  PORTAL_STUDIO_RUNTIME:origin(ports.studio),
});
start('server/growth-map/server.mjs', {
  HOST:host, PORT:String(ports.growth), CLODEX_API_KEY:'', DDG_CAPTCHA_SITE_KEY:'', DDG_CAPTCHA_PRIVATE_KEY:'',
  ALLOWED_ORIGINS:[origin(ports.ru), origin(ports.en)].join(','),
});
start('node_modules/vite/bin/vite.js', {
  STUDIO_TRIAL_DATA_DIR:join(directory,'studio'), STUDIO_ACCOUNT_UPSTREAM:origin(ports.studioAccount),
}, studio, ['--host',host,'--port',String(ports.studio),'--strictPort']);

const types = new Map(Object.entries({
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.xml':'application/xml', '.txt':'text/plain; charset=utf-8', '.webmanifest':'application/manifest+json',
  '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp',
  '.woff2':'font/woff2', '.mp4':'video/mp4', '.webm':'video/webm', '.glb':'model/gltf-binary',
}));

function forward(incoming, outgoing, port, path = incoming.url) {
  const proxy = request({
    host, port, path, method:incoming.method, headers:incoming.headers,
  }, response => {
    outgoing.writeHead(response.statusCode, response.headers);
    response.pipe(outgoing);
  });
  proxy.on('error', () => {
    if (!outgoing.headersSent) outgoing.writeHead(502, {'content-type':'application/json'});
    outgoing.end(JSON.stringify({error:'local_service_unavailable'}));
  });
  incoming.pipe(proxy);
}

async function localPage(req, res, language) {
  const pathname = decodeURIComponent(new URL(req.url, origin(ports[language])).pathname);
  if (pathname === '/api/order' || pathname.startsWith('/api/order/')) return forward(req, res, ports.order);
  if (pathname === '/account' || pathname.startsWith('/account/')) return forward(req, res, ports.account);
  if (pathname.startsWith('/gm-ai/')) return forward(req, res, ports.growth, req.url.slice('/gm-ai'.length));

  const folder = resolve(directory, 'site', language);
  let file = resolve(folder, '.' + pathname);
  if (file !== folder && !file.startsWith(folder + sep)) return res.writeHead(404).end();
  let statusCode = pathname === '/404.html' ? 404 : 200;
  const details = await stat(file).catch(() => null);
  if (details?.isDirectory()) {
    if (!pathname.endsWith('/')) return res.writeHead(301, {location:pathname + '/'}).end();
    file = join(file,'index.html');
  }
  const data = await readFile(file).catch(() => null);
  if (data === null) {
    file = join(folder,'404.html');
    statusCode = 404;
  }
  res.writeHead(statusCode, {'content-type':types.get(extname(file)) || 'application/octet-stream'});
  res.end(req.method === 'HEAD' ? undefined : data ?? await readFile(file));
}

const servers = ['ru','en'].map(lang => createServer((req,res) => {
  localPage(req,res,lang).catch(() => {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  });
}).listen(ports[lang],host,() => console.log(lang.toUpperCase(),origin(ports[lang]))));

console.log('Temporary local data:', directory);
function stop() {
  for (const server of servers) server.close();
  for (const child of children) child.kill();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
