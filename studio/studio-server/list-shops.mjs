import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { listCatalog } from './list-catalog.mjs'

const endpoint = '/api/studio/list-shop'
const identifier = /^[A-Za-z0-9_-]{43}$/
const requestIdentifier = /^[A-Za-z0-9_-]{16,128}$/
const maxBodyBytes = 2048
const maxPrice = 10_000_000
const maxLeads = 250
const maxActiveWrites = 24
const lifetime = 365 * 24 * 60 * 60
const leadContact = /^(?:@[a-z0-9_]{5,32}|\+?[0-9]{10,15})$/i

class ShopError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function sendJson(response, status, value) {
  if (response.destroyed || response.headersSent) return
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
  })
  response.end(JSON.stringify(value))
}

function hasFields(value, fields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field))
}

function isPrice(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= maxPrice
}

function requestOrigin(request) {
  return `${request.socket.encrypted ? 'https' : 'http'}://${request.headers.host ?? ''}`
}

function isSameOrigin(request, publicOrigin) {
  const expected = publicOrigin ?? requestOrigin(request)
  const fetchSite = request.headers['sec-fetch-site']
  return request.headers.origin === expected && (!fetchSite || fetchSite === 'same-origin')
    && (!publicOrigin || request.headers.host === new URL(publicOrigin).host)
}

function canSetOwner(request, publicOrigin) {
  const fetchSite = request.headers['sec-fetch-site']
  if (fetchSite && fetchSite !== 'same-origin') return false
  if (publicOrigin && request.headers.host !== new URL(publicOrigin).host) return false
  if (request.headers.origin) return isSameOrigin(request, publicOrigin)
  return fetchSite === 'same-origin' || request.headers['x-studio-owner'] === '1'
}

function cookieName(secure) {
  return secure ? '__Host-dl_list_shop' : 'dl_list_shop'
}

function readOwner(request, secure) {
  const prefix = `${cookieName(secure)}=`
  const matches = (request.headers.cookie ?? '').split(';').map(cookie => cookie.trim()).filter(cookie => cookie.startsWith(prefix))
  if (matches.length !== 1) return null
  const owner = matches[0].slice(prefix.length)
  return identifier.test(owner) ? owner : null
}

function writeOwner(response, owner, secure) {
  response.setHeader('Set-Cookie', `${cookieName(secure)}=${owner}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${lifetime}${secure ? '; Secure' : ''}`)
}

function ownerShopId(owner) {
  return createHash('sha256').update('studio-list-shop:').update(owner).digest('base64url')
}

function ownerShop(shop) {
  return {
    id: shop.id,
    price: shop.price,
    leads: shop.leads.map(({ id, itemName, price, contact, createdAt }) => ({ id, itemName, price, contact, createdAt })),
  }
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw new ShopError(415, 'Отправьте данные в формате JSON.')
  }
  if (Number(request.headers['content-length']) > maxBodyBytes) throw new ShopError(413, 'Запрос слишком большой.')
  const chunks = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > maxBodyBytes) throw new ShopError(413, 'Запрос слишком большой.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ShopError(400, 'Проверьте формат данных.')
  }
}

