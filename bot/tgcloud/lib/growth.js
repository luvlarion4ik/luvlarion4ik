// Growth Map inside the bot: the visitor describes the business in one message and gets the same
// verdict as on the site (same engine, same numbers), plus a button that opens the full map.
import { GM, pricing, sites } from "./growth-map.js";

const words = {
  ru: {
    prompt: "Опишите бизнес одним сообщением: что продаёте, где работаете (онлайн или на месте), откуда приходят клиенты, как принимаете заявки, средний чек и сколько заявок в месяц.\n\nНапример: «Барбершоп в Казани, 3 мастера. Клиенты из Яндекс Карт, записываем через WhatsApp. Чек 1800, около 400 записей в месяц».",
    placeholder: "Опишите бизнес",
    unclear: "Не понял сферу бизнеса. Напишите чуть подробнее, что вы продаёте и кому, или соберите карту на сайте.",
    title: "Карта роста",
    losing: "Теряете сейчас ≈ {money} в месяц: примерно {leads} заявок остаются без ответа.",
    where: "Где уходят заявки: {list}.",
    paths: "Как это вернуть:",
    path: "• {name}: {growth}, {payback}, внедрение {price}",
    recommended: " (рекомендуем)",
    payback: "окупится за {n} мес.",
    noPayback: "окупаемость посчитаем на созвоне",
    quote: "по смете",
    note: "Расчёт ориентировочный: он опирается на ваше описание и средние показатели по нише.",
    open: "Открыть карту",
    talk: "Обсудить с Ильёй",
    variants: { base: "Фундамент", boost: "Ускорение", auto: "Автопилот" },
  },
  en: {
    prompt: "Describe the business in one message: what you sell, where you work (online or in person), where customers come from, how enquiries reach you, the average order and enquiries per month.\n\nFor example: “Barbershop in Kazan, 3 barbers. Clients find us on Yandex Maps and book through WhatsApp. Average ticket 1,800, about 400 bookings a month.”",
    placeholder: "Describe the business",
    unclear: "I couldn’t tell what the business does. Add a bit more about what you sell and to whom, or build the map on the website.",
    title: "Growth Map",
    losing: "Losing now: ≈ {money} a month, roughly {leads} enquiries go unanswered.",
    where: "Where enquiries get lost: {list}.",
    paths: "How to win it back:",
    path: "• {name}: {growth}, {payback}, build {price}",
    recommended: " (recommended)",
    payback: "pays back in {n} mo",
    noPayback: "payback worked out on a call",
    quote: "on quote",
    note: "This is an estimate based on your description and industry averages.",
    open: "Open the map",
    talk: "Talk to Ilia",
    variants: { base: "Foundation", boost: "Momentum", auto: "Autopilot" },
  },
};

export const mapPromptMarker = { ru: "Опишите бизнес одним сообщением", en: "Describe the business in one message" };

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");

function base64url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function mapLink(brief, lang, now = new Date()) {
  const record = {
    format: "devlarion.growthmap", version: 1, compact: true,
    id: "gm_" + now.getTime().toString(36), createdAt: now.toISOString(), updatedAt: now.toISOString(),
    lang, source: "text", brief, active: "boost", variants: {},
  };
  return sites[lang] + "growth-map/#map=u." + base64url(JSON.stringify(record));
}

