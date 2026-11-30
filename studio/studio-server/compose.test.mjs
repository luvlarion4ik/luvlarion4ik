import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { studioAssistMiddleware } from './assist.mjs'
import { createStudioCaptcha } from './captcha.mjs'
import { composeProject, isComposePayload } from './compose.mjs'

const pages = JSON.stringify([
  { slug: '', label: 'Главная', title: 'Цветы', description: '', sections: ['hero'] },
  { slug: 'menu', label: 'Каталог', title: 'Букеты', description: '', sections: ['catalog'] },
  { slug: 'contacts', label: 'Связь', title: 'Контакты', description: '', sections: ['contact'] },
])
const items = [{ name: 'Букет', detail: '', price: 2000 }]
const catalog = priceDelta => JSON.stringify({
  categories: [{ id: 'flowers', title: 'Букеты', items: [{ ...items[0], id: 'bouquet', modifierGroupIds: ['wrap'] }] }],
  modifierGroups: [{ id: 'wrap', title: 'Упаковка', min: 0, max: 1, options: [{ id: 'kraft', label: 'Крафт', priceDelta }] }],
})

test('composition asks for dCAPTCHA before using AI and keeps the guest template available', async t => {
  const originalKey = process.env.CLODEX_API_KEY
  process.env.CLODEX_API_KEY = 'provider-fixture'
  t.after(() => {
    if (originalKey === undefined) delete process.env.CLODEX_API_KEY
    else process.env.CLODEX_API_KEY = originalKey
  })

  const captcha = createStudioCaptcha({
    siteKey: 'public-fixture', privateKey: 'private-fixture', hostname: '127.0.0.1',
    fetchResponse: async () => Response.json({ success: false, 'error-codes': ['invalid-input-response'] }),
  })
  const app = studioAssistMiddleware({ captcha, canUseProvider: request => request.headers.cookie === 'session=fixture' })
  const server = createServer((request, response) => app(request, response, () => response.writeHead(404).end()))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const origin = `http://127.0.0.1:${server.address().port}`
  const answers = { name: 'Мастерская', idea: 'Сайт для цветочной мастерской', audience: '', action: 'Выбрать букет', offerings: '', tone: '' }
  const send = headers => fetch(`${origin}/api/studio/compose`, {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ answers, products: ['site'], fields: { 'site.headline': 'Цветочная мастерская' } }),
  })

  const guest = await send()
  assert.equal(guest.status, 200)
  assert.match(await guest.text(), /"source":"template"/)
  const paid = await send({ Cookie: 'session=fixture' })
  assert.equal(paid.status, 403)
  assert.equal((await paid.json()).code, 'captcha_required')
  const invalid = await send({ Cookie: 'session=fixture', 'X-Studio-Captcha': 'invalid' })
  assert.equal(invalid.status, 400)
  assert.equal((await invalid.json()).code, 'captcha_invalid')
})

test('staged composition returns structures and rejects unconfirmed modifier prices', async () => {
  const answers = { name: 'Мастерская', idea: 'Сайт и Mini App с букетами', audience: '', action: 'Выбрать букет', offerings: 'Букет 2000 ₽, упаковка 150 ₽', tone: '' }
  const products = ['site', 'mini']
  const fields = Object.fromEntries(products.flatMap(product => [
    [`${product}.headline`, 'Витрина'], [`${product}.items`, JSON.stringify(items)], [`${product}.pages`, ''], [`${product}.catalog`, ''],
  ]))
  const payload = { answers, products, fields }
  assert.equal(isComposePayload(payload, value => typeof value === 'string', () => true), true)
  const events = []
  const signal = new AbortController().signal
  await composeProject(payload, {
    signal,
    send: event => events.push(event),
    async runProvider(input, _signal, { stage }) {
      if (stage === 'brief') return { 'brief.summary': 'Букеты и упаковка' }
      if (stage === 'review') {
        assert.deepEqual(Object.keys(input.fields).sort(), ['mini.headline', 'site.headline'])
        return {}
      }
      return {
        [`${stage}.headline`]: 'Сезонные букеты',
        [`${stage}.pages`]: pages,
        [`${stage}.catalog`]: catalog(stage === 'site' ? 150 : 170),
      }
    },
  })
  assert.deepEqual(events.at(-1), {
    type: 'result', source: 'clodex',
    changes: { 'site.headline': 'Сезонные букеты', 'mini.headline': 'Сезонные букеты', 'site.pages': pages, 'site.catalog': catalog(150), 'mini.pages': pages },
  })
})
