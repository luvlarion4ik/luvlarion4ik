import {
  ArrowLeft, ArrowUpRight, Asterisk, Bot, Check, CircleAlert, Clipboard, Cloud, CreditCard, ExternalLink, Gift, Globe2,
  Image, LayoutPanelTop, LifeBuoy, MessageSquarePlus, Monitor, Palette, PanelsTopLeft, Plus, Smartphone, Trash2, X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { extras, rubles } from './pricing'
import { useStudioAccount } from './cabinet'
import { StudioCaptchaError, useStudioCaptchaFetch } from './StudioCaptcha'
import { CloudProjectError, requestCloudProject, studioProjectId, useStudioProjectSync, type CloudDraft, type CloudProject, type Trial, type TrialLinks } from './cloudProjects'
import { exampleImage, readStudioProject, saveStudioProject, studioExamples, studioTrialStorageKey, trialDurations, type StudioProject } from './project'
import { BotFields, BotPreview } from './StudioBot'
import StudioProjectPreview from './StudioProjectPreview'
import StudioSupport from './StudioSupport'
import TrialLeadsPanel from './TrialLeadsPanel'
import StudioReviewPanel, { StudioCommentComposer, type StudioCommentTarget } from './StudioReviewPanel'
import { formatTrialExpiry } from './StudioTrial'
import { blockLabels, productLabels, readSession, reviseSession, saveSession, type StudioBlock, type StudioNote, type StudioProduct, type StudioSession } from './workflow'
import { siteDesigns } from './siteDesign'
import { studioUuid } from './studioUuid'
import './studio-editor.css'
import './editor-flow.css'

type Duration = (typeof trialDurations)[number]
type EditorDraft = CloudDraft & Required<Pick<CloudDraft, 'trials' | 'reviewing'>>
type StudioAccount = ReturnType<typeof useStudioAccount>

const tabs = [
  { id: 'page', name: 'Страница', icon: LayoutPanelTop },
  { id: 'style', name: 'Стиль', icon: Palette },
  { id: 'promo', name: 'Акция', icon: Gift },
] as const
const products = [
  { id: 'site', icon: Monitor },
  { id: 'bot', icon: Bot },
  { id: 'mini', icon: PanelsTopLeft },
] as const

const roadmap = ['Бриф', 'Черновик', 'Правки', 'Пробная ссылка']
const themes: { id: StudioProject['theme']; name: string; color: string }[] = [
  { id: 'ink', name: 'Контраст', color: '#24291f' },
  { id: 'sage', name: 'Шалфей', color: '#b6c88c' },
  { id: 'sand', name: 'Тепло', color: '#d0a480' },
  { id: 'blue', name: 'Кобальт', color: '#8599d8' },
]
const images = [
  { value: '', label: 'Без фотографии' },
  ...studioExamples.map(example => ({ value: exampleImage(example.id), label: example.kind })),
]

function decodeTrial(value: unknown): Trial | null {
  if (!value || typeof value !== 'object') return null
  const { id, expiresAt, leadEnabled } = value as Partial<Trial>
  return typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id) && typeof expiresAt === 'string' && Number.isFinite(Date.parse(expiresAt))
    ? { id, expiresAt, ...(leadEnabled === true ? { leadEnabled } : {}) }
    : null
}

function restoreTrials(): TrialLinks {
  try {
    const value = JSON.parse(localStorage.getItem(studioTrialStorageKey) ?? 'null') as Partial<TrialLinks> | null
    return { site: decodeTrial(value?.site) ?? decodeTrial(value), mini: decodeTrial(value?.mini) }
  } catch {
    return { site: null, mini: null }
  }
}

function getTrialUrl(id: string) {
  const url = new URL('/', window.location.origin)
  url.searchParams.set('trial', id)
  return url.href
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return <label className="sx-field"><span>{title}</span>{children}</label>
}

