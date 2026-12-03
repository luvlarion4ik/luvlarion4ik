#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const [destination, ...extra] = process.argv.slice(2);
if (extra.length || destination?.startsWith('-')) {
  console.error('Usage: node scripts/stage-redesign-release.mjs [new-output-directory]');
  process.exit(1);
}

function releaseUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Release URLs must use HTTP or HTTPS');
  if (url.username || url.password || url.search || url.hash) throw new Error('Release URLs cannot include credentials, query or fragment');
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const comparePaths = (a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

async function fileInventory(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + entry.name;
    const diskPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await fileInventory(diskPath, path + '/'));
      continue;
    }
    if (!entry.isFile()) throw new Error('Release payload contains a non-regular file: ' + path);
    if ((entry.name.startsWith('.env') && entry.name !== '.env.example')
      || ['data.json', 'sessions.json', 'orders.jsonl', 'telegram-settings.json'].includes(entry.name)) {
      throw new Error('Release payload contains an environment or runtime data file: ' + path);
    }
    const bytes = await readFile(diskPath);
    files.push({ path, bytes: bytes.length, sha256: digest(bytes) });
  }
  return files;
}

async function copyRuntime(source, stage) {
  const runtimeAssets = join(stage, 'runtime/docs/assets');
  await mkdir(runtimeAssets, { recursive: true });
  await cp(join(source, 'docs/assets/exchange-rates.json'), join(runtimeAssets, 'exchange-rates.json'));
  for (const directory of ['content', 'portal', 'server/orders', 'server/growth-map']) {
    const target = join(stage, 'runtime', directory);
    await mkdir(target, { recursive: true });
    for (const entry of await readdir(join(source, directory), { withFileTypes: true })) {
      const included = ['.mjs', '.js', '.html', '.css', '.jpg'].includes(extname(entry.name)) ||
        entry.name === '.env.example' || (directory === 'content' && entry.name === 'site.json');
      if (!included || !entry.isFile()) continue;
      await cp(join(source, directory, entry.name), join(target, entry.name));
    }
  }
}

async function stageRelease() {
  const urls = {
    ru: releaseUrl(process.env.DEVLARION_RU_URL || 'https://devlarion.ru/'),
    en: releaseUrl(process.env.DEVLARION_EN_URL || 'https://devlarion.com/'),
    studio: releaseUrl(process.env.DEVLARION_STUDIO_URL || 'https://studio.devlarion.ru/'),
    portal: releaseUrl(process.env.DEVLARION_PORTAL_URL || new URL('/account/', process.env.DEVLARION_RU_URL || 'https://devlarion.ru/')),
  };
  const commit = execFileSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim();
  const output = destination ? resolve(destination) : await mkdtemp(join(tmpdir(), 'devlarion-release-'));
  if (destination) await mkdir(output);
  let staged;
  let work;
  let published = false;

  try {
    work = await mkdtemp(join(tmpdir(), 'devlarion-build-'));
    staged = await mkdtemp(join(output, '.stage-'));
    const source = join(work, 'source');
    await mkdir(source);
    const archive = join(work, 'source.tar');
    execFileSync('git', ['archive', '--format=tar', '--output=' + archive, commit], { cwd: repo, stdio: 'inherit' });
    execFileSync('tar', ['-xf', archive, '-C', source], { stdio: 'inherit' });
    execFileSync(process.execPath, ['scripts/build.mjs'], {
      cwd: source,
      env: {
        PATH: process.env.PATH,
        DEVLARION_RU_URL: urls.ru,
        DEVLARION_EN_URL: urls.en,
        DEVLARION_STUDIO_URL: urls.studio,
        DEVLARION_PORTAL_URL: urls.portal,
      },
      stdio: 'inherit',
    });
    await cp(join(source, 'dist'), join(staged, 'dist'), { recursive: true });
    await copyRuntime(source, staged);
    await cp(join(source, 'docs/redesign/telegram-emoji'), join(staged, 'telegram-emoji'), { recursive: true });

    const roots = { ru: 'dist/ru', en: 'dist/en' };
    const services = {
      portal: 'runtime/portal/server.mjs',
      orders: 'runtime/server/orders/server.mjs',
      growthMap: 'runtime/server/growth-map/server.mjs',
    };
    const files = (await fileInventory(staged)).sort(comparePaths);
    const paths = new Set(files.map(file => file.path));
    const emojiNames = ['folder', 'card', 'chat', 'globe', 'settings', 'shield', 'shop', 'map', 'key', 'lock', 'about', 'account'];
    for (const expected of [
      ...Object.values(roots).flatMap(root => [root + '/index.html', root + '/start/index.html', root + '/assets/package-builder.js']),
      ...Object.values(services),
      'runtime/docs/assets/exchange-rates.json', 'runtime/content/start.mjs', 'runtime/content/package-offer.mjs', 'runtime/portal/order-inbox.mjs', 'runtime/portal/sign-in.css',
      ...['', '-en', '-account', '-account-en'].map(suffix => 'runtime/portal/banner' + suffix + '.jpg'),
      ...['', 'sky/', 'midnight/'].flatMap(theme => emojiNames.map(name => 'telegram-emoji/' + theme + name + '.png')),
    ]) {
      if (!paths.has(expected)) throw new Error('Expected release file is missing: ' + expected);
    }
    const fingerprint = digest(files.map(file => file.sha256 + '  ' + file.path + '\n').join(''));
    const manifest = { version: 1, commit, node: process.version, urls, roots, services, fingerprint, files };
    await writeFile(join(staged, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });

    execFileSync(process.execPath, [join(source, 'scripts/test-staged-release.mjs'), staged], {
      cwd: work, stdio: ['ignore', 2, 2],
    });

    const release = join(output, 'release');
    await rename(staged, release);
    published = true;
    console.log(JSON.stringify({ release, commit, fingerprint, files: files.length }, null, 2));
  } finally {
    if (work) await rm(work, { recursive: true, force: true });
    if (!published) {
      if (staged) await rm(staged, { recursive: true, force: true });
      await rmdir(output).catch(() => {});
    }
  }
}

await stageRelease().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
