import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const maxBodyBytes = 256 * 1024;
const maxProjects = 50;
const products = ['site', 'bot', 'mini'];
const tabs = ['page', 'style', 'promo'];
const blocks = ['hero', 'offer', 'contact', 'promo', 'welcome', 'actions', 'handoff'];
const themes = ['ink', 'sage', 'sand', 'blue'];
const messengerChannels = ['Telegram', 'ВКонтакте', 'MAX'];
const showcaseImage = /^\/media\/showcase\/[a-z0-9][a-z0-9-]{0,63}\.webp$/;
const projectId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const isProjectId = value => typeof value === 'string' && projectId.test(value);
const string = (value, limit) => typeof value === 'string' && value.length <= limit;
const boolean = value => typeof value === 'boolean';
const list = (value, limit, item) => Array.isArray(value) && value.length <= limit && value.every(item);

function fields(value, required, optional = []) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && required.every(key => Object.hasOwn(value, key))
    && Object.keys(value).every(key => required.includes(key) || optional.includes(key));
}

function webDraft(value) {
  return fields(value, ['name', 'headline', 'description', 'image', 'theme', 'actionLabel', 'channelLabels', 'sections', 'items', 'promo'])
    && string(value.name, 120) && string(value.headline, 160) && string(value.description, 2000)
    && string(value.image, 90) && (value.image === '' || showcaseImage.test(value.image))
    && themes.includes(value.theme) && string(value.actionLabel, 80)
    && list(value.channelLabels, 8, label => string(label, 80))
    && fields(value.sections, ['offer', 'contact']) && boolean(value.sections.offer) && boolean(value.sections.contact)
    && list(value.items, 40, item => fields(item, ['name', 'detail', 'price'])
      && string(item.name, 120) && string(item.detail, 300)
      && Number.isFinite(item.price) && item.price >= 0 && item.price <= 10_000_000)
    && fields(value.promo, ['enabled', 'title', 'description', 'code']) && boolean(value.promo.enabled)
    && string(value.promo.title, 120) && string(value.promo.description, 1000) && string(value.promo.code, 60);
}

function botDraft(value) {
  return fields(value, ['name', 'channel', 'welcome', 'handoff', 'actions'])
    && string(value.name, 120) && messengerChannels.includes(value.channel) && string(value.welcome, 900) && string(value.handoff, 900)
    // A template can derive its button label from a longer catalog item name.
    && list(value.actions, 10, action => fields(action, ['label', 'reply']) && string(action.label, 120) && string(action.reply, 900));
}

const answersLimits = { name: 80, idea: 1200, audience: 450, action: 240, offerings: 1400, tone: 400 };
const answerKeys = Object.keys(answersLimits);

function studioSession(value) {
  return fields(value, ['products', 'answers', 'bot', 'mini', 'notes', 'source', 'hasDraft', 'revision'])
    && list(value.products, 3, product => products.includes(product)) && value.products.length > 0
    && new Set(value.products).size === value.products.length
    && fields(value.answers, answerKeys) && answerKeys.every(key => string(value.answers[key], answersLimits[key]))
    && botDraft(value.bot) && webDraft(value.mini)
    && list(value.notes, 512, note => fields(note, ['id', 'product', 'block', 'text', 'status'])
      && string(note.id, 80) && products.includes(note.product) && blocks.includes(note.block) && string(note.text, 500)
      && ['open', 'applied'].includes(note.status))
    && ['clodex', 'template'].includes(value.source) && boolean(value.hasDraft)
    && Number.isSafeInteger(value.revision) && value.revision >= 0;
}

function trial(value) {
  return value === null || (fields(value, ['id', 'expiresAt']) && isProjectId(value.id)
    && string(value.expiresAt, 30) && Number.isFinite(Date.parse(value.expiresAt)));
}

function validDraft(value) {
  return fields(value, ['project', 'session', 'product', 'tab'], ['trials', 'reviewing'])
    && products.includes(value.product) && tabs.includes(value.tab) && webDraft(value.project) && studioSession(value.session)
    && (!Object.hasOwn(value, 'reviewing') || boolean(value.reviewing))
    && (!Object.hasOwn(value, 'trials') || (fields(value.trials, ['site', 'mini']) && trial(value.trials.site) && trial(value.trials.mini)));
}

function summary({ id, version, updatedAt, draft }) {
  const name = draft.project.name.trim() || draft.session.bot.name.trim() || draft.session.mini.name.trim() || 'Без названия';
  return { id, version, updatedAt, name, products: [...new Set([...draft.session.products, draft.product])], product: draft.product };
}

export function studioEditorReturn(project, product) {
  const search = new URLSearchParams({ view: 'editor' });
  if (isProjectId(project)) {
    search.set('cloud', project);
    if (products.includes(product)) search.set('product', product);
  }
  return '/?' + search;
}