function PageFields({ project, onChange }: { project: StudioProject; onChange: (project: StudioProject) => void }) {
  function setItem(index: number, item: StudioProject['items'][number]) {
    const items = project.items.map((value, position) => position === index ? item : value)
    const catalog = project.catalog && {
      ...project.catalog,
      categories: project.catalog.categories.map(category => ({
        ...category,
        items: category.items.map(value => {
          const position = project.catalog!.categories.slice(0, project.catalog!.categories.indexOf(category)).reduce((count, previous) => count + previous.items.length, 0)
            + category.items.indexOf(value)
          return position === index ? { ...value, ...item } : value
        }),
      })),
    }
    onChange({ ...project, items, ...(catalog && { catalog }) })
  }

  function editPage(index: number, key: 'label' | 'title' | 'description', value: string) {
    if (!project.pages) return
    onChange({ ...project, pages: project.pages.map((page, position) => position === index ? { ...page, [key]: value } : page) })
  }

  return (
    <div className="sx-fields">
      <div className="sx-panel-intro"><h2>Первый экран</h2><p>Расскажите, что предлагает бизнес.</p></div>
      <Field title="Название бизнеса"><input type="text" value={project.name} maxLength={120} onChange={event => onChange({ ...project, name: event.target.value })} /></Field>
      <Field title="Заголовок"><input type="text" value={project.headline} maxLength={160} onChange={event => onChange({ ...project, headline: event.target.value })} /></Field>
      <Field title="Описание"><textarea rows={3} value={project.description} maxLength={2000} onChange={event => onChange({ ...project, description: event.target.value })} /></Field>
      <Field title="Текст кнопки"><input type="text" value={project.actionLabel} maxLength={80} onChange={event => onChange({ ...project, actionLabel: event.target.value })} /></Field>
      {project.pages && <section className="sx-list-editor" aria-label="Редактирование страниц сайта">
        <div className="sx-panel-intro"><h3>Страницы сайта</h3><p>Заголовки и описание можно менять здесь. Навигация между страницами доступна в предпросмотре.</p></div>
        {project.pages.map((page, index) => <fieldset className="sx-item-editor" key={page.slug || 'home'}>
          <legend>{page.label}</legend>
          <Field title="Название в меню"><input value={page.label} maxLength={40} onChange={event => editPage(index, 'label', event.target.value)} /></Field>
          <Field title="Заголовок страницы"><input value={page.title} maxLength={160} onChange={event => editPage(index, 'title', event.target.value)} /></Field>
          <Field title="Описание страницы"><textarea rows={2} value={page.description} maxLength={1000} onChange={event => editPage(index, 'description', event.target.value)} /></Field>
        </fieldset>)}
      </section>}
      <fieldset className="sx-switches">
        <legend>Блоки страницы</legend>
        <label><input type="checkbox" checked={project.sections.offer} onChange={event => onChange({ ...project, sections: { ...project.sections, offer: event.target.checked } })} /> Предложения</label>
        <label><input type="checkbox" checked={project.sections.contact} onChange={event => onChange({ ...project, sections: { ...project.sections, contact: event.target.checked } })} /> Заявка</label>
      </fieldset>
      {project.sections.offer && (
        <section className="sx-list-editor" aria-label="Редактирование предложений">
          <div className="sx-panel-intro"><h3>Предложения</h3><p>Товары, услуги или позиции меню.</p></div>
          {project.items.map((item, index) => (
            <fieldset className="sx-item-editor" key={index}>
              <legend title={item.name}>{item.name || `Позиция ${index + 1}`}</legend>
              <Field title="Название позиции"><input value={item.name} maxLength={120} onChange={event => setItem(index, { ...item, name: event.target.value })} /></Field>
              <Field title="Описание позиции"><textarea rows={2} value={item.detail} maxLength={300} onChange={event => setItem(index, { ...item, detail: event.target.value })} /></Field>
              {project.catalog && project.catalog.categories.flatMap(category => category.items).filter(value => value.name === item.name).flatMap(value => project.catalog!.modifierGroups.filter(group => value.modifierGroupIds.includes(group.id)).map(group => <fieldset className="sx-item-editor" key={group.id}>
                <legend>{group.title}</legend>
                {group.options.map(option => <div className="sx-item-bottom" key={option.id}>
                  <Field title="Добавка"><input value={option.label} maxLength={80} onChange={event => onChange({ ...project, catalog: { ...project.catalog!, modifierGroups: project.catalog!.modifierGroups.map(current => current.id !== group.id ? current : { ...current, options: current.options.map(entry => entry.id === option.id ? { ...entry, label: event.target.value } : entry) }) } })} /></Field>
                  <Field title="Доплата"><input type="number" min={0} max={10000000} step={1} value={option.priceDelta} onChange={event => onChange({ ...project, catalog: { ...project.catalog!, modifierGroups: project.catalog!.modifierGroups.map(current => current.id !== group.id ? current : { ...current, options: current.options.map(entry => entry.id === option.id ? { ...entry, priceDelta: Math.max(0, Math.min(10000000, Number(event.target.value) || 0)) } : entry) }) } })} /></Field>
                </div>)}
              </fieldset>))}
              <div className="sx-item-bottom">
                <Field title="Цена в рублях"><input type="number" min={0} max={10_000_000} step={0.01} value={item.price} onChange={event => setItem(index, { ...item, price: Math.max(0, Math.min(10_000_000, Number(event.target.value) || 0)) })} /></Field>
                <button type="button" className="sx-icon" aria-label={`Удалить позицию ${item.name || index + 1}`} onClick={() => onChange({ ...project, items: project.items.filter((_, position) => position !== index) })}><Trash2 size={17} /></button>
              </div>
            </fieldset>
          ))}
          <button type="button" className="sx-button sx-button-quiet" disabled={project.items.length >= 40} onClick={() => onChange({ ...project, items: [...project.items, { name: 'Новая позиция', detail: '', price: 0 }] })}><Plus size={17} /> Добавить позицию</button>
        </section>
      )}
    </div>
  )
}

async function prepareCover(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Выберите изображение размером до 20 МБ.')
  const url = URL.createObjectURL(file)
  try {
    const image = new window.Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context || !image.naturalWidth || !image.naturalHeight) throw new Error()
    for (const [size, quality] of [[1200, .78], [1000, .65], [820, .57], [650, .52], [500, .45], [360, .4], [240, .35]]) {
      const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const cover = canvas.toDataURL('image/webp', quality)
      if (cover.startsWith('data:image/webp;base64,') && cover.length <= 24 * 1024) return cover
    }
    throw new Error()
  } finally {
    URL.revokeObjectURL(url)
  }
}

