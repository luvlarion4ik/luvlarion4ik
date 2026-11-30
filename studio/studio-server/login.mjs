import { CaptchaError } from './captcha.mjs'

const loginPath = '/api/studio/login'
const cabinetUrl = 'https://devlarion.ru/account/'

function returnTarget(value) {
  if (!value?.startsWith('/') || value.length > 2048 || value.startsWith('//') || /[\\\x00-\x1F\x7F]/.test(value)) return '/'
  const url = new URL(value, 'https://studio.invalid')
  if (url.pathname.startsWith('//') || url.pathname.startsWith('/api/') || url.searchParams.get('view') === 'login') return '/'
  return url.pathname + url.search + url.hash
}

export function studioLoginMiddleware({ account, captcha, allowRequest, local = false, fetchResponse = fetch }) {
  return (request, response, next) => {
    const target = request.url ?? ''
    if (target !== loginPath && !target.startsWith(`${loginPath}?`)) return next()
    const params = new URLSearchParams(target.slice(loginPath.length + 1))
    const returnTo = returnTarget(params.get('return'))
    const redirect = location => {
      response.writeHead(303, { Location: location })
      response.end()
    }
    const json = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify(body))
    }

    async function login() {
      request.resume()
      response.setHeader('Cache-Control', 'no-store')
      if (request.method === 'GET' && params.has('config')) return json(200, { siteKey: captcha?.siteKey ?? null })
      const submit = request.method === 'POST'
      if (!submit && request.method !== 'GET') {
        response.setHeader('Allow', 'GET, POST')
        return json(405, { error: 'Используйте GET или POST для входа.' })
      }
      if (submit && !allowRequest(request)) return json(403, { error: 'Откройте страницу входа на адресе студии.' })
      if (!submit && captcha) return redirect(`/?${new URLSearchParams({ view: 'login', return: returnTo })}`)
      if (captcha) await captcha.verify(request)
      if (!account && local) return submit ? json(200, { location: cabinetUrl }) : redirect(cabinetUrl)
      if (!account) throw new Error('Studio account upstream is unavailable')

      const url = new URL(loginPath, account)
      url.searchParams.set('return', returnTo)
      const cookie = request.headers.cookie
      const upstream = await fetchResponse(url, {
        headers: cookie ? { Cookie: cookie } : undefined,
        redirect: 'manual', signal: AbortSignal.timeout(3000),
      })
      await upstream.body?.cancel()
      const location = new URL(upstream.headers.get('location') || '/', url)
      const localPortal = local && location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
      if (upstream.status !== 303 || location.pathname !== '/account/studio/authorize' || location.username || location.password
        || (location.origin !== 'https://devlarion.ru' && !localPortal)) throw new Error('Invalid account redirect')
      const cookies = upstream.headers.getSetCookie()
      if (cookies.length) response.setHeader('Set-Cookie', cookies)
      return submit ? json(200, { location: location.href }) : redirect(location.href)
    }

    void login().catch(error => {
      if (response.destroyed || response.headersSent) return
      if (error instanceof CaptchaError) json(error.status, error.body)
      else json(503, { error: 'Продолжить вход сейчас не удалось. Попробуйте позже.' })
    })
  }
}