export function analyse(text, lang = "ru") {
  const w = words[lang] ?? words.ru;
  const { engine, catalog } = GM;
  const { brief: parsed } = engine.parseText(text, catalog, lang);
  if (!parsed.category) return { ok: false, text: w.unclear };
  const brief = engine.normalizeBrief({ ...parsed, currency: "RUB" }, catalog);
  const variants = engine.buildAll(brief, catalog);
  const money = new Intl.NumberFormat(lang, { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format;
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format;
  const { economies } = engine.compare(brief, variants, catalog, { lang, money, pricing });
  const now = economies.now;
  const blocks = Object.fromEntries(catalog.blocks.map(block => [block.id, block]));
  const leakFrom = [...new Set(variants.now.edges.filter(edge => edge.leak).map(edge => edge.from))]
    .map(id => variants.now.nodes.find(node => node.id === id)).filter(Boolean)
    .map(node => blocks[node.block]?.title?.[lang]).filter(Boolean);
  const pct = value => (value > 0 ? "+" : "") + number(Math.round(value * 100)) + "%";
  const price = row => row.price.quote || !row.price.max ? w.quote
    : row.price.min === row.price.max ? money(row.price.min) : money(row.price.min) + " – " + money(row.price.max);
  const niche = catalog.categories.find(category => category.id === brief.category)?.niches.find(item => item.id === brief.niche);
  const lines = [
    w.title + (niche ? ": " + niche.title[lang] : ""),
    "",
    fill(w.losing, { money: money(Math.max(0, now.leaking)), leads: number(Math.round(now.lostLeads)) }),
    ...(leakFrom.length ? [fill(w.where, { list: [...new Set(leakFrom)].slice(0, 4).join(", ") })] : []),
    "",
    w.paths,
    ...["base", "boost", "auto"].map(key => {
      const row = economies[key];
      const payback = row.payback && !row.price.quote ? fill(w.payback, { n: number(row.payback) }) : w.noPayback;
      return fill(w.path, { name: w.variants[key] + (key === "boost" ? w.recommended : ""), growth: pct(row.growth), payback, price: price(row) });
    }),
    "",
    w.note,
  ];
  return { ok: true, text: lines.join("\n"), url: mapLink(brief, lang), brief, leaking: now.leaking };
}

export function promptMessage(lang) {
  const w = words[lang] ?? words.ru;
  return { text: w.prompt, reply_markup: { force_reply: true, input_field_placeholder: w.placeholder } };
}

export function resultMarkup(result, lang, contactUrl = "") {
  const w = words[lang] ?? words.ru;
  const talk = contactUrl ? { text: w.talk, url: contactUrl } : { text: w.talk, callback_data: "contact_" + lang };
  return { inline_keyboard: [[{ text: w.open, web_app: { url: result.url } }], [talk]] };
}

export function isMapRequest(message) {
  const text = message.text?.trim() ?? "";
  const command = /^\/(map|karta)(?:@[a-z0-9_]+)?$/iu.test(text);
  const deep = /^\/start(?:@[a-z0-9_]+)?\s+map(?:_(ru|en))?$/iu.exec(text);
  return command || Boolean(deep);
}

export function isMapAnswer(message) {
  const prompt = message.reply_to_message?.text ?? "";
  return message.reply_to_message?.from?.is_bot === true &&
    Object.values(mapPromptMarker).some(marker => prompt.startsWith(marker)) && Boolean(message.text?.trim());
}

export function mapLanguage(message) {
  const text = message.text ?? "";
  const deep = /\bmap_(ru|en)\b/iu.exec(text);
  if (deep) return deep[1].toLowerCase();
  const prompt = message.reply_to_message?.text ?? "";
  if (prompt.startsWith(mapPromptMarker.en)) return "en";
  if (prompt.startsWith(mapPromptMarker.ru)) return "ru";
  return /^ru(?:-|$)/iu.test(message.from?.language_code ?? "") ? "ru" : "en";
}

export async function replyMap(message, { api, contactUrl = "" }) {
  const chatId = message.chat.id;
  const lang = mapLanguage(message);
  const result = analyse(message.text.slice(0, 2000), lang);
  if (result.ok) {
    try {
      await api.sendPhoto({ chat_id: chatId, photo: sites[lang] + "assets/bot/bot-map.png" });
    } catch {
      // Deliver the verdict even when Telegram cannot load the banner.
    }
  }
  await api.sendMessage({
    chat_id: chatId,
    text: result.text,
    link_preview_options: { is_disabled: true },
    ...(result.ok ? { reply_markup: resultMarkup(result, lang, contactUrl) } : {}),
  });
}

export async function handleMap(message, { api }) {
  if (isMapRequest(message)) {
    await api.sendMessage({ chat_id: message.chat.id, ...promptMessage(mapLanguage(message)) });
    return true;
  }
  if (!isMapAnswer(message)) return false;
  await replyMap(message, { api });
  return true;
}
