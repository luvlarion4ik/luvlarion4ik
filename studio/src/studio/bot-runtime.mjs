import { timingSafeEqual } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'

const buttons = [
  ...scenario.actions.map((action, index) => ({ ...action, id: 'action-' + index })),
  { id: 'handoff', label: 'Связаться с человеком', reply: scenario.handoff },
]
const replies = new Map(buttons.map(button => [button.id, button.reply]))
const rows = buttons.filter((_, index) => index % 2 === 0).map((_, index) => buttons.slice(index * 2, index * 2 + 2))

function credential(name) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error('Задайте переменную окружения ' + name + '.')
  return value
}

async function apiRequest(url, options, name, timeout = 45_000) {
  let response
  try {
    response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeout) })
  } catch {
    throw new Error(name + ': ошибка соединения. Проверьте сеть и доверенные сертификаты.')
  }
  if (!response.ok) throw new Error(name + ': HTTP ' + response.status)
  try {
    return await response.json()
  } catch {
    throw new Error(name + ': API вернул ответ в неожиданном формате.')
  }
}

function postJson(body, headers) {
  return { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

async function poll(next) {
  console.log('Запущен обработчик «' + scenario.name + '». Для остановки нажмите Ctrl+C.')
  while (true) {
    try {
      await next()
    } catch (error) {
      console.error(error.message)
      await sleep(3000)
    }
  }
}

async function deliver(handle) {
  try {
    await handle()
  } catch (error) {
    console.error('Событие пропущено: ' + error.message)
  }
}

async function respond(action, send) {
  const answer = action ? replies.get(action) : scenario.welcome
  if (answer) await send(answer, !action)
}

async function telegram() {
  const token = credential('TELEGRAM_BOT_TOKEN')
  async function call(method, body) {
    const data = await apiRequest('https://api.telegram.org/bot' + token + '/' + method, postJson(body), method)
    if (!data.ok) throw new Error(method + ': ошибка Telegram API (' + data.error_code + ')')
    return data.result
  }
  await call('getMe', {})
  const webhook = await call('getWebhookInfo', {})
  if (webhook.url) throw new Error('Для этого бота уже настроен webhook. Отключите его перед запуском опроса.')
  const keyboard = { inline_keyboard: rows.map(row => row.map(button => ({ text: button.label, callback_data: button.id }))) }
  let offset = 0
  return poll(async () => {
    const updates = await call('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] })
    for (const update of updates) {
      const callback = update.callback_query
      const chat = (callback?.message ?? update.message)?.chat
      if (callback) await deliver(() => call('answerCallbackQuery', { callback_query_id: callback.id }))
      if (chat?.type === 'private' && !update.message?.from?.is_bot) {
        await deliver(() => respond(callback?.data, (text, isMenu) => call('sendMessage', {
          chat_id: chat.id, text, ...(isMenu ? { reply_markup: keyboard } : {}),
        })))
      }
      offset = update.update_id + 1
    }
  })
}

async function vk() {
  const token = credential('VK_BOT_TOKEN')
  const groupId = credential('VK_GROUP_ID')
  if (!/^[1-9][0-9]*$/.test(groupId)) throw new Error('VK_GROUP_ID должен быть числовым ID сообщества.')
  async function call(method, fields) {
    const body = new URLSearchParams({ ...fields, access_token: token, v: '5.199' })
    const data = await apiRequest('https://api.vk.com/method/' + method, { method: 'POST', body }, method)
    if (data.error) throw new Error(method + ': ошибка VK API (' + data.error.error_code + ')')
    return data.response
  }
  const serverInfo = () => call('groups.getLongPollServer', { group_id: groupId })
  let server = await serverInfo()
  const keyboard = JSON.stringify({
    one_time: false,
    buttons: rows.map(row => row.map(button => ({
      color: 'primary',
      action: {
        type: 'text',
        label: button.label.length > 40 ? button.label.slice(0, 39).toWellFormed() + '…' : button.label,
        payload: JSON.stringify({ studioAction: button.id }),
      },
    }))),
  })
  return poll(async () => {
    const url = new URL(server.server)
    if (!/^https:\/\/(?:[a-z0-9-]+\.)*vk\.(?:com|ru)$/.test(url.origin) || url.username || url.password) {
      throw new Error('VK вернул неожиданный адрес Long Poll.')
    }
    url.search = new URLSearchParams({ act: 'a_check', key: server.key, ts: server.ts, wait: '25' })
    const batch = await apiRequest(url, {}, 'VK Long Poll')
    if (batch.failed === 1) {
      server.ts = batch.ts
      return
    }
    if (batch.failed === 2 || batch.failed === 3) {
      const fresh = await serverInfo()
      server = batch.failed === 2 ? { ...fresh, ts: server.ts } : fresh
      return
    }
    if (batch.failed) throw new Error('VK Long Poll: код ошибки ' + batch.failed)
    for (const update of batch.updates) {
      const message = update.object?.message
      if (update.type !== 'message_new' || !message || message.from_id <= 0 || message.peer_id !== message.from_id) continue
      let action
      try {
        action = JSON.parse(message.payload)?.studioAction
      } catch {
        action = undefined
      }
      const eventKey = String(update.event_id ?? message.id)
      const randomId = [...eventKey].reduce((hash, character) => Math.imul(hash, 31) + character.charCodeAt(0) | 0, 17)
      await deliver(() => respond(action, (text, isMenu) => call('messages.send', {
        peer_id: message.peer_id, random_id: randomId || 1, message: text, ...(isMenu ? { keyboard } : {}),
      })))
    }
    server.ts = batch.ts
  })
}

async function max() {
  const token = credential('MAX_BOT_TOKEN')
  const origin = 'https://platform-api2.max.ru'
  const headers = { Authorization: token }
  const keyboard = [{
    type: 'inline_keyboard',
    payload: { buttons: rows.map(row => row.map(button => ({ type: 'callback', text: button.label, payload: button.id }))) },
  }]
  const updateTypes = ['bot_started', 'message_created', 'message_callback']
  async function call(path, options, timeout) {
    const data = await apiRequest(origin + path, options, 'MAX ' + path.split('?')[0], timeout)
    if (data.success === false) throw new Error('MAX ' + path.split('?')[0] + ': запрос отклонён.')
    return data
  }

  await call('/me', { headers })

  async function handle(update) {
    const callback = update.callback
    const recipient = update.message?.recipient
    if (recipient?.chat_type && recipient.chat_type !== 'dialog') return
    if (update.message?.sender?.is_bot && !callback) return
    const userId = callback?.user?.user_id ?? update.user?.user_id ?? update.message?.sender?.user_id
    if (!userId) return
    if (callback) {
      const answer = replies.get(callback.payload)
      const query = new URLSearchParams({ callback_id: callback.callback_id })
      await call('/answers?' + query, postJson(answer ? { message: { text: answer, attachments: keyboard } } : {}, headers), 15_000)
    } else if (update.update_type === 'bot_started' || update.update_type === 'message_created') {
      const query = new URLSearchParams({ user_id: userId })
      await respond(undefined, text => call('/messages?' + query, postJson({ text, attachments: keyboard }, headers), 15_000))
    }
  }

  if (process.env.MAX_WEBHOOK_URL) {
    const serve = await maxWebhook(handle)
    try {
      await call('/subscriptions', postJson({
        url: serve.url.toString(), update_types: updateTypes, secret: serve.secret,
      }, headers))
    } catch (error) {
      serve.server.close()
      throw error
    }
    console.log('Подписка MAX Webhook настроена. Для остановки нажмите Ctrl+C.')
    return
  }

  const { subscriptions } = await call('/subscriptions', { headers })
  if (subscriptions?.length) throw new Error('Для бота уже настроен webhook. Отключите подписку перед тестом через Long Poll.')
  let marker
  return poll(async () => {
    const query = new URLSearchParams({ timeout: '25', types: updateTypes.join(',') })
    if (marker != null) query.set('marker', marker)
    const batch = await call('/updates?' + query, { headers })
    for (const update of batch.updates) await deliver(() => handle(update))
    marker = batch.marker
  })
}

async function maxWebhook(handle) {
  const url = new URL(credential('MAX_WEBHOOK_URL'))
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash) {
    throw new Error('MAX_WEBHOOK_URL должен быть публичным HTTPS-адресом на порту 443.')
  }
  const secret = credential('MAX_WEBHOOK_SECRET')
  if (!/^[A-Za-z0-9-]{16,256}$/.test(secret)) {
    throw new Error('MAX_WEBHOOK_SECRET должен содержать от 16 до 256 латинских букв, цифр и дефисов.')
  }
  const key = Buffer.from(secret)
  const port = Number(process.env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Укажите корректное значение PORT.')

  const server = createServer({ requestTimeout: 10_000 }, async (request, response) => {
    if (request.method !== 'POST' || request.url !== url.pathname) {
      response.writeHead(404).end()
      return
    }
    const supplied = Buffer.from(request.headers['x-max-bot-api-secret'] ?? '')
    if (supplied.length !== key.length || !timingSafeEqual(supplied, key)) {
      response.writeHead(403).end()
      return
    }

    const chunks = []
    let size = 0
    let update
    try {
      for await (const chunk of request) {
        size += chunk.length
        if (size > 256_000) {
          response.writeHead(413).end()
          return
        }
        chunks.push(chunk)
      }
      update = JSON.parse(Buffer.concat(chunks).toString())
      if (!update || typeof update.update_type !== 'string') throw new Error('Некорректное событие.')
    } catch {
      response.writeHead(400).end()
      return
    }

    try {
      await handle(update)
      response.writeHead(200).end()
    } catch (error) {
      console.error(error.message)
      response.writeHead(503).end()
    }
  })

  server.listen(port)
  await once(server, 'listening')
  return { server, url, secret }
}

async function demo() {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity })
  console.log(scenario.welcome)
  buttons.forEach((button, index) => console.log((index + 1) + '. ' + button.label))
  console.log('Введите номер кнопки. Для выхода нажмите Ctrl+C.')
  for await (const line of input) {
    const choice = buttons[Number(line.trim()) - 1]
    console.log(choice?.reply ?? 'Выберите номер кнопки из меню.')
  }
}

const start = { Telegram: telegram, ВКонтакте: vk, MAX: max }
try {
  if (process.argv.includes('--demo')) await demo()
  else await start[scenario.channel]()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
