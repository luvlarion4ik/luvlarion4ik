import { makeExampleProject, type StudioExample, type StudioItem, type StudioProject, type StudioTheme } from './project'
import { StudioCaptchaError, type StudioFetch } from './StudioCaptcha'

export type StudioProduct = 'site' | 'bot' | 'mini'
export type StudioBlock = 'hero' | 'offer' | 'contact' | 'promo' | 'welcome' | 'actions' | 'handoff'
export type StudioStage = 'brief' | StudioProduct | 'review'
export type StudioStageStatus = 'running' | 'complete' | 'fallback'
export type StudioBot = {
  name: string
  channel: 'Telegram' | 'ВКонтакте' | 'MAX'
  welcome: string
  handoff: string
  actions: { label: string; reply: string }[]
}
export type StudioAnswers = { name: string; idea: string; audience: string; action: string; offerings: string; tone: string }
export type StudioNote = { id: string; product: StudioProduct; block: StudioBlock; text: string; status: 'open' | 'applied' }
export type StudioSession = {
  products: StudioProduct[]
  answers: StudioAnswers
  bot: StudioBot
  mini: StudioProject
  notes: StudioNote[]
  source: 'clodex' | 'codex' | 'template'
  hasDraft: boolean
  revision: number
}

export const productLabels: Record<StudioProduct, string> = { site: 'Сайт', bot: 'Бот', mini: 'Mini App' }
export const blockLabels: Record<StudioBlock, string> = {
  hero: 'Первый экран', offer: 'Предложения', contact: 'Заявка', promo: 'Промо-акция',
  welcome: 'Приветствие', actions: 'Кнопки и ответы', handoff: 'Связь с менеджером',
}
export const emptyAnswers: StudioAnswers = { name: '', idea: '', audience: '', action: '', offerings: '', tone: '' }
const sessionKey = 'devlarion-studio.creative.v1'
const webBlocks = ['hero', 'offer', 'contact', 'promo'] as const
const botBlocks = ['welcome', 'actions', 'handoff'] as const
const themes: Record<StudioTheme, RegExp> = { ink: /контраст|ч[её]рн/i, sage: /шалфей|зел[её]н/i, sand: /т[её]пл|песочн/i, blue: /кобальт|син/i }

type StudioDrafts = { site: StudioProject; mini: StudioProject; bot: StudioBot }
type Fields = Record<string, string>
type AssistResponse = { changes: Fields } | { unavailable: true; message?: string }
type CompositionResult = { changes: Record<string, unknown>; source: StudioSession['source'] }
type CompositionOptions = {
  signal?: AbortSignal
  studioFetch?: StudioFetch
  onStage?: (stage: StudioStage, status: StudioStageStatus) => void
}

const maxCompositionBytes = 1024 * 1024

export function compositionStages(products: StudioProduct[]): StudioStage[] {
  return ['brief', ...products, 'review']
}

export function readSession(site: StudioProject): StudioSession {
  try {
    const raw = localStorage.getItem(sessionKey)
    const value = raw && JSON.parse(raw) as StudioSession
    if (value && Array.isArray(value.products) && value.products.length && value.bot && value.mini && Array.isArray(value.notes)) return value
  } catch { /* Keep a usable editor when storage is unavailable. */ }
  return newSiteSession(site)
}

export function newSiteSession(site: StudioProject): StudioSession {
  return { products: ['site'], answers: { ...emptyAnswers }, bot: defaultBot(site), mini: asMini(site), notes: [], source: 'template', hasDraft: false, revision: 0 }
}

export function saveSession(session: StudioSession) {
  try { localStorage.setItem(sessionKey, JSON.stringify(session)); return true }
  catch { return false }
}

export function clearSession() {
  try { localStorage.removeItem(sessionKey) } catch { /* There is no usable stored session. */ }
}

function primaryAction(goal: string) {
  if (/запис|брон/i.test(goal)) return 'Записаться'
  if (/заказ|купить|продаж/i.test(goal)) return 'Выбрать и заказать'
  if (/посмотр|каталог|ассортимент|меню/i.test(goal)) return 'Посмотреть предложения'
  if (/вопрос|ответ|поддерж/i.test(goal)) return 'Задать вопрос'
  return 'Оставить заявку'
}

