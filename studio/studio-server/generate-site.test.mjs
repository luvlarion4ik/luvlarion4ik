import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, request as httpRequest } from 'node:http'
import { test } from 'node:test'
import { createStudioCaptcha } from './captcha.mjs'
import { clodexProvider, responsesBotProvider, responsesRevisionProvider, responsesSiteProvider, studioGenerationMiddleware } from './generate-site.mjs'

const endpoint = '/api/studio/generate-site'
const input = { idea: 'Сайт авторской веломастерской Север', style: 'natural' }
const draft = {
  name: 'Вело Север',
  headline: 'Подготовим велосипед к сезону',
  description: 'Проверка тормозов и настройка трансмиссии в веломастерской Север.',
  image: '/media/showcase/kontur.webp',
  actionLabel: 'Запросить ремонт',
  items: [{ name: 'Проверка тормозов', detail: 'Диагностика перед сезоном', price: 0 }],
  promo: { enabled: false, title: '', description: '', code: '' },
  sections: { offer: true, contact: true },
  pages: [
    { slug: '', label: 'Главная', title: 'Вело Север', description: '', sections: ['hero'] },
    { slug: 'services', label: 'Услуги', title: 'Ремонт', description: '', sections: ['catalog'] },
    { slug: 'contacts', label: 'Связь', title: 'Напишите нам', description: '', sections: ['contact'] },
  ],
  catalog: null,
}

async function start(t, options) {
  const middleware = studioGenerationMiddleware(options)
  const server = createServer((request, response) => middleware(request, response, () => response.writeHead(404).end()))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const local = `http://127.0.0.1:${server.address().port}`
  function send({
    path = endpoint, method = 'POST', origin = local, headers = {}, payload = input, onRequest = () => {},
  } = {}) {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify(payload)
      const req = httpRequest(local + path, {
        method,
        headers: { Origin: origin, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), ...headers },
      }, async response => {
        try {
          const chunks = []
          for await (const chunk of response) chunks.push(chunk)
          resolve({ status: response.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) })
        } catch (error) {
          reject(error)
        }
      })
      req.on('error', reject)
      req.end(body)
      onRequest(req)
    })
  }
  return { send }
}

test('site and bot requests check dCAPTCHA before spending provider calls', async t => {
  const verified = new Set()
  let calls = 0
  const captcha = createStudioCaptcha({
    siteKey: 'public-fixture', privateKey: 'private-fixture', hostname: 'studio.example',
    async fetchResponse(url, options) {
      assert.equal(url, 'https://captcha.ddos-guard.net/siteverify')
      assert.equal(options.method, 'POST')
      const { private_key, response: token } = JSON.parse(options.body)
      assert.equal(private_key, 'private-fixture')
      const duplicate = verified.has(token)
      verified.add(token)
      if (token === 'outage') return new Response(null, { status: 503 })
      if (duplicate) return Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] })
      return Response.json({ success: true, hostname: token === 'wrong-host' ? 'other.example' : 'studio.example' })
    },
  })
  const { send } = await start(t, { captcha, generate: async () => { calls += 1; return draft } })
  const sendToken = token => send({ headers: { 'X-Studio-Captcha': token } })

  assert.deepEqual((await send()).body, { code: 'captcha_required', error: 'Пройдите проверку, чтобы продолжить.', siteKey: 'public-fixture' })
  assert.equal((await send({ path: '/api/studio/generate-bot', payload: { idea: input.idea, platform: 'telegram' } })).status, 403)
  assert.equal((await sendToken('outage')).status, 503)
  assert.equal((await sendToken('wrong-host')).body.code, 'captcha_invalid')
  assert.equal(calls, 0)
  assert.equal((await sendToken('valid')).status, 200)
  assert.equal((await sendToken('valid')).body.code, 'captcha_invalid')
  assert.equal(calls, 1)
})

