import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { ArrowRight, ArrowUpRight, Check, Globe2, LoaderCircle, MessageCircle, MessagesSquare, Send, Smartphone, X } from 'lucide-react'
import { botPlatforms, isBotPlatform, type BotPlatform, type GeneratedBot } from './botPlatforms'
import { exampleImage, makeExampleProject, studioExamples, type StudioProject } from './project'
import { siteDesigns, type SiteDesignStyle } from './siteDesign'
import { useStudioCaptchaFetch } from './StudioCaptcha'
import StudioProjectPreview from './StudioProjectPreview'
import type { StudioProduct } from './workflow'
import './studio-site-starter.css'

const draftKey = 'devlarion-studio.site-starter.v1'
const styleExamples: Record<SiteDesignStyle, string> = { editorial: 'method', natural: 'sever', bold: 'kontur' }
type StarterSelection = { site: boolean; mini: boolean; bot: BotPlatform | null }
const emptySelection: StarterSelection = { site: true, mini: false, bot: null }

type SiteStarterProps = {
  loginHref: string
  onReady: (project: StudioProject, idea: string, style: SiteDesignStyle) => boolean
  onBotReady: (bot: GeneratedBot, idea: string, platform: BotPlatform) => boolean
  onBotTemplate: (platform: BotPlatform) => boolean
  onGuide: (products: StudioProduct[], idea: string, botPlatform?: BotPlatform, siteStyle?: SiteDesignStyle) => void
}

const products = [
  { id: 'site', label: 'Сайт', detail: 'Страница и заявки', icon: Globe2 },
  { id: 'telegram', label: 'Бот Telegram', detail: 'Диалог в Telegram', icon: Send },
  { id: 'vk', label: 'Бот VK', detail: 'Сообщения сообщества', icon: MessagesSquare },
  { id: 'max', label: 'Бот MAX', detail: 'Диалог в MAX', icon: MessageCircle },
  { id: 'mini', label: 'Telegram Mini App', detail: 'Приложение в Telegram', icon: Smartphone },
] as const

function errorMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== 'object') return fallback
  const error = (payload as { error?: unknown }).error
  return typeof error === 'string' && error.trim() ? error : fallback
}

function readStarterDraft() {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(draftKey) ?? 'null') as { idea?: unknown; style?: unknown; selection?: Partial<StarterSelection>; product?: unknown } | null
    const oldProduct = value?.product
    const selection = value?.selection && typeof value.selection === 'object'
      ? { site: value.selection.site === true, mini: value.selection.mini === true, bot: isBotPlatform(value.selection.bot) ? value.selection.bot : null }
      : isBotPlatform(oldProduct) ? { site: false, mini: false, bot: oldProduct } : emptySelection
    return {
      idea: typeof value?.idea === 'string' ? value.idea.slice(0, 2400) : '',
      style: siteDesigns.some(design => design.id === value?.style) ? value!.style as SiteDesignStyle : 'editorial',
      selection,
    }
  } catch { return { idea: '', style: 'editorial' as SiteDesignStyle, selection: emptySelection } }
}

function saveStarterDraft(idea: string, style: SiteDesignStyle, selection: StarterSelection) {
  try { window.sessionStorage.setItem(draftKey, JSON.stringify({ idea, style, selection })) } catch { /* The current form still works when session storage is unavailable. */ }
}

function asProducts(selection: StarterSelection): StudioProduct[] {
  return [...(selection.site ? ['site' as const] : []), ...(selection.bot ? ['bot' as const] : []), ...(selection.mini ? ['mini' as const] : [])]
}