function StyleFields({ project, onChange, site }: { project: StudioProject; onChange: (project: StudioProject) => void; site: boolean }) {
  const [uploading, setUploading] = useState(false)
  const [coverError, setCoverError] = useState('')
  const latest = useRef({ project, onChange })
  latest.current = { project, onChange }
  const customCover = project.image !== '' && !images.some(image => image.value === project.image)
  const layout = siteDesigns.find(design => design.id === project.designStyle)

  async function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setUploading(true)
    setCoverError('')
    try {
      const image = await prepareCover(file)
      if (input.isConnected) latest.current.onChange({ ...latest.current.project, image })
    } catch {
      if (input.isConnected) setCoverError(file.size > 20 * 1024 * 1024
        ? 'Выберите изображение размером до 20 МБ.'
        : 'Не удалось открыть или сжать фотографию. Попробуйте JPEG, PNG или WebP.')
    } finally {
      if (input.isConnected) setUploading(false)
    }
  }

  function changeLayout(value: string) {
    const design = siteDesigns.find(option => option.id === value)
    if (design) {
      onChange({ ...project, designStyle: design.id, theme: design.theme })
      return
    }
    const next = { ...project }
    delete next.designStyle
    onChange(next)
  }

  return (
    <div className="sx-fields">
      <div className="sx-panel-intro"><h2>Внешний вид</h2></div>
      {site && <>
        <Field title="Компоновка сайта">
          <select value={project.designStyle ?? ''} onChange={event => changeLayout(event.target.value)}>
            <option value="">Исходная</option>
            {siteDesigns.map(design => <option value={design.id} key={design.id}>{design.label}</option>)}
          </select>
        </Field>
        {layout && <p>{layout.description}</p>}
      </>}
      <div className="sx-themes" aria-label="Палитра" role="group">
        {themes.map(theme => (
          <button type="button" className="sx-theme" key={theme.id} aria-pressed={project.theme === theme.id} onClick={() => onChange({ ...project, theme: theme.id })}>
            <span style={{ backgroundColor: theme.color }} />{theme.name}{project.theme === theme.id && <Check size={16} />}
          </button>
        ))}
      </div>
      <Field title="Обложка">
        <select disabled={uploading} value={customCover ? 'custom' : project.image} onChange={event => onChange({ ...project, image: event.target.value })}>
          {customCover && <option value="custom">{project.image.startsWith('data:') ? 'Пользовательская фотография' : 'Обложка из брифа'}</option>}
          {images.map(image => <option value={image.value} key={image.value}>{image.label}</option>)}
        </select>
      </Field>
      <Field title="Загрузить своё фото">
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={event => void uploadCover(event)} />
      </Field>
      {uploading && <p role="status">Подготавливаем фотографию…</p>}
      {coverError && <p role="alert">{coverError}</p>}
      {project.image && <div className="sx-cover-thumbnail"><Image size={20} /><img src={project.image} alt="Выбранная обложка" /></div>}
      <section className="sx-inline-design" aria-label="Живой просмотр оформления">
        <StudioProjectPreview project={project} product={site ? 'site' : 'mini'} coverOnly />
      </section>
    </div>
  )
}

function PromoFields({ project, onChange }: { project: StudioProject; onChange: (project: StudioProject) => void }) {
  const promo = project.promo
  return (
    <div className="sx-fields">
      <div className="sx-panel-intro"><h2>Промо-акция</h2><p>Выделите сезонное предложение на сайте.</p></div>
      <div className="sx-promo-price"><Gift size={20} /><div><strong>{rubles(extras.promo.price)} {extras.promo.period}</strong><p>Подготовка акции для рабочего проекта. В пробном запуске блок можно проверить бесплатно.</p></div></div>
      <label className="sx-promo-switch"><input type="checkbox" checked={promo.enabled} onChange={event => onChange({ ...project, promo: { ...promo, enabled: event.target.checked } })} /> Показывать блок акции</label>
      <Field title="Название акции"><input value={promo.title} maxLength={120} placeholder="Например, первый заказ со скидкой" onChange={event => onChange({ ...project, promo: { ...promo, title: event.target.value } })} /></Field>
      <Field title="Условия акции"><textarea value={promo.description} rows={4} maxLength={1000} placeholder="Расскажите, для кого действует предложение и до какого дня" onChange={event => onChange({ ...project, promo: { ...promo, description: event.target.value } })} /></Field>
      <Field title="Промокод"><input value={promo.code} maxLength={60} placeholder="Например, FIRST15" onChange={event => onChange({ ...project, promo: { ...promo, code: event.target.value } })} /></Field>
    </div>
  )
}

