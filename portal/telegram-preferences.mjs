import { randomUUID } from 'node:crypto';
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';

export async function createTelegramPreferences(file) {
  let records = Object.create(null);
  let writable = true;
  try {
    const saved = JSON.parse(await readFile(file, 'utf8'));
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new Error('Invalid Telegram preferences');
    records = Object.assign(records, saved);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn('Telegram login: saved preferences unavailable');
      writable = false;
    }
  }

  let pending = Promise.resolve();
  const get = userId => records[userId] || {};
  return {
    get,
    save(userId, patch) {
      const write = pending.then(async () => {
        if (!writable) throw new Error('Telegram preferences unavailable');
        const previous = get(userId);
        if (Object.entries(patch).every(([name, value]) => previous[name] === value)) return;
        const next = { ...records, [userId]: { ...previous, ...patch } };
        const temporary = file + '.' + randomUUID() + '.tmp';
        try {
          await writeFile(temporary, JSON.stringify(next) + '\n', { flag: 'wx', mode: 0o600 });
          await rename(temporary, file);
          records = next;
        } finally {
          await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
        }
      });
      pending = write.catch(() => {});
      return write;
    },
  };
}
