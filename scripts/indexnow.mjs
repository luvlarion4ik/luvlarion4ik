// Run from the published build. Preview first, then repeat with --submit.
// node scripts/indexnow.mjs --since=2026-12-12 [--submit]
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const hosts = { ru: 'devlarion.ru', en: 'devlarion.com' };
const engines = { yandex: 'https://yandex.com/indexnow', bing: 'https://www.bing.com/indexnow' };

export function selectUrls(xml, host, since) {
  if (since !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(since) ||
      new Date(since).toISOString().slice(0, 10) !== since)) throw Error('Expected --since=YYYY-MM-DD');
  const pages = new Set();
  for (const [, entry] of xml.matchAll(/<url>(.*?)<\/url>/gs)) {
    const loc = entry.match(/<loc>(.*?)<\/loc>/)?.[1];
    const url = new URL(loc);
    if (url.origin !== 'https://' + host || url.username || url.password || url.search || url.hash ||
        !/^\/(?:[a-z0-9-]+\/)*$/.test(url.pathname) ||
        /^\/(?:(?:es|fr|de)\/)?(?:account|cabinet|orders|gm-ai|ru)\//.test(url.pathname)) {
      throw Error('Unexpected public sitemap entry');
    }
    const lastmod = entry.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/)?.[1];
    if (since === null || (lastmod && lastmod >= since)) pages.add(url.href);
  }
  return [...pages];
}

export async function notify(engine, body, send = fetch) {
  const response = await send(engine, {
    method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(20000), redirect: 'error',
  });
  if (![200, 202].includes(response.status)) throw Error('HTTP ' + response.status);
  return response.status;
}

async function main(args) {
  const since = args.find(arg => arg.startsWith('--since='))?.slice(8) ?? null;
  const submit = args.includes('--submit');
  const engineName = args.find(arg => arg.startsWith('--engine='))?.slice(9);
  const target = args.find(arg => arg.startsWith('--host='))?.slice(7);
  const valid = new Set(['--submit', '--dry-run', '--all', '--since=' + since,
    ...Object.keys(engines).map(n => '--engine=' + n), ...Object.values(hosts).map(h => '--host=' + h)]);
  if (args.some(arg => !valid.has(arg)) || (submit && args.includes('--dry-run')) ||
      (submit && !since && !args.includes('--all')) || (since !== null && args.includes('--all'))) {
    throw Error('Choose --since=YYYY-MM-DD or --all, then --dry-run or --submit');
  }
  for (const [lang, host] of Object.entries(hosts)) {
    if (target && host !== target) continue;
    const dist = new URL('../dist/' + lang + '/', import.meta.url);
    const keyFile = (await readdir(dist)).find(name => /^dl[a-z0-9]{20,}\.txt$/.test(name));
    if (!keyFile) throw Error('Missing published key file for ' + host);
    const key = (await readFile(new URL(keyFile, dist), 'utf8')).trim();
    if (key + '.txt' !== keyFile) throw Error('Key mismatch for ' + host);
    const xml = await readFile(new URL('sitemap.xml', dist), 'utf8');
    const urlList = selectUrls(xml, host, since);
    console.log(host, urlList.length, submit ? 'URLs to notify' : 'URLs (preview)');
    if (!submit) { console.log(urlList.join('\n')); continue; }
    if (!urlList.length) continue;
    const body = { host, key, keyLocation: `https://${host}/${keyFile}`, urlList };
    for (const [name, engine] of Object.entries(engines)) {
      if (engineName && name !== engineName) continue;
      try {
        const status = await notify(engine, body);
        console.log(host, name, status, status === 202 ? 'pending key validation' : 'received');
      } catch (error) {
        console.error(host, name, error.message, error.cause?.code || '');
        process.exitCode = 1;
      }
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
