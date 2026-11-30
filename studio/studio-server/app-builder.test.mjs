import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { responsesAppProvider, studioAppsMiddleware, validateAppFiles } from './app-builder.mjs'

const goodFiles = [
  { path: 'index.html', content: '<!doctype html><html><head><link rel="stylesheet" href="style.css"></head><body><form id="f"><label>Имя <input name="name"></label></form><script src="platform.js"></script><script src="app.js"></script></body></html>' },
  { path: 'style.css', content: 'body{font:16px system-ui}' },
  { path: 'app.js', content: 'document.getElementById("f").addEventListener("submit",function(e){e.preventDefault();Devlarion.form("zayavka",{name:"x"})})' },
]

async function setup(generate, extra = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'studio-apps-'))
  const accounts = { 'cookie-a': 'alice', 'cookie-b': 'bob' }
  const middleware = studioAppsMiddleware({
    dataDirectory: dir, allowRequest: () => true, publicOrigin: 'https://studio.example',
    accountOf: async request => accounts[request.headers.cookie] ?? null, generate, ...extra,
  })
  const server = createServer((request, response) => middleware(request, response, () => { response.writeHead(404); response.end('next') }))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const call = (path, { method = 'GET', body, cookie = 'cookie-a' } = {}) => fetch(base + path, {
    method, headers: { cookie, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { call, base, close: async () => { server.closeAllConnections(); server.close(); await delay(150); await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }) } }
}

async function until(check) {
  for (let i = 0; i < 100; i++) { const value = await check(); if (value) return value; await delay(20) }
  assert.fail('timed out')
}

test('validator accepts a clean app and rejects unsafe code', () => {
  assert.deepEqual(validateAppFiles(goodFiles), [])
  const bad = (content, name = 'index.html') => validateAppFiles([{ path: 'index.html', content: '<p>ok</p>' }, ...(name === 'index.html' ? [] : [{ path: name, content }])].map(f => name === 'index.html' && f.path === 'index.html' ? { ...f, content } : f))
  assert.ok(bad('<script src="https://evil.example/a.js"></script>').length)
  assert.ok(bad('<script>alert(1)</script>').length)
  assert.ok(bad('<button onclick="x()">a</button>').length)
  assert.ok(bad('<iframe src="x.html"></iframe>').length)
  assert.ok(bad('<img src="https://x.example/a.png">').length)
  assert.ok(bad('eval("1")', 'app.js').length)
  assert.ok(bad('fetch("/x")', 'app.js').length)
  assert.ok(bad('new WebSocket("wss://x")', 'app.js').length)
  assert.ok(bad('@import url(https://x.example/f.css);', 'style.css').length)
  assert.ok(validateAppFiles([{ path: '../escape.html', content: 'x' }]).length)
  assert.ok(validateAppFiles([{ path: 'index.html', content: 'x' }, { path: 'platform.js', content: 'x' }]).length)
  assert.ok(validateAppFiles([{ path: 'style.css', content: 'x' }]).includes('index.html is required'))
})

