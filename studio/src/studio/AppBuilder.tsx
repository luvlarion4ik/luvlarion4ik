import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check, ExternalLink, History, Images, Inbox, Palette, RotateCcw, Sparkles } from 'lucide-react'
import AppDesign from './AppDesign'
import AppMaterials from './AppMaterials'
import { api, type AppState, type Settings, type Submission } from './appTypes'
import './app-builder.css'
import './app-panels.css'

type Question = { id: string; text: string; choices: string[] }
type Tab = 'preview' | 'design' | 'materials' | 'history' | 'leads'

const storageKey = 'dl-studio-app'
const examples = [
  'Сайт барбершопа: услуги с ценами, форма записи на время, адрес и часы работы',
  'Страница мастера маникюра: портфолио в виде карточек, прайс и запись',
  'Лендинг онлайн-курса: программа по неделям, тарифы, форма заявки',
]
const steps = [
  { key: 'queued', label: 'В очереди' },
  { key: 'writing', label: 'Пишем страницы и код' },
  { key: 'checking', label: 'Проверяем безопасность и ошибки' },
]

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Empty strings mean "cleared"; keep the object tidy before sending it. */
function tidy(settings: Settings): Settings {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(settings)) {
    if (value === '' || value === undefined) continue
    if (key === 'palette' || key === 'contacts') {
      const entries = Object.entries(value as Record<string, string>).filter(([, item]) => item)
      if (entries.length) out[key] = Object.fromEntries(entries)
    } else if (key === 'sections') { if ((value as string[]).length) out[key] = value } else out[key] = value
  }
  return out as Settings
}

