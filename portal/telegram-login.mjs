import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { readFile } from 'node:fs/promises';
import { telegramCopy, telegramLocale } from './telegram-copy.mjs';
import * as growth from './bot-growth.mjs';

const START_WINDOW = 10 * 60_000;
const CODE_WINDOW = 5 * 60_000;
const ATTEMPTS = 5;
const SESSION_LIMIT = 5_000;
const DELIVERY_INTERVAL = 10_000;
const HINT_INTERVAL = 5_000;
const COMMAND = /^\/(start|change|menu|projects|invoices|help|map|language|settings|emoji)(?:@([a-zA-Z0-9_]+))?(?: ([A-Za-z0-9_-]{1,64}))?$/;
const LOGIN_PAYLOAD = /^dl_([A-Za-z0-9_-]{32})$/;
const COMMAND_NAMES = ['menu', 'map', 'projects', 'invoices', 'settings', 'language', 'change'];
const SITE_THEMES = ['copper', 'sky', 'midnight'];
const ENTRY = /^(menu|map)(?:_(ru|en)(?:_(copper|sky|midnight))?)?$/;
// Verified IDs from Telegram's own @BotNews posts.
const SHIELD_ID = '4958900559139570572'; // https://t.me/BotNews/118
const CHECK_ID = '5219899949281453881'; // https://t.me/BotNews/106
const telegramEmojiId = value => typeof value === 'string' && /^[1-9]\d{4,24}$/.test(value);

const randomKey = length => randomBytes(length).toString('base64url');
const hash = value => createHash('sha256').update(value).digest();
const digestCode = (code, request) => createHmac('sha256', request.codeKey).update(code).digest();
const escapeHtml = value => value.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));

function sessionDetails(w, { device, browser, timeZone } = {}) {
  const detail = value => {
    const line = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 100) : '';
    return escapeHtml(line && line !== 'Не определено' ? line : w.unknown);
  };
  const format = zone => new Intl.DateTimeFormat(w.locale, {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: zone, timeZoneName: 'short',
  });
  let formatter;
  try { formatter = format(typeof timeZone === 'string' && timeZone.length < 100 ? timeZone : 'UTC'); }
  catch { formatter = format('UTC'); }
  return [
    `${w.device} · ${detail(device)}`,
    `${w.browser} · ${detail(browser)}`,
    `${w.time} · ${escapeHtml(formatter.format(new Date()))}`,
  ].join('\n');
}

class BotConfigurationError extends Error {}

class TelegramError extends Error {
  constructor(status, emojiRejected = '') {
    super('Telegram API status ' + status);
    this.status = status;
    this.emojiRejected = emojiRejected;
  }
}

function emojiRejection(response, payload) {
  if (response.status !== 400 || payload?.ok !== false || payload.error_code !== 400) return '';
  const reason = payload.description || '';
  if (/icon_custom_emoji_id|button[_ -]+(?:icon|custom[_ -]+emoji|emoji)|(?:keyboard|button).*custom[_ -]+emoji/i.test(reason)) return 'button';
  if (/tg-emoji|(?:entity|entities).*custom[_ -]+emoji|custom[_ -]+emoji.*(?:entity|entities)/i.test(reason)) return 'text';
  return /custom[_ -]+emoji/i.test(reason) ? 'unknown' : '';
}

