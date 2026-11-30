import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { link, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { resolveCatalogSelection, validCatalogSelection } from './catalog-selection.mjs'
import { validStudioStructure } from './site-structure.mjs'

const endpoint = '/api/studio/trials'
const day = 24 * 60 * 60 * 1000
const maxBodyBytes = 80 * 1024
const trialId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const showcaseImage = /^\/media\/showcase\/[a-z0-9][a-z0-9-]{0,63}\.webp$/
const generatedImages = new Set(['/media/studio.webp', '/media/hero.webp', '/media/bao.webp', '/media/salad.webp'])
const markup = /<\s*(?:\/?[a-z][^>]*>|[!?])/i
const controlCharacters = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
const localImage = /^data:image\/webp;base64,([A-Za-z0-9+/]+={0,2})$/
const imageLimit = 24 * 1024
const leadLimit = 250
const leadContact = /^(?:@[a-z0-9_]{5,32}|\+?[0-9]{10,15})$/i
const requestIdentifier = /^[0-9a-f-]{36}$/i
const ownerCookieName = '__Host-dl_studio_trial_owner'
const devOwnerCookieName = 'dl_studio_trial_owner'
const designStyles = ['editorial', 'natural', 'bold']
const projectFields = ['name', 'headline', 'description', 'image', 'theme', 'actionLabel', 'channelLabels', 'sections', 'items', 'promo']
const themes = ['ink', 'sage', 'sand', 'blue']

function hasFields(value, fields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field))
}

function isText(value, maxLength) {
  return typeof value === 'string' && value.length <= maxLength && !markup.test(value) && !controlCharacters.test(value)
}

function isItem(item) {
  return hasFields(item, ['name', 'detail', 'price'])
    && isText(item.name, 120) && isText(item.detail, 300)
    && Number.isFinite(item.price) && item.price >= 0 && item.price <= 10_000_000
}

function isImage(value) {
  if (typeof value !== 'string') return false
  if (value === '' || showcaseImage.test(value) || generatedImages.has(value)) return true
  if (value.length > imageLimit) return false
  const payload = localImage.exec(value)?.[1]
  if (!payload || payload.length % 4 !== 0) return false
  const image = Buffer.from(payload, 'base64')
  return image.length >= 20 && image.toString('ascii', 0, 4) === 'RIFF'
    && image.readUInt32LE(4) === image.length - 8 && image.toString('ascii', 8, 12) === 'WEBP'
    && ['VP8 ', 'VP8L', 'VP8X'].includes(image.toString('ascii', 12, 16))
}

function isProject(project) {
  if (!project || typeof project !== 'object') return false
  const optional = ['designStyle', 'pages', 'catalog'].filter(key => Object.hasOwn(project, key))
  if (!hasFields(project, [...projectFields, ...optional])
    || (Object.hasOwn(project, 'designStyle') && !designStyles.includes(project.designStyle))
    || !validStudioStructure(project)) return false

  return isText(project.name, 120) && project.name.trim().length > 0
    && isText(project.headline, 160) && isText(project.description, 2000) && isText(project.actionLabel, 80)
    && isImage(project.image)
    && themes.includes(project.theme)
    && Array.isArray(project.channelLabels) && project.channelLabels.length <= 8 && project.channelLabels.every(label => isText(label, 80))
    && hasFields(project.sections, ['offer', 'contact']) && typeof project.sections.offer === 'boolean' && typeof project.sections.contact === 'boolean'
    && Array.isArray(project.items) && project.items.length <= 40 && project.items.every(isItem)
    && hasFields(project.promo, ['enabled', 'title', 'description', 'code']) && typeof project.promo.enabled === 'boolean'
    && isText(project.promo.title, 120) && isText(project.promo.description, 1000) && isText(project.promo.code, 60)
}

class TrialError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(value))
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw new TrialError(415, 'Отправьте данные в формате JSON.')
  }
  if (Number(request.headers['content-length']) > maxBodyBytes) {
    throw new TrialError(413, 'Проект слишком большой для пробного запуска.')
  }

  const chunks = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > maxBodyBytes) throw new TrialError(413, 'Проект слишком большой для пробного запуска.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new TrialError(400, 'Проверьте формат данных проекта.')
  }
}

function normalizeSelection(value) {
  if (validCatalogSelection(value) && value.options.length <= 48) {
    const { total, ...item } = value
    return { items: [item], total }
  }
  const hasTotal = value !== null && typeof value === 'object' && Object.hasOwn(value, 'total')
  if (!hasFields(value, hasTotal ? ['items', 'total'] : ['items'])
    || !Array.isArray(value.items) || value.items.length > 12
    || (hasTotal && (!Number.isSafeInteger(value.total) || value.total < 0))
    || !value.items.every(item => hasFields(item, ['itemId', 'options']) && validCatalogSelection(item))
    || value.items.reduce((count, item) => count + item.options.length, 0) > 48) return null
  return value
}

function resolveSelection(project, { items, total: expected }) {
  const resolved = []
  let total = 0
  for (const item of items) {
    const order = resolveCatalogSelection(project, item)
    if (order.status) throw new TrialError(order.status, order.error)
    resolved.push(order)
    total += order.total
  }
  if (expected !== undefined && expected !== total) throw new TrialError(409, 'Цена изменилась. Обновите страницу.')
  return { items: resolved, total }
}

