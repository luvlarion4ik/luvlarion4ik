import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, History, Inbox, RotateCcw, Sparkles } from 'lucide-react'
import './app-builder.css'

type Version = { n: number; at: string; prompt: string; summary: string }
type AppState = { id: string; title: string; status: 'working' | 'ready' | 'failed'; error: string | null; current: number; versions: Version[] }
type Submission = { at: string; form: string; fields: Record<string, string> }

const storageKey = 'dl-studio-app'
const examples = [
  'Сайт барбершопа: услуги с ценами, форма записи на время, адрес и часы работы',
  'Страница мастера маникюра: портфолио в виде карточек, прайс и запись',
  'Лендинг онлайн-курса: программа по неделям, тарифы, форма заявки',
]

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(typeof body.error === 'string' ? body.error : 'Что-то пошло не так.'), { status: response.status, code: body.code })
  return body
}

export default function AppBuilder() {
  const [app, setApp] = useState<AppState | null>(null)
  const [prompt, setPrompt] = useState('')
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'preview' | 'history' | 'leads'>('preview')
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [frame, setFrame] = useState(0)
  const timer = useRef<number | undefined>(undefined)

  const load = useCallback(async (id: string) => {
    try {
      const next: AppState = await api(`/api/studio/apps/${id}`)
      setApp(previous => { if (previous && previous.status === 'working' && next.status !== 'working') setFrame(value => value + 1); return next })
      if (next.status === 'working') timer.current = window.setTimeout(() => void load(id), 2500)
    } catch (caught) {
      const status = (caught as { status?: number }).status
      if (status === 401) setNeedsLogin(true)
      else if (status === 404) { localStorage.removeItem(storageKey); setApp(null) }
      else setError((caught as Error).message)
    }
  }, [])

  useEffect(() => {
    const id = localStorage.getItem(storageKey)
    if (id) void load(id)
    return () => window.clearTimeout(timer.current)
  }, [load])

  useEffect(() => {
    if (tab !== 'leads' || !app) return
    void api(`/api/studio/apps/${app.id}/submissions`).then(result => setSubmissions(result.submissions ?? [])).catch(() => setSubmissions([]))
  }, [tab, app?.id])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || prompt.trim().length < 8) return
    setBusy(true)
    setError('')
    try {
      const next: AppState = app
        ? await api(`/api/studio/apps/${app.id}/turn`, { method: 'POST', body: JSON.stringify({ prompt }) })
        : await api('/api/studio/apps', { method: 'POST', body: JSON.stringify({ prompt }) })
      localStorage.setItem(storageKey, next.id)
      setApp(next)
      setPrompt('')
      setTab('preview')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => void load(next.id), 2500)
    } catch (caught) {
      const failure = caught as { status?: number; message: string }
      if (failure.status === 401) setNeedsLogin(true)
      else setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  async function rollback(version: number) {
    if (!app) return
    try {
      setApp(await api(`/api/studio/apps/${app.id}/rollback`, { method: 'POST', body: JSON.stringify({ version }) }))
      setFrame(value => value + 1)
      setTab('preview')
    } catch (caught) { setError((caught as Error).message) }
  }

  function startOver() {
    localStorage.removeItem(storageKey)
    window.clearTimeout(timer.current)
    setApp(null)
    setError('')
  }

  const working = app?.status === 'working'
  const previewUrl = app && app.current ? `/api/studio/apps/${app.id}/preview/?v=${app.current}-${frame}` : null

  if (needsLogin) {
    return (
      <main className="ab-page ab-login">
        <h1>Войдите, чтобы собирать приложения</h1>
        <p>Вход нужен, чтобы сохранить ваши версии и заявки.</p>
        <a className="ab-primary" href={`/?view=login&return=${encodeURIComponent('/?view=apps')}`}>Войти <ArrowRight size={18} aria-hidden="true" /></a>
      </main>
    )
  }

  return (
    <main className="ab-page">
      <header className="ab-head">
        <a href="/" className="ab-back">← Студия</a>
        <h1>{app ? app.title : 'Опишите приложение — соберём его'}</h1>
        {app && <button type="button" className="ab-ghost" onClick={startOver}>Новое приложение</button>}
      </header>

      <div className="ab-grid">
        <section className="ab-side" aria-label="Разговор с Studio">
          {app && app.versions.length > 0 && (
            <ol className="ab-thread">
              {app.versions.map(version => (
                <li key={version.n} data-current={version.n === app.current || undefined}>
                  <p className="ab-you">{version.prompt}</p>
                  <p className="ab-bot">{version.summary || 'Версия готова.'}</p>
                </li>
              ))}
              {working && <li className="ab-working" role="status"><span aria-hidden="true" />Собираем версию… обычно до минуты</li>}
            </ol>
          )}
          {app?.status === 'failed' && <p className="ab-error" role="alert">{app.error ?? 'Не получилось собрать версию.'}</p>}
          {!app && (
            <ul className="ab-examples">
              {examples.map(example => <li key={example}><button type="button" onClick={() => setPrompt(example)}>{example}</button></li>)}
            </ul>
          )}
          <form onSubmit={submit} className="ab-form">
            <label htmlFor="ab-prompt">{app ? 'Что поменять?' : 'Что нужно сделать?'}</label>
            <textarea id="ab-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} rows={4} maxLength={4000}
              placeholder={app ? 'Например: сделай кнопку записи крупнее и добавь блок с отзывами' : 'Расскажите, для кого приложение и что человек должен в нём делать'} />
            {error && <p className="ab-error" role="alert">{error}</p>}
            <button type="submit" className="ab-primary" disabled={busy || working || prompt.trim().length < 8}>
              <Sparkles size={18} aria-hidden="true" /> {app ? 'Собрать правку' : 'Собрать приложение'}
            </button>
          </form>
        </section>

        <section className="ab-stage" aria-label="Результат">
          <div className="ab-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}>Предпросмотр</button>
            <button role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')} disabled={!app}><History size={15} aria-hidden="true" /> Версии</button>
            <button role="tab" aria-selected={tab === 'leads'} onClick={() => setTab('leads')} disabled={!app}><Inbox size={15} aria-hidden="true" /> Заявки</button>
          </div>
          {tab === 'preview' && (previewUrl
            ? <iframe key={previewUrl} title="Предпросмотр приложения" src={previewUrl} sandbox="allow-scripts allow-forms allow-popups" className="ab-frame" />
            : <div className="ab-empty"><p>{working ? 'Первая версия собирается…' : 'Здесь появится ваше приложение.'}</p></div>)}
          {tab === 'history' && app && (
            <ul className="ab-versions">
              {[...app.versions].reverse().map(version => (
                <li key={version.n}>
                  <div><strong>Версия {version.n}</strong> <time dateTime={version.at}>{new Date(version.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</time>
                    <p>{version.summary || version.prompt}</p></div>
                  {version.n === app.current ? <span className="ab-now">Сейчас</span>
                    : <button type="button" className="ab-ghost" onClick={() => void rollback(version.n)}><RotateCcw size={15} aria-hidden="true" /> Вернуть</button>}
                </li>
              ))}
            </ul>
          )}
          {tab === 'leads' && (
            <div className="ab-leads">
              {submissions.length === 0 ? <div className="ab-empty"><p>Заявок пока нет. Попробуйте отправить форму в предпросмотре.</p></div>
                : <ul>{submissions.map(item => (
                  <li key={item.at + item.form}>
                    <time dateTime={item.at}>{new Date(item.at).toLocaleString('ru-RU')}</time>
                    <dl>{Object.entries(item.fields).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
                  </li>))}</ul>}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
