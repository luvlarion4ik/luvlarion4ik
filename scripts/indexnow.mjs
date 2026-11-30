// Tells Yandex and Bing that pages changed (IndexNow). Run after a release:
//   node scripts/indexnow.mjs            — sends every URL from dist/*/sitemap.xml
//   node scripts/indexnow.mjs --dry-run  — only prints what would be sent
// The key file is published by the build at https://<domain>/<key>.txt, so the engines can verify ownership.
import { readFile, readdir } from 'node:fs/promises';

const dry = process.argv.includes('--dry-run');
const dist = new URL('../dist/', import.meta.url);
const hosts = { ru: 'devlarion.ru', en: 'devlarion.com' };
const engines = ['https://yandex.com/indexnow', 'https://www.bing.com/indexnow'];

const files = await readdir(new URL('ru/', dist));
const keyFile = files.find(name => /^dl[a-z0-9]{20,}\.txt$/.test(name));
if (!keyFile) throw new Error('IndexNow key file not found in dist/ru. Run the build first.');
const key = keyFile.replace(/\.txt$/, '');

for (const [lang, host] of Object.entries(hosts)) {
  const xml = await readFile(new URL(lang + '/sitemap.xml', dist), 'utf8');
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const body = { host, key, keyLocation: `https://${host}/${keyFile}`, urlList };
  console.log(`${host}: ${urlList.length} URLs`);
  if (dry) continue;
  for (const engine of engines) {
    const response = await fetch(engine, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
    console.log(`  ${engine} -> ${response.status}`);
  }
}