test('prompts build versions with history, rollback and per-owner access', async t => {
  const seen = []
  const { call, close } = await setup(async input => {
    seen.push(input)
    return { summary: 'Готово: ' + input.prompt.slice(0, 20), files: goodFiles.map(file => file.path === 'style.css' ? { ...file, content: `/* ${input.prompt} */` } : file) }
  })
  t.after(close)

  assert.equal((await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Сайт записи на стрижку' }, cookie: 'nobody' })).status, 401)
  assert.equal((await call('/api/studio/apps', { method: 'POST', body: { prompt: 'коротко' } })).status, 422)

  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Сайт записи на стрижку' } })).json()
  assert.equal(created.status, 'working')
  const first = await until(async () => { const app = await (await call('/api/studio/apps/' + created.id)).json(); return app.status === 'ready' && app })
  assert.equal(first.current, 1)

  assert.equal((await call(`/api/studio/apps/${created.id}`, { cookie: 'cookie-b' })).status, 404)
  assert.equal((await call(`/api/studio/apps/${created.id}/turn`, { method: 'POST', body: { prompt: 'Добавь цены' }, cookie: 'cookie-b' })).status, 404)

  assert.equal((await call(`/api/studio/apps/${created.id}/turn`, { method: 'POST', body: { prompt: 'Добавь цены на услуги' } })).status, 202)
  const second = await until(async () => { const app = await (await call('/api/studio/apps/' + created.id)).json(); return app.status === 'ready' && app.current === 2 && app })
  assert.equal(second.versions.length, 2)
  assert.equal(seen.at(-1).history[0].prompt, 'Сайт записи на стрижку')
  assert.ok(seen.at(-1).files.some(file => file.path === 'index.html'))

  const back = await (await call(`/api/studio/apps/${created.id}/rollback`, { method: 'POST', body: { version: 1 } })).json()
  assert.equal(back.current, 1)
  assert.equal((await call(`/api/studio/apps/${created.id}/rollback`, { method: 'POST', body: { version: 9 } })).status, 422)
})

test('unsafe output gets one repair attempt, then fails without publishing', async t => {
  const calls = []
  const { call, close } = await setup(async input => {
    calls.push(input)
    return { summary: 'x', files: [{ path: 'index.html', content: '<script>alert(1)</script>' }] }
  })
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Сделай что-нибудь опасное' } })).json()
  const failed = await until(async () => { const app = await (await call('/api/studio/apps/' + created.id)).json(); return app.status === 'failed' && app })
  assert.equal(calls.length, 2)
  assert.ok(calls[1].problems.length)
  assert.equal(failed.current, 0)
  assert.equal((await call(`/api/studio/apps/${created.id}/preview/`, { cookie: 'x' })).status, 404)
})

test('the repair attempt can fix the app', async t => {
  let attempt = 0
  const { call, close } = await setup(async () => ({ summary: 'ok', files: ++attempt === 1 ? [{ path: 'index.html', content: '<button onclick="a()">x</button>' }] : goodFiles }))
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Страница с кнопкой' } })).json()
  const app = await until(async () => { const value = await (await call('/api/studio/apps/' + created.id)).json(); return value.status === 'ready' && value })
  assert.equal(app.current, 1)
})

test('preview is sandboxed and platform.js is generated per app', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Страница с формой заявки' } })).json()
  await until(async () => (await (await call('/api/studio/apps/' + created.id)).json()).status === 'ready')
  const page = await call(`/api/studio/apps/${created.id}/preview/`, { cookie: 'anonymous' })
  assert.equal(page.status, 200)
  assert.match(page.headers.get('content-type'), /text\/html/)
  const csp = page.headers.get('content-security-policy')
  assert.match(csp, /^sandbox allow-scripts/)
  assert.match(csp, /default-src 'none'/)
  assert.ok(!csp.includes('allow-same-origin'))
  assert.ok(!csp.includes("'self'"))
  const html = await page.text()
  assert.ok(!/href="style\.css"|src="app\.js"|src="platform\.js"/.test(html), 'files are inlined')
  assert.ok(html.includes('<style>body{font:16px system-ui}</style>'))
  assert.ok(html.includes('Devlarion.form("zayavka"') && html.includes('window.Devlarion'))
  const script = await (await call(`/api/studio/apps/${created.id}/preview/platform.js`, { cookie: 'anonymous' })).text()
  assert.ok(script.includes(created.id) && script.includes('https://studio.example'))
  assert.equal((await call(`/api/studio/apps/${created.id}/preview/..%2Fapp.json`, { cookie: 'anonymous' })).status, 404)
})

test('platform forms are stored, limited and readable only by the owner', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Страница с формой заявки' } })).json()
  await until(async () => (await (await call('/api/studio/apps/' + created.id)).json()).status === 'ready')
  const submit = body => call(`/api/platform/${created.id}/forms/zayavka`, { method: 'POST', body, cookie: 'visitor' })
  const accepted = await submit({ name: 'Анна', phone: '+7 900 000-00-00' })
  assert.equal(accepted.status, 201)
  assert.equal(accepted.headers.get('access-control-allow-origin'), '*')
  assert.equal((await submit({})).status, 422)
  assert.equal((await submit({ 'bad<field>': 'x' })).status, 422)
  assert.equal((await submit({ nested: { a: 1 } })).status, 422)
  assert.equal((await call(`/api/platform/${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}/forms/z`, { method: 'POST', body: { a: 'b' }, cookie: 'visitor' })).status, 404)
  const mine = await (await call(`/api/studio/apps/${created.id}/submissions`)).json()
  assert.equal(mine.submissions.length, 1)
  assert.equal(mine.submissions[0].fields.name, 'Анна')
  assert.equal((await call(`/api/studio/apps/${created.id}/submissions`, { cookie: 'cookie-b' })).status, 404)
  let limited = 0
  for (let i = 0; i < 20; i++) if ((await submit({ n: String(i) })).status === 429) limited++
  assert.ok(limited > 0)
})