test('loopback and explicitly configured private LAN accept matching requests and reject outside origins', async t => {
  let calls = 0
  const lanOrigin = 'http://192.168.0.14:5173'
  const { send } = await start(t, {
    devOrigin: lanOrigin,
    async generate({ idea, style }) {
      calls += 1
      assert.equal(idea, input.idea)
      assert.ok(['natural', 'bold', 'editorial'].includes(style))
      return draft
    },
  })
  const local = await send()
  assert.equal(local.status, 200)
  assert.equal(local.body.project.designStyle, 'natural')
  assert.equal(local.body.project.theme, 'sage')
  assert.deepEqual(local.body.project.channelLabels, ['Сайт'])

  const lan = { origin: lanOrigin, headers: { Host: new URL(lanOrigin).host } }
  const fromLan = await send({ ...lan, payload: { ...input, style: 'bold' } })
  assert.equal(fromLan.status, 200)
  assert.equal(fromLan.body.project.theme, 'blue')
  assert.equal((await send({ ...lan, origin: 'https://foreign.test' })).status, 403)
  assert.equal((await send({ ...lan, headers: { ...lan.headers, 'Sec-Fetch-Site': 'cross-site' } })).status, 403)
  assert.equal((await send({ ...lan, payload: { ...input, style: 'constructor' } })).status, 400)
  assert.equal((await send({ ...lan, payload: { ...input, idea: 'x'.repeat(10000) } })).status, 413)
  assert.equal((await send({ method: 'GET' })).status, 405)
  assert.equal(calls, 2)
  const withoutOptIn = await start(t, { generate: async () => draft })
  assert.equal((await withoutOptIn.send(lan)).status, 403)
})

test('direct generation keeps catalog, promotion and contact blocks reachable from generated pages', async t => {
  const incomplete = {
    ...draft,
    pages: [
      { slug: '', label: 'Главная', title: 'Мастерская', description: '', sections: ['hero'] },
      { slug: 'services', label: 'Услуги', title: 'Услуги', description: '', sections: ['catalog'] },
      { slug: 'promo', label: 'Акция', title: 'Акция', description: '', sections: ['promo'] },
    ],
  }
  const { send } = await start(t, { generate: async () => incomplete })
  const response = await send()
  assert.equal(response.status, 200)
  assert.deepEqual(response.body.project.pages[0].sections, ['hero', 'contact'])
})

test('production checks same-origin and cabinet session before contacting the provider', async t => {
  let providerCalls = 0
  let authChecks = 0
  const origin = 'https://studio.example.test'
  const { send } = await start(t, {
    devOrigin: 'http://192.168.0.14:5173',
    allowRequest: request => request.headers.origin === origin && request.headers.host === 'studio.example.test',
    async canUseProvider(request) {
      authChecks += 1
      return request.headers.cookie === 'fixture=authenticated'
    },
    async generate() {
      providerCalls += 1
      return draft
    },
  })
  assert.equal((await send()).status, 403)
  assert.equal(authChecks, 0)
  const headers = { Host: 'studio.example.test' }
  const guest = await send({ origin, headers })
  assert.equal(guest.status, 401)
  assert.equal(guest.body.code, 'sign_in_required')
  assert.equal(providerCalls, 0)
  const owner = await send({ origin, headers: { ...headers, Cookie: 'fixture=authenticated' }, payload: { ...input, style: 'editorial' } })
  assert.equal(owner.status, 200)
  assert.equal(owner.body.project.theme, 'ink')
  assert.equal(providerCalls, 1)
})

test('rejects malformed generated content without substituting a template', async t => {
  const { send } = await start(t, { generate: async () => ({ ...draft, image: 'https://example.test/logo.svg' }) })
  const response = await send()
  assert.equal(response.status, 502)
  assert.equal(response.body.code, 'provider_output')
  assert.equal(response.body.project, undefined)
})