function defaultBot(site: StudioProject, channel: StudioBot['channel'] = 'Telegram'): StudioBot {
  return {
    name: site.name, channel,
    welcome: `Здравствуйте! Это ${site.name}. Выберите, чем я могу помочь.`,
    handoff: 'Напишите, что вас интересует. Менеджер уточнит детали и поможет с выбором.',
    actions: site.items.slice(0, 4).map(item => ({ label: item.name, reply: item.detail || `Могу рассказать подробнее про «${item.name}».` })),
  }
}

function asMini(site: StudioProject): StudioProject {
  return { ...site, actionLabel: site.items.length ? 'Открыть витрину' : site.actionLabel, channelLabels: ['Telegram Mini App'] }
}

function readOfferings(value: string): StudioItem[] {
  return value.split(/\n|;/).map(text => text.trim()).filter(Boolean).slice(0, 20).map(line => {
    const match = line.match(/^(.+?)(?:\s+[—–-]\s*|\s*\|\s*)([\d \u00a0]+)\s*(?:₽|руб\.?|р\.?)?$/i)
    return { name: (match ? match[1] : line).trim().slice(0, 120), detail: '', price: match ? Math.min(10_000_000, Number(match[2].replace(/\s/g, ''))) : 0 }
  })
}

function makeDrafts(answers: StudioAnswers, example?: StudioExample): StudioDrafts {
  const preset = example && makeExampleProject(example)
  const items = readOfferings(answers.offerings)
  const offerMatches = preset && items.length === preset.items.length && items.every((item, index) => item.name === preset.items[index].name && item.price === preset.items[index].price)
  const offerings = offerMatches ? preset.items : items
  const site: StudioProject = {
    name: answers.name.trim(), headline: preset?.headline ?? answers.name.trim(),
    description: example?.idea === answers.idea ? example.description : answers.idea.trim(),
    image: preset?.image ?? '', theme: /тёпл|уют|тепл/i.test(answers.tone) ? 'sand' : /зел|естествен/i.test(answers.tone) ? 'sage' : /ярк|современ/i.test(answers.tone) ? 'blue' : preset?.theme ?? 'ink',
    actionLabel: answers.action.trim() === example?.actionLabel ? example.actionLabel : primaryAction(answers.action),
    channelLabels: ['Сайт'], sections: { offer: offerings.length > 0, contact: true }, items: offerings,
    promo: { enabled: false, title: '', description: '', code: '' },
  }
  const bot = defaultBot(site, example?.channels.includes('vk') ? 'ВКонтакте' : example?.channels.includes('max') ? 'MAX' : 'Telegram')
  if (!bot.actions.length) bot.actions = [{ label: site.actionLabel, reply: bot.handoff }]
  return { site, bot, mini: asMini(site) }
}

function projectFields(drafts: StudioDrafts, product: StudioProduct, block: StudioBlock): Fields {
  if (product === 'bot') {
    if (block === 'welcome') return { 'bot.welcome': drafts.bot.welcome }
    if (block === 'handoff') return { 'bot.handoff': drafts.bot.handoff }
    if (block === 'actions') return { 'bot.actions': JSON.stringify(drafts.bot.actions) }
    return {}
  }
  const web = drafts[product]
  if (block === 'hero') return { [`${product}.headline`]: web.headline, [`${product}.description`]: web.description, [`${product}.actionLabel`]: web.actionLabel, [`${product}.theme`]: web.theme }
  if (block === 'offer') return { [`${product}.items`]: JSON.stringify(web.items), [`${product}.showOffer`]: web.sections.offer ? 'true' : 'false' }
  if (block === 'contact') return { [`${product}.showContact`]: web.sections.contact ? 'true' : 'false' }
  if (block === 'promo') return {
    [`${product}.promoEnabled`]: web.promo.enabled ? 'true' : 'false', [`${product}.promoTitle`]: web.promo.title,
    [`${product}.promoDescription`]: web.promo.description, [`${product}.promoCode`]: web.promo.code,
  }
  return {}
}

