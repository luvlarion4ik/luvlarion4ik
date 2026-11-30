import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Asterisk } from 'lucide-react'
import { CaptchaWidget } from './StudioCaptcha'

export default function StudioLogin({ returnTo }: { returnTo: string }) {
  const [siteKey, setSiteKey] = useState<string | null | undefined>(undefined)
  const [token, setToken] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/studio/login?config', { cache: 'no-store', signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error()
      const { siteKey: key } = await response.json()
      if (key !== null && (typeof key !== 'string' || !key)) throw new Error()
      if (!controller.signal.aborted) setSiteKey(key)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Не удалось открыть страницу входа. Обновите её и попробуйте снова.')
    })
    return () => controller.abort()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || siteKey === undefined || (siteKey && !token)) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/studio/login?${new URLSearchParams({ return: returnTo })}`, {
        method: 'POST', headers: token ? { 'X-Studio-Captcha': token } : undefined,
      })
      const result = await response.json()
      if (!response.ok || typeof result.location !== 'string') {
        if (result.code === 'captcha_required' && typeof result.siteKey === 'string') setSiteKey(result.siteKey)
        setError(typeof result.error === 'string' ? result.error : 'Не удалось продолжить вход. Попробуйте снова.')
      } else {
        window.location.assign(result.location)
        return
      }
    } catch { setError('Не удалось продолжить вход. Попробуйте снова.') }
    setToken('')
    setAttempt(current => current + 1)
    setBusy(false)
  }

  return <main className="ds ds-login">
    <form className="ds-captcha-card ds-login-card" aria-labelledby="studio-login-title" onSubmit={event => void submit(event)}>
      <a className="ds-wordmark" href="/"><span className="ds-logo"><Asterisk size={24} strokeWidth={2.4} /></span><span>DevLarion <span>Studio</span></span></a>
      <h1 id="studio-login-title">Вход в Studio</h1>
      {siteKey && <><p>Подтвердите, что вы человек, и продолжите вход через DevLarion.</p><CaptchaWidget key={attempt} siteKey={siteKey} onToken={setToken} /></>}
      {siteKey === undefined && !error && <p role="status">Загружаем страницу входа…</p>}
      {error && <p className="ds-captcha-error" role="alert">{error}</p>}
      <button type="submit" className="ds-button ds-button-dark" disabled={busy || siteKey === undefined || Boolean(siteKey && !token)}>
        {busy ? 'Открываем кабинет…' : 'Продолжить в DevLarion'} <ArrowRight size={17} />
      </button>
    </form>
  </main>
}