export default function StudioSiteStarter({ loginHref, onReady, onBotReady, onBotTemplate, onGuide }: SiteStarterProps) {
  const studioFetch = useStudioCaptchaFetch()
  const [idea, setIdea] = useState('')
  const [style, setStyle] = useState<SiteDesignStyle>('editorial')
  const [selection, setSelection] = useState<StarterSelection>(emptySelection)
  const [previewProduct, setPreviewProduct] = useState<'site' | 'mini'>('site')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [needsAuth, setNeedsAuth] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const ideaField = useRef<HTMLTextAreaElement>(null)
  const previewFrame = useRef<HTMLDivElement>(null)
  const shouldAnimatePreview = useRef(false)
  const selectedProducts = asProducts(selection)
  const directSite = selection.site && !selection.mini && !selection.bot
  const directBot = !selection.site && !selection.mini && Boolean(selection.bot)
  const botPlatform = selection.bot
  const activeExample = studioExamples.find(example => example.id === styleExamples[style]) ?? studioExamples[0]
  const previewProject = useMemo(() => ({ ...makeExampleProject(activeExample), designStyle: style }), [activeExample, style])
  const hasVisualFormat = selection.site || selection.mini

  useEffect(() => {
    const draft = readStarterDraft()
    setIdea(draft.idea)
    setStyle(draft.style)
    setSelection(draft.selection)
    setPreviewProduct(draft.selection.mini && !draft.selection.site ? 'mini' : 'site')
    return () => controller.current?.abort()
  }, [])

  useEffect(() => {
    const frame = previewFrame.current?.firstElementChild
    if (!shouldAnimatePreview.current || !frame) return
    shouldAnimatePreview.current = false
    frame.animate(
      [{ opacity: .7, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }],
      { duration: 190, easing: 'cubic-bezier(.23,1,.32,1)' },
    )
    return () => frame.getAnimations().forEach(animation => animation.cancel())
  }, [style, previewProduct])

  function enablePreviewMotion(event: MouseEvent<HTMLButtonElement>) {
    shouldAnimatePreview.current = event.detail > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  function clearError() {
    setError('')
    setNeedsAuth(false)
  }

  function updateSelection(next: StarterSelection, focus?: 'site' | 'mini') {
    setSelection(next)
    if (focus) setPreviewProduct(focus)
    else if (next.mini && !next.site) setPreviewProduct('mini')
    else if (next.site) setPreviewProduct('site')
    saveStarterDraft(idea, style, next)
    clearError()
  }

  function toggleFormat(id: typeof products[number]['id']) {
    if (id === 'site') updateSelection({ ...selection, site: !selection.site }, 'site')
    else if (id === 'mini') updateSelection({ ...selection, mini: !selection.mini }, 'mini')
    else updateSelection({ ...selection, bot: selection.bot === id ? null : id })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const description = idea.trim()
    if (!selectedProducts.length) {
      setError('Выберите хотя бы один формат проекта.')
      return
    }
    if (description.length < 12) {
      setError(directSite ? 'Опишите, чем занимаетесь и что должен сделать посетитель.' : 'Опишите бизнес и задачу проекта. Достаточно пары предложений.')
      ideaField.current?.focus()
      return
    }
    if (!directSite && !directBot) {
      onGuide(selectedProducts, description, botPlatform ?? undefined, style)
      return
    }

    const site = directSite
    const bot = botPlatform
    if (!site && !bot) return
    const request = new AbortController()
    controller.current?.abort()
    controller.current = request
    setGenerating(true)
    clearError()
    try {
      const response = await studioFetch(site ? '/api/studio/generate-site' : '/api/studio/generate-bot', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(site ? { idea: description, style } : { idea: description, platform: bot }),
        signal: request.signal,
      })
      const payload = await response.json().catch(() => null)
      if (request.signal.aborted) return
      if (!response.ok) {
        setNeedsAuth(response.status === 401)
        setError(errorMessage(payload, response.status === 401 ? 'Войдите, чтобы создать проект.' : 'Не удалось создать проект. Попробуйте ещё раз.'))
        return
      }
      if (site ? !payload?.project : !Array.isArray(payload?.bot?.steps)) {
        setError('Сервис вернул неполный результат. Повторите генерацию.')
        return
      }
      const saved = site ? onReady(payload.project, description, style) : bot ? onBotReady(payload.bot, description, bot) : false
      if (saved) {
        try { window.sessionStorage.removeItem(draftKey) } catch { /* Navigation can continue without clearing the saved form. */ }
      } else setError('Не удалось сохранить проект в браузере. Освободите место и повторите попытку.')
    } catch (cause) {
      if (!request.signal.aborted) setError(cause instanceof Error ? cause.message : 'Не удалось связаться с сервисом. Проверьте подключение и повторите попытку.')
    } finally {
      if (controller.current === request) { controller.current = null; setGenerating(false) }
    }
  }

  function cancel() {
    controller.current?.abort()
    controller.current = null
    setGenerating(false)
    setError('Генерацию остановили. Можно изменить описание и повторить попытку.')
    setNeedsAuth(false)
  }

  return <section id="start-project" className="ss-starter" aria-labelledby="ss-starter-title">
    <h2 id="ss-starter-title">Что хотите сделать?</h2>
    <div className="ss-starter-workspace">
      <form className="ss-starter-form" onSubmit={event => void submit(event)}>
        <div className="ss-product-picker" role="group" aria-label="Форматы проекта. Можно выбрать сайт, Mini App и один канал бота.">
          {products.map(({ id, label, detail, icon: Icon }) => {
            const selected = id === 'site' ? selection.site : id === 'mini' ? selection.mini : selection.bot === id
            return <button key={id} type="button" disabled={generating} aria-pressed={selected} onClick={() => toggleFormat(id)}>
              <Icon size={17} /><span><strong>{label}</strong><small>{detail}</small></span>{selected && <Check className="ss-product-check" size={15} aria-hidden="true" />}
            </button>
          })}
        </div>
        <p className="ss-format-hint">Выберите несколько: сайт, Mini App и один канал бота.</p>
        <p className="ss-next-steps">{directSite ? 'Описание → готовая страница → пробная ссылка' : directBot ? `Сценарий → тест диалога → подключение к ${botPlatforms[botPlatform!].name}` : 'Форматы и бриф → сайт, бот или Mini App в одном комплекте'}</p>
        <label className="ss-idea-label" htmlFor="ss-site-idea">Расскажите о бизнесе и задаче</label>
        <textarea ref={ideaField} id="ss-site-idea" maxLength={2400} rows={3} value={idea} onChange={event => { const value = event.target.value; setIdea(value); saveStarterDraft(value, style, selection); clearError() }} placeholder="Пекарня на районе. Покажите меню и помогите оформить предзаказ." disabled={generating} />
        {(selection.site || selectedProducts.length === 0) && <fieldset className="ss-style-picker" disabled={generating}>
          <legend>Оформление сайта · меняется в предпросмотре</legend>
          <div className="ss-style-grid">
            {siteDesigns.map(design => {
              const selected = style === design.id
              return <button type="button" key={design.id} className={`ss-style-choice ss-style-${design.id}`} aria-pressed={selected} onClick={event => { if (design.id !== style) enablePreviewMotion(event); setStyle(design.id); saveStarterDraft(idea, design.id, selection); if (previewProduct === 'site') clearError() }}>
                <span className="ss-style-dot" aria-hidden="true" />{design.label}
              </button>
            })}
          </div>
          <p>{siteDesigns.find(design => design.id === style)?.description}</p>
        </fieldset>}
        {generating ? <div className="ss-generation" role="status" aria-live="polite">
          <span><LoaderCircle size={18} /> {directSite ? 'Собираем сайт по вашему описанию' : `Готовим сценарий бота для ${botPlatforms[botPlatform!].name}`}</span>
          <p>Это может занять минуту.</p><button type="button" onClick={cancel}><X size={15} /> Остановить</button>
        </div> : <button type="submit" className="ss-generate-button">
          <span>{directSite ? 'Создать сайт' : directBot ? `Создать бота для ${botPlatforms[botPlatform!].name}` : selectedProducts.length ? 'Продолжить с форматами' : 'Выберите формат проекта'}</span><ArrowRight size={18} />
        </button>}
        {error && <div className={`ss-starter-error${needsAuth ? ' ss-auth-error' : ''}`} role="alert"><p>{error}</p>{needsAuth && <a href={loginHref}>Войти и повторить <ArrowUpRight size={15} /></a>}</div>}
        {!generating && <div className="ss-starter-links">
          {directBot && <button type="button" className="ss-legacy-link" onClick={() => { if (!onBotTemplate(botPlatform!)) setError('Не удалось сохранить шаблон в браузере.') }}>Открыть готовый пример для {botPlatforms[botPlatform!].name} <ArrowUpRight size={15} /></button>}
          {!directSite && !directBot && <span>В мастере сохранится ваше описание и выбранные форматы.</span>}
        </div>}
      </form>
      <div className="ss-live-preview-wrap" aria-label="Живой предпросмотр выбранного оформления">
        <div className="ss-live-preview-head"><div><span>Живой предпросмотр</span><strong>{previewProduct === 'mini' ? 'Telegram Mini App' : 'Сайт · ' + (siteDesigns.find(design => design.id === style)?.label ?? '')}</strong></div>
          <div className="ss-preview-format-switch" role="group" aria-label="Вид предпросмотра">
            <button type="button" aria-pressed={previewProduct === 'site'} onClick={event => { if (previewProduct !== 'site') enablePreviewMotion(event); setPreviewProduct('site') }}>Сайт</button>
            <button type="button" aria-pressed={previewProduct === 'mini'} onClick={event => { if (previewProduct !== 'mini') enablePreviewMotion(event); setPreviewProduct('mini') }}>Mini App</button>
          </div>
        </div>
        <div ref={previewFrame} tabIndex={0} aria-label="Область предпросмотра" className={`ss-live-preview${previewProduct === 'mini' ? ' ss-mini-preview' : ''}`}>
          <StudioProjectPreview project={previewProject} product={previewProduct} />
        </div>
        <p className="ss-preview-note">Переключайте стиль и формат — здесь показан настоящий макет проекта.</p>
        {!hasVisualFormat && <p className="ss-preview-hint">Это пример оформления. Добавьте сайт или Mini App, чтобы включить этот формат в проект.</p>}
      </div>
    </div>
  </section>
}
