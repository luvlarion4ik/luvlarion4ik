import { ArrowLeft, ArrowRight, ArrowUpRight, Bot, Download, Headphones, MessageCircle, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { botRuntimeSetup, buildBotRuntime } from './botExport'
import type { StudioBlock, StudioBot } from './workflow'
import './bot-product.css'

type BotPreviewProps = {
  bot: StudioBot
  annotations?: (block: StudioBlock) => ReactNode
  onSupport?: () => void
}

const botPlatforms = {
  Telegram: {
    setup: 'Откройте @BotFather в Telegram. Отправьте /newbot, введите название и выберите свободное имя бота.',
    connection: 'Получите токен у BotFather. Если для этого бота уже включён webhook, отключите его перед запуском скачанного файла.',
    link: 'https://t.me/BotFather',
    label: 'Открыть BotFather',
    docs: 'https://core.telegram.org/bots/tutorial',
    checks: 'Откройте чат по ссылке бота, нажмите «Старт» и проверьте ответы. Затем поделитесь ссылкой из профиля бота.',
  },
  ВКонтакте: {
    setup: 'Откройте своё сообщество с правами администратора и включите сообщения в настройках сообщества.',
    connection: 'Создайте ключ сообщества с доступом к сообщениям, включите возможности ботов и Bots Long Poll с событием «Входящее сообщение». Понадобится числовой ID сообщества.',
    link: 'https://vk.com/groups',
    label: 'Открыть сообщества ВКонтакте',
    docs: 'https://github.com/VKCOM/java-sdk-examples#example-echo-bot',
    checks: 'Напишите в сообщения сообщества с обычного аккаунта и проверьте ответы. Затем поделитесь ссылкой на сообщения сообщества.',
  },
  MAX: {
    setup: 'В кабинете MAX для партнёров верифицируйте профиль организации, ИП или самозанятого. Создайте бота и дождитесь модерации.',
    connection: 'Получите токен одобренного бота. Для теста через Long Poll отключите текущую подписку webhook, если она настроена. Добавьте сертификат Минцифры в доверенные сертификаты Node.js через NODE_EXTRA_CA_CERTS.',
    link: 'https://dev.max.ru/docs/chatbots/bots-create/create/',
    label: 'Как создать чат-бота MAX',
    docs: 'https://dev.max.ru/docs-api/',
    checks: 'Откройте чат по ссылке из карточки бота и проверьте ответы. Затем поделитесь ссылкой с клиентами.',
  },
} satisfies Record<StudioBot['channel'], { setup: string; connection: string; link: string; label: string; docs: string; checks: string }>

const botChannels = Object.keys(botPlatforms) as StudioBot['channel'][]

function downloadBot(bot: StudioBot) {
  const { filename } = botRuntimeSetup(bot.channel)
  const url = URL.createObjectURL(new Blob([buildBotRuntime(bot)], { type: 'text/javascript;charset=utf-8' }))
  const download = document.createElement('a')
  download.href = url
  download.download = filename
  download.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function BotPreview(props: BotPreviewProps) {
  return <BotScenarioPreview key={JSON.stringify(props.bot)} {...props} />
}

function BotScenarioPreview({ bot, annotations, onSupport }: BotPreviewProps) {
  const [checked, setChecked] = useState<(number | 'handoff')[]>([])
  const platform = botPlatforms[bot.channel]
  const runtime = botRuntimeSetup(bot.channel)
  const complete = Boolean(bot.welcome.trim() && bot.handoff.trim() && bot.actions.length > 0 &&
    bot.actions.every(item => item.label.trim() && item.reply.trim()))
  const total = bot.actions.length + 1
  const [selection, setSelection] = useState<number | 'handoff' | null>(null)
  const action = typeof selection === 'number' ? bot.actions[selection] : undefined
  const handoff = selection === 'handoff'
  const request = handoff ? 'Связаться с человеком' : action ? action.label || `Действие ${Number(selection) + 1}` : undefined
  const reply = handoff ? bot.handoff : action?.reply
  const tested = complete && checked.length === total

  function tryAction(choice: number | 'handoff') {
    setSelection(choice)
    const hasAnswer = choice === 'handoff'
      ? bot.handoff.trim()
      : bot.actions[choice]?.label.trim() && bot.actions[choice]?.reply.trim()
    if (hasAnswer) setChecked(previous => previous.includes(choice) ? previous : [...previous, choice])
  }

  return (
    <div className="sx-bot-workspace">
      <nav aria-label="Этапы настройки бота" className="sx-bot-stages">
        <ol>
          <li><span>Сценарий</span><small>{complete ? 'Заполнен' : 'Черновик'}</small></li>
          <li><a href="#sx-bot-test">Тест</a><small>{tested ? 'Проверен в студии' : 'В предпросмотре'}</small></li>
          <li><a href="#sx-bot-connect">Подключение</a><small>В мессенджере</small></li>
          <li><a href="#sx-bot-launch">Запуск</a><small>После подключения</small></li>
        </ol>
      </nav>
      <article id="sx-bot-test" className="sx-bot-preview" aria-label={`Сценарий бота · ${bot.channel}`}>
        <header className="sx-bot-header">
          <span className="sx-bot-avatar"><Bot size={24} aria-hidden="true" /></span>
          <div className="sx-bot-identity">
            <h2>{bot.name || 'Ваш бот'}</h2>
            <p>{bot.channel} · предпросмотр</p>
          </div>
          {request && (
            <button type="button" className="sx-bot-reset" onClick={() => setSelection(null)}>
              <ArrowLeft size={16} aria-hidden="true" /> К началу
            </button>
          )}
        </header>
        <div className="sx-bot-thread">
          <section className="sx-bot-opening" aria-label="Приветствие" data-review-block="welcome">
            {annotations?.('welcome')}
            <p className="sx-bot-bubble">{bot.welcome || 'Здесь будет приветствие.'}</p>
          </section>
          <div className="sx-bot-exchange" aria-live="polite" aria-atomic="true">
            {request && (
              <>
                <p className="sx-bot-bubble sx-bot-bubble-user"><span className="sx-bot-sr-only">Ваш выбор: </span>{request}</p>
                <p className="sx-bot-bubble">{reply || 'Здесь будет ответ бота.'}</p>
              </>
            )}
          </div>
          <section className="sx-bot-choices" aria-label="Кнопки бота" data-review-block="actions">
            {annotations?.('actions')}
            <p>Попробуйте выбрать действие</p>
            {bot.actions.length ? (
              <div className="sx-bot-choice-grid">
                {bot.actions.map((item, index) => (
                  <button key={index} type="button" aria-pressed={selection === index} onClick={() => tryAction(index)}>
                    <span>{item.label || `Действие ${index + 1}`}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : <p className="sx-bot-empty">Добавьте кнопку в настройках, чтобы проверить ответ.</p>}
          </section>
          <section className="sx-bot-handoff" aria-label="Связь с человеком" data-review-block="handoff">
            {annotations?.('handoff')}
            <button type="button" aria-pressed={handoff} onClick={() => tryAction('handoff')}>
              <Headphones size={17} aria-hidden="true" />
              Связаться с человеком
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </section>
        </div>
        <footer className="sx-bot-footer">
          <MessageCircle size={16} aria-hidden="true" />
          <span>Тестовый диалог в студии. <span role="status">{tested ? 'Все ответы проверены.' : `Проверено ${checked.length} из ${total} кнопок.`}</span></span>
        </footer>
      </article>
      <section className="sx-bot-next" id="sx-bot-connect">
        <h2>Подключение · {bot.channel}</h2>
        <p>{platform.setup}</p>
        <a className="sx-button sx-button-quiet" href={platform.link} target="_blank" rel="noreferrer">{platform.label}<ArrowUpRight size={16} aria-hidden="true" /></a>
        <p>{platform.connection}</p>
        {bot.channel === 'ВКонтакте' && bot.actions.some(item => item.label.trim().length > 40) && <p>В чате ВКонтакте подписи длиннее 40 символов будут сокращены.</p>}
        <a className="sx-bot-docs" href={platform.docs} target="_blank" rel="noreferrer">Документация платформы<ArrowUpRight size={15} aria-hidden="true" /></a>
        <div className="sx-bot-transfer">
          <button type="button" className="sx-button sx-button-accent" disabled={!complete} onClick={() => downloadBot(bot)}><Download size={16} aria-hidden="true" /> Скачать бота</button>
          {onSupport && <button type="button" className="sx-button sx-button-quiet" onClick={onSupport}>Помощь с подключением</button>}
        </div>
        {!complete && <p>Заполните приветствие, ответы и текст для связи с человеком, чтобы скачать бота.</p>}
      </section>
      <section className="sx-bot-next" id="sx-bot-launch">
        <h2>Запуск в мессенджере</h2>
        <ol className="sx-bot-launch-steps">
          <li>Установите Node.js 22 или новее и откройте терминал в папке с файлом <code>{runtime.filename}</code>.</li>
          <li>Проверьте сценарий без токена командой <code>{runtime.command} --demo</code>.</li>
          <li>Создайте рядом файл <code>.env</code>. Запишите по одной переменной на строку в формате <code>ИМЯ=значение</code>, используя <code>{runtime.variables}</code>. Запустите <code>{runtime.launchCommand}</code>. Храните файл с токеном у себя.</li>
        </ol>
        {bot.channel === 'MAX' && <p>Long Poll в MAX предназначен для теста. Для постоянной работы направьте публичный HTTPS-адрес на порт Node.js (по умолчанию 3000). Укажите MAX_WEBHOOK_URL и MAX_WEBHOOK_SECRET в окружении. При запуске бот зарегистрирует webhook.</p>}
        <p>{platform.checks}</p>
      </section>
    </div>
  )
}

type BotFieldsProps = {
  bot: StudioBot
  onChange: (bot: StudioBot) => void
  onTest?: () => void
}

export function BotFields({ bot, onChange, onTest }: BotFieldsProps) {
  function updateAction(index: number, patch: Partial<StudioBot['actions'][number]>) {
    onChange({ ...bot, actions: bot.actions.map((item, position) => position === index ? { ...item, ...patch } : item) })
  }

  return (
    <section className="sx-fields sx-bot-fields" aria-label="Настройки бота">
      <div className="sx-panel-intro">
        <h2>Сценарий бота</h2>
        <p>Напишите приветствие и настройте, что произойдёт при нажатии каждой кнопки.</p>
        {onTest && <button type="button" className="sx-button sx-button-quiet sx-bot-test-button" onClick={onTest}>Проверить в чате <ArrowRight size={16} aria-hidden="true" /></button>}
      </div>
      <label className="sx-field">
        <span>Название бота</span>
        <input value={bot.name} maxLength={80} onChange={event => onChange({ ...bot, name: event.target.value })} />
      </label>
      <label className="sx-field">
        <span>Мессенджер</span>
        <select value={bot.channel} onChange={event => {
          const channel = botChannels.find(item => item === event.target.value)
          if (channel) onChange({ ...bot, channel })
        }}>
          {botChannels.map(channel => <option key={channel}>{channel}</option>)}
        </select>
      </label>
      <label className="sx-field">
        <span>Приветствие</span>
        <textarea value={bot.welcome} maxLength={900} rows={4} onChange={event => onChange({ ...bot, welcome: event.target.value })} />
      </label>
      <div className="sx-list-editor">
        <div className="sx-panel-intro">
          <h3>Кнопки и ответы</h3>
          <p>Например, «Посмотреть меню» или «Узнать условия доставки».</p>
        </div>
        {bot.actions.map((item, index) => (
          <fieldset key={index} className="sx-item-editor">
            <legend>Кнопка {index + 1}</legend>
            <label className="sx-field">
              <span>Текст кнопки</span>
              <input value={item.label} maxLength={bot.channel === 'ВКонтакте' ? 40 : 60} onChange={event => updateAction(index, { label: event.target.value })} />
            </label>
            <label className="sx-field">
              <span>Ответ на нажатие</span>
              <textarea value={item.reply} maxLength={900} rows={3} onChange={event => updateAction(index, { reply: event.target.value })} />
            </label>
            <button className="sx-bot-remove" type="button" onClick={() => onChange({ ...bot, actions: bot.actions.filter((_, position) => position !== index) })}>
              <Trash2 size={15} aria-hidden="true" /> Удалить кнопку {index + 1}
            </button>
          </fieldset>
        ))}
        <button className="sx-button sx-button-quiet sx-bot-add" type="button" disabled={bot.actions.length >= 10} onClick={() => onChange({ ...bot, actions: [...bot.actions, { label: 'Новая кнопка', reply: '' }] })}>
          <Plus size={17} aria-hidden="true" /> Добавить кнопку
        </button>
      </div>
      <label className="sx-field">
        <span>Ответ при обращении к человеку</span>
        <textarea value={bot.handoff} maxLength={900} rows={3} onChange={event => onChange({ ...bot, handoff: event.target.value })} />
      </label>
    </section>
  )
}