function allowCreate(request) {
  const site = request.headers['sec-fetch-site']
  const origin = request.headers.origin
  const protocol = request.socket.encrypted ? 'https' : 'http'
  return (!site || site === 'same-origin') && (!origin || origin === `${protocol}://${request.headers.host}`)
}

function ownerToken(request) {
  const values = (request.headers.cookie ?? '').split(';').map(value => value.trim())
    .filter(value => value.startsWith(`${ownerCookieName}=`) || value.startsWith(`${devOwnerCookieName}=`))
  if (values.length !== 1) return null
  const token = values[0].slice(values[0].indexOf('=') + 1)
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null
}

function ownerHash(token) {
  return createHash('sha256').update('studio-trial-owner:').update(token).digest('base64url')
}

function writeOwnerCookie(response, token, secure) {
  const name = secure ? ownerCookieName : devOwnerCookieName
  response.setHeader('Set-Cookie', `${name}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${365 * 24 * 60 * 60}${secure ? '; Secure' : ''}`)
}

function secureOrigin(request, publicOrigin) {
  if (request.socket.encrypted) return true
  if (publicOrigin) {
    try {
      const origin = new URL(publicOrigin)
      return origin.protocol === 'https:' && request.headers.host === origin.host
    } catch { return false }
  }
  return process.env.NODE_ENV === 'production' && request.headers['x-forwarded-proto'] === 'https'
}

async function publishTrial(dataDirectory, record) {
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 })
  const temporaryFile = join(dataDirectory, `.${record.id}-${randomUUID()}.tmp`)
  try {
    await writeFile(temporaryFile, JSON.stringify(record), { flag: 'wx', mode: 0o600 })
    await link(temporaryFile, join(dataDirectory, `${record.id}.json`))
  } finally {
    await unlink(temporaryFile).catch(() => {})
  }
}

async function saveTrial(dataDirectory, record) {
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 })
  const temporaryFile = join(dataDirectory, `.${record.id}-${randomUUID()}.tmp`)
  try {
    await writeFile(temporaryFile, JSON.stringify(record), { flag: 'wx', mode: 0o600 })
    await rename(temporaryFile, join(dataDirectory, `${record.id}.json`))
  } finally {
    await unlink(temporaryFile).catch(() => {})
  }
}