function parseList(value: string): unknown[] | null {
  try { const result: unknown = JSON.parse(value); return Array.isArray(result) ? result : null }
  catch { return null }
}

function validBotAction(value: unknown): value is StudioBot['actions'][number] {
  if (!value || typeof value !== 'object') return false
  const { label, reply } = value as Partial<StudioBot['actions'][number]>
  return typeof label === 'string' && label.trim().length > 0 && label.length <= 60 && typeof reply === 'string' && reply.length <= 900
}

function validItem(value: unknown): value is StudioItem {
  if (!value || typeof value !== 'object') return false
  const { name, detail, price } = value as Partial<StudioItem>
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 120 && typeof detail === 'string' && detail.length <= 300 &&
    typeof price === 'number' && Number.isFinite(price) && price >= 0 && price <= 10_000_000
}

const fieldLimits: Record<string, number> = {
  headline: 160, description: 2000, actionLabel: 80, promoTitle: 120, promoDescription: 1000, promoCode: 60,
  welcome: 900, handoff: 900,
}

function assignField(drafts: StudioDrafts, key: string, value: string): StudioDrafts {
  const [product, field] = key.split('.')
  const text = value.trim()
  if (!field || (field in fieldLimits && text.length > fieldLimits[field])) return drafts
  if (product === 'bot') {
    if (field === 'welcome' || field === 'handoff') return { ...drafts, bot: { ...drafts.bot, [field]: text } }
    if (field === 'actions') {
      const actions = parseList(text)
      if (actions && actions.length <= 10 && actions.every(validBotAction)) {
        return { ...drafts, bot: { ...drafts.bot, actions: actions.map(({ label, reply }) => ({ label, reply })) } }
      }
    }
    return drafts
  }
  if (product !== 'site' && product !== 'mini') return drafts
  const web = drafts[product]
  if (field === 'theme' && Object.hasOwn(themes, text)) return { ...drafts, [product]: { ...web, theme: text as StudioTheme } }
  if (field === 'headline' || field === 'description' || field === 'actionLabel') return { ...drafts, [product]: { ...web, [field]: text } }
  if (field === 'items') {
    const items = parseList(text)
    if (items && items.length <= 40 && items.every(validItem)) {
      return { ...drafts, [product]: { ...web, items: items.map(({ name, detail, price }) => ({ name, detail, price })) } }
    }
  }
  if ((field === 'showOffer' || field === 'showContact' || field === 'promoEnabled') && (text === 'true' || text === 'false')) {
    const visible = text === 'true'
    if (field === 'promoEnabled') return { ...drafts, [product]: { ...web, promo: { ...web.promo, enabled: visible } } }
    return { ...drafts, [product]: { ...web, sections: { ...web.sections, [field === 'showOffer' ? 'offer' : 'contact']: visible } } }
  }
  if (field === 'promoTitle' || field === 'promoDescription' || field === 'promoCode') {
    const prop = field === 'promoTitle' ? 'title' : field === 'promoDescription' ? 'description' : 'code'
    return { ...drafts, [product]: { ...web, promo: { ...web.promo, [prop]: text } } }
  }
  return drafts
}

function applyFields(drafts: StudioDrafts, original: Fields, patch: Fields): StudioDrafts {
  return Object.entries(patch).reduce((current, [key, value]) => Object.hasOwn(original, key) && typeof value === 'string' ? assignField(current, key, value) : current, drafts)
}