test('client disconnect aborts the provider and releases the request slot', async t => {
  let started
  let canceled
  const didStart = new Promise(resolve => { started = resolve })
  const didCancel = new Promise(resolve => { canceled = resolve })
  let calls = 0
  const { send } = await start(t, {
    generate(_input, signal) {
      calls += 1
      if (calls > 1) return Promise.resolve(draft)
      started()
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          canceled()
          reject(signal.reason)
        }, { once: true })
      })
    },
  })
  let req
  const client = send({ onRequest: value => { req = value } })
  await didStart
  req.destroy()
  await assert.rejects(client)
  await didCancel
  assert.equal((await send()).status, 200)
})

test('Responses adapter pins Codex, disables tools and treats upstream model errors as failures', async t => {
  let request
  let upstreamStatus = 200
  let actualModel = 'gpt-5.3-codex'
  const generate = responsesSiteProvider({
    key: 'fixture-key',
    readGuidance: async () => 'Рекомендации по проектированию.',
    async fetchResponse(url, options) {
      request = { url, options, body: JSON.parse(options.body) }
      return Response.json({
        status: 'completed',
        model: actualModel,
        output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify(draft) }] }],
      }, { status: upstreamStatus })
    },
  })
  const { send } = await start(t, { generate })
  assert.equal((await send()).status, 200)
  assert.equal(request.url, 'https://api.openai.com/v1/responses')
  assert.equal(request.options.redirect, 'error')
  assert.deepEqual(request.body.tools, [])
  assert.equal(request.body.tool_choice, 'none')
  assert.equal(request.body.store, false)
  assert.equal(request.body.model, 'gpt-5.3-codex')
  assert.equal(request.body.text.format.strict, true)
  assert.ok(request.body.text.format.schema.properties.image.enum.includes('/media/studio.webp'))
  assert.ok(!request.body.text.format.schema.properties.image.enum.includes(''))
  assert.deepEqual(JSON.parse(request.body.input), input)
  assert.match(request.body.instructions, /Рекомендации по проектированию/)

  actualModel = 'substituted-model'
  assert.equal((await send()).body.code, 'provider_output')
  upstreamStatus = 404
  assert.equal((await send()).body.code, 'provider_model_unavailable')
  upstreamStatus = 401
  assert.equal((await send()).body.code, 'provider_credentials')
  const unconfigured = await start(t, { generate: responsesSiteProvider() })
  const missing = await unconfigured.send()
  assert.equal(missing.status, 503)
  assert.equal(missing.body.code, 'provider_unconfigured')
})

test('bot generation verifies Telegram, VK and MAX output and assigns stable step IDs', async t => {
  const path = '/api/studio/generate-bot'
  const idea = 'Бот для консультации о ремонте велосипедов'
  const bot = {
    name: 'Вело Север',
    greeting: 'Здравствуйте! Выберите, чем помочь.',
    steps: [{ label: 'Ремонт', reply: 'Расскажите о неисправности.' }],
  }
  let modelOutput = bot
  const seenPlatforms = []
  const provider = responsesBotProvider({
    key: 'fixture-key',
    async fetchResponse(url, options) {
      assert.equal(url, 'https://api.openai.com/v1/responses')
      const request = JSON.parse(options.body)
      const { platform } = JSON.parse(request.input)
      seenPlatforms.push(platform)
      assert.deepEqual(request.tools, [])
      assert.equal(request.tool_choice, 'none')
      assert.equal(request.store, false)
      assert.equal(request.model, 'gpt-5.3-codex')
      assert.equal(request.text.format.name, 'studio_bot')
      assert.equal(request.text.format.strict, true)
      return Response.json({
        status: 'completed', model: request.model,
        output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify(modelOutput) }] }],
      })
    },
  })
  const { send } = await start(t, { generateBot: provider })
  for (const platform of ['telegram', 'vk', 'max']) {
    const response = await send({ path, payload: { idea, platform } })
    assert.equal(response.status, 200)
    assert.deepEqual(response.body, { bot: { ...bot, steps: [{ ...bot.steps[0], id: 'step-1' }] } })
  }
  const unsupported = await send({ path, payload: { idea, platform: 'slack' } })
  assert.equal(unsupported.status, 400)
  assert.equal(unsupported.body.code, 'invalid_brief')
  assert.deepEqual(seenPlatforms, ['telegram', 'vk', 'max'])

  modelOutput = { ...bot, steps: [{ ...bot.steps[0], id: 'client-controlled' }] }
  const invalid = await send({ path, payload: { idea, platform: 'telegram' } })
  assert.equal(invalid.status, 502)
  assert.equal(invalid.body.code, 'provider_output')

  const unconfigured = await start(t, { generateBot: responsesBotProvider() })
  const missing = await unconfigured.send({ path, payload: { idea, platform: 'vk' } })
  assert.equal(missing.status, 503)
  assert.equal(missing.body.code, 'provider_unconfigured')
})