function PublishDialog({ product, duration, setDuration, trial, busy, error, onPublish, onClose }: {
  product: 'site' | 'mini'
  duration: Duration
  setDuration: (value: Duration) => void
  trial: Trial | null
  busy: boolean
  error: string
  onPublish: () => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const link = useRef<HTMLInputElement>(null)
  const [copyNote, setCopyNote] = useState('')
  const active = trial && Date.parse(trial.expiresAt) > Date.now()
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    setCopyNote('')
  }, [trial?.id])

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopyNote('Ссылка скопирована.')
    } catch {
      link.current?.focus()
      link.current?.select()
      setCopyNote('Скопируйте выделенную ссылку.')
    }
  }

  return (
    <dialog ref={dialog} className="sx-dialog" aria-labelledby="sx-publish-title" onCancel={event => { event.preventDefault(); onClose() }}>
      <div className="sx-dialog-top"><span className="sx-symbol"><Globe2 size={21} /></span><button type="button" className="sx-icon" onClick={onClose} aria-label="Закрыть настройки пробного запуска"><X size={21} /></button></div>
      <h2 id="sx-publish-title">Пробный запуск</h2>
      <p>{product === 'mini' ? 'Создайте ссылку на мобильную версию Mini App. Её можно открыть в браузере и проверить на телефоне.' : 'Создайте ссылку на текущую версию сайта. Чтобы показать более свежие правки, создайте новую ссылку.'}</p>
      {local && <p>Адрес работает на этом компьютере, пока запущена локальная студия.</p>}
      {active && trial && (
        <section className="sx-latest" aria-label="Текущая ссылка">
          <p><strong>Ссылка действует до</strong><br />{formatTrialExpiry(trial.expiresAt)}</p>
          <Field title="Пробная ссылка"><input ref={link} readOnly value={getTrialUrl(trial.id)} /></Field>
          <div className="sx-link-actions">
            <button type="button" className="sx-button sx-button-quiet" onClick={() => void copyUrl(getTrialUrl(trial.id))}><Clipboard size={16} /> Скопировать</button>
            <a className="sx-button sx-button-quiet" href={getTrialUrl(trial.id)} target="_blank" rel="noreferrer">{product === 'mini' ? 'Открыть пробный Mini App' : 'Открыть пробный сайт'} <ExternalLink size={16} /></a>
          </div>
          <p className="sx-copy-note" role="status">{copyNote}</p>
        </section>
      )}
      {trial && !active && <p className="sx-expired-note">Срок предыдущей ссылки истёк.</p>}
      <fieldset className="sx-duration" disabled={busy}>
        <legend>Срок пробного запуска</legend>
        {trialDurations.map(days => <label key={days}><input type="radio" name="sx-duration" checked={duration === days} onChange={() => setDuration(days)} /> {days} {days === 3 ? 'дня' : 'дней'} бесплатно</label>)}
      </fieldset>
      {error && <p className="sx-error" role="alert"><CircleAlert size={17} /> {error}</p>}
      <button type="button" className="sx-button sx-button-accent sx-publish-submit" disabled={busy} onClick={onPublish}>{busy ? 'Создаём ссылку…' : active ? 'Создать новую ссылку' : 'Создать пробную ссылку'} <ArrowUpRight size={19} /></button>
    </dialog>
  )
}

export default function StudioEditor() {
  const account = useStudioAccount()
  const [params] = useState(() => new URLSearchParams(window.location.search))
  const cloudId = params.get('cloud')
  return cloudId === null ? <StudioWorkspace account={account} params={params} /> : <CloudWorkspace account={account} params={params} cloudId={cloudId} />
}

function CloudWorkspace({ account, params, cloudId }: { account: StudioAccount; params: URLSearchParams; cloudId: string }) {
  const [result, setResult] = useState<CloudProject | CloudProjectError | null>(null)
  const [attempt, setAttempt] = useState(0)
  const valid = studioProjectId.test(cloudId)

  useEffect(() => {
    if (!valid) return
    const controller = new AbortController()
    requestCloudProject(`/${cloudId}`, { signal: controller.signal }).then(record => {
      if (!controller.signal.aborted) setResult(record)
    }).catch(error => {
      if (controller.signal.aborted) return
      setResult(error instanceof CloudProjectError ? error : new CloudProjectError(503, 'Не удалось связаться с кабинетом.'))
    })
    return () => { controller.abort() }
  }, [attempt, cloudId, valid])

  if (result && !(result instanceof CloudProjectError)) return <StudioWorkspace account={account} params={params} initial={result} />
  const missing = !valid || result?.status === 404
  const needsLogin = result?.status === 401
  const title = needsLogin ? 'Войдите, чтобы открыть проект' : missing ? 'Проект не найден' : result ? 'Проект не загрузился' : 'Открываем проект…'
  const description = needsLogin ? 'После входа через DevLarion откроется сохранённая версия.' : missing ? 'Откройте свои проекты из личного кабинета.' : result?.message ?? 'Загружаем версию из вашего кабинета.'
  return <CloudAccessNotice title={title} description={description} account={account}>
    {needsLogin && <a className="sx-button sx-button-accent" href={account.loginHref}>Войти через DevLarion <ArrowUpRight size={15} /></a>}
    {result && !missing && !needsLogin && <button type="button" className="sx-button" onClick={() => { setResult(null); setAttempt(attempt + 1) }}>Повторить загрузку</button>}
  </CloudAccessNotice>
}

function CloudAccessNotice({ title, description, account, children }: { title: string; description: string; account: StudioAccount; children?: ReactNode }) {
  return <main className="sx-editor sx-cloud-access">
    <div className="sx-cloud-access-card">
      <span className="sx-symbol"><Cloud size={23} aria-hidden="true" /></span>
      <h1>{title}</h1>
      <p role="status">{description}</p>
      <div className="sx-cloud-actions">
        {children}
        <a className="sx-button sx-button-quiet" href={account.projectsHref}>Мои проекты <ArrowUpRight size={15} /></a>
      </div>
    </div>
  </main>
}