export function createTelegramLogin({
  token, username, apiBase, accountUrl, sites, shops, supportUrl = '', ownerChat = '',
  emoji = {}, account = () => null, banners = {}, certificate = async () => null,
  preferences, setNotifications = async () => false,
}) {
  const ICON = {
    hello: ['👋'], folder: ['📂'], card: ['🧾'], chat: ['💬'], key: ['🔑'],
    shop: ['🛍'], rocket: ['🚀'], bell: ['🔔'], lock: ['🔐'], account: ['↗️'], about: ['📖'],
    map: ['🗺'], settings: ['⚙'], globe: ['🌐'],
    shield: ['🛡', SHIELD_ID], check: ['✅', CHECK_ID], banner: ['👋'],
    accountBanner: ['🔐'], certificate: ['🏅'],
  };
  function iconFor(theme, name) {
    const [unicode, verified] = ICON[name] || [];
    const custom = [emoji?.[theme]?.[name], emoji?.[name], emoji?.copper?.[name]].find(telegramEmojiId);
    return [custom || verified, unicode];
  }
  function themeFor(config) {
    if (SITE_THEMES.includes(config.theme)) return config.theme;
    return SITE_THEMES.includes(config.entryTheme) ? config.entryTheme : 'copper';
  }
  const requests = new Map();
  const lastDelivery = new Map();
  const lastHint = new Map();
  let ready = false;

  const localeFor = (userId, inferred, entryLanguage) => {
    const config = preferences.get(userId);
    if (config.language === 'ru' || config.language === 'en') return config.language;
    if (entryLanguage) return entryLanguage;
    if (config.entryLanguage === 'ru' || config.entryLanguage === 'en') return config.entryLanguage;
    return inferred || (config.profileLanguage === 'en' ? 'en' : 'ru');
  };
  const copyFor = userId => telegramCopy[localeFor(userId)];

  async function rememberLocale(from) {
    if (!from.language_code) return;
    try { await preferences.save(from.id, { profileLanguage: telegramLocale(from.language_code) }); }
    catch { /* Use the profile language for this interaction even if persistence fails. */ }
  }

  function fromLocale(from, entryLanguage) {
    return localeFor(from.id, from.language_code ? telegramLocale(from.language_code) : undefined, entryLanguage);
  }

  async function telegram(method, body = {}) {
    const multipart = body instanceof FormData;
    const response = await fetch(`${apiBase.replace(/\/+$/, '')}/bot${token}/${method}`, {
      method: 'POST',
      ...(multipart ? { body } : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      redirect: 'error',
      signal: AbortSignal.timeout(method === 'getUpdates' ? 27_000 : multipart ? 20_000 : 8_000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.ok !== true) throw new TelegramError(payload?.error_code ?? response.status, emojiRejection(response, payload));
    return payload.result;
  }

  function button(icon, text, action) {
    return { icon, text, ...action };
  }

  async function withEmoji(chatId, leadingIcon, text, buttons, send) {
    const config = preferences.get(chatId);
    const iconForTheme = name => iconFor(themeFor(config), name);
    const [id, unicode] = iconForTheme(leadingIcon);
    const rich = config.richEmoji !== false;
    let richText = rich && Boolean(id);
    let richButtons = rich && Boolean(buttons?.some(row => row.some(({ icon }) => iconForTheme(icon)[0])));
    for (;;) {
      const leading = richText ? `<tg-emoji emoji-id="${id}">${unicode}</tg-emoji>` : unicode;
      const keyboard = buttons?.map(row => row.map(({ icon, text: label, ...action }) => {
        const [custom, standard] = iconForTheme(icon);
        if (richButtons && custom) return { ...action, text: label, icon_custom_emoji_id: custom };
        return { ...action, text: standard ? standard + ' ' + label : label };
      }));
      try { return await send(leading ? leading + ' ' + text : text, keyboard); }
      catch (error) {
        // A transport error can follow delivery. Retry only a definite rejection of the rich field.
        if (error.emojiRejected === 'button' && richButtons) richButtons = false;
        else if (error.emojiRejected === 'text' && richText) richText = false;
        else if (error.emojiRejected === 'unknown' && (richText || richButtons)) richText = richButtons = false;
        else throw error;
      }
    }
  }

  function sendMessage(chatId, leadingIcon, text, buttons, editId) {
    return withEmoji(chatId, leadingIcon, text, buttons, (message, keyboard) => telegram(editId ? 'editMessageText' : 'sendMessage', {
      chat_id: chatId,
      ...(editId ? { message_id: editId } : {}),
      parse_mode: 'HTML',
      text: message,
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    }));
  }

  function prune(time) {
    for (const [key, request] of requests) {
      if (request.expires <= time) requests.delete(key);
    }
    for (const [user, last] of lastDelivery) {
      if (last + DELIVERY_INTERVAL <= time) lastDelivery.delete(user);
    }
    for (const [user, last] of lastHint) {
      if (last + HINT_INTERVAL <= time) lastHint.delete(user);
    }
  }

  function browserRequest(cookie) {
    const match = /^([A-Za-z0-9_-]{32})\.([A-Za-z0-9_-]{43})$/.exec(cookie || '');
    if (!match) return null;
    const [, key, secret] = match;
    const request = requests.get(key);
    if (!request || request.expires <= Date.now() || !timingSafeEqual(hash(secret), request.browserHash)) return null;
    return request;
  }

  function begin(cookie, replace = false, purpose = 'code', context = {}) {
    if (!Object.hasOwn(telegramCopy.ru.codeLabels, purpose)) return null;
    prune(Date.now());
    const previous = browserRequest(cookie);
    const active = previous?.purpose === purpose ? previous : null;
    if (active && !replace) return { link: botLink(active.key), cookie };
    if (!ready) return null;
    if (active) requests.delete(active.key);
    if (requests.size >= SESSION_LIMIT) return null;

    const key = randomKey(24);
    const secret = randomKey(32);
    requests.set(key, { key, purpose, context, browserHash: hash(secret), expires: Date.now() + START_WINDOW, attempts: ATTEMPTS });
    return { link: botLink(key), cookie: `${key}.${secret}` };
  }

  function botLink(key) {
    return `https://t.me/${encodeURIComponent(username)}?start=dl_${key}`;
  }

  async function sendCodeHint(chatId, time, text, url = accountUrl, label = copyFor(chatId).cabinet) {
    if (lastHint.has(chatId)) return;
    lastHint.set(chatId, time);
    await sendMessage(chatId, 'shield', text, [[button('lock', label, { url })]]);
  }

  async function sendPhoto(chatId, file, caption, buttons, leadingIcon) {
    const data = await readFile(file);
    // A caption without a configured custom visual remains plain.
    const [captionIcon] = iconFor(themeFor(preferences.get(chatId)), leadingIcon);
    return withEmoji(chatId, captionIcon ? leadingIcon : null, caption, buttons, (message, keyboard) => {
      const form = new FormData();
      form.append('chat_id', String(chatId));
      form.append('caption', message);
      form.append('parse_mode', 'HTML');
      if (keyboard) form.append('reply_markup', JSON.stringify({ inline_keyboard: keyboard }));
      form.append('photo', new Blob([data], { type: file.endsWith('.png') ? 'image/png' : 'image/jpeg' }), file.endsWith('.png') ? 'image.png' : 'image.jpg');
      return telegram('sendPhoto', form);
    });
  }

  const accountMode = mode => {
    const url = new URL(accountUrl);
    url.searchParams.set('mode', mode);
    return url.href;
  };
  const accountButton = (w, url = accountUrl) => button('account', w.cabinet, { url });
  const back = w => [[{ text: '← ' + w.menu, callback_data: 'menu' }, accountButton(w)]];
  const settingsButton = w => button('settings', w.settings, { callback_data: 'settings' });

  function menuButtons(w, lang, acc) {
    const rows = acc ? [
      [button('folder', w.projects, { callback_data: 'projects' }), button('card', w.invoices, { callback_data: 'invoices' })],
      [accountButton(w), button('key', w.change, { callback_data: 'password' })],
    ] : [
      [button('rocket', w.register, { url: accountMode('register') }), button('lock', w.login, { url: accountUrl })],
    ];
    const extra = [];
    if (shops[lang]) extra.push(button('shop', w.shop, { url: shops[lang] }));
    if (supportUrl) extra.push(button('chat', w.support, { url: supportUrl }));
    if (extra.length) rows.push(extra);
    rows.push(
      [button('map', w.map, { callback_data: 'map' }), button('globe', w.language, { callback_data: 'language' })],
      [settingsButton(w)],
      [button('globe', w.site, { url: sites[lang] }), button('about', w.about, { url: new URL('cabinet/', sites[lang]).href })],
    );
    return rows;
  }

  function menuText(w, from, acc) {
    const name = escapeHtml(String(acc?.client?.name || from.first_name || '').trim().split(/\s+/)[0] || '');
    const greet = `<b>${w.greet(name)}</b>`;
    if (!acc) return `${greet}\n\n${w.unlinked}\n\nTelegram ID: <code>${from.id}</code>`;
    const projects = acc.projects.length;
    const unread = acc.projects.reduce((n, p) => n + (p.messages || []).filter(m => m.from === 'studio' && !m.readByClient).length, 0);
    const due = acc.projects.flatMap(p => p.invoices || []).filter(i => i.status === 'unpaid' || i.status === 'overdue').length;
    const login = acc.client.login ? `<code>${escapeHtml(acc.client.login)}</code>` : `<code>${from.id}</code> (Telegram ID)`;
    return `${greet}\n\n${w.projectCount}: <b>${projects}</b>${unread ? ` · ${w.unread}: <b>${unread}</b>` : ''}${due ? ` · ${w.due}: <b>${due}</b>` : ''}\n${w.loginName}: ${login}`;
  }

  async function showMenu(from, editId, withBanner = false, entryLanguage) {
    const lang = fromLocale(from, entryLanguage);
    const w = telegramCopy[lang];
    const acc = account(from.id);
    if (withBanner && preferences.get(from.id).banners !== false) {
      const banner = acc ? banners[lang]?.account : banners[lang]?.welcome;
      if (banner) await sendPhoto(from.id, banner, acc ? w.accountBanner : w.welcomeBanner, undefined, acc ? 'accountBanner' : 'banner').catch(() => {});
    }
    await sendMessage(from.id, 'hello', menuText(w, from, acc), menuButtons(w, lang, acc), editId);
  }

  function projectLine(w, project) {
    const stages = project.stages || [];
    const done = stages.filter(x => x.state === 'done').length;
    const active = stages.find(x => x.state === 'active');
    const unread = (project.messages || []).filter(m => m.from === 'studio' && !m.readByClient).length;
    const pct = stages.length ? Math.round(100 * done / stages.length) : 0;
    const length = Math.round(8 * pct / 100);
    const bar = stages.length ? '▰'.repeat(length) + '▱'.repeat(8 - length) + ` ${pct}%` : '';
    return [
      `<b>${escapeHtml(project.title)}</b>`,
      [w.statuses[project.status], active && escapeHtml(active.title)].filter(Boolean).join(' · '),
      bar,
      unread ? `💬 ${w.unread}: ${unread}` : '',
    ].filter(Boolean).join('\n');
  }

  async function showProjects(from, editId) {
    const acc = account(from.id);
    if (!acc) return showMenu(from, editId);
    const w = telegramCopy[fromLocale(from)];
    if (!acc.projects.length) {
      return sendMessage(from.id, 'folder', w.emptyProjects, [[button('rocket', w.request, { url: accountUrl })], ...back(w)], editId);
    }
    const lines = acc.projects.slice(0, 8).map(project => projectLine(w, project));
    await sendMessage(from.id, 'folder', `<b>${w.yourProjects}</b>\n\n${lines.join('\n\n')}`, back(w), editId);
  }

  async function showInvoices(from, editId) {
    const acc = account(from.id);
    if (!acc) return showMenu(from, editId);
    const w = telegramCopy[fromLocale(from)];
    const list = acc.projects.flatMap(p => (p.invoices || []).map(i => ({ ...i, project: p.title })));
    const due = list.filter(i => i.status === 'unpaid' || i.status === 'overdue');
    const lines = list.slice(0, 10).map(i => {
      const symbol = i.status === 'paid' ? '✓' : i.status === 'overdue' ? '‼️' : '•';
      const money = new Intl.NumberFormat(w.locale, { style: 'currency', currency: i.currency || 'RUB', maximumFractionDigits: 2 }).format(i.amount || 0);
      return `${symbol} ${w.invoiceNumber} ${escapeHtml(i.number)} — ${money}\n<i>${escapeHtml(i.project)}</i> · ${w.invoiceStatuses[i.status] || w.invoiceStatuses.unpaid}`;
    });
    const text = list.length
      ? [`<b>${w.invoices}</b>`, ...lines, due.length ? w.invoiceDue(due.length) : ''].filter(Boolean).join('\n\n')
      : w.emptyInvoices;
    await sendMessage(from.id, 'card', text, back(w), editId);
  }

  function resetPassword(from, editId) {
    const w = telegramCopy[fromLocale(from)];
    return sendMessage(from.id, 'shield', `<b>${w.resetTitle}</b>\n\n${w.resetBody}`,
      [[button('key', w.reset, { url: accountMode('reset') })], ...back(w)], editId);
  }

  function showLanguage(from, editId) {
    const lang = fromLocale(from);
    const w = telegramCopy[lang];
    const languages = [['ru', 'Русский'], ['en', 'English']];
    return sendMessage(from.id, 'globe', `<b>${w.language}</b>\n\n${w.telegramSettings}`,
      [languages.map(([code, name]) => ({ text: lang === code ? `${name} · ${w.current}` : name, callback_data: 'language_' + code })),
        [settingsButton(w)], ...back(w)], editId);
  }

  function showSettings(from, editId, note = '') {
    const lang = fromLocale(from);
    const w = telegramCopy[lang];
    const config = preferences.get(from.id);
    const acc = account(from.id);
    const theme = SITE_THEMES.includes(config.theme) ? w.themes[config.theme] : `${w.themes.site} · ${w.themes[themeFor(config)]}`;
    const toggle = (enabled, label, icon, key) => button(icon, `${label}: ${enabled ? w.on : w.off}`, { callback_data: `${key}_${enabled ? 'off' : 'on'}` });
    const rows = [
      [button('globe', `${w.language}: ${lang === 'ru' ? 'Русский' : 'English'}`, { callback_data: 'language' })],
      [button('settings', `${w.theme}: ${theme}`, { callback_data: 'theme' })],
      [toggle(config.banners !== false, w.banners, 'banner', 'banner')],
      [button('hello', `${w.appearance}: ${config.richEmoji === false ? w.standard : w.rich}`, { callback_data: config.richEmoji === false ? 'emoji_on' : 'emoji_off' })],
      ...(acc ? [[toggle(acc.client.notify !== false, w.notify, 'bell', 'notify')]] : []),
      ...back(w),
    ];
    return sendMessage(from.id, 'settings', [`<b>${w.settings}</b>`, w.settingsIntro, acc ? w.notifySecurity : w.notifyPending, note].filter(Boolean).join('\n\n'), rows, editId);
  }

  function showTheme(from, editId) {
    const w = telegramCopy[fromLocale(from)];
    const config = preferences.get(from.id);
    const selected = SITE_THEMES.includes(config.theme) ? config.theme : 'site';
    const choice = theme => ({ text: (selected === theme ? '✓ ' : '') + w.themes[theme], callback_data: 'theme_' + theme });
    return sendMessage(from.id, 'settings', `<b>${w.theme}</b>\n\n${w.themeIntro}`,
      [[choice('site')], SITE_THEMES.map(choice), [settingsButton(w)], ...back(w)], editId);
  }

  const commands = lang => COMMAND_NAMES.map((command, index) => ({ command, description: telegramCopy[lang].commands[index] }));
  async function setCommands(lang, scope, languageCode) {
    await telegram('setMyCommands', { scope, ...(languageCode ? { language_code: languageCode } : {}), commands: commands(lang) }).catch(() => {});
  }

  function validPrivateUser(from, chat) {
    return chat?.type === 'private' && !from?.is_bot && Number.isSafeInteger(from?.id) && from.id > 0 && from.id === chat.id;
  }

  async function handleCallback(query) {
    const from = query?.from;
    if (!validPrivateUser(from, query?.message?.chat)) return;
    await telegram('answerCallbackQuery', { callback_query_id: query.id }).catch(() => {});
    await rememberLocale(from);
    const editId = query.message.message_id;
    if (query.data === 'map') return telegram('sendMessage', { chat_id: from.id, ...growth.promptMessage(fromLocale(from)) });
    if (query.data === 'projects') return showProjects(from, editId);
    if (query.data === 'invoices') return showInvoices(from, editId);
    if (query.data === 'password') return resetPassword(from, editId);
    if (query.data === 'settings') return showSettings(from, editId);
    if (query.data === 'language') return showLanguage(from, editId);
    if (query.data === 'theme') return showTheme(from, editId);
    const changeTheme = /^theme_(site|copper|sky|midnight)$/.exec(query.data || '');
    if (changeTheme) {
      const w = telegramCopy[fromLocale(from)];
      try { await preferences.save(from.id, { theme: changeTheme[1] }); }
      catch { return showSettings(from, editId, w.saveError); }
      return showSettings(from, editId, w.saved);
    }
    const changeLanguage = /^language_(ru|en)$/.exec(query.data || '');
    const toggle = /^(banner|emoji|notify)_(on|off)$/.exec(query.data || '');
    if (changeLanguage) {
      const [, lang] = changeLanguage;
      try { await preferences.save(from.id, { language: lang }); }
      catch { return showSettings(from, editId, telegramCopy[fromLocale(from)].saveError); }
      await setCommands(lang, { type: 'chat', chat_id: from.id });
      return showMenu(from, undefined, true);
    }
    if (toggle) {
      const [, key, value] = toggle;
      const enabled = value === 'on';
      const w = telegramCopy[fromLocale(from)];
      try {
        if (key === 'notify') {
          if (!await setNotifications(from.id, enabled)) return showSettings(from, editId, w.notifyPending);
        } else await preferences.save(from.id, { [key === 'banner' ? 'banners' : 'richEmoji']: enabled });
      } catch { return showSettings(from, editId, w.saveError); }
      return showSettings(from, editId, w.saved);
    }
    if (query.data === 'menu') return showMenu(from, editId);
  }

  async function notifyClient(chat, text, url = accountUrl) {
    const id = Number(chat);
    if (!/^[1-9]\d{0,15}$/.test(String(chat)) || !Number.isSafeInteger(id)) return;
    const lang = localeFor(id);
    const message = typeof text === 'function' ? text(lang) : text;
    if (!message) return;
    try { await sendMessage(id, 'bell', message, [[accountButton(telegramCopy[lang], url)]]); } catch {}
  }

  async function notifyOwner(text, chat = ownerChat) {
    if (!/^-?\d{3,20}$/.test(String(chat))) return;
    try { await sendMessage(Number(chat), 'bell', escapeHtml(text), [[{ text: 'Открыть админку', url: new URL('admin/', accountUrl).href }]]); } catch {}
  }

  async function handleMessage(message) {
    const from = message?.from;
    if (!validPrivateUser(from, message?.chat)) return;
    await rememberLocale(from);
    const lang = fromLocale(from);
    const w = telegramCopy[lang];
    const match = COMMAND.exec(message.text || '');
    if (!match && growth.isMapAnswer(message)) {
      const prompted = message.reply_to_message.text.startsWith(growth.mapPromptMarker.en) ? 'en' : 'ru';
      const result = growth.analyse(message.text.slice(0, 2000), prompted);
      await telegram('sendMessage', { chat_id: from.id, text: result.text, link_preview_options: { is_disabled: true },
        ...(result.ok ? { reply_markup: growth.resultMarkup(result, prompted, supportUrl || accountUrl) } : {}) });
      return;
    }
    if (!match) return;
    const [, command, target, payload] = match;
    if (target && target.toLowerCase() !== username.toLowerCase()) return;
    const entry = command === 'start' && ENTRY.exec(payload || '');
    if (entry) {
      const [, intent, entryLanguage, entryTheme] = entry;
      const { language } = preferences.get(from.id);
      const patch = {};
      if (entryTheme) patch.entryTheme = entryTheme;
      if (intent === 'menu' && entryLanguage && language !== 'ru' && language !== 'en') patch.entryLanguage = entryLanguage;
      if (Object.keys(patch).length) {
        try { await preferences.save(from.id, patch); } catch { /* Keep the requested entrance available. */ }
      }
      if (intent === 'menu') return showMenu(from, undefined, true, entryLanguage);
      return telegram('sendMessage', { chat_id: from.id, ...growth.promptMessage(entryLanguage || lang) });
    }
    if (command === 'map') {
      await telegram('sendMessage', { chat_id: from.id, ...growth.promptMessage(lang) });
      return;
    }
    if (command === 'emoji' && String(from.id) === ownerChat) {
      const quoted = message.reply_to_message;
      const entities = [message.entities, quoted?.entities, quoted?.caption_entities].flatMap(value => value || []);
      const ids = [...new Set(entities.filter(entity => entity.type === 'custom_emoji' && telegramEmojiId(entity.custom_emoji_id))
        .map(entity => entity.custom_emoji_id))].slice(0, 16);
      const hint = lang === 'en' ? 'Reply to a message with custom emoji using /emoji.' : 'Ответьте командой /emoji на сообщение с кастомными эмодзи.';
      return sendMessage(from.id, null, ids.length ? ids.map(id => `<code>${id}</code>`).join('\n') : hint);
    }
    if ((command === 'change' && !payload) || (command === 'start' && payload === 'change')) return resetPassword(from);
    if (command === 'projects') return showProjects(from);
    if (command === 'invoices') return showInvoices(from);
    if (command === 'settings' || (command === 'start' && payload === 'settings')) return showSettings(from);
    if (command === 'language' || (command === 'start' && payload === 'language')) return showLanguage(from);
    if (command === 'start' && payload?.startsWith('cert_')) {
      const cert = await certificate(payload.slice(5));
      if (!cert) return sendMessage(from.id, 'card', w.certMissing, [[{ text: w.site, url: sites[lang] }]]);
      const gift = cert.code ? `\n\n${w.certCode}: <code>${escapeHtml(cert.code)}</code>\n${w.certOffer}` : '';
      await sendPhoto(from.id, cert.file, `<b>${w.certTitle}</b>\n${escapeHtml(cert.name)}${gift}`,
        supportUrl ? [[button('chat', w.certTalk, { url: supportUrl })]] : undefined, 'certificate');
      await cert.done();
      return;
    }
    if (command === 'start' && !payload) return showMenu(from, undefined, true);
    if (command === 'menu' || command === 'help') return showMenu(from);
    if (command !== 'start') return;
    const login = LOGIN_PAYLOAD.exec(payload);
    if (!login) return;
    const request = requests.get(login[1]);
    const time = Date.now();
    prune(time);
    if (!request || request.expires <= time || (request.user && request.user.tgId !== String(from.id))) {
      return sendCodeHint(from.id, time, w.hints.expired);
    }
    const formUrl = accountMode(request.purpose);
    if (request.delivery === 'confirmed') return sendCodeHint(from.id, time, w.hints.sent, formUrl);
    if (request.delivery === 'failed') return sendCodeHint(from.id, time, w.hints.delivery, formUrl + '&new-code=1', w.getCode);
    if (request.delivery === 'pending') return;
    const remaining = (lastDelivery.get(from.id) ?? 0) + DELIVERY_INTERVAL - time;
    if (remaining > 0) return sendCodeHint(from.id, time, w.hints.cooldown(Math.ceil(remaining / 1000)), formUrl);

    const code = randomInt(0, 100_000_000).toString().padStart(8, '0');
    request.user = {
      tgId: String(from.id),
      username: typeof from.username === 'string' ? from.username.slice(0, 64) : '',
      name: [from.first_name, from.last_name].filter(value => typeof value === 'string').join(' ').slice(0, 128),
    };
    request.delivery = 'pending';
    request.expires = time + CODE_WINDOW;
    lastDelivery.set(from.id, time);
    try {
      const sent = await sendMessage(from.id, 'shield',
        `<b>${w.codeLabels[request.purpose]} · Devlarion</b>\n\n<code>${code}</code>\n\n`
        + `${w.loginId} · <code>${from.id}</code>\n${sessionDetails(w, request.context)}\n\n${w.codeSafety}`,
        [[button('key', w.copyCode, { copy_text: { text: code } })]]);
      if (requests.get(request.key) !== request) return;
      if (!Number.isSafeInteger(sent?.message_id) || sent.message_id < 1) throw new TelegramError('unconfirmed delivery');
      request.codeKey = randomBytes(32);
      request.codeHash = digestCode(code, request);
      request.expires = Date.now() + CODE_WINDOW;
      request.delivery = 'confirmed';
    } catch (error) {
      request.delivery = 'failed';
      throw error;
    }
  }

  function redeem(cookie, input, purpose = 'code', consume = true) {
    const request = browserRequest(cookie);
    if (!request || request.purpose !== purpose) return { status: 410, error: 'Код истёк или уже использован. Получите новый.' };
    if (request.delivery === 'failed') return { status: 410, error: 'Доставку кода не удалось подтвердить. Получите новый код.' };
    if (request.delivery !== 'confirmed') return { status: 409, error: 'Код ещё не отправлен. Откройте Telegram и нажмите «Старт».' };
    const code = typeof input === 'string' && input.length <= 32 ? input.replace(/[\s-]+/g, '') : '';
    if (!/^\d{8}$/.test(code)) return { status: 422, error: 'Введите восемь цифр из сообщения.' };

    if (timingSafeEqual(digestCode(code, request), request.codeHash)) {
      if (consume) requests.delete(request.key);
      return { user: request.user };
    }
    request.attempts--;
    if (!request.attempts) {
      requests.delete(request.key);
      return { status: 429, error: 'Попытки закончились. Получите новый код.' };
    }
    return { status: 422, error: 'Код не совпадает. Проверьте сообщение от бота.' };
  }

  function invalidateUser(tgId) {
    const login = String(tgId);
    for (const [key, request] of requests) {
      if (request.user?.tgId === login) requests.delete(key);
    }
  }

  async function notifySession(tgId, { event, device, browser, timeZone } = {}) {
    const login = String(tgId);
    if (!ready || !/^[1-9]\d{0,15}$/.test(login) || !Number.isSafeInteger(Number(login))) return;
    const w = copyFor(login);
    if (!Object.hasOwn(w.sessionLabels, event)) return;
    try {
      await sendMessage(Number(login), 'check',
        `<b>${w.sessionLabels[event]} · Devlarion</b>\n\n${w.loginId} · <code>${login}</code>\n`
        + `${sessionDetails(w, { device, browser, timeZone })}\n\n${w.sessionSafety}`, [[accountButton(w)]]);
    } catch (error) {
      console.warn('Telegram login: session notification failed', error instanceof TelegramError ? error.status : error.name);
    }
  }

  async function startPolling() {
    if (!/^\d+:[A-Za-z0-9_-]+$/.test(token) || !/^[A-Za-z0-9_]{5,32}$/.test(username)) {
      console.warn('Telegram login: portal bot is not configured.');
      return;
    }

    let offset;
    let reportedProblem;
    while (true) {
      try {
        if (!ready) {
          const bot = await telegram('getMe');
          if (bot.username?.toLowerCase() !== username.toLowerCase()) throw new BotConfigurationError('configured bot username does not match');
          const webhook = await telegram('getWebhookInfo');
          if (webhook.url) throw new BotConfigurationError('the portal bot already has a webhook');
          ready = true;
          const scope = { type: 'all_private_chats' };
          await Promise.all([setCommands('en', scope), setCommands('ru', scope, 'ru'), setCommands('en', scope, 'en')]);
          console.log('Telegram login: portal bot connected.');
        }
        const updates = await telegram('getUpdates', { offset, timeout: 20, limit: 30, allowed_updates: ['message', 'callback_query'] });
        reportedProblem = null;
        for (const update of updates) {
          try { if (update.callback_query) await handleCallback(update.callback_query); else await handleMessage(update.message); }
          catch (error) {
            console.warn('Telegram login: bot reply failed', error instanceof TelegramError ? error.status : error.name);
          }
          offset = update.update_id + 1;
        }
      } catch (error) {
        ready = false;
        const problem = error instanceof TelegramError ? 'API status ' + error.status :
          error instanceof BotConfigurationError ? error.message : error.name;
        if (problem !== reportedProblem) console.warn('Telegram login:', problem);
        reportedProblem = problem;
        await delay(error.status === 401 || error.status === 409 || error instanceof BotConfigurationError ? 30_000 : 4_000);
      }
    }
  }

  return { ready: () => ready, begin, redeem, invalidateUser, notifySession, notifyOwner, notifyClient, startPolling };
}