test('site and bot generation share an admission budget', async t => {
  const { send } = await start(t, {
    generate: async () => draft,
    generateBot: async () => ({
      name: 'Вело Север', greeting: 'Здравствуйте!',
      steps: [{ label: 'Ремонт', reply: 'Расскажите о неисправности.' }],
    }),
  })
  const bot = { path: '/api/studio/generate-bot', payload: { idea: input.idea, platform: 'telegram' } }
  for (let index = 0; index < 8; index += 1) {
    assert.equal((await send(index % 2 ? bot : {})).status, 200)
  }
  assert.equal((await send(bot)).status, 429)
})

test('Clodex uses Sol for sites, Luna for bots and only retries recoverable failures', async t => {
  const seen = []
  let failureStatus = 502
  const bot = { name: 'Веломастерская', greeting: 'Здравствуйте!', steps: [{ label: 'Ремонт', reply: 'Расскажите о задаче.' }] }
  const options = {
    key: 'fixture-key',
    async fetchResponse(url, request) {
      assert.equal(url, 'https://clodex.xyz/v1/responses')
      const payload = JSON.parse(request.body)
      assert.deepEqual(payload.tools, [])
      assert.equal(payload.text.format.strict, true)
      seen.push(payload.model)
      if (failureStatus && payload.model === 'gpt-6.2-sol') return new Response(null, { status: failureStatus })
      return Response.json({
        model: payload.model, status: 'completed',
        output: [{ type: 'message', role: 'assistant', content: [{
          type: 'output_text', text: JSON.stringify(payload.text.format.name === 'studio_site' ? draft : bot),
        }] }],
      })
    },
  }
  const { send } = await start(t, {
    generate: clodexProvider(responsesSiteProvider, 'site', options),
    generateBot: clodexProvider(responsesBotProvider, 'bot', options),
  })
  assert.equal((await send()).status, 200)
  assert.deepEqual(seen.splice(0), ['gpt-6.2-sol', 'gpt-6-luna'])
  failureStatus = 401
  assert.equal((await send()).body.code, 'provider_credentials')
  assert.deepEqual(seen.splice(0), ['gpt-6.2-sol'])
  failureStatus = 0
  assert.equal((await send({ path: '/api/studio/generate-bot', payload: { idea: input.idea, platform: 'max' } })).status, 200)
  assert.deepEqual(seen, ['gpt-6-luna'])
})