function withEditorState(draft: CloudDraft): EditorDraft {
  return { ...draft, trials: draft.trials ?? { site: null, mini: null }, reviewing: draft.reviewing ?? false }
}

function initialDraft(params: URLSearchParams, cloud?: CloudDraft): EditorDraft {
  const requested = products.find(({ id }) => id === params.get('product'))?.id
  if (cloud) {
    if (requested && requested !== cloud.product) {
      return withEditorState({ ...cloud, product: requested, tab: 'page', reviewing: false })
    }
    return withEditorState(cloud)
  }
  const project = readStudioProject()
  const session = readSession(project)
  return {
    project, session, product: requested ?? (params.has('panel') ? 'site' : session.products[0] ?? 'site'),
    tab: tabs.find(({ id }) => id === params.get('panel'))?.id ?? 'page',
    trials: restoreTrials(), reviewing: params.get('review') === '1',
  }
}

function WorkspaceSaving({ account, sync, draft, onCreate, onRestore, disabled }: {
  account: StudioAccount
  sync: ReturnType<typeof useStudioProjectSync>
  draft: EditorDraft
  onCreate: () => void
  onRestore: () => void
  disabled: boolean
}) {
  const { status, projectId } = sync
  const launchUrl = new URL(account.projectsHref)
  if (projectId) launchUrl.searchParams.set('openLaunch', projectId)
  if (status.kind === 'local' && account.authenticated === undefined) return null

  function loginToSave() {
    const target = new URL(window.location.href)
    target.searchParams.set('save', 'new')
    target.searchParams.set('product', draft.product)
    target.searchParams.set('panel', draft.tab)
    if (draft.reviewing) target.searchParams.set('review', '1')
    return `/api/studio/login?${new URLSearchParams({ return: target.pathname + target.search + target.hash })}`
  }

  const text = status.kind === 'error' ? status.message
    : status.kind === 'conflict' ? 'На другом устройстве сохранили более свежую версию. Правки этой вкладки можно сохранить отдельной копией.'
    : status.kind === 'saved' ? 'Сохранено в кабинете'
    : status.kind === 'pending' || status.kind === 'saving' ? 'Сохраняем правки…'
    : status.kind === 'creating' ? 'Добавляем в «Мои проекты»…'
    : 'Сохраните проект, чтобы продолжить с другого устройства.'

  return <section className="sx-cloud-bar" aria-label="Сохранение проекта" data-state={status.kind}>
    <p className="sx-cloud-status" role={status.kind === 'conflict' || status.kind === 'error' ? 'alert' : 'status'}>
      {status.kind === 'conflict' || status.kind === 'error' ? <CircleAlert size={17} aria-hidden="true" /> : <Cloud size={17} aria-hidden="true" />} {text}
    </p>
    <div className="sx-cloud-actions">
      {status.kind === 'local' && (account.authenticated
        ? <button type="button" className="sx-button" disabled={disabled} onClick={onCreate}>Сохранить в кабинете</button>
        : <a className="sx-button" href={loginToSave()}>Войти и сохранить <ArrowUpRight size={15} /></a>)}
      {status.kind === 'error' && <button type="button" className="sx-button" onClick={() => { void sync.flush() }}>Повторить сохранение</button>}
      {status.kind === 'conflict' && <>
        <button type="button" className="sx-button" disabled={disabled} onClick={onCreate}>Сохранить мою копию</button>
        <button type="button" className="sx-button sx-button-quiet" disabled={disabled} onClick={onRestore}>Открыть свежую версию</button>
      </>}
      {account.authenticated === false && status.kind !== 'local' && <a className="sx-button sx-button-quiet" href={account.loginHref} target="_blank" rel="noreferrer">Войти в новой вкладке <ArrowUpRight size={15} /></a>}
      {(projectId || account.authenticated) && <a className="sx-cloud-projects" href={account.projectsHref}>Мои проекты <ArrowUpRight size={15} /></a>}
      {projectId && <a className="sx-button sx-button-quiet" href={launchUrl.href}>Запуск и домен <ArrowUpRight size={15} /></a>}
    </div>
  </section>
}

