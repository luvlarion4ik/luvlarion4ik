import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { studioAppsMiddleware, responsesAppProvider, responsesClarifyProvider } from './app-builder.mjs'
import { studioAssistMiddleware } from './assist.mjs'
import { createStudioCaptcha } from './captcha.mjs'
import { studioGenerationMiddleware } from './generate-site.mjs'
import { studioListShopMiddleware } from './list-shops.mjs'
import { studioLoginMiddleware } from './login.mjs'
import { studioTrialMiddleware } from './trials.mjs'

function configuredOrigin(value, name) {
  let url
  try { url = new URL(value) } catch { /* The setup error below names the setting. */ }
  if (!url || url.origin !== value) throw new Error(`${name} must be an origin without a trailing slash`)
  return url
}

const site = configuredOrigin(process.env.STUDIO_PUBLIC_ORIGIN, 'STUDIO_PUBLIC_ORIGIN')
if (site.protocol !== 'https:') throw new Error('STUDIO_PUBLIC_ORIGIN must use HTTPS')

const account = process.env.STUDIO_ACCOUNT_UPSTREAM && configuredOrigin(process.env.STUDIO_ACCOUNT_UPSTREAM, 'STUDIO_ACCOUNT_UPSTREAM')
if (account && (account.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(account.hostname))) {
  throw new Error('STUDIO_ACCOUNT_UPSTREAM must be an HTTP loopback origin')
}

if (!process.env.STUDIO_TRIAL_DATA_DIR) throw new Error('Set STUDIO_TRIAL_DATA_DIR to a private persistent directory')
const dataDirectory = resolve(process.env.STUDIO_TRIAL_DATA_DIR)
const port = Number(process.env.STUDIO_PORT || 4178)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('STUDIO_PORT must be a valid TCP port')

function allowRequest(request) {
  const fetchSite = request.headers['sec-fetch-site']
  return request.headers.host === site.host && request.headers.origin === site.origin
    && (!fetchSite || fetchSite === 'same-origin')
}

// Returns the signed-in account's stable identifier, or null.
async function accountOf(request) {
  const sessionCookie = request.headers.cookie?.split(';').map(value => value.trim())
    .find(value => /^__Host-dl_studio=[A-Za-z0-9_-]{43}$/.test(value))
  if (!account || !sessionCookie) return null
  try {
    const response = await fetch(new URL('/api/studio/account', account), {
      headers: { Cookie: sessionCookie }, redirect: 'error', signal: AbortSignal.timeout(1500),
    })
    if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) {
      await response.body?.cancel()
      return null
    }
    const body = await response.json()
    return body?.authenticated === true && /^[A-Za-z0-9_-]{16,64}$/.test(body.accountId ?? '') ? body.accountId : null
  } catch {
    return null
  }
}

async function canUseProvider(request) {
  const sessionCookie = request.headers.cookie?.split(';').map(value => value.trim())
    .find(value => /^__Host-dl_studio=[A-Za-z0-9_-]{43}$/.test(value))
  if (!account || !sessionCookie) return false

  try {
    const response = await fetch(new URL('/api/studio/account', account), {
      headers: { Cookie: sessionCookie }, redirect: 'error', signal: AbortSignal.timeout(1500),
    })
    if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) {
      await response.body?.cancel()
      return false
    }
    return (await response.json())?.authenticated === true
  } catch {
    return false
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

// Apply admission limits before parsing request bodies. The paid provider has a separate call budget.
const writeLimits = new Map([
  ['/api/studio/login', { quota: 30, hits: [] }],
  ['/api/studio/assist', { quota: 60, hits: [] }],
  ['/api/studio/compose', { quota: 60, hits: [] }],
  ['/api/studio/generate-site', { quota: 30, hits: [] }],
  ['/api/studio/generate-bot', { quota: 30, hits: [] }],
  ['/api/studio/revise-codex', { quota: 30, hits: [] }],
  ['/api/studio/trials', { quota: 20, hits: [] }],
  ['/api/studio/apps', { quota: 20, hits: [] }],
])

function withinWriteLimit(request) {
  const limit = request.method === 'POST' && writeLimits.get(request.url?.split('?')[0])
  if (!limit || !allowRequest(request)) return true
  const now = Date.now()
  while (limit.hits[0] <= now - 60_000) limit.hits.shift()
  if (limit.hits.length >= limit.quota) return false
  limit.hits.push(now)
  return true
}

const trials = studioTrialMiddleware(dataDirectory, { allowRequest })
const listShops = studioListShopMiddleware(join(dataDirectory, 'list-shops'), { publicOrigin: site.origin })
const captcha = createStudioCaptcha({ hostname: site.hostname })
const login = studioLoginMiddleware({ account, captcha, allowRequest })
const assist = studioAssistMiddleware({ allowRequest, canUseProvider, captcha })
const generate = studioGenerationMiddleware({ allowRequest, canUseProvider, captcha })
const clodexKey = process.env.CLODEX_API_KEY?.trim()
const providerKey = clodexKey || process.env.OPENAI_API_KEY?.trim()
const providerName = clodexKey ? 'clodex' : 'openai'
const internalSecret = process.env.STUDIO_INTERNAL_SECRET?.trim()

// Tells the cabinet that a visitor submitted a form, so the owner gets a Telegram message.
async function notifyOwner({ app, record, more }) {
  if (!account || !internalSecret) return
  await fetch(new URL('/internal/studio-notify', account), {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000),
    headers: { 'Content-Type': 'application/json', 'X-Studio-Internal': internalSecret },
    body: JSON.stringify({ accountId: app.owner, appId: app.id, title: app.title, form: record.form, fields: record.fields, more }),
  })
}

const apps = studioAppsMiddleware({
  dataDirectory, allowRequest, accountOf, publicOrigin: site.origin, notify: notifyOwner,
  clarify: providerKey ? responsesClarifyProvider({ key: providerKey, provider: providerName, model: process.env.STUDIO_CLARIFY_MODEL?.trim() || (clodexKey ? 'gpt-6-luna' : 'gpt-5.3-codex') }) : undefined,
  generate: responsesAppProvider({
    key: providerKey, provider: providerName,
    model: process.env.STUDIO_APP_MODEL?.trim() || (clodexKey ? 'gpt-6.2-sol' : 'gpt-5.3-codex'),
  }),
})
const server = createServer({ headersTimeout: 10_000, requestTimeout: 20_000 }, (request, response) => {
  response.setHeader('X-Robots-Tag', 'noindex, nofollow')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  if (!withinWriteLimit(request)) {
    response.setHeader('Retry-After', '60')
    request.resume()
    sendJson(response, 429, { error: 'Подождите немного и попробуйте снова.' })
    return
  }
  login(request, response, () => apps(request, response, () => generate(request, response, () => listShops(request, response, () => trials(request, response, () => assist(request, response, () => {
    request.resume()
    sendJson(response, 404, { error: 'Маршрут не найден.' })
  }))))))
})

server.listen(port, '127.0.0.1', () => console.log(`Studio API listening on 127.0.0.1:${port}`))