test('Codex revision constrains changes to editable input keys and omits unchanged fields', async t => {
  const path = '/api/studio/revise-codex'
  const payload = {
    instructions: 'Сделайте заголовок короче и уточните материал.',
    fields: {
      'site.headline': 'Сезонное обслуживание велосипедов',
      'site.theme': 'sage',
      'mini.promoTitle': '',
      'mini.items': '[{"name":"Диагностика","detail":"Рама","price":800}]',
      'bot.actions': '[{"label":"Сайт","reply":"Открыть https://example.test"}]',
    },
  }
  const patch = {
    'site.headline': 'Сезонное ТО',
    'site.theme': 'sage',
    'mini.promoTitle': null,
    'mini.items': '[{"name":"Диагностика","detail":"Алюминиевая рама","price":800}]',
    'bot.actions': null,
  }
  let changes = patch
  const { send } = await start(t, {
    revise: responsesRevisionProvider({
      key: 'fixture-key',
      async fetchResponse(url, options) {
        assert.equal(url, 'https://api.openai.com/v1/responses')
        const request = JSON.parse(options.body)
        assert.deepEqual(request.tools, [])
        assert.equal(request.tool_choice, 'none')
        assert.equal(request.store, false)
        assert.equal(request.text.format.strict, true)
        assert.equal(request.text.format.name, 'studio_revision')
        assert.deepEqual(request.text.format.schema.properties.changes.required, Object.keys(payload.fields))
        assert.equal(request.text.format.schema.properties.changes.additionalProperties, false)
        assert.deepEqual(JSON.parse(request.input), payload)
        return Response.json({
          model: request.model, status: 'completed',
          output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: JSON.stringify({ changes }) }] }],
        })
      },
    }),
  })
  const revised = await send({ path, payload })
  assert.equal(revised.status, 200)
  assert.deepEqual(revised.body, { changes: { 'site.headline': patch['site.headline'], 'mini.items': patch['mini.items'] } })
  for (const [key, value] of [
    ['site.image', '/media/studio.webp'],
    ['site.theme', 'purple'],
    ['site.headline', '<b>Новый заголовок</b>'],
    ['mini.items', '[{"name":"Диагностика","detail":"https://example.test","price":800}]'],
  ]) {
    changes = { ...patch, [key]: value }
    const invalid = await send({ path, payload })
    assert.equal(invalid.status, 502)
    assert.equal(invalid.body.code, 'provider_output')
  }
  const rejected = await send({ path, payload: { ...payload, fields: { 'site.image': '/media/studio.webp' } } })
  assert.equal(rejected.status, 400)
  assert.equal(rejected.body.code, 'invalid_revision')
})

test('Codex revision requires production cabinet auth and returns a clear response without a key', async t => {
  const path = '/api/studio/revise-codex'
  const payload = { instructions: 'Уточните заголовок.', fields: { 'site.headline': 'Услуги' } }
  const { send } = await start(t, {
    allowRequest: () => true,
    canUseProvider: request => request.headers.cookie === 'fixture=authenticated',
    revise: responsesRevisionProvider(),
  })
  const guest = await send({ path, payload })
  assert.equal(guest.status, 401)
  assert.equal(guest.body.code, 'sign_in_required')
  const signedIn = await send({ path, payload, headers: { Cookie: 'fixture=authenticated' } })
  assert.equal(signedIn.status, 503)
  assert.equal(signedIn.body.code, 'provider_unconfigured')
})

test('site generator returns a validated canonical catalog for Mini App and refuses unsupported prices', async t => {
  const product = 'mini'
  const catalog = {
    categories: [{ id: 'repairs', title: 'Ремонт', items: [{ id: 'inspection', name: 'Проверка тормозов', detail: '', price: 800, modifierGroupIds: ['delivery'] }] }],
    modifierGroups: [{ id: 'delivery', title: 'Доставка', min: 0, max: 1, options: [{ id: 'courier', label: 'Курьер', priceDelta: 150 }] }],
  }
  const seen = []
  const { send } = await start(t, { generate: async input => { seen.push(input); return { ...draft, items: [], catalog } } })
  const idea = 'Веломастерская. Проверка тормозов 800 ₽, доставка курьером 150 ₽.'
  const result = await send({ payload: { ...input, idea, product } })
  assert.equal(result.status, 200)
  assert.deepEqual(seen, [{ ...input, idea, product }])
  assert.deepEqual(result.body.project.pages, draft.pages)
  assert.deepEqual(result.body.project.catalog, catalog)
  assert.deepEqual(result.body.project.items, [{ name: 'Проверка тормозов', detail: '', price: 800 }])
  assert.deepEqual(result.body.project.channelLabels, ['Telegram Mini App'])
  const invented = await send({ payload: { ...input, product } })
  assert.equal(invented.status, 502)
  assert.equal(invented.body.code, 'provider_output')
})