export function studioListShopMiddleware(dataDirectory, { publicOrigin } = {}) {
  // One API process owns the store. Serialize read-modify-write per shop within it.
  const writes = new Map()
  const recent = { shop: [], lead: [] }
  let activeWrites = 0

  async function readShop(id) {
    try {
      return JSON.parse(await readFile(join(dataDirectory, `${id}.json`), 'utf8'))
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }

  async function saveShop(shop) {
    await mkdir(dataDirectory, { recursive: true, mode: 0o700 })
    const temporary = join(dataDirectory, `.${randomUUID()}.tmp`)
    try {
      await writeFile(temporary, JSON.stringify(shop), { flag: 'wx', mode: 0o600 })
      await rename(temporary, join(dataDirectory, `${shop.id}.json`))
    } finally {
      await unlink(temporary).catch(() => {})
    }
  }

  async function serialize(id, operation) {
    const pending = writes.get(id) ?? Promise.resolve()
    const next = pending.catch(() => {}).then(operation)
    writes.set(id, next)
    try {
      return await next
    } finally {
      if (writes.get(id) === next) writes.delete(id)
    }
  }

  function admitWrite(lead) {
    const hits = lead ? recent.lead : recent.shop
    const now = Date.now()
    while (hits[0] <= now - 60_000) hits.shift()
    if (activeWrites >= maxActiveWrites || hits.length >= (lead ? 90 : 35)) {
      throw new ShopError(429, 'Слишком много запросов. Попробуйте через минуту.')
    }
    hits.push(now)
  }

  async function saveOwnerShop(response, payload, owner, secure) {
    if (!hasFields(payload, ['price']) || !isPrice(payload.price)) {
      throw new ShopError(400, 'Укажите целую цену от 1 до 10 000 000 ₽.')
    }
    const token = owner ?? randomBytes(32).toString('base64url')
    const id = ownerShopId(token)
    const shop = await serialize(id, async () => {
      const existing = await readShop(id)
      if (existing?.price === payload.price) return existing
      const updated = { id, price: payload.price, leads: existing?.leads ?? [] }
      await saveShop(updated)
      return updated
    })
    if (!owner) writeOwner(response, token, secure)
    sendJson(response, 200, { shop: ownerShop(shop) })
  }

  async function submitLead(response, id, payload) {
    const { itemIndex, price, requestId } = payload ?? {}
    const contact = typeof payload?.contact === 'string' ? payload.contact.trim() : ''
    if (!hasFields(payload, ['itemIndex', 'price', 'contact', 'requestId'])
        || !Number.isInteger(itemIndex) || !listCatalog[itemIndex] || !isPrice(price)
        || !leadContact.test(contact)
        || typeof requestId !== 'string' || !requestIdentifier.test(requestId)) {
      throw new ShopError(400, 'Проверьте выбранный букет, цену и контакт.')
    }

    const lead = await serialize(id, async () => {
      const shop = await readShop(id)
      if (!shop) throw new ShopError(404, 'Витрина не найдена.')
      const previous = shop.leads.find(item => item.requestId === requestId)
      if (previous) {
        if (previous.itemIndex !== itemIndex || previous.price !== price || previous.contact !== contact) {
          throw new ShopError(409, 'Эта заявка уже отправлена с другими данными.')
        }
        return previous
      }
      const currentPrice = itemIndex === 0 ? shop.price : listCatalog[itemIndex].price
      if (price !== currentPrice) throw new ShopError(409, 'Цена букета изменилась. Проверьте новую цену и отправьте заявку снова.')
      if (shop.leads.length >= maxLeads) throw new ShopError(429, 'Витрина достигла лимита заявок.')
      const saved = { id: randomUUID(), requestId, itemIndex, itemName: listCatalog[itemIndex].name, price: currentPrice, contact, createdAt: new Date().toISOString() }
      shop.leads.unshift(saved)
      await saveShop(shop)
      return saved
    })
    sendJson(response, 201, { id: lead.id })
  }

  return (request, response, next) => {
    const path = request.url?.split('?')[0] ?? ''
    if (path !== endpoint && !path.startsWith(`${endpoint}/`)) return next()

    async function handle() {
      const secure = Boolean(publicOrigin || request.socket.encrypted)
      const owner = readOwner(request, secure)
      if (path === endpoint && request.method === 'GET') {
        if ((request.headers.origin || request.headers['sec-fetch-site']) && !canSetOwner(request, publicOrigin)) {
          throw new ShopError(403, 'Откройте витрину на адресе студии.')
        }
        if (!owner && canSetOwner(request, publicOrigin)) {
          writeOwner(response, randomBytes(32).toString('base64url'), secure)
        }
        const shop = owner ? await readShop(ownerShopId(owner)) : null
        sendJson(response, 200, { shop: shop && ownerShop(shop) })
        return
      }

      const [id, action, extra] = path === endpoint ? [] : path.slice(endpoint.length + 1).split('/')
      if (path !== endpoint && (!identifier.test(id ?? '') || (action !== undefined && action !== 'leads') || extra !== undefined)) {
        throw new ShopError(404, 'Витрина не найдена.')
      }
      if (id && !action && request.method === 'GET') {
        const shop = await readShop(id)
        if (!shop) throw new ShopError(404, 'Витрина не найдена.')
        sendJson(response, 200, { id: shop.id, price: shop.price })
        return
      }

      const allowed = action ? 'POST' : id ? 'GET' : 'GET, PUT'
      if (request.method !== (action ? 'POST' : 'PUT') || (id && !action)) {
        response.setHeader('Allow', allowed)
        throw new ShopError(405, 'Этот способ запроса не поддерживается.')
      }
      if (!isSameOrigin(request, publicOrigin)) throw new ShopError(403, 'Откройте витрину на адресе студии.')
      admitWrite(Boolean(action))
      activeWrites += 1
      try {
        const payload = await readJson(request)
        if (action) await submitLead(response, id, payload)
        else await saveOwnerShop(response, payload, owner, secure)
      } finally {
        activeWrites -= 1
      }
    }

    handle().catch(error => {
      request.resume()
      if (error instanceof ShopError) sendJson(response, error.status, { error: error.message })
      else sendJson(response, 500, { error: 'Не удалось открыть или сохранить витрину. Попробуйте ещё раз.' })
    })
  }
}