export default function AppBuilder() {
  const [app, setApp] = useState<AppState | null>(null)
  const [settings, setSettings] = useState<Settings>({})
  const [prompt, setPrompt] = useState('')
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<Tab>('preview')
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [frame, setFrame] = useState(0)
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [asking, setAsking] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [notice, setNotice] = useState('')
  const [themeNote, setThemeNote] = useState('')
  const [doc, setDoc] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const appRef = useRef<AppState | null>(null)
  const baseTitle = useRef(typeof document === 'undefined' ? '' : document.title)

  const adopt = useCallback((next: AppState | null) => { appRef.current = next; setApp(next) }, [])

  const load = useCallback(async (id: string, first = false) => {
    try {
      const next: AppState = await api(`/api/studio/apps/${id}`)
      const previous = appRef.current
      if (previous?.status === 'working' && next.status === 'ready') {
        setFrame(value => value + 1)
        setNotice(`Версия ${next.current} готова`)
        document.title = '✓ Версия готова · ' + baseTitle.current
      }
      appRef.current = next
      setApp(next)
      if (first) setSettings(next.settings ?? {})
      if (next.status === 'working') timer.current = window.setTimeout(() => void load(id), 1500)
    } catch (caught) {
      const status = (caught as { status?: number }).status
      if (status === 401) setNeedsLogin(true)
      else if (status === 404) { localStorage.removeItem(storageKey); adopt(null) }
      else setError((caught as Error).message)
    }
  }, [adopt])

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('app')
    const id = requested && /^[0-9a-f-]{36}$/.test(requested) ? requested : localStorage.getItem(storageKey)
    if (id) { localStorage.setItem(storageKey, id); void load(id, true) }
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

  // The page is fetched and shown through srcdoc in a sandboxed frame: one self-contained document, no origin, no cookies.
  useEffect(() => {
    if (!app || !app.current) { setDoc(null); return }
    let stale = false
    void fetch(`/api/studio/apps/${app.id}/preview/`, { cache: 'no-store' }).then(response => response.ok ? response.text() : null).then(text => { if (!stale) setDoc(text) }).catch(() => { if (!stale) setDoc(null) })
    return () => { stale = true }
  }, [app?.id, app?.current, frame])

  useEffect(() => {
    if (tab !== 'leads' || !app) return
    void api(`/api/studio/apps/${app.id}/submissions`).then(result => setSubmissions(result.submissions ?? [])).catch(() => setSubmissions([]))
  }, [tab, app?.id])

  function fail(caught: unknown) {
    const failure = caught as { status?: number; message: string }
    if (failure.status === 401) setNeedsLogin(true)
    else setError(failure.message)
  }

  /** An empty draft is created the first time something needs a place to live: a photo, or the first build. */
  const ensureApp = useCallback(async (): Promise<AppState> => {
    if (appRef.current) return appRef.current
    const created: AppState = await api('/api/studio/apps', { method: 'POST', body: JSON.stringify({ draft: true, settings: tidy(settings) }) })
    localStorage.setItem(storageKey, created.id)
    adopt(created)
    return created
  }, [adopt, settings])

  function follow(next: AppState) {
    localStorage.setItem(storageKey, next.id)
    adopt(next)
    setPrompt('')
    setQuestions(null)
    setAnswers({})
    setNotice('')
    setThemeNote('')
    document.title = baseTitle.current
    setTab('preview')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void load(next.id), 1500)
  }

  async function build(text: string) {
    setBusy(true)
    setError('')
    try {
      const current = await ensureApp()
      await api(`/api/studio/apps/${current.id}/settings`, { method: 'POST', body: JSON.stringify({ settings: tidy(settings) }) })
      follow(await api(`/api/studio/apps/${current.id}/turn`, { method: 'POST', body: JSON.stringify({ prompt: text }) }))
    } catch (caught) { fail(caught) } finally { setBusy(false) }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || asking || prompt.trim().length < 8) return
    if (app && app.versions.length > 0) { await build(prompt); return }
    // First prompt: a short questionnaire first, then the build with the answers.
    setAsking(true)
    setError('')
    try {
      const result: { ready: boolean; questions: Question[] } = await api('/api/studio/apps/clarify', { method: 'POST', body: JSON.stringify({ prompt }) })
      if (result.ready || result.questions.length === 0) await build(prompt)
      else { setQuestions(result.questions); setTab('preview') }
    } catch (caught) {
      if ((caught as { status?: number }).status === 401) setNeedsLogin(true)
      else await build(prompt)
    } finally { setAsking(false) }
  }

  function buildWithAnswers() {
    const lines = (questions ?? []).map(question => answers[question.id]?.trim() ? `${question.text} ${answers[question.id].trim()}` : '').filter(Boolean)
    void build(lines.length ? `${prompt.trim()}\n\nУточнения:\n${lines.join('\n')}` : prompt.trim())
  }

  function change(patch: Settings) {
    setSettings(previous => ({ ...previous, ...patch }))
    setThemeNote('')
  }

  async function applyInstant() {
    if (!app) return
    setBusy(true)
    setError('')
    try {
      const result = await api(`/api/studio/apps/${app.id}/theme`, { method: 'POST', body: JSON.stringify({ settings: tidy(settings) }) })
      adopt(result)
      if (result.applied) { setFrame(value => value + 1); setThemeNote('Готово: цвета, шрифт и отступы обновлены. Посмотрите в предпросмотре.'); setTab('preview') }
      else setThemeNote('Эта версия не умеет менять оформление на лету. Нажмите «Пересобрать с этими настройками».')
    } catch (caught) { fail(caught) } finally { setBusy(false) }
  }

  async function rebuild() {
    if (!app) return
    await build('Примени обновлённые настройки оформления, разделов, контактов и тона. Сохрани то, что уже хорошо.')
  }

  async function rollback(version: number) {
    if (!app) return
    try {
      adopt(await api(`/api/studio/apps/${app.id}/rollback`, { method: 'POST', body: JSON.stringify({ version }) }))
      setFrame(value => value + 1)
      setTab('preview')
    } catch (caught) { setError((caught as Error).message) }
  }

  function startOver() {
    localStorage.removeItem(storageKey)
    window.clearTimeout(timer.current)
    adopt(null)
    setSettings({})
    setError('')
    setNotice('')
    setQuestions(null)
    document.title = baseTitle.current
  }

  const working = app?.status === 'working'
  const hasVersion = Boolean(app && app.current)
  const previewUrl = app && app.current ? `/api/studio/apps/${app.id}/preview/?v=${app.current}-${frame}` : null
  const stageIndex = app?.stage === 'fixing' ? 2 : Math.max(0, steps.findIndex(step => step.key === app?.stage))
  const photos = app?.assets.filter(asset => asset.kind === 'photo').length ?? 0
  const references = app?.assets.filter(asset => asset.kind === 'reference').length ?? 0

  if (needsLogin) {
    return (
      <main className="ab-page ab-login">
        <h1>Войдите, чтобы собирать приложения</h1>
        <p>Вход нужен, чтобы сохранить ваши версии, фото и заявки. Он займёт несколько секунд: вы уже входили в личный кабинет.</p>
        <a className="ab-primary" href={`/?view=login&return=${encodeURIComponent('/?view=apps')}`}>Войти <ArrowRight size={18} aria-hidden="true" /></a>
      </main>
    )
  }

  return (
    <main className="ab-page">
      <header className="ab-head">
        <a href="/" className="ab-back">← Студия</a>
        <h1>{app && app.versions.length ? app.title : 'Опишите приложение — соберём его'}</h1>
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

          {!hasVersion && !questions && (
            <>
              <ul className="ab-examples">
                {examples.map(example => <li key={example}><button type="button" onClick={() => setPrompt(example)}>{example}</button></li>)}
              </ul>
              <div className="ab-shortcuts">
                <button type="button" onClick={() => setTab('materials')}><Images size={16} aria-hidden="true" /> Фото и примеры сайтов{photos + references > 0 ? ` · ${photos + references}` : ''}</button>
                <button type="button" onClick={() => setTab('design')}><Palette size={16} aria-hidden="true" /> Оформление</button>
              </div>
            </>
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
              <p className="ab-hint">Фото, примеры сайтов и оформление можно добавить справа до сборки. {photos + references > 0 ? `Уже загружено: ${photos + references}.` : ''}</p>
              {error && <p className="ab-error" role="alert">{error}</p>}
              <div className="ab-actions">
                <button type="submit" className="ab-primary" disabled={busy}><Sparkles size={18} aria-hidden="true" /> Собрать с ответами</button>
                <button type="button" className="ab-ghost" disabled={busy} onClick={() => void build(prompt.trim())}>Пропустить и собрать</button>
              </div>
            </form>
          )}

          {!questions && (
            <form onSubmit={submit} className="ab-form">
              <label htmlFor="ab-prompt">{hasVersion ? 'Что поменять?' : 'Что нужно сделать?'}</label>
              <textarea id="ab-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} rows={4} maxLength={4000}
                placeholder={hasVersion ? 'Например: сделай кнопку записи крупнее и добавь фото салона в галерею' : 'Расскажите, для кого приложение и что человек должен в нём делать'} />
              {error && <p className="ab-error" role="alert">{error}</p>}
              <button type="submit" className="ab-primary" disabled={busy || asking || working || prompt.trim().length < 8}>
                <Sparkles size={18} aria-hidden="true" /> {asking ? 'Читаем описание…' : hasVersion ? 'Собрать правку' : 'Собрать приложение'}
              </button>
              {!hasVersion && <small className="ab-hint">Сначала Studio задаст несколько коротких вопросов, потом соберёт приложение.</small>}
            </form>
          )}
        </section>

        <section className="ab-stage" aria-label="Результат">
          <div className="ab-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}>Предпросмотр</button>
            <button role="tab" aria-selected={tab === 'design'} onClick={() => setTab('design')}><Palette size={15} aria-hidden="true" /> Оформление</button>
            <button role="tab" aria-selected={tab === 'materials'} onClick={() => setTab('materials')}><Images size={15} aria-hidden="true" /> Материалы{photos + references > 0 ? ` (${photos + references})` : ''}</button>
            <button role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')} disabled={!app || app.versions.length === 0}><History size={15} aria-hidden="true" /> Версии</button>
            <button role="tab" aria-selected={tab === 'leads'} onClick={() => setTab('leads')} disabled={!app || app.versions.length === 0}><Inbox size={15} aria-hidden="true" /> Заявки</button>
            {previewUrl && <a className="ab-open" href={previewUrl} target="_blank" rel="noopener">Открыть отдельно <ExternalLink size={14} aria-hidden="true" /></a>}
          </div>
          {tab === 'preview' && (previewUrl && doc
            ? <iframe key={previewUrl} title="Предпросмотр приложения" srcDoc={doc} sandbox="allow-scripts allow-forms allow-popups" className="ab-frame" />
            : <div className="ab-empty"><p>{working ? 'Первая версия собирается…' : 'Здесь появится ваше приложение. Пока можно загрузить фото и выбрать оформление.'}</p></div>)}
          {tab === 'design' && <AppDesign settings={settings} onChange={change} hasVersion={hasVersion} busy={busy} working={Boolean(working)} onInstant={() => void applyInstant()} onRebuild={() => void rebuild()} note={themeNote} />}
          {tab === 'materials' && <AppMaterials app={app} ensureApp={ensureApp} setApp={adopt} active={tab === 'materials'} />}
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
