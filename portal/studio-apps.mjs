// Studio v2 apps as seen from the cabinet: a read-only list of the client's apps and the Telegram message
// about a new form submission. Studio (a separate process on the same machine) owns the files; the cabinet
// only reads app.json and never writes there.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { timingSafeEqual } from 'node:crypto';

const appId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const clip = (value, limit) => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit);

export function createStudioApps({ directory, accountIdFor }) {
  async function list(clientId) {
    const owner = accountIdFor(clientId);
    const names = await readdir(directory).catch(() => []);
    const apps = [];
    for (const name of names) {
      if (!appId.test(name)) continue;
      let app;
      try { app = JSON.parse(await readFile(join(directory, name, 'app.json'), 'utf8')); } catch { continue; }
      if (app?.owner !== owner) continue;
      const versions = Array.isArray(app.versions) ? app.versions : [];
      apps.push({
        id: app.id, title: clip(app.title, 80) || 'Приложение', status: ['working', 'ready', 'failed'].includes(app.status) ? app.status : 'ready',
        versions: versions.length, updatedAt: versions.at(-1)?.at ?? app.createdAt ?? null,
      });
    }
    return apps.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 50);
  }

  /** Shared-secret check for the loopback call from Studio. */
  function trusted(headerValue, secret) {
    if (!secret || typeof headerValue !== 'string') return false;
    const a = Buffer.from(headerValue), b = Buffer.from(secret);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** The Telegram text. Everything that came from a visitor is clipped here and escaped by the caller's `escape`. */
  function leadMessage(payload, escape) {
    const fields = Object.entries(payload.fields && typeof payload.fields === 'object' ? payload.fields : {}).slice(0, 5)
      .map(([key, value]) => `${escape(clip(key, 40))}: ${escape(clip(value, 160))}`);
    const more = Number.isInteger(payload.more) && payload.more > 0 ? `\nЕщё заявок за последние минуты: ${payload.more}.` : '';
    return `📥 <b>Новая заявка</b> в приложении «${escape(clip(payload.title, 80) || 'Приложение')}»\n${fields.join('\n')}${more}`;
  }

  return { list, trusted, leadMessage, appId };
}
