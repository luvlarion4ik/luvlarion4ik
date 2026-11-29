import { createServer } from 'node:http';
import { createStudioPublishedSite } from './studio-published-site.mjs';

const studioOrigin = process.env.STUDIO_PUBLISH_ORIGIN || 'https://studio.devlarion.ru';
const account = new URL(process.env.STUDIO_PUBLISH_LOOKUP || 'http://127.0.0.1:4177');
if (account.protocol !== 'http:' || account.hostname !== '127.0.0.1' || account.username || account.password || account.href !== account.origin + '/') {
  throw new Error('STUDIO_PUBLISH_LOOKUP must be an HTTP origin on 127.0.0.1');
}
const port = Number(process.env.STUDIO_PUBLISH_PORT || 4179);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('STUDIO_PUBLISH_PORT must be a valid port');

const serve = createStudioPublishedSite({
  studioOrigin,
  async readPublic(slug) {
    const endpoint = new URL('/internal/studio/published/' + encodeURIComponent(slug), account);
    const response = await fetch(endpoint, { redirect: 'error', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(2500) });
    if (response.status === 404) {
      await response.body?.cancel();
      return null;
    }
    if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) {
      await response.body?.cancel();
      throw new Error('Studio publication lookup unavailable');
    }
    return response.json();
  },
});

createServer({ headersTimeout: 10000, requestTimeout: 15000 }, (req, res) => {
  Promise.resolve().then(() => serve(req, res)).catch(() => {
    if (res.headersSent) { res.end(); return; }
    res.writeHead(503, {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : 'Сайт временно недоступен. Попробуйте позже.');
  });
}).listen(port, '127.0.0.1', () => console.log(`Studio publication listening on 127.0.0.1:${port}`));