function StudioWorkspace({ account, params, initial }: { account: StudioAccount; params: URLSearchParams; initial?: CloudProject }) {
  const studioFetch = useStudioCaptchaFetch()
  const [draft, setDraft] = useState(() => initialDraft(params, initial?.draft))
  const draftRef = useRef(draft)
  const { project, session, product, tab, reviewing, trials } = draft
  const sync = useStudioProjectSync(initial ?? null)
  const createCloudProject = sync.create
  const autoSaveStarted = useRef(false)
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop')
  const [mobileMode, setMobileMode] = useState<'edit' | 'preview'>(() => reviewing ? 'preview' : 'edit')
  const [saveError, setSaveError] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [supportTopic, setSupportTopic] = useState<number | null>(null)
  const [duration, setDuration] = useState<Duration>(3)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [commentTarget, setCommentTarget] = useState<StudioCommentTarget | null>(null)
  const [applying, setApplying] = useState(false)
  const [reviewNotice, setReviewNotice] = useState({ text: '', error: false })
  const [undo, setUndo] = useState<{ project: StudioProject; session: StudioSession } | null>(null)
  const [accessLost, setAccessLost] = useState(false)
  const applyingRef = useRef(false)

  const webProject = product === 'mini' ? session.mini : project
  const trial = product === 'bot' ? null : trials[product]
  const trialActive = trial !== null && Date.parse(trial.expiresAt) > Date.now()
  const openNotes = session.notes.filter(note => note.status === 'open')
  const reviewStarted = reviewing || session.notes.length > 0 || session.revision > 0
  const hasDraft = session.hasDraft || reviewStarted || trialActive
  const step = trialActive ? 3 : reviewStarted ? 2 : hasDraft ? 1 : 0
  const completedSteps = [session.hasDraft, hasDraft, session.revision > 0]

  useEffect(() => {
    document.title = 'Визуальный редактор · DevLarion Studio'
    return () => { applyingRef.current = false }
  }, [])

  useEffect(() => {
    const intent = params.get('save')
    if (initial || autoSaveStarted.current || !account.authenticated || !intent || (intent !== 'new' && !studioProjectId.test(intent))) return
    autoSaveStarted.current = true
    createCloudProject(draftRef.current)
  }, [account.authenticated, createCloudProject, initial, params])

  useEffect(() => {
    const projectId = sync.projectId
    if (!projectId) return
    let controller: AbortController | undefined
    function verifyAccess() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      requestCloudProject(`/${projectId}`, { signal }).then(() => {
        if (!signal.aborted) setAccessLost(false)
      }).catch(error => {
        if (!signal.aborted && error instanceof CloudProjectError && (error.status === 401 || error.status === 404)) setAccessLost(true)
      })
    }
    window.addEventListener('focus', verifyAccess)
    return () => {
      controller?.abort()
      window.removeEventListener('focus', verifyAccess)
    }
  }, [sync.projectId])

  function showDraft(next: EditorDraft) {
    draftRef.current = next
    setDraft(next)
  }

  function updateDraft(changes: Partial<EditorDraft>) {
    const next = { ...draftRef.current, ...changes }
    showDraft(next)
    sync.queue(next)
    if (sync.projectId) return
    const savedProject = !changes.project || saveStudioProject(next.project)
    const savedSession = !changes.session || saveSession(next.session)
    if (changes.project || changes.session) setSaveError(!savedProject || !savedSession)
    if (changes.trials) {
      try { localStorage.setItem(studioTrialStorageKey, JSON.stringify(next.trials)) } catch { /* The current link can still be copied. */ }
    }
  }

  function saveWorkspace(nextProject: StudioProject, nextSession: StudioSession) {
    updateDraft({ project: nextProject, session: nextSession })
  }

  function updateSession(next: StudioSession) {
    if (applyingRef.current) return
    updateDraft({ session: next.products.includes(product) ? next : { ...next, products: [...next.products, product] } })
    setUndo(null)
  }

  function updateProject(next: StudioProject) {
    if (applyingRef.current) return
    if (product === 'mini') {
      updateSession({ ...session, mini: next })
      return
    }
    updateDraft({ project: next, ...(!session.products.includes('site') && { session: { ...session, products: [...session.products, 'site'] } }) })
    setUndo(null)
  }

  function selectProduct(next: StudioProduct) {
    if (product === next || applyingRef.current) return
    const url = new URL(window.location.href)
    url.searchParams.set('product', next)
    url.searchParams.delete('panel')
    window.history.replaceState(null, '', url)
    updateDraft({ product: next, tab: 'page' })
  }

  function restoreCloudVersion() {
    const latest = sync.useLatest()
    if (!latest) return
    const url = new URL(window.location.href)
    url.searchParams.delete('product')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    showDraft(withEditorState(latest))
    setMobileMode(latest.reviewing ? 'preview' : 'edit')
    setReviewNotice({ text: '', error: false })
    setUndo(null)
  }

  function addComment(target: StudioCommentTarget, text: string) {
    const note: StudioNote = { ...target, id: studioUuid(), text, status: 'open' }
    updateSession({ ...session, notes: [...session.notes, note] })
    setReviewNotice({ text: '', error: false })
    setCommentTarget(null)
  }

  async function applyComments() {
    if (applyingRef.current || !openNotes.length) return
    applyingRef.current = true
    setApplying(true)
    setReviewNotice({ text: '', error: false })
    try {
      const next = await reviseSession(session, project, studioFetch)
      if (!applyingRef.current) return
      if (next.applied > 0) setUndo({ project, session })
      saveWorkspace(next.site, next.session)
      setReviewNotice({ text: next.message, error: false })
    } catch (error) {
      if (applyingRef.current) setReviewNotice({ text: error instanceof StudioCaptchaError ? error.message : 'Не удалось внести правки. Комментарии сохранены, попробуйте ещё раз.', error: true })
    } finally {
      if (applyingRef.current) {
        setApplying(false)
        applyingRef.current = false
      }
    }
  }

  function undoComments() {
    if (!undo || applyingRef.current) return
    saveWorkspace(undo.project, undo.session)
    setUndo(null)
    setReviewNotice({ text: 'Предыдущая версия восстановлена. Комментарии снова готовы к обработке.', error: false })
  }

  function annotate(block: StudioBlock) {
    const count = openNotes.filter(note => note.product === product && note.block === block).length
    return (
      <button type="button" className="sx-review-pin" onClick={() => setCommentTarget({ product, block })} disabled={applying} aria-label={`Добавить комментарий к блоку «${blockLabels[block]}»`}>
        <MessageSquarePlus size={18} />{count > 0 && <span>{count}</span>}
      </button>
    )
  }

  function enterReview() {
    updateDraft({ reviewing: true })
    setMobileMode('preview')
  }

  function testBot() {
    setMobileMode('preview')
    updateDraft({ reviewing: false })
    requestAnimationFrame(() => document.getElementById('sx-bot-test')?.scrollIntoView({ block: 'nearest' }))
  }

  async function publish() {
    if (product === 'bot' || busy) return
    if (!webProject.name.trim()) {
      setError('Добавьте название бизнеса на вкладке «Страница».')
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/studio/trials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: duration, project: webProject, product }),
      })
      const result = await response.json().catch(() => null) as { error?: unknown } | null
      const created = response.ok ? decodeTrial(result) : null
      if (!created) {
        setError(typeof result?.error === 'string' ? result.error : 'Пробная публикация недоступна. Проверьте, запущен ли сервер студии.')
        return
      }
      const next = { ...draftRef.current.trials, [product]: created }
      updateDraft({ trials: next })
    } catch {
      setError('Не удалось связаться с сервером студии. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }

  if (sync.projectId && (accessLost || account.authenticated === false)) {
    return <CloudAccessNotice title="Доступ к проекту приостановлен" description="Войдите в аккаунт проекта в новой вкладке и вернитесь сюда, чтобы продолжить." account={account}>
      <a className="sx-button sx-button-accent" href={account.loginHref} target="_blank" rel="noreferrer">Войти в новой вкладке <ArrowUpRight size={15} /></a>
    </CloudAccessNotice>
  }

  return (
    <main className="sx-editor sx-editor-flow">
      <header className="sx-editor-top">
        <a className="sx-editor-brand" href="/"><span className="sx-symbol"><Asterisk size={25} /></span> DevLarion Studio</a>
        {!sync.projectId && <p className="sx-save" data-error={saveError || undefined} role="status">{saveError ? <CircleAlert size={16} /> : <Check size={16} />}{saveError ? 'Не удалось сохранить в браузере' : 'Черновик сохраняется в браузере'}</p>}
        <a className="sx-editor-account" href={account.href} title={account.label}>{account.displayName || account.label} <ArrowUpRight size={15} /></a>
        <div className="sx-editor-actions">
          <button type="button" className="sx-button sx-help" aria-label="Помощь разработчика" onClick={() => setSupportTopic(step === 3 ? 2 : step === 2 ? 1 : 0)}><LifeBuoy size={17} /> <span>Помощь</span></button>
          {product === 'bot' ? (
            <button type="button" className="sx-button sx-button-accent" onClick={testBot}>Тест бота <ArrowUpRight size={17} /></button>
          ) : (
            <button type="button" className="sx-button sx-button-accent" disabled={applying} onClick={() => { setPublishing(true); if (!busy) setError('') }}>Пробный запуск <ArrowUpRight size={17} /></button>
          )}
        </div>
      </header>
      <WorkspaceSaving account={account} sync={sync} draft={draft} onCreate={() => sync.create(draftRef.current)} onRestore={restoreCloudVersion} disabled={applying || busy} />
      {product !== 'bot' && trial?.leadEnabled && <TrialLeadsPanel key={trial.id} trialId={trial.id} />}

      <div className="sx-flowbar">
        <div className="sx-product-tabs" role="group" aria-label="Продукт">
          {products.map(({ id, icon: Icon }) => (
            <button type="button" key={id} aria-pressed={product === id} disabled={applying} onClick={() => selectProduct(id)}><Icon size={17} /> {id === 'bot' && session.products.includes('bot') ? `Бот · ${session.bot.channel}` : productLabels[id]}</button>
          ))}
        </div>
        {product !== 'bot' && <ol className="sx-roadmap" aria-label="Этапы проекта">
          {roadmap.map((label, index) => {
            const complete = index < step && completedSteps[index]
            return (
              <li key={label} data-complete={Boolean(complete)} aria-current={index === step ? 'step' : undefined}>
                <span className="sx-roadmap-dot" aria-hidden="true">{complete ? <Check size={12} /> : index + 1}</span>
                {index === 0 ? <a href="/?guide=1">{label}</a> : <span>{label}</span>}
              </li>
            )
          })}
        </ol>}
      </div>

      <div className="sx-mobile-switch" role="group" aria-label="Режим на телефоне">
        <button type="button" aria-pressed={mobileMode === 'edit'} onClick={() => setMobileMode('edit')}>{reviewing ? 'Комментарии' : 'Настройки'}</button>
        <button type="button" aria-pressed={mobileMode === 'preview'} onClick={() => setMobileMode('preview')}>Предпросмотр</button>
      </div>
      <div className="sx-editor-grid" data-mobile-mode={mobileMode}>
        <aside className="sx-editor-sidebar">
          <a className="sx-back" href="/"><ArrowLeft size={15} /> В студию</a>
          <div className="sx-editor-heading">
            <span>{session.hasDraft ? session.source === 'template' ? 'Черновик из шаблона' : 'Проект с ИИ' : 'Визуальный редактор'}</span>
            <h1>{(product === 'bot' ? session.bot.name : webProject.name) || 'Ваш проект'}</h1>
          </div>
          <div className="sx-edit-modes" role="group" aria-label="Способ редактирования">
            <button type="button" aria-pressed={!reviewing} onClick={() => updateDraft({ reviewing: false })}>Вручную</button>
            <button type="button" aria-pressed={reviewing} onClick={enterReview}>Комментарии {openNotes.length > 0 && <span>{openNotes.length}</span>}</button>
          </div>
          {reviewing ? (
            <StudioReviewPanel notes={session.notes} product={product} busy={applying} canUndo={Boolean(undo)} message={reviewNotice.text} error={reviewNotice.error}
              onAdd={setCommentTarget} onRemove={id => updateSession({ ...session, notes: session.notes.filter(note => note.id !== id) })}
              onRun={() => void applyComments()} onUndo={undoComments} />
          ) : (
            <fieldset className="sx-edit-fields" disabled={applying} aria-label="Ручные настройки">
              {product === 'bot' ? <BotFields bot={session.bot} onChange={bot => updateSession({ ...session, bot })} onTest={testBot} /> : (
                <>
                  <div className="sx-tabs" role="group" aria-label="Панель редактора">
                    {tabs.map(({ id, name, icon: Icon }) => (
                      <button type="button" key={id} aria-pressed={tab === id} onClick={() => { if (tab !== id) updateDraft({ tab: id }) }}><Icon size={17} />{name}</button>
                    ))}
                  </div>
                  {tab === 'page' && <PageFields project={webProject} onChange={updateProject} />}
                  {tab === 'style' && <StyleFields key={product} project={webProject} onChange={updateProject} site={product === 'site'} />}
                  {tab === 'promo' && <PromoFields project={webProject} onChange={updateProject} />}
                </>
              )}
              {product !== 'bot' && webProject.channelLabels.length > 0 && <p className="sx-channel-note">Из брифа · {webProject.channelLabels.join(', ')}</p>}
            </fieldset>
          )}
          {product !== 'bot' && <button type="button" className="sx-payment-info" onClick={() => setSupportTopic(3)}>
            <CreditCard size={18} /><span><strong>ЮKassa входит в подписку</strong><span>Специалист подключит и проверит ваш магазин.</span></span><ArrowUpRight size={14} />
          </button>}
        </aside>
        <section id="sx-editor-preview" className="sx-canvas" aria-label="Предпросмотр проекта">
          <div className="sx-canvas-top">
            <span>{product === 'bot' ? 'Тест диалога' : product === 'mini' ? 'Предпросмотр Mini App' : 'Предпросмотр сайта'}</span>
            <div className="sx-canvas-tools">
              <button type="button" className="sx-button sx-comment-toggle" aria-pressed={reviewing} disabled={applying} onClick={() => reviewing ? updateDraft({ reviewing: false }) : enterReview()}>
                <MessageSquarePlus size={17} /> <span>{reviewing ? 'Выйти из правок' : 'Оставить комментарий'}</span>
              </button>
              {product === 'site' && (
                <div className="sx-devices" role="group" aria-label="Ширина предпросмотра">
                  <button type="button" aria-label="Компьютер" aria-pressed={viewport === 'desktop'} onClick={() => setViewport('desktop')}><Monitor size={19} /></button>
                  <button type="button" aria-label="Телефон" aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}><Smartphone size={19} /></button>
                </div>
              )}
            </div>
          </div>
          {reviewing && (
            <div className="sx-pin-hint">
              <p>{applying ? 'Готовим новую версию по комментариям.' : 'Нажмите значок у нужного блока и опишите изменение.'}</p>
              {openNotes.length > 0 && <button type="button" onClick={() => setMobileMode('edit')}>К комментариям · {openNotes.length}</button>}
            </div>
          )}
          <div className="sx-canvas-preview" data-product={product} data-device={product === 'site' ? viewport : 'mobile'}>
            {product === 'bot'
              ? <BotPreview bot={session.bot} annotations={reviewing ? annotate : undefined} onSupport={() => setSupportTopic(2)} />
              : <StudioProjectPreview key={product} project={webProject} product={product} annotations={reviewing ? annotate : undefined} />}
          </div>
        </section>
      </div>
      {publishing && product !== 'bot' && <PublishDialog product={product} duration={duration} setDuration={setDuration} trial={trial} busy={busy} error={error} onPublish={() => void publish()} onClose={() => setPublishing(false)} />}
      {commentTarget && <StudioCommentComposer target={commentTarget} onSave={addComment} onClose={() => setCommentTarget(null)} />}
      {supportTopic !== null && <StudioSupport account={account} name={product === 'bot' ? session.bot.name : webProject.name} product={product === 'bot' ? `Бот · ${session.bot.channel}` : productLabels[product]} stage={product === 'bot' ? 'Подготовка к подключению' : roadmap[step]} initialTopic={supportTopic} onClose={() => setSupportTopic(null)} />}
    </main>
  )
}
