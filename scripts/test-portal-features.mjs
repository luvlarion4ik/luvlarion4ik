import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { portalBotLink } from '../content/profile.mjs';

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}

async function port() {
  const socket = createServer();
  const number = await listen(socket);
  await new Promise(resolve => socket.close(resolve));
  return number;
}

async function until(check, description) {
  for (let i = 0; i < 200; i++) {
    const result = await check();
    if (result) return result;
    await delay(30);
  }
  assert.fail('Timed out waiting for ' + description);
}

const checksum = bytes => createHash('sha256').update(bytes).digest('hex');

test('portal profile login, requests and Telegram menu', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'devlarion-features-'));
  const updates = [], messages = [], commandSets = [];
  let updateId = 0;
  const bot = createServer(async (req, res) => {
    const method = req.url.split('/').at(-1);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    const body = method === 'sendPhoto' ? null : JSON.parse(raw.toString() || '{}');
    let result, rejected;
    if (method === 'getMe') result = { username: 'fixture_bot' };
    if (method === 'getWebhookInfo') result = { url: '' };
    if (method === 'getUpdates') { await delay(20); result = updates.splice(0); }
    if (method === 'sendMessage' || method === 'editMessageText') {
      messages.push({ ...body, method });
      const icons = body.reply_markup?.inline_keyboard?.flat().some(button => button.icon_custom_emoji_id);
      if (body.chat_id === 4297 && icons) rejected = 'Bad Request: BUTTON_ICON_INVALID';
      if (body.chat_id === 4298 && body.text.includes('<tg-emoji')) rejected = 'Bad Request: cannot parse entities: invalid tg-emoji';
      if (body.chat_id === 4299) return res.destroy();
      result = { message_id: messages.length };
    }
    if (method === 'answerCallbackQuery' || method === 'setMyCommands') result = true;
    if (method === 'setMyCommands') commandSets.push(body);
    if (method === 'sendPhoto') {
      const form = await new Response(raw, { headers: { 'Content-Type': req.headers['content-type'] } }).formData();
      const photo = form.get('photo');
      const chatId = Number(form.get('chat_id'));
      messages.push({
        method, chat_id: chatId, caption: form.get('caption'),
        photo: checksum(Buffer.from(await photo.arrayBuffer())),
      });
      if (chatId !== 4243) result = { message_id: messages.length };
      if (chatId === 4296 && String(form.get('caption')).includes('<tg-emoji')) rejected = 'Bad Request: cannot parse entities: invalid tg-emoji';
    }
    if (rejected) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error_code: 400, description: rejected }));
    }
    res.writeHead(result ? 200 : 400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: Boolean(result), result }));
  });
  let processHandle;
  t.after(async () => {
    if (processHandle && processHandle.exitCode === null && !processHandle.signalCode) {
      const exited = once(processHandle, 'exit');
      processHandle.kill();
      await exited;
    }
    bot.closeAllConnections();
    await new Promise(resolve => bot.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });

  const botPort = await listen(bot);
  const clientPort = await port(), adminPort = await port();
  const origin = 'http://127.0.0.1:' + clientPort;
  const account = origin + '/account/';
  const admin = 'http://127.0.0.1:' + adminPort + '/account/admin/';
  const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/605.1.15';
  const fixture = {
    clients: [{ id: 'abcd', name: 'Existing client', company: 'Studio', tgId: '1002', tgUsername: 'old_handle' }],
    projects: [{ id: 'c0ffee', clientId: 'abcd', title: 'Private project', stages: [], files: [], estimates: [], invoices: [], messages: [] }],
    pending: [{ tgId: '1001', username: 'new_client' }],
  };
  await writeFile(join(dir, 'data.json'), JSON.stringify(fixture));
  const start = async (emoji = {}) => {
    processHandle = spawn(process.execPath, [fileURLToPath(new URL('../portal/server.mjs', import.meta.url))], {
      env: { ...process.env, PORTAL_OWNER_TG: '999', PORTAL_DATA: dir, PORTAL_PORT: String(clientPort), PORTAL_ADMIN_PORT: String(adminPort),
        PORTAL_DEV: '1', PORTAL_ORIGIN: origin, TELEGRAM_BOT_TOKEN: '10:fixture', TELEGRAM_BOT_USERNAME: 'fixture_bot',
        TELEGRAM_API_BASE: 'http://127.0.0.1:' + botPort, PORTAL_TG_EMOJI: JSON.stringify(emoji) },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let log = '';
    processHandle.stdout.on('data', chunk => { log += chunk; });
    await until(() => log.includes('portal bot connected'), 'bot connection');
  };
  await start();
  const post = (endpoint, body, cookie = '', site = origin) => fetch(account + 'api/login/' + endpoint, {
    method: 'POST', headers: { origin: site, cookie, 'user-agent': ua, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const me = cookie => fetch(account + 'api/me', { headers: { cookie } });
  const session = response => {
    const set = response.headers.getSetCookie().find(value => value.startsWith('dl_portal='));
    assert.match(set || '', /HttpOnly/);
    return set.split(';')[0];
  };
  async function challenge(mode) {
    const response = await fetch(account + '?mode=' + mode, { headers: { 'user-agent': ua } });
    assert.equal(response.status, 200);
    const html = await response.text();
    const payload = /https:\/\/t\.me\/fixture_bot\?start=(dl_[\w-]{32})/.exec(html)?.[1];
    assert.ok(payload);
    const cookie = response.headers.getSetCookie()[0];
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    return { cookie: cookie.split(';')[0], payload };
  }
  function message(user, text, username, language_code, extra = {}) {
    updates.push({ update_id: ++updateId, message: { chat: { id: user, type: 'private' },
      from: { id: user, first_name: 'Fixture', username, language_code }, text, ...extra } });
  }
  function callback(user, data, language_code, chat = { id: user, type: 'private' }) {
    updates.push({ update_id: ++updateId, callback_query: { id: 'q' + updateId,
      from: { id: user, first_name: 'Fixture', language_code }, data, message: { message_id: 7, chat },
    } });
  }
  const buttons = item => item.reply_markup?.inline_keyboard?.flat() ?? [];
  const since = (before, user, match, description) => until(() => messages.slice(before)
    .find(message => message.chat_id === user && match(message)), description);
  async function code(ch, user, username, language, kind) {
    const before = messages.length;
    message(user, '/start ' + ch.payload, username, language);
    const notification = await until(() => messages.slice(before).find(msg =>
      msg.chat_id === user && msg.reply_markup?.inline_keyboard[0][0].copy_text), 'one-time code');
    const digits = notification.reply_markup.inline_keyboard[0][0].copy_text.text;
    assert.match(digits, /^\d{8}$/);
    for (const label of ['<code>' + digits + '</code>', 'iPhone', 'Safari', '<code>' + user + '</code>']) assert.ok(notification.text.includes(label));
    if (kind) {
      assert.ok(notification.text.includes(kind));
      assert.match(notification.text, /Device · iPhone/);
      assert.equal(buttons(notification)[0].text.replace(/^🔑 /u, ''), 'Copy code');
    }
    return digits;
  }

  const register = await challenge('register');
  const first = await code(register, 1001, 'new_client');
  const password = 'Абвгде';
  const cookie = session(await post('register', { code: first, password }, register.cookie));
  const api = (path, data, site = origin) => fetch(account + path, { method: 'POST', headers: { origin: site, cookie, 'content-type': 'application/json' }, body: JSON.stringify(data) });

  // Новый пользователь получает ссылки для приветственного экрана.
  const fresh = await (await me(cookie)).json();
  assert.deepEqual(fresh.projects, []);
  assert.ok(fresh.links.shop && fresh.links.bot);
  assert.equal(fresh.client.login, '');

  // Свой логин: проверка формата, занятости и вход по нему.
  assert.equal((await api('api/profile', { login: '1x' })).status, 422);
  assert.equal((await api('api/profile', { login: 'old_handle' })).status, 409);
  assert.equal((await api('api/profile', { login: 'anna_sever' }, 'https://elsewhere.invalid')).status, 403);
  const saved = await api('api/profile', { login: '@Anna_Sever', name: 'Анна', company: 'Север' });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).client.login, 'anna_sever');
  assert.equal((await post('password', { identifier: 'anna_sever', password })).status, 200);
  assert.equal((await post('password', { identifier: 'ANNA_SEVER', password })).status, 200);
  for (const id of ['@new_client', 'new_client', ' https://t.me/new_client/ ', 't.me/New_Client', '1001', '@1001']) assert.equal((await post('password', { identifier: id, password })).status, 200, id);
  assert.equal((await post('password', { identifier: 'anna_sever', password: 'wrong' })).status, 401);

  // Заявка из кабинета сразу становится проектом клиента.
  assert.equal((await api('api/requests', { topic: 'Сайт', text: 'коротко' })).status, 422);
  const req = await api('api/requests', { topic: 'Сайт', text: 'Нужен сайт с каталогом и заявками в Telegram.', budget: 'до 150 000 ₽' });
  assert.equal(req.status, 200);
  const project = (await req.json()).project;
  assert.equal(project.status, 'brief');
  assert.equal(project.stages[0].state, 'active');
  assert.equal((await api('api/requests', { topic: 'Бот', text: 'Ещё одна заявка сразу следом.' })).status, 429);
  const after = await (await me(cookie)).json();
  assert.equal(after.projects.length, 1);
  assert.equal(after.client.login, 'anna_sever');

  // Админ сохраняет проект: клиенту приходит уведомление; клиент согласует смету.
  const state0 = await (await fetch(admin + 'api/state')).json();
  const clientId = state0.clients.find(c => c.tgId === '1001').id;
  const beforeMsgs = messages.length;
  const saved1 = await fetch(admin + 'api/projects', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ clientId, title: 'Сайт клиники', status: 'design', stages: [{ title: 'Дизайн', state: 'active' }], estimates: [{ title: 'Смета v1', amount: 100000, status: 'sent' }], invoices: [{ number: '7', amount: 50000, status: 'unpaid' }] }) });
  assert.equal(saved1.status, 200);
  const notice = await until(() => messages.slice(beforeMsgs).find(m => m.chat_id === 1001 && /Смета v1/.test(m.text) && /счёт № 7/.test(m.text)), 'client notification');
  assert.ok(notice.reply_markup.inline_keyboard[0][0].url.includes('/account/'));
  const proj = (await (await me(cookie)).json()).projects.find(x => x.title === 'Сайт клиники');
  const decide = d => fetch(account + 'api/projects/' + proj.id + '/estimates/0', { method: 'POST', headers: { origin, cookie, 'content-type': 'application/json' }, body: JSON.stringify(d) });
  assert.equal((await decide({ decision: 'maybe' })).status, 422);
  const ok = await decide({ decision: 'approved' });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).project.estimates[0].status, 'approved');
  assert.equal((await decide({ decision: 'declined' })).status, 409);

  // Загрузка файла клиентом и история проекта.
  const upload = (name, body, site = origin) => fetch(account + 'upload/' + proj.id + '?name=' + encodeURIComponent(name), { method: 'PUT', headers: { origin: site, cookie }, body });
  assert.equal((await upload('brief.pdf', 'x', 'https://elsewhere.invalid')).status, 403);
  assert.equal((await upload('run.exe', 'x')).status, 415);
  assert.equal((await upload('empty.txt', '')).status, 422);
  const beforeUp = messages.length;
  const up = await upload('ТЗ клиники.pdf', 'PDF-данные');
  assert.equal(up.status, 200);
  const upProject = (await up.json()).project;
  const mine = upProject.files.find(f => f.byClient);
  assert.equal(mine.title, 'ТЗ клиники.pdf');
  assert.equal(await (await fetch(origin + mine.href.replace(/^https?:\/\/[^/]+/, ''), { headers: { cookie } })).text(), 'PDF-данные');
  assert.ok(upProject.history.some(e => e.who === 'client' && /ТЗ клиники/.test(e.text)));
  assert.ok(upProject.history.some(e => e.who === 'client' && /согласована/i.test(e.text)));
  assert.ok(upProject.history.some(e => e.who === 'studio'));
  await until(() => messages.slice(beforeUp).find(m => String(m.chat_id) === '999' && /Загружен файл/.test(m.text)), 'owner upload notification');

  // Короткая форма заявки с сайта.
  const lead = (data, site = origin) => fetch(account + 'api/lead', { method: 'POST', headers: { origin: site, 'content-type': 'application/json' }, body: JSON.stringify(data) });
  assert.equal((await lead({ name: 'Анна' })).status, 422);
  assert.equal((await lead({ name: 'Анна', contact: '@anna' }, 'https://elsewhere.invalid')).status, 403);
  assert.equal((await lead({ name: 'Анна', contact: '@anna', text: 'Нужен бот', page: '/ru/' })).status, 200);
  assert.match(await readFile(join(dir, 'leads.jsonl'), 'utf8'), /"contact":"@anna"/);

  // Меню бота и кнопки.
  const before = messages.length;
  message(1001, '/menu', 'new_client');
  const menu = await until(() => messages.slice(before).find(m => m.chat_id === 1001 && m.reply_markup?.inline_keyboard?.flat().some(b => b.callback_data === 'projects')), 'bot menu');
  assert.ok(menu.text.includes('anna_sever'));
  assert.ok(!messages.slice(before).some(m => m.chat_id === 1001 && m.method === 'sendPhoto'));
  updates.push({ update_id: ++updateId, callback_query: { id: 'q1', from: { id: 1001, first_name: 'Fixture' }, data: 'projects', message: { message_id: 7, chat: { id: 1001, type: 'private' } } } });
  const list = await until(() => messages.find(m => m.method === 'editMessageText' && m.text.includes('Заявка: Сайт')), 'projects callback');
  assert.equal(list.message_id, 7);
  updates.push({ update_id: ++updateId, callback_query: { id: 'q2', from: { id: 1001, first_name: 'Fixture' }, data: 'invoices', message: { message_id: 7, chat: { id: 1001, type: 'private' } } } });
  await until(() => messages.find(m => m.method === 'editMessageText' && m.text.includes('№ 7')), 'invoices callback');
  // Выход на всех устройствах.
  const extra = session(await post('password', { identifier: 'anna_sever', password }));
  assert.equal((await fetch(account + 'api/logout-all', { method: 'POST', headers: { origin, cookie: extra } })).status, 200);
  assert.equal((await me(extra)).status, 401);
  assert.equal((await me(cookie)).status, 401);

  // Незарегистрированный пользователь получает кнопку регистрации.
  const stranger = messages.length;
  message(4242, '/start', 'stranger');
  const welcome = await until(() => messages.slice(stranger).find(m => m.chat_id === 4242 && m.method === 'sendMessage'), 'stranger menu');
  assert.ok(welcome.reply_markup.inline_keyboard.flat().some(b => b.url?.includes('mode=register')));
  assert.ok(buttons(welcome).some(button => button.callback_data === 'language'));
  const welcomeBanner = messages.slice(stranger).find(m => m.chat_id === 4242 && m.method === 'sendPhoto');
  assert.equal(welcomeBanner?.caption, '<b>Devlarion</b> · сайты, боты и корпоративный ИИ');
  assert.equal(welcomeBanner.photo, checksum(await readFile(new URL('../portal/banner.jpg', import.meta.url))));

  const client = messages.length;
  message(1001, '/start', 'new_client');
  const clientMenu = await until(() => messages.slice(client).find(m => m.chat_id === 1001 && m.method === 'sendMessage'), 'client start menu');
  assert.deepEqual(clientMenu.reply_markup, menu.reply_markup);
  const clientBanner = messages.slice(client).find(m => m.chat_id === 1001 && m.method === 'sendPhoto');
  assert.equal(clientBanner?.caption, '<b>Личный кабинет Devlarion</b>');
  assert.equal(clientBanner.photo, checksum(await readFile(new URL('../portal/banner-account.jpg', import.meta.url))));
  assert.notEqual(clientBanner.photo, welcomeBanner.photo);

  const rejected = messages.length;
  message(4243, '/start', 'photo_rejected');
  const fallback = await until(() => messages.slice(rejected).find(m => m.chat_id === 4243 && m.method === 'sendMessage'), 'text menu after photo rejection');
  assert.equal(messages.slice(rejected).filter(m => m.chat_id === 4243 && m.method === 'sendPhoto').length, 1);
  assert.deepEqual(fallback.reply_markup, welcome.reply_markup);

  // Marketing menu links open the welcome flow, including when a map prompt is open.
  for (const [user, lang, profile, menuText, banner] of [
    [4250, 'ru', 'en-US', 'Зарегистрируйтесь', 'banner.jpg'],
    [4251, 'en', 'ru-RU', 'Create an account', 'banner-en.jpg'],
  ]) {
    const url = new URL(portalBotLink(lang));
    const payload = url.searchParams.get('start');
    assert.equal(url.pathname, '/devlarion_ai');
    assert.equal(payload, 'menu_' + lang);
    assert.equal(new URL(portalBotLink(lang, 'map')).searchParams.get('start'), 'map_' + lang);
    const beforeEntry = messages.length;
    message(user, '/start ' + payload, 'web_visitor', profile, {
      reply_to_message: { text: 'Describe the business in one message', from: { is_bot: true } },
    });
    const entry = await since(beforeEntry, user,
      item => item.text?.includes(menuText) && buttons(item).some(button => button.callback_data === 'settings'), 'localized web menu');
    assert.ok(!entry.reply_markup.force_reply);
    assert.equal(messages.slice(beforeEntry).find(item => item.chat_id === user && item.method === 'sendPhoto')?.photo,
      checksum(await readFile(new URL('../portal/' + banner, import.meta.url))));
    const followUp = messages.length;
    message(user, '/menu', 'web_visitor', profile);
    await since(followUp, user, item => item.text?.includes(menuText), 'web language default persists into later menus');
  }

  // Default from the Telegram profile and manual override on a guest.
  const enLinked = messages.length;
  message(1002, '/start', 'old_handle', 'en-US');
  const enMenu = await since(enLinked, 1002, item => item.text?.includes('Sign-in name'), 'English client menu');
  assert.equal(messages.slice(enLinked).find(item => item.method === 'sendPhoto')?.photo,
    checksum(await readFile(new URL('../portal/banner-account-en.jpg', import.meta.url))));
  assert.equal(buttons(enMenu).find(item => item.url?.includes('/shop/')).url, 'https://devlarion.com/shop/');
  assert.equal(buttons(enMenu).find(item => item.text === '📖 About the account').url, 'https://devlarion.com/cabinet/');
  assert.ok(buttons(enMenu).some(item => item.url === account));
  assert.ok(commandSets.some(set => set.language_code === 'en' && set.scope.type === 'all_private_chats'));

  const guest = 4244;
  const chooseLang = messages.length;
  message(guest, '/language', 'guest', 'ru-RU');
  await since(chooseLang, guest, item => buttons(item).some(button => button.callback_data === 'language_en'), 'guest language picker');
  callback(guest, 'language_en', 'ru-RU');
  const enGuest = await since(chooseLang, guest, item => item.text?.includes('Create an account to get started'), 'explicit English guest menu');
  assert.equal(messages.slice(chooseLang).find(item => item.method === 'sendPhoto')?.photo,
    checksum(await readFile(new URL('../portal/banner-en.jpg', import.meta.url))));
  assert.ok(buttons(enGuest).some(item => item.url === account + '?mode=register'));
  assert.ok(commandSets.some(set => set.scope.type === 'chat' && set.scope.chat_id === guest && set.commands.some(command => command.description === 'Choose a language')));

  const explicitEntry = messages.length;
  message(guest, '/start menu_ru', 'guest', 'ru-RU');
  await since(explicitEntry, guest, item => item.text?.includes('Create an account to get started'), 'web menu respects chosen language');
  assert.equal(messages.slice(explicitEntry).find(item => item.chat_id === guest && item.method === 'sendPhoto')?.photo,
    checksum(await readFile(new URL('../portal/banner-en.jpg', import.meta.url))));

  const settings = messages.length;
  message(guest, '/start settings', 'guest', 'ru-RU');
  await since(settings, guest, item => item.text?.includes('Create an account to manage project notifications'), 'guest settings');
  callback(guest, 'banner_off', 'ru-RU');
  await since(settings, guest, item => buttons(item).some(button => button.callback_data === 'banner_on'), 'welcome banner disabled');
  const noBanner = messages.length;
  message(guest, '/start', 'guest', 'ru-RU');
  await since(noBanner, guest, item => item.text?.includes('Hello'), 'guest start without a banner');
  assert.ok(!messages.slice(noBanner).some(item => item.method === 'sendPhoto'));

  const growth = messages.length;
  message(guest, '/start map_ru', 'guest', 'ru-RU');
  await since(growth, guest, item => item.text?.startsWith('Опишите бизнес одним сообщением'), 'explicit Russian Growth Map');
  callback(guest, 'map', 'ru-RU');
  const englishPrompt = await since(growth, guest, item => item.text?.startsWith('Describe the business in one message'), 'English Growth Map callback');
  message(guest, 'Coffee shop. Average ticket 600, about 400 orders per month. Customers use Google Maps.', 'guest', 'ru-RU',
    { reply_to_message: { text: englishPrompt.text, from: { is_bot: true } } });
  const englishResult = await since(growth, guest, item => item.text?.startsWith('Growth Map'), 'English Growth Map result');
  assert.ok(buttons(englishResult).some(button => button.web_app?.url.startsWith('https://devlarion.com/growth-map/')));
  message(4245, '/start map_en', 'map_visitor', 'ru-RU');
  await since(growth, 4245, item => item.text?.startsWith('Describe the business in one message'), 'explicit English Growth Map');

  const localizeClient = messages.length;
  callback(1001, 'language_en', 'ru-RU');
  await since(localizeClient, 1001, item => item.text?.includes('Sign-in name'), 'client language switch');
  message(1001, '/invoices', 'new_client', 'ru-RU');
  await since(localizeClient, 1001, item => item.text?.includes('No. 7') && item.text.includes('awaiting payment'), 'localized invoices');
  message(1001, '/projects', 'new_client', 'ru-RU');
  await since(localizeClient, 1001, item => item.text?.includes('Your projects') && item.text.includes('Design'), 'localized project status');
  const relogged = session(await post('password', { identifier: 'anna_sever', password }));
  await since(localizeClient, 1001, item => item.text?.includes('Signed in to your account'), 'security notification in chosen language');
  callback(1001, 'notify_off', 'ru-RU');
  await since(localizeClient, 1001, item => buttons(item).some(button => button.callback_data === 'notify_on'), 'notification disabled in bot');
  assert.equal((await (await me(relogged)).json()).client.notify, false);
  const mutedOffset = messages.length;
  await fetch(admin + 'api/projects/' + proj.id + '/messages', { method: 'POST', headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Synthetic muted reply' }),
  }).then(response => assert.equal(response.status, 200));
  message(1001, '/settings', 'new_client', 'ru-RU');
  await since(mutedOffset, 1001, item => buttons(item).some(button => button.callback_data === 'notify_on'), 'settings after muted reply');
  assert.ok(!messages.slice(mutedOffset).some(item => item.text?.includes('Synthetic muted reply')));

  callback(1001, 'notify_on', 'ru-RU');
  await since(localizeClient, 1001, item => buttons(item).some(button => button.callback_data === 'notify_off'), 'notification enabled in bot');
  assert.equal((await (await me(relogged)).json()).client.notify, true);
  const enNoticeOffset = messages.length;
  await fetch(admin + 'api/projects/' + proj.id + '/messages', { method: 'POST', headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Synthetic reply' }),
  }).then(response => assert.equal(response.status, 200));
  await since(enNoticeOffset, 1001, item => item.text?.includes('new reply from the team') && item.text.includes('Synthetic reply'), 'localized project notification');

  const beforeRestart = once(processHandle, 'exit');
  processHandle.kill();
  await beforeRestart;
  const verifiedShield = '4958900559139570572';
  const verifiedCheck = '5219899949281453881';
  const themedRoles = ['about', 'map', 'shop', 'key', 'account', 'lock', 'settings'];
  const themeIds = Object.fromEntries(['copper', 'sky', 'midnight'].map((theme, index) => [theme,
    Object.fromEntries(themedRoles.map((role, roleIndex) => [role, String(100000 + index * 100 + roleIndex)])),
  ]));
  await start({ ...themeIds, hello: verifiedCheck, folder: verifiedShield, globe: verifiedShield, accountBanner: verifiedShield, banner: verifiedCheck, certificate: verifiedCheck });
  const afterRestart = messages.length;
  message(guest, '/start', 'guest', 'ru-RU');
  await since(afterRestart, guest, item => item.text?.includes('Create an account to get started'), 'guest explicit locale after restart');
  assert.ok(!messages.slice(afterRestart).some(item => item.method === 'sendPhoto'));
  const rich = messages.length;
  message(1001, '/start', 'new_client', 'ru-RU');
  const richMenu = await since(rich, 1001, item => item.text?.includes('Sign-in name'), 'rich English account menu');
  assert.ok(richMenu.text.includes(`<tg-emoji emoji-id="${verifiedCheck}">`));
  assert.ok(buttons(richMenu).some(button => button.icon_custom_emoji_id === verifiedShield && button.text === 'Your projects'));
  assert.ok(messages.slice(rich).some(item => item.caption?.includes(`<tg-emoji emoji-id="${verifiedShield}">`) && item.caption.includes('Devlarion client account')));

  const accents = {
    'About the account': 'about', 'Growth Map': 'map', 'Services and equipment': 'shop',
    'Change password': 'key', 'Open account': 'account', 'Settings': 'settings',
  };
  function checkTheme(menu, theme) {
    for (const [label, role] of Object.entries(accents)) {
      assert.equal(buttons(menu).find(button => button.text === label)?.icon_custom_emoji_id, themeIds[theme][role], `${label} uses ${theme}`);
    }
  }
  checkTheme(richMenu, 'copper');
  const sky = messages.length;
  message(1001, '/start menu_ru_sky', 'new_client', 'ru-RU');
  checkTheme(await since(sky, 1001, item => item.text?.includes('Sign-in name'), 'website sky theme in English account'), 'sky');
  const themeSettings = messages.length;
  callback(1001, 'theme', 'ru-RU');
  const themePicker = await since(themeSettings, 1001, item => buttons(item).some(button => button.callback_data === 'theme_midnight'), 'theme picker');
  assert.ok(buttons(themePicker).some(button => button.text === '✓ Match website'));
  callback(1001, 'theme_copper', 'ru-RU');
  await since(themeSettings, 1001, item => item.text?.includes('Saved'), 'manual theme override');
  const overridden = messages.length;
  message(1001, '/start menu_en_midnight', 'new_client', 'ru-RU');
  checkTheme(await since(overridden, 1001, item => item.text?.includes('Sign-in name'), 'manual theme stays selected'), 'copper');
  callback(1001, 'theme_site', 'ru-RU');
  await since(overridden, 1001, item => item.text?.includes('Saved'), 'resume website theme');
  const midnight = messages.length;
  message(1001, '/menu', 'new_client', 'ru-RU');
  checkTheme(await since(midnight, 1001, item => item.text?.includes('Sign-in name'), 'latest website theme restores'), 'midnight');
  const mapTheme = messages.length;
  message(4245, '/start map_en_sky', 'themed_visitor', 'en');
  await since(mapTheme, 4245, item => item.reply_markup?.force_reply, 'themed map still opens its prompt');
  message(4245, '/menu', 'themed_visitor', 'en');
  const themedGuest = await since(mapTheme, 4245, item => item.text?.includes('Create an account to get started'), 'guest menu remembers map theme');
  assert.equal(buttons(themedGuest).find(button => button.text === 'Sign in')?.icon_custom_emoji_id, themeIds.sky.lock);

  const alerts = messages.length;
  const signin = await challenge('code');
  const signinCode = await code(signin, 1002, 'old_handle', 'en-US', 'Sign-in code');
  assert.equal((await post('verify', { code: signinCode }, signin.cookie)).status, 200);
  const newEnglishClient = await challenge('register');
  const newEnglishCode = await code(newEnglishClient, 4246, 'english_signup', 'en-US', 'Registration code');
  assert.equal((await post('register', { code: newEnglishCode, password: 'Synthetic registration' }, newEnglishClient.cookie)).status, 200);
  await since(alerts, 4246, item => item.text?.includes('Registration complete'), 'localized registration notification');
  const reset = await challenge('reset');
  const resetCode = await code(reset, 1001, 'new_client', 'ru-RU', 'Password reset code');
  assert.equal((await post('reset', { code: resetCode, password: 'New portal pass' }, reset.cookie)).status, 200);
  await since(alerts, 1001, item => item.text?.includes('Password changed') && item.text.includes('Device'), 'localized reset notification');

  const certId = 'abcdefghijklmnop';
  await mkdir(join(dir, 'certs'), { recursive: true });
  await writeFile(join(dir, 'certs', certId + '.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jVfsAAAAASUVORK5CYII=', 'base64'));
  await writeFile(join(dir, 'certs', certId + '.png.json'), JSON.stringify({ name: 'Fixture & Test', code: 'DEMO-CODE' }));
  const cert = messages.length;
  message(guest, '/start cert_' + certId, 'guest', 'ru-RU');
  await since(cert, guest, item => item.caption?.includes('Devlarion Explorer Certificate') && item.caption.includes('Fixture &amp; Test')
    && item.caption.includes('DEMO-CODE'), 'localized certificate caption');

  for (const [user, missing] of [[4297, 'button'], [4298, 'text']]) {
    const offset = messages.length;
    message(user, '/menu', 'premium_test', 'en');
    const attempts = await until(() => {
      const sent = messages.slice(offset).filter(item => item.chat_id === user && item.method === 'sendMessage');
      return sent.length === 2 ? sent : null;
    }, missing + ' rejected then retried');
    assert.ok(attempts[0].text.includes('<tg-emoji'));
    assert.ok(buttons(attempts[0]).some(button => button.icon_custom_emoji_id));
    assert.equal(attempts[1].text.includes('<tg-emoji'), missing !== 'text');
    assert.equal(buttons(attempts[1]).some(button => button.icon_custom_emoji_id), missing !== 'button');
  }

  const photoRetry = messages.length;
  message(4296, '/start', 'photo_test', 'en');
  await since(photoRetry, 4296, item => item.text?.includes('Create an account to get started'), 'photo caption fallback menu');
  const photos = messages.slice(photoRetry).filter(item => item.chat_id === 4296 && item.method === 'sendPhoto');
  assert.equal(photos.length, 2);
  assert.match(photos[0].caption, /tg-emoji/);
  assert.doesNotMatch(photos[1].caption, /tg-emoji/);

  const ordinary = messages.length;
  callback(1001, 'emoji_off', 'ru-RU');
  const plainSettings = await since(ordinary, 1001, item => buttons(item).some(button => button.callback_data === 'emoji_on'), 'standard emoji setting');
  assert.doesNotMatch(plainSettings.text, /tg-emoji/);
  assert.ok(!buttons(plainSettings).some(button => button.icon_custom_emoji_id));

  const privateOnly = messages.length;
  message(4299, '/menu', 'transport_uncertain', 'en');
  message(7001, '/menu', 'group_member', 'en', { chat: { id: -5000, type: 'group' } });
  callback(7001, 'language_en', 'en', { id: 7001, type: 'group' });
  message(7002, '/emoji', 'visitor', 'en', {
    reply_to_message: { entities: [{ type: 'custom_emoji', custom_emoji_id: verifiedShield }] },
  });
  message(999, '/emoji', 'owner', 'en', {
    reply_to_message: { entities: [{ type: 'custom_emoji', custom_emoji_id: verifiedShield }] },
  });
  await since(privateOnly, 999, item => item.text?.includes(verifiedShield), 'owner-only custom emoji ID lookup');
  assert.equal(messages.slice(privateOnly).filter(item => item.chat_id === 4299).length, 1);
  assert.ok(!messages.slice(privateOnly).some(item => [7001, 7002, -5000].includes(item.chat_id)));
});