export function createStudioProjectStore(directory) {
  const writes = new Map();

  function fileFor(clientId) {
    const owner = createHash('sha256').update(String(clientId)).digest('hex');
    return join(directory, owner + '.json');
  }

  async function read(file) {
    try { return JSON.parse(await readFile(file, 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  }

  async function write(file, records) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, JSON.stringify(records), { flag: 'wx', mode: 0o600 });
      await rename(temporary, file);
    } finally {
      await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
    }
  }

  async function change(clientId, operation) {
    const file = fileFor(clientId);
    const previous = writes.get(file);
    const current = (previous ? previous.catch(() => {}) : Promise.resolve()).then(async () => operation(file, await read(file)));
    writes.set(file, current);
    try { return await current; }
    finally { if (writes.get(file) === current) writes.delete(file); }
  }

  const record = (id, draft, version) => ({ id, draft, version, updatedAt: new Date().toISOString() });
  return {
    async list(clientId) {
      return (await read(fileFor(clientId))).map(summary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async read(clientId, id) {
      return (await read(fileFor(clientId))).find(item => item.id === id);
    },
    create(clientId, id, draft, allowed) {
      return change(clientId, async (file, records) => {
        if (!allowed()) return { code: 'account_required' };
        const existing = records.find(item => item.id === id);
        if (existing) return { code: 'ok', record: existing };
        if (records.length >= maxProjects) return { code: 'project_limit' };
        const created = record(id, draft, 1);
        await write(file, [...records, created]);
        return { code: 'created', record: created };
      });
    },
    update(clientId, id, version, draft, allowed) {
      return change(clientId, async (file, records) => {
        if (!allowed()) return { code: 'account_required' };
        const index = records.findIndex(item => item.id === id);
        if (index < 0) return { code: 'not_found' };
        const current = records[index];
        if (current.version !== version) return { code: 'version_conflict', current };
        // Repeated, unchanged saves leave the revision and last-edited date intact.
        if (JSON.stringify(current.draft) === JSON.stringify(draft)) return { code: 'ok', record: current };
        const updated = record(id, draft, version + 1);
        records[index] = updated;
        await write(file, records);
        return { code: 'ok', record: updated };
      });
    },
  };
}

const errors = {
  account_required: [401, 'Войдите через кабинет, чтобы открыть свои проекты.'],
  origin_denied: [403, 'Откройте редактор на адресе студии.'],
  not_found: [404, 'Этот проект не найден в вашем аккаунте.'],
  method_not_allowed: [405, 'Этот способ запроса не поддерживается.'],
  invalid_json: [400, 'Проверьте формат данных проекта.'],
  invalid_draft: [422, 'Не удалось прочитать черновик. Проверьте поля проекта.'],
  json_required: [415, 'Отправьте данные проекта в формате JSON.'],
  too_large: [413, 'Черновик слишком большой для сохранения в аккаунте.'],
  project_limit: [422, 'В аккаунте уже 50 проектов.'],
  version_conflict: [409, 'У проекта есть более свежая версия.'],
};

class ProjectRequestError extends Error {
  constructor(code) { super(code); this.code = code; }
}

async function readPayload(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) throw new ProjectRequestError('json_required');
  if (Number(req.headers['content-length']) > maxBodyBytes) throw new ProjectRequestError('too_large');
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBodyBytes) throw new ProjectRequestError('too_large');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ProjectRequestError('invalid_json'); }
}

const endpoint = '/api/studio/projects';
export const isStudioProjectsPath = path => path === endpoint || path.startsWith(endpoint + '/');

export async function handleStudioProjects({ req, res, path, site, currentClient, store, reply }) {
  function reject(code, extra = {}, headers = {}) {
    const [status, message] = errors[code];
    req.resume();
    return reply(res, status, { error: code, message, ...extra }, headers);
  }

  const id = path === endpoint ? null : path.slice(endpoint.length + 1);
  if (id !== null && !isProjectId(id)) return reject('not_found');
  const methods = id ? ['GET', 'PUT'] : ['GET', 'POST'];
  if (!methods.includes(req.method)) return reject('method_not_allowed', {}, { Allow: methods.join(', ') });
  const fetchSite = req.headers['sec-fetch-site'];
  const origin = req.headers.origin;
  if (req.headers.host !== site.host || (fetchSite && fetchSite !== 'same-origin')
    || ((req.method !== 'GET' || origin) && origin !== site.origin)) return reject('origin_denied');

  const client = currentClient();
  if (!client) return reject('account_required');
  const owner = client.client.id;
  if (req.method === 'GET') {
    if (!id) return reply(res, 200, { projects: await store.list(owner) });
    const record = await store.read(owner, id);
    return record ? reply(res, 200, record) : reject('not_found');
  }

  try {
    const payload = await readPayload(req);
    const creating = req.method === 'POST';
    if (!fields(payload, [creating ? 'id' : 'version', 'draft']) || !validDraft(payload.draft)
      || (creating ? !isProjectId(payload.id) : !Number.isSafeInteger(payload.version) || payload.version < 1)) {
      return reject('invalid_draft');
    }
    const stillAllowed = () => currentClient()?.client.id === owner;
    const result = creating ? await store.create(owner, payload.id, payload.draft, stillAllowed)
      : await store.update(owner, id, payload.version, payload.draft, stillAllowed);
    if (result.code === 'created' || result.code === 'ok') return reply(res, result.code === 'created' ? 201 : 200, result.record);
    return reject(result.code, result.current ? { current: result.current } : {});
  } catch (error) {
    if (error instanceof ProjectRequestError) return reject(error.code);
    throw error;
  }
}
