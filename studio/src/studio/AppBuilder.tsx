import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check, ExternalLink, History, Inbox, RotateCcw, Sparkles } from 'lucide-react'
import './app-builder.css'

type Version = { n: number; at: string; prompt: string; summary: string }
type Stage = 'queued' | 'writing' | 'checking' | 'fixing'
type AppState = {
  id: string; title: string; status: 'working' | 'ready' | 'failed'; error: string | null; current: number; versions: Version[]
  stage: Stage | null; startedAt: string | null; queuePosition: number
}
type Submission = { at: string; form: string; fields: Record<string, string> }
type Question = { id: string; text: string; choices: string[] }

const storageKey = 'dl-studio-app'
const examples = [
  'Сайт барбершопа: услуги с ценами, форма записи на время, адрес и часы работы',
  'Страница мастера маникюра: портфолио в виде карточек, прайс и запись',
  'Лендинг онлайн-курса: программа по неделям, тарифы, форма заявки',
]
const steps: { key: Stage; label: string }[] = [
  { key: 'queued', label: 'В очереди' },
  { key: 'writing', label: 'Пишем страницы и код' },
  { key: 'checking', label: 'Проверяем безопасность и ошибки' },
]

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin', ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(typeof body.error === 'string' ? body.error : 'Что-то пошло не так.'), { status: response.status, code: body.code })
  return body
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