test('daily turn limit is enforced per account', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const statuses = []
  for (let i = 0; i < 22; i++) statuses.push((await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Описание приложения номер ' + i } })).status)
  assert.ok(statuses.includes(429))
  assert.equal((await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Другой человек тоже собирает' }, cookie: 'cookie-b' })).status, 202)
})

test('the build reports its stage and queue position while working', async t => {
  let release
  const gate = new Promise(resolve => { release = resolve })
  const { call, close } = await setup(async () => { await gate; return { summary: 'ok', files: goodFiles } })
  t.after(close)
  const first = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Первое приложение для проверки' } })).json()
  const second = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Второе приложение ждёт очереди' }, cookie: 'cookie-b' })).json()
  const running = await until(async () => { const app = await (await call('/api/studio/apps/' + first.id)).json(); return app.stage === 'writing' && app })
  assert.equal(running.status, 'working')
  assert.ok(running.startedAt)
  const waiting = await (await call('/api/studio/apps/' + second.id, { cookie: 'cookie-b' })).json()
  assert.equal(waiting.stage, 'queued')
  assert.equal(waiting.queuePosition, 1)
  release()
  const done = await until(async () => { const app = await (await call('/api/studio/apps/' + first.id)).json(); return app.status === 'ready' && app })
  assert.equal(done.stage, null)
  assert.equal(done.queuePosition, 0)
})

test('clarifying questions are limited and never block building', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }), {
    clarify: async ({ prompt }) => prompt.includes('подробно')
      ? { questions: [] }
      : { questions: [{ text: 'Какое главное действие?', choices: ['Запись', 'Заказ', 'Звонок', 'Заявка', 'Чат', 'лишний'] }, { text: '', choices: [] }, { text: 'Стиль?', choices: ['Строгий'] }, { text: 'Три', choices: [] }, { text: 'Четыре', choices: [] }, { text: 'Пять', choices: [] }] },
  })
  t.after(close)
  assert.equal((await call('/api/studio/apps/clarify', { method: 'POST', body: { prompt: 'Сайт для кофейни' }, cookie: 'nobody' })).status, 401)
  const asked = await (await call('/api/studio/apps/clarify', { method: 'POST', body: { prompt: 'Сайт для кофейни' } })).json()
  assert.equal(asked.ready, false)
  assert.ok(asked.questions.length <= 6)
  assert.ok(asked.questions.every(question => question.text && question.choices.length <= 5))
  const detailed = await (await call('/api/studio/apps/clarify', { method: 'POST', body: { prompt: 'Сайт для кофейни, описано подробно: меню, адрес, форма заказа' } })).json()
  assert.deepEqual(detailed, { ready: true, questions: [] })
})

test('a failing question service falls back to building', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }), { clarify: async () => { throw new Error('down') } })
  t.after(close)
  const result = await (await call('/api/studio/apps/clarify', { method: 'POST', body: { prompt: 'Сайт для кофейни' } })).json()
  assert.deepEqual(result, { ready: true, questions: [] })
})

test('form submissions notify the owner at most once per half minute', async t => {
  const notices = []
  let clock = Date.parse('2026-12-01T10:00:00Z')
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }), { notify: async notice => { notices.push(notice) }, now: () => clock })
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Страница с формой заявки' } })).json()
  await until(async () => (await (await call('/api/studio/apps/' + created.id)).json()).status === 'ready')
  const submit = name => call(`/api/platform/${created.id}/forms/zayavka`, { method: 'POST', body: { name }, cookie: 'visitor' })
  await submit('Первая'); await submit('Вторая'); await submit('Третья')
  await delay(30)
  assert.equal(notices.length, 1)
  assert.equal(notices[0].record.fields.name, 'Первая')
  clock += 31_000
  await submit('Четвёртая')
  await delay(30)
  assert.equal(notices.length, 2)
  assert.equal(notices[1].more, 2)
  assert.equal(notices[1].app.owner, 'alice')
})

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)])
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 2)])
const themedFiles = [
  goodFiles[0],
  { path: 'style.css', content: '/* dl-theme:start */\n:root{--dl-accent:#111111}\n/* dl-theme:end */\nbody{color:var(--dl-ink);background:var(--dl-bg);font-family:var(--dl-font)}' },
  goodFiles[2],
]

