import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import './studio-captcha.css'

type CaptchaApi = {
  ready: (callback: () => void) => void
  render: (container: string, options: { sitekey: string; callback: (token: string) => void }, inherit: boolean) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window { ddgcaptcha?: CaptchaApi }
}

let scriptLoad: Promise<CaptchaApi> | undefined

function loadCaptcha() {
  if (window.ddgcaptcha) return Promise.resolve(window.ddgcaptcha)
  scriptLoad ??= new Promise<CaptchaApi>((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 12_000)
    function fail() {
      window.clearTimeout(timeout)
      script.remove()
      scriptLoad = undefined
      reject(new Error('Не удалось загрузить проверку.'))
    }
    script.src = 'https://captcha.ddos-guard.net/static/api.js?render=explicit&hl=ru'
    script.async = true
    script.onload = () => {
      if (!window.ddgcaptcha) return fail()
      window.clearTimeout(timeout)
      resolve(window.ddgcaptcha)
    }
    script.onerror = fail
    document.head.append(script)
  })
  return scriptLoad
}

export function CaptchaWidget({ siteKey, onToken }: { siteKey: string; onToken: (token: string) => void }) {
  const id = useId()
  const [attempt, retry] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    let cleanup: (() => void) | undefined
    void loadCaptcha().then(api => api.ready(() => {
      if (cancelled) return
      const widget = api.render(`#${CSS.escape(id)}`, { sitekey: siteKey, callback: onToken }, false)
      cleanup = () => api.remove(widget)
      setStatus('ready')
    })).catch(() => { if (!cancelled) setStatus('error') })
    return () => { cancelled = true; cleanup?.() }
  }, [attempt, id, onToken, siteKey])

  return <div className="ds-captcha-widget">
    <div id={id} />
    {status === 'loading' && <p role="status">Загружаем проверку…</p>}
    {status === 'error' && <><p role="alert">Не удалось загрузить проверку.</p><button type="button" onClick={() => { setStatus('loading'); retry(attempt + 1) }}>Повторить загрузку</button></>}
  </div>
}

export type StudioFetch = (path: string, options: RequestInit) => Promise<Response>
const StudioCaptchaFetch = createContext<StudioFetch>(fetch)
export const useStudioCaptchaFetch = () => useContext(StudioCaptchaFetch)
export class StudioCaptchaError extends Error {}

type Challenge = { siteKey: string; finish: (token?: string) => void }

function CaptchaDialog({ challenge }: { challenge: Challenge }) {
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => { cancel.current?.focus() }, [])
  return <div className="ds-captcha-overlay">
    <dialog open className="ds-captcha-card" aria-modal="true" aria-labelledby="studio-captcha-title" onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); challenge.finish() }
    }}>
      <h2 id="studio-captcha-title">Подтвердите, что вы человек</h2>
      <CaptchaWidget siteKey={challenge.siteKey} onToken={challenge.finish} />
      <button type="button" ref={cancel} onClick={() => challenge.finish()}>Отмена</button>
    </dialog>
  </div>
}

export function StudioCaptchaProvider({ children }: { children: ReactNode }) {
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const pending = useRef<Challenge | null>(null)
  const suspended = useRef<{ dialog: HTMLDialogElement | null; focus: HTMLElement | null } | null>(null)

  useEffect(() => {
    if (challenge || !suspended.current) return
    const { dialog, focus } = suspended.current
    suspended.current = null
    if (dialog?.isConnected && !dialog.open) dialog.showModal()
    if (focus?.isConnected) focus.focus({ preventScroll: true })
  }, [challenge])

  async function protectedFetch(path: string, options: RequestInit) {
    let response = await fetch(path, options)
    if (![400, 403, 503].includes(response.status)) return response
    let result = await response.clone().json().catch(() => null)
    if (result?.code === 'captcha_required' && typeof result.siteKey === 'string') {
      options.signal?.throwIfAborted()
      if (pending.current) throw new StudioCaptchaError('Завершите открытую проверку и попробуйте снова.')
      const token = await new Promise<string | undefined>(resolve => {
        const dialog = document.querySelector<HTMLDialogElement>('dialog:modal')
        const focus = document.activeElement instanceof HTMLElement ? document.activeElement : null
        suspended.current = { dialog, focus }
        // DDoS-Guard places its challenge iframe in the document body.
        dialog?.close()
        const abort = () => finish()
        function finish(value?: string) {
          if (pending.current?.finish !== finish) return
          options.signal?.removeEventListener('abort', abort)
          pending.current = null
          setChallenge(null)
          resolve(value)
        }
        pending.current = { siteKey: result.siteKey, finish }
        options.signal?.addEventListener('abort', abort, { once: true })
        setChallenge(pending.current)
      })
      options.signal?.throwIfAborted()
      if (!token) throw new StudioCaptchaError('Проверка отменена. Повторите действие, когда будете готовы.')
      const headers = new Headers(options.headers)
      headers.set('X-Studio-Captcha', token)
      response = await fetch(path, { ...options, headers })
      if (![400, 403, 503].includes(response.status)) return response
      result = await response.clone().json().catch(() => null)
    }
    if (['captcha_required', 'captcha_invalid', 'captcha_unavailable'].includes(result?.code)) {
      throw new StudioCaptchaError(result.error || 'Не удалось пройти проверку. Попробуйте снова.')
    }
    return response
  }

  return <StudioCaptchaFetch.Provider value={protectedFetch}>
    <div inert={Boolean(challenge)}>{children}</div>
    {challenge && <CaptchaDialog challenge={challenge} />}
  </StudioCaptchaFetch.Provider>
}
