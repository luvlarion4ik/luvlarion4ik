import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer, request as httpRequest } from 'node:http'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { studioTrialMiddleware } from './trials.mjs'

const endpoint = '/api/studio/trials'
const project = {
  name: 'Цветочная мастерская', headline: 'Букет на заказ', description: 'Доставка по городу.',
  image: '/media/studio.webp', theme: 'sage', actionLabel: 'Выбрать букет', channelLabels: [],
  sections: { offer: true, contact: true }, items: [{ name: 'Полевой', detail: 'Нежный букет', price: 0 }],
  promo: { enabled: false, title: '', description: '', code: '' },
}

async function createClient(t, directory = undefined) {
  const dataDirectory = directory ?? await mkdtemp(join(tmpdir(), 'studio-trials-test-'))
  if (!directory) t.after(() => rm(dataDirectory, { recursive: true, force: true }))
  const middleware = studioTrialMiddleware(dataDirectory)
  const server = createServer((req, res) => middleware(req, res, () => res.writeHead(404).end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())))
  const origin = `http://127.0.0.1:${server.address().port}`
  return {
    origin,
    async request({ path = '', method = 'GET', body, cookie } = {}) {
      const data = body === undefined ? undefined : JSON.stringify(body)
      return await new Promise((resolve, reject) => {
        const req = httpRequest(`${origin}${endpoint}${path}`, {
          method,
          headers: {
            ...(method !== 'GET' ? { Origin: origin } : {}),
            ...(data === undefined ? {} : { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }),
            ...(cookie ? { Cookie: cookie } : {}),
          },
        }, async response => {
          try {
            const chunks = []
            for await (const chunk of response) chunks.push(chunk)
            resolve({ status: response.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8')), cookie: response.headers['set-cookie']?.[0] })
          } catch (error) { reject(error) }
        })
        req.on('error', reject)
        req.end(data)
      })
    },
  }
}

test('new trial accepts generated cover and routes public leads to the cookie owner only', async t => {
  const { request } = await createClient(t)
  const created = await request({ method: 'POST', body: { project, days: 3 } })
  assert.equal(created.status, 201)
  assert.equal(created.body.leadEnabled, true)
  assert.match(created.cookie, /HttpOnly; SameSite=Strict; Max-Age=/)
  assert.equal((await request({ path: `/${created.body.id}` })).body.leadEnabled, true)

  const requestId = randomUUID()
  const lead = await request({ method: 'POST', path: `/${created.body.id}/leads`, body: { name: 'Анна', contact: '@anna_flowers', message: 'Нужна доставка', requestId } })
  assert.equal(lead.status, 201)
  assert.equal((await request({ path: `/${created.body.id}/leads` })).status, 403)
  const owner = await request({ path: `/${created.body.id}/leads`, cookie: created.cookie.split(';')[0] })
  assert.equal(owner.status, 200)
  assert.equal(owner.body.leads.length, 1)
  assert.equal(owner.body.leads[0].contact, '@anna_flowers')
  assert.equal((await request({ method: 'POST', path: `/${created.body.id}/leads`, body: { name: '<script>', contact: '@anna_flowers', message: '', requestId: randomUUID() } })).status, 400)
})

test('legacy public trial remains demo-only without an owner key', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'studio-trials-legacy-test-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const id = randomUUID()
  await writeFile(join(directory, `${id}.json`), JSON.stringify({ id, expiresAt: new Date(Date.now() + 60_000).toISOString(), project }))
  const { request } = await createClient(t, directory)
  const opened = await request({ path: `/${id}` })
  assert.equal(opened.status, 200)
  assert.equal(opened.body.leadEnabled, false)
  assert.equal((await request({ method: 'POST', path: `/${id}/leads`, body: { name: 'Анна', contact: '@anna_flowers', message: '', requestId: randomUUID() } })).status, 403)
})

test('trial snapshots preserve pages and the canonical catalog and omit a hidden catalog', async t => {
  const { request } = await createClient(t)
  const pages = [
    { slug: '', label: 'Главная', title: 'Цветы', description: 'Авторские букеты.', sections: ['hero'] },
    { slug: 'menu', label: 'Каталог', title: 'Букеты', description: '', sections: ['catalog'] },
    { slug: 'contacts', label: 'Связь', title: 'Напишите нам', description: '', sections: ['contact'] },
  ]
  const catalog = {
    categories: [{ id: 'bouquets', title: 'Букеты', items: [{ id: 'field', name: 'Полевой', detail: '', price: 1500, modifierGroupIds: ['wrap'] }] }],
    modifierGroups: [{ id: 'wrap', title: 'Упаковка', min: 0, max: 1, options: [{ id: 'kraft', label: 'Крафт', priceDelta: 100 }] }],
  }
  const expanded = { ...project, pages, catalog }
  const saved = await request({ method: 'POST', body: { project: expanded, product: 'mini', days: 3 } })
  assert.equal(saved.status, 201)
  const snapshot = await request({ path: `/${saved.body.id}` })
  assert.equal(snapshot.body.product, 'mini')
  assert.deepEqual(snapshot.body.project.pages, pages)
  assert.deepEqual(snapshot.body.project.catalog, catalog)

  const leadPath = `/${saved.body.id}/leads`
  const baseLead = { name: 'Анна', contact: '@anna_flowers', message: '', requestId: randomUUID() }
  const selection = {
    items: [
      { itemId: 'field', options: [{ groupId: 'wrap', optionId: 'kraft' }] },
      { itemId: 'field', options: [] },
    ],
    total: 3100,
  }
  const lead = await request({ path: leadPath, method: 'POST', body: { ...baseLead, selection } })
  assert.equal(lead.status, 201)
  const stale = await request({ path: leadPath, method: 'POST', body: { ...baseLead, selection: { ...selection, total: 3000 } } })
  assert.equal(stale.status, 409)
  const repeated = await request({ path: leadPath, method: 'POST', body: { ...baseLead, selection } })
  assert.deepEqual(repeated.body, lead.body)
  const ownerInbox = await request({ path: leadPath, cookie: saved.cookie.split(';')[0] })
  assert.deepEqual(ownerInbox.body.leads[0].selection, {
    items: [
      { itemId: 'field', itemName: 'Полевой', options: [{ groupId: 'wrap', optionId: 'kraft', group: 'Упаковка', label: 'Крафт', priceDelta: 100 }], total: 1600 },
      { itemId: 'field', itemName: 'Полевой', options: [], total: 1500 },
    ],
    total: 3100,
  })

  const hidden = await request({ method: 'POST', body: { project: { ...expanded, sections: { ...project.sections, offer: false } }, days: 3 } })
  const hiddenSnapshot = await request({ path: `/${hidden.body.id}` })
  assert.deepEqual(hiddenSnapshot.body.project.items, [])
  assert.equal(hiddenSnapshot.body.project.catalog, undefined)

  const invalid = await request({ method: 'POST', body: { project: { ...expanded, catalog: { ...catalog, modifierGroups: [] } }, days: 3 } })
  assert.equal(invalid.status, 400)
})