async function requestAssist(instructions: string, fields: Fields, codex: boolean, studioFetch: StudioFetch): Promise<AssistResponse> {
  try {
    const response = await studioFetch(codex ? '/api/studio/revise-codex' : '/api/studio/assist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(codex ? { instructions, fields } : { mode: 'revise', instructions, fields }),
    })
    const result = await response.json() as { changes?: Fields; error?: string; code?: string }
    if (response.ok && result.changes && typeof result.changes === 'object') return { changes: result.changes }
    return { unavailable: true, message: !codex && result.code === 'provider_unconfigured' ? undefined : result.error }
  } catch (error) {
    if (error instanceof StudioCaptchaError) throw error
    return { unavailable: true }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

async function readComposition(response: Response, stages: StudioStage[], options: CompositionOptions): Promise<CompositionResult | null> {
  if (!response.ok || !response.body || !response.headers.get('content-type')?.toLowerCase().startsWith('application/x-ndjson')) return null

  function readLine(line: string): CompositionResult | null {
    let event: unknown
    try { event = JSON.parse(line) } catch { return null }
    if (!isRecord(event)) return null
    if (event.type === 'stage' && stages.includes(event.stage as StudioStage) &&
      (event.status === 'running' || event.status === 'complete' || event.status === 'fallback')) {
      options.onStage?.(event.stage as StudioStage, event.status)
    }
    if (event.type === 'result' && isRecord(event.changes) && (event.source === 'clodex' || event.source === 'template')) {
      return { changes: event.changes, source: event.source }
    }
    return null
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let pending = ''
  let bytes = 0
  try {
    for (;;) {
      options.signal?.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) return readLine(pending + decoder.decode())
      bytes += value.byteLength
      if (bytes > maxCompositionBytes) return null

      const lines = (pending + decoder.decode(value, { stream: true })).split('\n')
      pending = lines.pop() ?? ''
      for (const line of lines) {
        const result = readLine(line)
        if (result) return result
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

async function requestComposition(answers: StudioAnswers, products: StudioProduct[], fields: Fields, options: CompositionOptions) {
  try {
    const response = await (options.studioFetch ?? fetch)('/api/studio/compose', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
      body: JSON.stringify({ answers, products, fields }), signal: options.signal,
    })
    return await readComposition(response, compositionStages(products), options)
  } catch (error) {
    options.signal?.throwIfAborted()
    if (error instanceof StudioCaptchaError) throw error
    return null
  }
}

function composedFields(original: Fields, changes: Record<string, unknown>): Fields {
  const result: Fields = {}
  for (const [key, change] of Object.entries(changes)) {
    if (!Object.hasOwn(original, key) || typeof change !== 'string') continue
    if (!key.endsWith('.items')) {
      result[key] = change
      continue
    }

    // A first draft can enrich descriptions, while the brief remains the source of items and prices.
    const items = parseList(original[key])
    const proposed = parseList(change)
    if (!items || !proposed || items.length !== proposed.length || !items.every(validItem) || !proposed.every(validItem)) continue
    result[key] = JSON.stringify(items.map((item, index) => {
      const revised = proposed[index]
      return revised.name === item.name && revised.price === item.price ? { ...item, detail: revised.detail } : item
    }))
  }
  return result
}

export async function createSession(answers: StudioAnswers, products: StudioProduct[], example?: StudioExample, options: CompositionOptions = {}) {
  const baseline = makeDrafts(answers, example)
  const fields = Object.assign({}, ...products.map(product => product === 'bot'
    ? Object.assign({}, ...botBlocks.map(block => projectFields(baseline, product, block)))
    : { ...projectFields(baseline, product, 'hero'), ...(baseline[product].items.length ? { [`${product}.items`]: JSON.stringify(baseline[product].items) } : {}) })) as Fields
  const reply = await requestComposition(answers, products, fields, options)
  options.signal?.throwIfAborted()
  const drafts = reply?.source === 'clodex' ? applyFields(baseline, fields, composedFields(fields, reply.changes)) : baseline
  const site = { ...drafts.site, channelLabels: products.map(id => productLabels[id]) }
  const session: StudioSession = {
    answers, products, mini: drafts.mini, bot: drafts.bot, notes: [], hasDraft: true, revision: 0,
    source: JSON.stringify(drafts) !== JSON.stringify(baseline) ? 'clodex' : 'template',
  }
  return { site, session }
}

function localNote(drafts: StudioDrafts, note: StudioNote): StudioDrafts {
  const fields = projectFields(drafts, note.product, note.block)
  const comment = note.text.trim()
  const prefix = note.product
  const explicit = comment.match(/^(заголовок|описание|текст кнопки|приветствие|промокод|условия акции|название акции|ответ менеджера)\s*:\s*(.+)$/is)
  const names: Record<string, string> = {
    'заголовок': 'headline', 'описание': 'description', 'текст кнопки': 'actionLabel', 'приветствие': 'welcome',
    'промокод': 'promoCode', 'условия акции': 'promoDescription', 'название акции': 'promoTitle', 'ответ менеджера': 'handoff',
  }
  if (explicit) {
    const key = `${prefix}.${names[explicit[1].toLowerCase()]}`
    return applyFields(drafts, fields, { [key]: explicit[2] })
  }
  if (note.block === 'hero' && /палитр|цвет|сделай/i.test(comment)) {
    const theme = (Object.keys(themes) as StudioTheme[]).find(id => themes[id].test(comment))
    if (theme) return applyFields(drafts, fields, { [`${prefix}.theme`]: theme })
  }
  const visibility = note.block === 'offer' ? 'showOffer' : note.block === 'contact' ? 'showContact' : note.block === 'promo' ? 'promoEnabled' : ''
  if (visibility && /^(убери|убрать|скрой|скрыть|добавь блок|покажи|включи)/i.test(comment)) {
    return applyFields(drafts, fields, { [`${prefix}.${visibility}`]: /^(добавь|покажи|включи)/i.test(comment) ? 'true' : 'false' })
  }
  if (/короче|сократи/i.test(comment)) {
    const key = Object.keys(fields).find(item => /\.(description|welcome|handoff|promoDescription)$/.test(item))
    if (key) {
      const firstSentence = fields[key].split(/(?<=[.!?])\s+/)[0]
      const shortened = firstSentence.length > 105 ? `${firstSentence.slice(0, 103).replace(/\s+\S*$/, '')}…` : firstSentence
      return applyFields(drafts, fields, { [key]: shortened })
    }
  }
  return drafts
}

export async function reviseSession(session: StudioSession, site: StudioProject, studioFetch: StudioFetch) {
  const notes = session.notes.filter(note => note.status === 'open').slice(0, 12)
  const baseline: StudioDrafts = { site, bot: session.bot, mini: session.mini }
  const fields = Object.assign({}, ...notes.map(note => projectFields(baseline, note.product, note.block))) as Fields
  if (!notes.length || !Object.keys(fields).length) return { site, session, applied: 0, message: 'Добавьте комментарий к нужному блоку.' }
  const codex = session.source === 'codex'
  const reply = await requestAssist(JSON.stringify({ notes: notes.map(({ product, block, text }) => ({ product, block, text })) }), fields, codex, studioFetch)
  const appliedIds = new Set<string>()
  let drafts = baseline
  if ('changes' in reply) {
    drafts = applyFields(baseline, fields, reply.changes)
    for (const note of notes) {
      if (JSON.stringify(projectFields(drafts, note.product, note.block)) !== JSON.stringify(projectFields(baseline, note.product, note.block))) appliedIds.add(note.id)
    }
  } else if (!codex) {
    for (const note of notes) {
      const next = localNote(drafts, note)
      if (JSON.stringify(projectFields(next, note.product, note.block)) !== JSON.stringify(projectFields(drafts, note.product, note.block))) appliedIds.add(note.id)
      drafts = next
    }
  }
  const applied = appliedIds.size
  const message = applied ? `${'changes' in reply ? 'ИИ обновил' : 'Локальные правила обновили'} блоки по комментариям: ${applied}.` : 'Изменений пока нет. Уточните, что заменить, или отредактируйте блок вручную.'
  return {
    site: drafts.site,
    session: { ...session, mini: drafts.mini, bot: drafts.bot, source: applied && 'changes' in reply && !codex ? 'clodex' : session.source, revision: session.revision + Number(applied > 0), notes: session.notes.map(note => appliedIds.has(note.id) ? { ...note, status: 'applied' as const } : note) },
    applied, message: 'unavailable' in reply && reply.message && !applied ? `${reply.message} ${message}` : message,
  }
}
