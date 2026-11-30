import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { createServer, request as httpRequest } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { studioListShopMiddleware } from './list-shops.mjs'

const endpoint = '/api/studio/list-shop'

async function createClient(t, options, existingDirectory) {
  const directory = existingDirectory ?? await mkdtemp(join(tmpdir(), 'studio-list-shops-test-'))
  if (!existingDirectory) t.after(() => rm(directory, { recursive: true, force: true }))
  const middleware = studioListShopMiddleware(directory, options)
  const server = createServer((req, res) => middleware(req, res, () => res.writeHead(404).end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())))
  const local = `http://127.0.0.1:${server.address().port}`
  return {
    directory,
    async request({ path = '', method = 'GET', body, cookie, origin = local, host, headers = {} } = {}) {
      const data = body === undefined ? undefined : JSON.stringify(body)
      return await new Promise((resolve, reject) => {
        const req = httpRequest(`${local}${endpoint}${path}`, {
          method,
          headers: {
            ...(method !== 'GET' || origin !== local ? { Origin: origin } : {}),
            ...(host ? { Host: host } : {}),
            ...(data === undefined ? {} : { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }),
            ...(cookie ? { Cookie: cookie } : {}),
            ...headers,
          },
        }, async response => {
          try {
            const chunks = []
            for await (const chunk of response) chunks.push(chunk)
            resolve({
              status: response.statusCode,
              body: JSON.parse(Buffer.concat(chunks).toString('utf8')),
              cookie: response.headers['set-cookie']?.[0] ?? null,
              headers: new Headers(response.headers),
            })
          } catch (error) {
            reject(error)
          }
        })
        req.on('error', reject)
        req.end(data)
      })
    },
  }
}

const ownerCookie = response => response.cookie.split(';')[0]

test('owner bootstrap does not create a project; first concurrent writes retain one shop ID', async t => {
  const { request, directory } = await createClient(t)
  const visitor = await request()
  assert.deepEqual(visitor.body, { shop: null })
  assert.equal(visitor.cookie, null)
  const initial = await request({ headers: { 'X-Studio-Owner': '1' } })
  assert.deepEqual(initial.body, { shop: null })
  assert.match(initial.cookie, /HttpOnly; SameSite=Strict; Max-Age=/)
  assert.doesNotMatch(initial.cookie, /; Secure/)
  assert.deepEqual(await readdir(directory), [])

  const cookie = ownerCookie(initial)
  const created = await Promise.all([3200, 3400].map(price => request({ method: 'PUT', cookie, body: { price } })))
  assert.deepEqual(created.map(value => value.status), [200, 200])
  assert.equal(created[0].body.shop.id, created[1].body.shop.id)
  assert.equal((await readdir(directory)).length, 1)

  const second = await request({ method: 'PUT', body: { price: 900 } })
  assert.notEqual(second.body.shop.id, created[0].body.shop.id)
  assert.equal((await request({ cookie: ownerCookie(second) })).body.shop.price, 900)
  assert.deepEqual((await request({ cookie: `dl_list_shop=${created[0].body.shop.id}` })).body, { shop: null })
})

test('public reads and idempotent writes protect contacts, catalog prices and user ownership across restarts', async t => {
  const { request, directory } = await createClient(t)
  const owner = await request({ method: 'PUT', body: { price: 3700 } })
  const { id } = owner.body.shop
  const cookie = ownerCookie(owner)
  assert.deepEqual((await request({ path: `/${id}`, cookie })).body, { id, price: 3700 })
  const path = `/${id}/leads`
  const lead = { itemIndex: 0, price: 3700, contact: '@guest', requestId: randomUUID() }
  const newLead = { ...lead, itemIndex: 1, price: 4500, contact: '+79991234567', requestId: randomUUID() }
  const send = body => request({ path, method: 'POST', body })
  const invalid = await send({ ...lead, contact: 'Произвольный текст', requestId: randomUUID() })
  assert.equal(invalid.status, 400)
  assert.deepEqual(Object.keys(invalid.body), ['error'])
  const [first, retry, other] = await Promise.all([send(lead), send(lead), send(newLead)])
  assert.equal(first.status, 201)
  assert.deepEqual(Object.keys(first.body), ['id'])
  assert.deepEqual(first.body, retry.body)
  assert.notEqual(first.body.id, other.body.id)
  assert.equal((await send({ ...newLead, requestId: randomUUID(), price: 3700 })).status, 409)

  const updated = await request({ method: 'PUT', cookie, body: { price: 4100 } })
  assert.equal(updated.body.shop.leads.length, 2)
  assert.equal((await send({ ...lead, requestId: randomUUID() })).status, 409)
  assert.equal((await send({ ...lead, contact: '@different' })).status, 409)
  assert.deepEqual((await send(lead)).body, first.body)

  const restarted = await createClient(t, undefined, directory)
  const reopened = (await restarted.request({ cookie })).body.shop
  assert.equal(reopened.price, 4100)
  assert.deepEqual(reopened.leads.map(({ itemName, price, contact }) => ({ itemName, price, contact })).sort((left, right) => left.price - right.price), [
    { itemName: 'Белый сад', price: 3700, contact: '@guest' },
    { itemName: 'Вечерний', price: 4500, contact: '+79991234567' },
  ])
  assert.deepEqual((await restarted.request({ path: `/${id}` })).body, { id, price: 4100 })
})

test('strict origin checks allow production and LAN origins and reject cross-site writes and private reads', async t => {
  const publicOrigin = 'https://studio.example.test'
  const { request } = await createClient(t, { publicOrigin })
  const headers = { Host: 'studio.example.test', 'Sec-Fetch-Site': 'same-origin' }
  const body = { price: 1000 }
  const create = options => request({ method: 'PUT', origin: publicOrigin, headers, body, ...options })
  for (const options of [
    { origin: 'https://outside.example.test' },
    { headers: { ...headers, 'Sec-Fetch-Site': 'cross-site' } },
    { headers: { ...headers, Host: 'outside.example.test' } },
  ]) {
    const rejected = await create(options)
    assert.equal(rejected.status, 403)
    assert.equal(rejected.cookie, null)
    assert.equal(rejected.headers.get('access-control-allow-origin'), null)
  }

  const allowed = await create()
  assert.equal(allowed.status, 200)
  assert.match(allowed.cookie, /^__Host-dl_list_shop=.*; Secure$/)
  const deniedRead = await request({ origin: 'https://outside.example.test', headers, cookie: ownerCookie(allowed) })
  assert.equal(deniedRead.status, 403)
  assert.equal((await create({ body: { price: '123' } })).status, 400)
  assert.equal((await create({ body: { price: 1000, extra: 'a'.repeat(3000) } })).status, 413)

  const lan = await createClient(t)
  const host = '192.168.0.7:3000'
  const lanResponse = await lan.request({ method: 'PUT', host, origin: `http://${host}`, body })
  assert.equal(lanResponse.status, 200)
})