export default function AppBuilder() {
  const [app, setApp] = useState<AppState | null>(null)
  const [prompt, setPrompt] = useState('')
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'preview' | 'history' | 'leads'>('preview')
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [frame, setFrame] = useState(0)
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [asking, setAsking] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [notice, setNotice] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const baseTitle = useRef(typeof document === 'undefined' ? '' : document.title)

  const load = useCallback(async (id: string) => {
    try {
      const next: AppState = await api(`/api/studio/apps/${id}`)
      setApp(previous => {
        if (previous?.status === 'working' && next.status === 'ready') {
          setFrame(value => value + 1)
          setNotice(`Версия ${next.current} готова`)
          document.title = '✓ Версия готова · ' + baseTitle.current
        }
        return next
      })
      if (next.status === 'working') timer.current = window.setTimeout(() => void load(id), 1500)
    } catch (caught) {
      const status = (caught as { status?: number }).status
      if (status === 401) setNeedsLogin(true)
      else if (status === 404) { localStorage.removeItem(storageKey); setApp(null) }
      else setError((caught as Error).message)
    }
  }, [])

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('app')
    const id = requested && /^[0-9a-f-]{36}$/.test(requested) ? requested : localStorage.getItem(storageKey)
    if (id) { localStorage.setItem(storageKey, id); void load(id) }
    return () => window.clearTimeout(timer.current)
  }, [load])

  useEffect(() => {
    if (app?.status !== 'working' || !app.startedAt) { setSeconds(0); return }
    const started = Date.parse(app.startedAt)
    const tick = () => setSeconds(Math.max(0, Math.round((Date.now() - started) / 1000)))
    tick()
    const interval = window.setInterval(tick, 1000)
    return () => window.clearInterval(interval)
  }, [app?.status, app?.startedAt])

  useEffect(() => {
    if (tab !== 'leads' || !app) return
    void api(`/api/studio/apps/${app.id}/submissions`).then(result => setSubmissions(result.submissions ?? [])).catch(() => setSubmissions([]))
  }, [tab, app?.id])

  function follow(next: AppState) {
    localStorage.setItem(storageKey, next.id)
    setApp(next)
    setPrompt('')
    setQuestions(null)
    setAnswers({})
    setNotice('')
    document.title = baseTitle.current
    setTab('preview')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void load(next.id), 1500)
  }

  function fail(caught: unknown) {
    const failure = caught as { status?: number; message: string }
    if (failure.status === 401) setNeedsLogin(true)
    else setError(failure.message)
  }

  async function create(text: string) {
    setBusy(true)
    setError('')
    try { follow(await api('/api/studio/apps', { method: 'POST', body: JSON.stringify({ prompt: text }) })) } catch (caught) { fail(caught) } finally { setBusy(false) }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || asking || prompt.trim().length < 8) return
    if (app) {
      setBusy(true)
      setError('')
      try { follow(await api(`/api/studio/apps/${app.id}/turn`, { method: 'POST', body: JSON.stringify({ prompt }) })) } catch (caught) { fail(caught) } finally { setBusy(false) }
      return
    }
    // First prompt: a few short questions if something important is missing, then build.
    setAsking(true)
    setError('')
    try {
      const result: { ready: boolean; questions: Question[] } = await api('/api/studio/apps/clarify', { method: 'POST', body: JSON.stringify({ prompt }) })
      if (result.ready || result.questions.length === 0) await create(prompt)
      else setQuestions(result.questions)
    } catch (caught) {
      if ((caught as { status?: number }).status === 401) setNeedsLogin(true)
      else await create(prompt)
    } finally { setAsking(false) }
  }

  function buildWithAnswers() {
    const lines = (questions ?? []).map(question => answers[question.id]?.trim() ? `${question.text} ${answers[question.id].trim()}` : '').filter(Boolean)
    void create(lines.length ? `${prompt.trim()}\n\nУточнения:\n${lines.join('\n')}` : prompt.trim())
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
    setNotice('')
    document.title = baseTitle.current
  }

  const working = app?.status === 'working'
  const previewUrl = app && app.current ? `/api/studio/apps/${app.id}/preview/?v=${app.current}-${frame}` : null
  const stageIndex = app?.stage === 'fixing' ? 2 : Math.max(0, steps.findIndex(step => step.key === app?.stage))

  if (needsLogin) {
    return (
      <main className="ab-page ab-login">
        <h1>Войдите, чтобы собирать приложения</h1>
        <p>Вход нужен, чтобы сохранить ваши версии и заявки. Он займёт несколько секунд: вы уже входили в личный кабинет.</p>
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
            </ol>
          )}

          {working && (
            <div className="ab-progress" role="status" aria-live="polite">
              <p className="ab-progress-time"><strong>{clock(seconds)}</strong> · обычно 30–90 секунд. Вкладку можно не держать открытой: версия сохранится.</p>
              <ol>
                {steps.map((step, index) => {
                  const state = index < stageIndex ? 'done' : index === stageIndex ? 'active' : 'todo'
                  return (
                    <li key={step.key} data-state={state}>
                      <span className="ab-dot" aria-hidden="true">{state === 'done' ? <Check size={12} /> : null}</span>
                      {index === 2 && app?.stage === 'fixing' ? 'Исправляем замечания проверки' : step.label}
                      {step.key === 'queued' && state === 'active' && app && app.queuePosition > 0 ? ` (впереди ${app.queuePosition - 1})` : ''}
                    </li>
                  )
                })}
              </ol>
            </div>
          )}

          {!working && notice && <p className="ab-done" role="status"><Check size={16} aria-hidden="true" /> {notice}. Посмотрите справа и напишите, что поправить.</p>}
          {app?.status === 'failed' && <p className="ab-error" role="alert">{app.error ?? 'Не получилось собрать версию.'} Предыдущая версия сохранена.</p>}

          {!app && !questions && (
            <ul className="ab-examples">
              {examples.map(example => <li key={example}><button type="button" onClick={() => setPrompt(example)}>{example}</button></li>)}
            </ul>
          )}

          {questions && (
            <form className="ab-form ab-questions" onSubmit={event => { event.preventDefault(); buildWithAnswers() }}>
              <p className="ab-questions-title"><strong>Несколько вопросов перед сборкой.</strong> Ответьте, и Studio соберёт приложение с учётом ответов. Можно пропустить.</p>
              {questions.map(question => (
                <fieldset key={question.id}>
                  <legend>{question.text}</legend>
                  <div className="ab-choices">
                    {question.choices.map(choice => (
                      <button type="button" key={choice} aria-pressed={answers[question.id] === choice}
                        onClick={() => setAnswers(value => ({ ...value, [question.id]: value[question.id] === choice ? '' : choice }))}>{choice}</button>
                    ))}
                  </div>
                  <input type="text" aria-label={`${question.text} Свой вариант`} placeholder="Или напишите своё" maxLength={160}
                    value={question.choices.includes(answers[question.id] ?? '') ? '' : answers[question.id] ?? ''}
                    onChange={event => setAnswers(value => ({ ...value, [question.id]: event.target.value }))} />
                </fieldset>
              ))}
              {error && <p className="ab-error" role="alert">{error}</p>}
              <div className="ab-actions">
                <button type="submit" className="ab-primary" disabled={busy}><Sparkles size={18} aria-hidden="true" /> Собрать с ответами</button>
                <button type="button" className="ab-ghost" disabled={busy} onClick={() => void create(prompt.trim())}>Пропустить и собрать</button>
              </div>
            </form>
          )}

          {!questions && (
            <form onSubmit={submit} className="ab-form">
              <label htmlFor="ab-prompt">{app ? 'Что поменять?' : 'Что нужно сделать?'}</label>
              <textarea id="ab-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} rows={4} maxLength={4000}
                placeholder={app ? 'Например: сделай кнопку записи крупнее и добавь блок с отзывами' : 'Расскажите, для кого приложение и что человек должен в нём делать'} />
              {error && <p className="ab-error" role="alert">{error}</p>}
              <button type="submit" className="ab-primary" disabled={busy || asking || working || prompt.trim().length < 8}>
                <Sparkles size={18} aria-hidden="true" /> {asking ? 'Читаем описание…' : app ? 'Собрать правку' : 'Собрать приложение'}
              </button>
              {!app && <small className="ab-hint">Сначала Studio задаст несколько коротких вопросов, потом соберёт приложение.</small>}
            </form>
          )}
        </section>

        <section className="ab-stage" aria-label="Результат">
          <div className="ab-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}>Предпросмотр</button>
            <button role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')} disabled={!app}><History size={15} aria-hidden="true" /> Версии</button>
            <button role="tab" aria-selected={tab === 'leads'} onClick={() => setTab('leads')} disabled={!app}><Inbox size={15} aria-hidden="true" /> Заявки</button>
            {previewUrl && <a className="ab-open" href={previewUrl} target="_blank" rel="noopener">Открыть отдельно <ExternalLink size={14} aria-hidden="true" /></a>}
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
              {submissions.length === 0 ? <div className="ab-empty"><p>Заявок пока нет. Отправьте форму в предпросмотре, чтобы проверить, и сообщение придёт вам в Telegram.</p></div>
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
