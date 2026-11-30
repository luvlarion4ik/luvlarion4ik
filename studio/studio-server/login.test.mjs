import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createStudioCaptcha } from './captcha.mjs'
import { studioLoginMiddleware } from './login.mjs'

test('login requires same-origin dCAPTCHA before forwarding the safe return URL and verifier cookie', async t => {
  const returns = []
  const captcha = createStudioCaptcha({
    siteKey: 'public-fixture', privateKey: 'private-fixture', hostname: '127.0.0.1',
    async fetchResponse(_url, options) {
      return Response.json({ success: JSON.parse(options.body).response === 'valid', hostname: '127.0.0.1' })
    },
  })
  const middleware = studioLoginMiddleware({
    account: 'http://127.0.0.1:4177', captcha,
    allowRequest: request => request.headers.origin === origin,
    async fetchResponse(url, options) {
      assert.equal(options.redirect, 'manual')
      returns.push(url.searchParams.get('return'))
      return new Response(null, { status: 303, headers: {
        Location: 'https://devlarion.ru/account/studio/authorize?state=fixture',
        'Set-Cookie': '__Host-dl_studio_verifier=fixture; Path=/; Secure; HttpOnly',
      } })
    },
  })
  const server = createServer((request, response) => middleware(request, response, () => response.writeHead(404).end()))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const origin = `http://127.0.0.1:${server.address().port}`
  const endpoint = `${origin}/api/studio/login`
  const returnTo = '/?view=editor&save=new#preview'
  const url = `${endpoint}?${new URLSearchParams({ return: returnTo })}`

  const redirect = await fetch(url, { redirect: 'manual' })
  assert.equal(redirect.status, 303)
  assert.equal(redirect.headers.get('set-cookie'), null)
  assert.equal(new URL(redirect.headers.get('location'), origin).searchParams.get('return'), returnTo)
  assert.deepEqual(await (await fetch(`${endpoint}?config`)).json(), { siteKey: 'public-fixture' })
  assert.equal((await fetch(url, { method: 'POST', headers: { Origin: 'https://other.example', 'X-Studio-Captcha': 'valid' } })).status, 403)
  assert.equal((await fetch(url, { method: 'POST', headers: { Origin: origin } })).status, 403)
  assert.equal((await fetch(url, { method: 'POST', headers: { Origin: origin, 'X-Studio-Captcha': 'invalid' } })).status, 400)
  assert.deepEqual(returns, [])

  const submit = target => fetch(target, { method: 'POST', headers: { Origin: origin, 'X-Studio-Captcha': 'valid' } })
  const success = await submit(url)
  assert.equal(success.status, 200)
  assert.match(success.headers.get('set-cookie'), /^__Host-dl_studio_verifier=/)
  assert.equal((await success.json()).location, 'https://devlarion.ru/account/studio/authorize?state=fixture')
  await submit(`${endpoint}?${new URLSearchParams({ return: '/.//other.example/' })}`)
  assert.deepEqual(returns, [returnTo, '/'])
})
