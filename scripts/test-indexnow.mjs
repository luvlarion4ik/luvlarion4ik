import test from 'node:test';
import assert from 'node:assert/strict';
import { selectUrls, notify } from './indexnow.mjs';

const xml = '<urlset><url><loc>https://devlarion.ru/</loc></url><url><loc>https://devlarion.ru/website/</loc><lastmod>2026-12-12</lastmod></url></urlset>';

test('notify only published pages with material changes, once per URL', () => {
  assert.deepEqual(selectUrls(xml, 'devlarion.ru', '2026-12-12'), ['https://devlarion.ru/website/']);
  assert.deepEqual(selectUrls(xml, 'devlarion.ru', '2026-12-13'), []);
  assert.equal(selectUrls(xml+otherEntry(), 'devlarion.ru', null).length, 2);
  function otherEntry() { return '<url><loc>https://devlarion.ru/</loc></url>'; }
  assert.throws(() => selectUrls(xml, 'devlarion.com', null));
  assert.throws(() => selectUrls(xml.replace('/website/', '/account/'), 'devlarion.ru', null));
  assert.throws(() => selectUrls(xml.replace('/website/', '/?token=hidden'), 'devlarion.ru', null));
  assert.throws(() => selectUrls(xml, 'devlarion.ru', 'yesterday'));
});

test('IndexNow tracks pending validation separately from success and refuses failures', async () => {
  const request = {host:'devlarion.ru', urlList:['https://devlarion.ru/website/']};
  for (const status of [200, 202, 403, 422, 429, 500]) {
    const attempt = notify('https://example.test/indexnow', request, async (_url, init) => {
      assert.equal(init.method, 'POST');
      assert.deepEqual(JSON.parse(init.body), request);
      return { status };
    });
    if (status === 200 || status === 202) assert.equal(await attempt, status);
    else await assert.rejects(attempt, new RegExp(String(status)));
  }
});
