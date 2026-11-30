import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { studioAppsMiddleware, validateAppFiles } from './app-builder.mjs'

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