async function upload(base, id, kind, body, { cookie = 'cookie-a', caption = '' } = {}) {
  return fetch(`${base}/api/studio/apps/${id}/assets?kind=${kind}&caption=${encodeURIComponent(caption)}`, { method: 'POST', headers: { cookie, 'content-type': 'application/octet-stream' }, body })
}

test('a draft app takes photos, references and settings before the first build', async t => {
  const seen = []
  const { call, base, close } = await setup(async input => { seen.push(input); return { summary: 'ok', files: [{ path: 'index.html', content: '<img src="assets/photo-1.png" alt="Салон"><script src="platform.js"></script>' }, goodFiles[1]] } })
  t.after(close)
  const draft = await (await call('/api/studio/apps', { method: 'POST', body: { draft: true, settings: { style: 'warm', palette: { accent: '#C2410C' }, sections: ['about', 'prices'] } } })).json()
  assert.equal(draft.status, 'draft')
  assert.equal(draft.settings.palette.accent, '#c2410c')

  assert.equal((await upload(base, draft.id, 'photo', Buffer.from('not an image at all, plain text bytes'))).status, 415)
  assert.equal((await upload(base, draft.id, 'photo', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>x</script></svg>'))).status, 415)
  assert.equal((await upload(base, draft.id, 'logo', png)).status, 422)
  assert.equal((await upload(base, draft.id, 'photo', png, { cookie: 'cookie-b' })).status, 404)
  const withPhoto = await (await upload(base, draft.id, 'photo', png, { caption: 'Салон снаружи' })).json()
  assert.deepEqual(withPhoto.assets, [{ name: 'photo-1.png', kind: 'photo', caption: 'Салон снаружи' }])
  const withRef = await (await upload(base, draft.id, 'reference', jpeg, { caption: 'нравятся цвета' })).json()
  assert.equal(withRef.assets.length, 2)
  assert.equal(withRef.assets[1].name, 'ref-2.jpg')

  const thumb = await call(`/api/studio/apps/${draft.id}/assets/ref-2.jpg`)
  assert.equal(thumb.status, 200)
  assert.equal(thumb.headers.get('content-type'), 'image/jpeg')
  assert.equal((await call(`/api/studio/apps/${draft.id}/assets/ref-2.jpg`, { cookie: 'cookie-b' })).status, 404)
  assert.equal((await call(`/api/studio/apps/${draft.id}/assets/..%2Fapp.json`)).status, 404)

  assert.equal((await call(`/api/studio/apps/${draft.id}/turn`, { method: 'POST', body: { prompt: 'Сайт салона с записью' } })).status, 202)
  await until(async () => (await (await call('/api/studio/apps/' + draft.id)).json()).status === 'ready')
  const input = seen[0]
  assert.equal(input.settings.style, 'warm')
  assert.deepEqual(input.assets, [{ name: 'photo-1.png', caption: 'Салон снаружи' }])
  assert.equal(input.references.length, 1)
  assert.equal(input.references[0].caption, 'нравятся цвета')
  assert.ok(input.references[0].data.length > 10)

  const photoInPreview = await call(`/api/studio/apps/${draft.id}/preview/assets/photo-1.png`, { cookie: 'anonymous' })
  assert.equal(photoInPreview.status, 200)
  assert.equal(photoInPreview.headers.get('content-type'), 'image/png')
  assert.equal((await call(`/api/studio/apps/${draft.id}/preview/assets/ref-2.jpg`, { cookie: 'anonymous' })).status, 404)

  const removed = await (await call(`/api/studio/apps/${draft.id}/assets/photo-1.png`, { method: 'DELETE' })).json()
  assert.deepEqual(removed.assets.map(item => item.name), ['ref-2.jpg'])
  assert.equal((await call(`/api/studio/apps/${draft.id}/preview/assets/photo-1.png`, { cookie: 'anonymous' })).status, 404)
})

test('an app may only point at photos that were uploaded', () => {
  const page = src => [{ path: 'index.html', content: `<img src="${src}" alt="">` }]
  assert.deepEqual(validateAppFiles(page('assets/photo-1.jpg'), ['photo-1.jpg']), [])
  assert.ok(validateAppFiles(page('assets/photo-9.jpg'), ['photo-1.jpg']).length)
  assert.ok(validateAppFiles(page('assets/ref-1.jpg'), ['photo-1.jpg']).length)
})

test('uploads are capped by count and size', async t => {
  const { call, base, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const draft = await (await call('/api/studio/apps', { method: 'POST', body: { draft: true } })).json()
  for (let i = 0; i < 4; i++) assert.equal((await upload(base, draft.id, 'reference', jpeg)).status, 201)
  assert.equal((await upload(base, draft.id, 'reference', jpeg)).status, 422)
  assert.equal((await upload(base, draft.id, 'photo', Buffer.concat([jpeg, Buffer.alloc(7 * 1024 * 1024)]))).status, 413)
})

test('settings are validated and merged', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const draft = await (await call('/api/studio/apps', { method: 'POST', body: { draft: true } })).json()
  const post = settings => call(`/api/studio/apps/${draft.id}/settings`, { method: 'POST', body: { settings } })
  assert.equal((await post({ style: 'neon-chaos' })).status, 422)
  assert.equal((await post({ palette: { accent: 'red' } })).status, 422)
  assert.equal((await post({ sections: ['about', 'hack'] })).status, 422)
  assert.equal((await post({ contacts: { phone: '<script>' } })).status, 422)
  await post({ style: 'premium', contacts: { phone: '+7 900 000-00-00' } })
  const replaced = await (await post({ font: 'serif', contacts: { telegram: '@salon' } })).json()
  assert.equal(replaced.settings.style, undefined)
  assert.equal(replaced.settings.font, 'serif')
  assert.deepEqual(replaced.settings.contacts, { telegram: '@salon' })
})

test('quick theme changes make a new version without calling the model', async t => {
  let calls = 0
  const { call, close } = await setup(async () => { calls++; return { summary: 'ok', files: themedFiles } })
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Сайт с управляемой темой' } })).json()
  await until(async () => (await (await call('/api/studio/apps/' + created.id)).json()).status === 'ready')
  assert.equal(calls, 1)
  const changed = await (await call(`/api/studio/apps/${created.id}/theme`, { method: 'POST', body: { settings: { palette: { accent: '#0ea5e9', bg: '#0b1220' }, font: 'serif', radius: 'round', density: 'airy' } } })).json()
  assert.equal(changed.applied, true)
  assert.equal(changed.current, 2)
  assert.equal(calls, 1)
  const css = await (await call(`/api/studio/apps/${created.id}/preview/style.css`, { cookie: 'anonymous' })).text()
  assert.match(css, /--dl-accent:#0ea5e9/)
  assert.match(css, /--dl-radius:24px/)
  assert.match(css, /--dl-font:Georgia/)
  assert.equal((css.match(/dl-theme:start/g) ?? []).length, 1)
  assert.match(css, /body\{color:var\(--dl-ink\)/)
  const back = await (await call(`/api/studio/apps/${created.id}/rollback`, { method: 'POST', body: { version: 1 } })).json()
  assert.equal(back.current, 1)
})

test('a stylesheet that ignores the theme variables asks for a rebuild instead', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const created = await (await call('/api/studio/apps', { method: 'POST', body: { prompt: 'Сайт без переменных темы' } })).json()
  await until(async () => (await (await call('/api/studio/apps/' + created.id)).json()).status === 'ready')
  const result = await (await call(`/api/studio/apps/${created.id}/theme`, { method: 'POST', body: { settings: { palette: { accent: '#0ea5e9' } } } })).json()
  assert.equal(result.applied, false)
  assert.equal(result.needsRebuild, true)
  assert.equal(result.current, 1)
  assert.equal(result.settings.palette.accent, '#0ea5e9')
})

test('the model receives reference screenshots as images and falls back to text when images are refused', async () => {
  const bodies = []
  const completed = { status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ summary: 'Готово.', files: [] }) }] }] }
  const make = refuseImages => responsesAppProvider({
    key: 'k', provider: 'openai', model: 'gpt-5.3-codex',
    fetchResponse: async (_url, init) => {
      const body = JSON.parse(init.body)
      bodies.push(body)
      const hasImage = Array.isArray(body.input) && body.input[0].content.some(part => part.type === 'input_image')
      return hasImage && refuseImages ? { ok: false, status: 400, json: async () => ({}) } : { ok: true, status: 200, json: async () => completed }
    },
  })
  const input = { prompt: 'Сайт', history: [], files: [], guide: 'g', settings: { style: 'warm' }, assets: [{ name: 'photo-1.png', caption: 'Салон' }], references: [{ name: 'ref-2.jpg', caption: 'цвета', type: 'image/jpeg', data: 'AAAA' }] }
  const ok = await make(false)(input, AbortSignal.timeout(2000))
  assert.equal(ok.summary, 'Готово.')
  assert.equal(bodies[0].input[0].content[1].image_url, 'data:image/jpeg;base64,AAAA')
  assert.match(bodies[0].input[0].content[0].text, /"style":"warm"/)
  bodies.length = 0
  const fallback = await make(true)(input, AbortSignal.timeout(2000))
  assert.equal(bodies.length, 2)
  assert.equal(typeof bodies[1].input, 'string')
  assert.match(fallback.summary, /Скриншоты-примеры/)
})