async function readTrialRecord(dataDirectory, id) {
  try {
    return JSON.parse(await readFile(join(dataDirectory, `${id}.json`), 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') throw new TrialError(404, 'Пробный проект не найден.')
    throw error
  }
}

function publicProject(project) {
  const { catalog, ...fields } = project
  return {
    ...fields,
    ...(project.sections.offer && catalog ? { catalog } : {}),
    items: project.sections.offer ? project.items : [],
    promo: project.promo.enabled ? project.promo : { enabled: false, title: '', description: '', code: '' },
  }
}

async function loadTrial(dataDirectory, id) {
  const trial = await readTrialRecord(dataDirectory, id)
  const expirationTime = Date.parse(trial.expiresAt)
  if (trial.id !== id || !Number.isFinite(expirationTime) || !isProject(trial.project)) throw new Error('Invalid trial record')
  if (expirationTime <= Date.now()) throw new TrialError(410, 'Срок пробного запуска истёк.')
  return {
    id, expiresAt: trial.expiresAt, project: publicProject(trial.project),
    product: trial.product === 'mini' ? 'mini' : 'site',
    leadEnabled: Boolean(trial.ownerHash) && trial.project.sections.contact,
  }
}

export function studioTrialMiddleware(dataDirectory, { allowRequest = allowCreate, publicOrigin = process.env.STUDIO_PUBLIC_ORIGIN } = {}) {
  const writes = new Map()
  const recentLeads = new Map()
  async function serialize(id, operation) {
    const pending = writes.get(id) ?? Promise.resolve()
    const next = pending.catch(() => {}).then(operation)
    writes.set(id, next)
    try { return await next }
    finally { if (writes.get(id) === next) writes.delete(id) }
  }
  function admitLead(id, request) {
    const now = Date.now()
    for (const [key, times] of recentLeads) {
      while (times.length && times[0] <= now - 60_000) times.shift()
      if (!times.length) recentLeads.delete(key)
    }
    const key = `${id}:${request.socket.remoteAddress ?? 'unknown'}`
    const times = recentLeads.get(key) ?? []
    if (times.length >= 8) throw new TrialError(429, 'Слишком много заявок. Попробуйте позже.')
    times.push(now)
    recentLeads.set(key, times)
  }

  return (request, response, next) => {
    const pathname = request.url.split('?')[0]
    if (pathname !== endpoint && !pathname.startsWith(`${endpoint}/`)) {
      next()
      return
    }

    const route = pathname.slice(endpoint.length + 1).split('/')
    const id = route[0]
    const action = route[1]
    async function handle() {
      if (id && !trialId.test(id)) throw new TrialError(404, 'Пробный проект не найден.')
      if (id && route.length > 2 || action && action !== 'leads') throw new TrialError(404, 'Пробный проект не найден.')
      const leadRoute = Boolean(id && action === 'leads')
      const allowed = leadRoute ? 'GET, POST' : id ? 'GET' : 'POST'
      const methodAllowed = leadRoute ? ['GET', 'POST'].includes(request.method) : request.method === (id ? 'GET' : 'POST')
      if (!methodAllowed) {
        response.setHeader('Allow', allowed)
        throw new TrialError(405, 'Этот способ запроса не поддерживается.')
      }
      if (id) {
        if (leadRoute) {
          const record = await readTrialRecord(dataDirectory, id)
          if (request.method === 'GET') {
            const token = ownerToken(request)
            if (!record.ownerHash || !token || ownerHash(token) !== record.ownerHash) {
              throw new TrialError(403, 'Заявки доступны только владельцу пробного проекта.')
            }
            sendJson(response, 200, { id, leads: Array.isArray(record.leads) ? record.leads : [] })
            return
          }
          if (!allowRequest(request)) throw new TrialError(403, 'Откройте сайт по его пробной ссылке.')
          if (Date.parse(record.expiresAt) <= Date.now()) throw new TrialError(410, 'Срок пробного запуска истёк.')
          const payload = await readJson(request)
          const name = typeof payload?.name === 'string' ? payload.name.trim() : ''
          const contact = typeof payload?.contact === 'string' ? payload.contact.trim() : ''
          const message = typeof payload?.message === 'string' ? payload.message.trim() : ''
          const requestId = payload?.requestId
          const baseFields = ['name', 'contact', 'message', 'requestId']
          const hasSelection = payload !== null && typeof payload === 'object' && Object.hasOwn(payload, 'selection')
          const selection = hasSelection ? normalizeSelection(payload.selection) : null
          if (!hasFields(payload, hasSelection ? [...baseFields, 'selection'] : baseFields)
              || (hasSelection && !selection)
              || !isText(name, 100) || !name.trim()
              || !leadContact.test(contact)
              || !isText(message, 1000)
              || typeof requestId !== 'string' || !requestIdentifier.test(requestId)) {
            throw new TrialError(400, 'Проверьте имя, контакт и сообщение.')
          }
          admitLead(id, request)
          const lead = await serialize(id, async () => {
            const latest = await readTrialRecord(dataDirectory, id)
            if (!latest.ownerHash || latest.ownerHash !== record.ownerHash || latest.project.sections.contact !== true) {
              throw new TrialError(403, 'Приём заявок для этого проекта выключен.')
            }
            if (Date.parse(latest.expiresAt) <= Date.now()) throw new TrialError(410, 'Срок пробного запуска истёк.')
            const leads = Array.isArray(latest.leads) ? latest.leads : []
            const order = selection ? resolveSelection(latest.project, selection) : undefined
            const existing = leads.find(item => item.requestId === requestId)
            if (existing) {
              if (existing.name !== name || existing.contact !== contact || existing.message !== message
                || JSON.stringify(existing.selection) !== JSON.stringify(order)) throw new TrialError(409, 'Эта заявка уже отправлена с другими данными.')
              return existing
            }
            if (leads.length >= leadLimit) throw new TrialError(429, 'Сайт достиг лимита заявок.')
            const saved = { id: randomUUID(), requestId, name, contact, message, ...(order ? { selection: order } : {}), createdAt: new Date().toISOString() }
            await saveTrial(dataDirectory, { ...latest, leads: [saved, ...leads] })
            return saved
          })
          sendJson(response, 201, { id: lead.id })
          return
        }
        sendJson(response, 200, await loadTrial(dataDirectory, id))
        return
      }

      if (!allowRequest(request)) throw new TrialError(403, 'Откройте редактор на адресе студии.')
      const payload = await readJson(request)
      const product = payload?.product ?? 'site'
      const validShape = hasFields(payload, ['project', 'days']) || hasFields(payload, ['project', 'days', 'product'])
      if (!validShape || !['site', 'mini'].includes(product) || ![3, 7].includes(payload.days) || !isProject(payload.project)) {
        throw new TrialError(400, 'Проверьте данные проекта и срок пробного запуска.')
      }

      const token = ownerToken(request) ?? randomBytes(32).toString('base64url')
      const newTrialId = randomUUID()
      const expiresAt = new Date(Date.now() + payload.days * day).toISOString()
      await publishTrial(dataDirectory, { id: newTrialId, product, expiresAt, project: publicProject(payload.project), ownerHash: ownerHash(token), leads: [] })
      if (!ownerToken(request)) writeOwnerCookie(response, token, secureOrigin(request, publicOrigin))
      sendJson(response, 201, { id: newTrialId, expiresAt, leadEnabled: payload.project.sections.contact })
    }

    handle().catch(error => {
      request.resume()
      if (response.destroyed || response.headersSent) return
      if (error instanceof TrialError) {
        sendJson(response, error.status, { error: error.message })
        return
      }
      sendJson(response, 500, { error: 'Пробный запуск недоступен. Попробуйте ещё раз.' })
    })
  }
}