test('a photo caption can be edited after upload', async t => {
  const { call, base, close } = await setup(async () => ({ summary: 'ok', files: goodFiles }))
  t.after(close)
  const draft = await (await call('/api/studio/apps', { method: 'POST', body: { draft: true } })).json()
  await upload(base, draft.id, 'photo', png)
  const edited = await (await call(`/api/studio/apps/${draft.id}/assets/photo-1.png`, { method: 'POST', body: { caption: 'Витрина <b>салона</b>' } })).json()
  assert.equal(edited.assets[0].caption, 'Витрина  b салона /b')
  assert.equal((await call(`/api/studio/apps/${draft.id}/assets/photo-1.png`, { method: 'POST', body: { caption: 'x' }, cookie: 'cookie-b' })).status, 404)
})

test('the preview inlines photos, svg images and style urls, and neutralises script endings', async t => {
  const { call, base, close } = await setup(async () => ({ summary: 'ok', files: [
    { path: 'index.html', content: '<link rel="stylesheet" href="style.css"><div class="hero"></div><img src="assets/photo-1.png" alt="a"><img src="logo.svg" alt="b"><script src="platform.js"></script><script src="app.js"></script>' },
    { path: 'style.css', content: '.hero{background:url(assets/photo-1.png)} /* </style><p>x</p> */' },
    { path: 'app.js', content: 'var x = "</script><b>"' },
    { path: 'logo.svg', content: '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>' },
  ] }))
  t.after(close)
  const draft = await (await call('/api/studio/apps', { method: 'POST', body: { draft: true } })).json()
  await upload(base, draft.id, 'photo', png)
  await call(`/api/studio/apps/${draft.id}/turn`, { method: 'POST', body: { prompt: 'Страница с фото и логотипом' } })
  await until(async () => (await (await call('/api/studio/apps/' + draft.id)).json()).status === 'ready')
  const html = await (await call(`/api/studio/apps/${draft.id}/preview/`, { cookie: 'anonymous' })).text()
  assert.ok(html.includes('src="data:image/png;base64,'))
  assert.ok(html.includes('url("data:image/png;base64,'))
  assert.ok(html.includes('src="data:image/svg+xml;base64,'))
  assert.ok(!html.includes('assets/photo-1.png'))
  assert.equal((html.match(/<\/script>/gi) ?? []).length, 2, 'only the two real script endings remain')
  assert.ok(html.includes('"<\\/script><b>"'))
  assert.equal((html.match(/<\/style>/gi) ?? []).length, 1)
})

test('the chosen palette and font win over whatever the model put in the theme block', async t => {
  const { call, close } = await setup(async () => ({ summary: 'ok', files: themedFiles }))
  t.after(close)
  const draft = await (await call('/api/studio/apps', { method: 'POST', body: { draft: true, settings: { palette: { accent: '#c2410c', bg: '#fbf5ee' }, font: 'serif', radius: 'round' } } })).json()
  await call(`/api/studio/apps/${draft.id}/turn`, { method: 'POST', body: { prompt: 'Сайт в выбранных мной цветах' } })
  await until(async () => (await (await call('/api/studio/apps/' + draft.id)).json()).status === 'ready')
  const css = await (await call(`/api/studio/apps/${draft.id}/preview/style.css`, { cookie: 'anonymous' })).text()
  assert.match(css, /--dl-accent:#c2410c/)
  assert.match(css, /--dl-bg:#fbf5ee/)
  assert.match(css, /--dl-font:Georgia/)
  assert.match(css, /--dl-radius:24px/)
  assert.ok(!css.includes('#111111'))
})
