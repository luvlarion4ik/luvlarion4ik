// Search landing pages for the Growth Map: "where a coffee shop loses money", one page per popular niche.
// Each page runs the real engine at build time on the niche's average figures, shows that example and
// links to the calculator with the niche already filled in. Add a niche: append to `seoNiches`.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { esc, site } from "./site.mjs";
import { estimator, serviceRate } from "./pricing.mjs";
import { portalBotLink } from "./profile.mjs";

const context = createContext({ window: {} });
for (const name of ["gm-copy.js", "gm-catalog.js", "gm-engine.js"]) {
  runInContext(readFileSync(new URL("../docs/assets/growth-map/" + name, import.meta.url), "utf8"), context, { filename: name });
}
const { engine, catalog } = context.window.DevlarionGM;
const pricing = Object.fromEntries(Object.entries(estimator).map(([id, tiers]) => [id, Object.fromEntries(Object.keys(tiers).map(tier => [tier, serviceRate(id, tier, site.pricing)]))]));

// slug, category, niche, typical team size and sources (what owners in this niche usually rely on today)
export const seoNiches = [
  ["salon", "beauty", "salon", "team", ["src_word", "src_insta", "src_maps"], ["dm", "phone"]],
  ["barbershop", "beauty", "barber", "team", ["src_word", "src_maps", "src_vk"], ["dm"]],
  ["dentistry", "health", "dental", "mid", ["src_word", "src_maps", "src_direct"], ["phone"]],
  ["psychologist", "health", "psy", "solo", ["src_word", "src_tg"], ["dm"]],
  ["coffee-shop", "food", "coffee", "team", ["src_insta", "src_maps"], ["dm"]],
  ["restaurant", "food", "cafe", "team", ["src_maps", "src_insta", "src_word"], ["phone"]],
  ["fitness-club", "fitness", "gym", "mid", ["src_maps", "src_vk", "src_word"], ["phone", "dm"]],
  ["renovation", "repair", "flat", "team", ["src_avito", "src_word"], ["phone"]],
  ["custom-furniture", "repair", "furniture", "team", ["src_avito", "src_insta", "src_word"], ["dm", "phone"]],
  ["car-service", "auto", "service", "team", ["src_maps", "src_word"], ["phone"]],
  ["online-school", "education", "online_school", "team", ["src_tg", "src_vkads"], ["dm"]],
  ["tutor", "education", "tutor", "solo", ["src_word", "src_avito"], ["dm"]],
  ["online-store", "retail", "eshop", "team", ["src_direct", "src_vk"], ["dm"]],
  ["cleaning", "b2b_services", "cleaning", "team", ["src_avito", "src_direct"], ["phone"]],
];

const intakeIds = new Set(catalog.intake.map(row => row.id));
const pick = (wanted, available) => wanted.filter(id => available.has(id));

function exampleFor([slug, category, niche, size, sources, intake]) {
  const known = new Set(catalog.sources.map(block => block.id));
  const brief = engine.normalizeBrief({ category, niche, size, sources: pick(sources, known), intake: pick(intake, intakeIds) }, catalog);
  const variants = engine.buildAll(brief, catalog);
  const { economies } = engine.compare(brief, variants, catalog, { pricing });
  const blocks = Object.fromEntries(catalog.blocks.map(block => [block.id, block]));
  const leaks = [...new Set(variants.now.edges.filter(edge => edge.leak).map(edge => edge.from))]
    .map(id => variants.now.nodes.find(node => node.id === id)).filter(Boolean).map(node => blocks[node.block]);
  const nicheData = catalog.categories.find(c => c.id === category).niches.find(n => n.id === niche);
  return { slug, brief, economies, leaks, niche: nicheData, boost: variants.boost.nodes.map(node => blocks[node.block]) };
}

const examples = seoNiches.map(exampleFor);
export const seoRoutes = examples.map(example => "growth-map/" + example.slug + "/");

const base64url = text => Buffer.from(text, "utf8").toString("base64url");
function mapLink(home, example, lang) {
  const now = new Date("2026-11-30T00:00:00Z");
  const record = { format: "devlarion.growthmap", version: 1, compact: true, id: "gm_seo_" + example.slug, createdAt: now.toISOString(), updatedAt: now.toISOString(), lang, source: "manual", brief: example.brief, active: "boost", variants: {} };
  return home + "growth-map/#map=u." + base64url(JSON.stringify(record));
}

const titles = {
  ru: name => `Где ${name.toLowerCase()} теряет деньги: расчёт за 3 минуты`,
  en: name => `Where a ${name.toLowerCase()} loses money: a 3-minute estimate`,
};

export function growthMapSeoMeta(lang, route) {
  const example = examples.find(item => "growth-map/" + item.slug + "/" === route);
  if (!example) return null;
  const name = example.niche.title[lang];
  const money = new Intl.NumberFormat(lang, { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(Math.round(example.economies.now.leaking / 1000) * 1000);
  return {
    title: titles[lang](name),
    description: lang === "ru"
      ? `${name}: в среднем ≈ ${money} в месяц уходит с заявками без ответа. Бесплатный расчёт: где теряются клиенты и как их вернуть.`
      : `${name}: ≈ ${money} a month lost to unanswered enquiries. A free check shows where customers drop off and how to win them back.`,
  };
}

export function renderGrowthMapSeoPage(lang, route, { home }) {
  const example = examples.find(item => "growth-map/" + item.slug + "/" === route);
  if (!example) return "";
  const ru = lang === "ru", l = (a, b) => ru ? a : b;
  const money = value => new Intl.NumberFormat(lang, { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value);
  const pct = value => (value > 0 ? "+" : "") + Math.round(value * 100) + "%";
  const name = example.niche.title[lang];
  const e = example.economies;
  const variantName = { base: l("Фундамент", "Foundation"), boost: l("Ускорение", "Momentum"), auto: l("Автопилот", "Autopilot") };
  const link = mapLink(home, example, lang);
  const tools = example.boost.filter(block => !["traffic"].includes(block.stage)).slice(0, 6);
  const others = examples.filter(item => item !== example).map(item => `<li><a href="${home}growth-map/${item.slug}/">${esc(titles[lang](item.niche.title[lang]).split(":")[0])}</a></li>`).join("");
  const faq = ru ? [
    [`Откуда берутся цифры для ниши «${name}»?`, "Из средних показателей по нише: типичный чек, конверсия, доля повторных клиентов и доля заявок, которые остаются без ответа, когда их принимают в личных сообщениях или по телефону. Чтобы посчитать свой бизнес, укажите свои цифры в калькуляторе."],
    ["Это бесплатно?", "Да. Регистрация не нужна, ответы остаются в вашем браузере. Карту можно скачать или отправить нам, если захотите разобрать её вместе."],
    ["Что делать с результатом?", "Начните с самых больших потерь: обычно это заявки, на которые не успели ответить. Их закрывают бот, онлайн-запись и уведомления менеджеру. Остальное можно добавлять по шагам."],
  ] : [
    [`Where do the ${name.toLowerCase()} figures come from?`, "From industry averages: typical order value, conversion, repeat customers and the share of enquiries left unanswered when they arrive by direct message or phone. Enter your own numbers in the calculator to see your business."],
    ["Is it free?", "Yes. No sign-up, and your answers stay in your browser. You can download the map or send it to us if you want to go through it together."],
    ["What do I do with the result?", "Start with the biggest loss: usually enquiries nobody answered in time. A bot, online booking and team alerts close that gap. Add the rest step by step."],
  ];
  return `<article class="wrap sub gm-seo">
    <nav class="gm-seo-crumbs" aria-label="${l("Навигация", "Breadcrumbs")}"><a href="${home}growth-map/">${l("Карта роста", "Growth Map")}</a> / <span>${esc(name)}</span></nav>
    <h1>${esc(titles[lang](name).split(":")[0])}</h1>
    <p class="intro">${l(`Пример расчёта для ниши «${esc(name)}» на средних показателях. Чтобы увидеть свои цифры, откройте калькулятор: ниша уже заполнена.`, `An example for a typical ${esc(name.toLowerCase())}, based on industry averages. Open the calculator to see your own numbers: the niche is already filled in.`)}</p>
    <div class="gm-seo-verdict">
      <div><p class="label">${l("Теряет в месяц", "Lost each month")}</p><p class="gm-seo-sum">≈ ${money(Math.round(e.now.leaking / 100) * 100)}</p><p>${l(`≈ ${Math.round(e.now.lostLeads)} заявок остаются без ответа`, `≈ ${Math.round(e.now.lostLeads)} enquiries go unanswered`)}</p></div>
      ${example.leaks.length ? `<div><p class="label">${l("Где уходят заявки", "Where enquiries get lost")}</p><ul>${example.leaks.map(block => `<li>${esc(block.title[lang])}</li>`).join("")}</ul></div>` : ""}
    </div>
    <div class="actions"><a class="button" href="${link}" data-goal="gm_seo_open">${l("Посчитать свой бизнес", "Calculate my business")}</a><a class="ghost" href="${portalBotLink(lang, "map")}">${l("Спросить в Telegram-боте", "Ask the Telegram bot")}</a></div>
    <h2>${l("Три способа вернуть деньги", "Three ways to win it back")}</h2>
    <div class="gm-seo-paths">${["base", "boost", "auto"].map(key => `<div><b>${variantName[key]}</b><strong>${pct(e[key].growth)}</strong><span>${l("к выручке", "revenue")}</span>${e[key].payback ? `<span>${l(`окупается ≈ за ${e[key].payback} мес.`, `pays back in ≈ ${e[key].payback} mo`)}</span>` : ""}</div>`).join("")}</div>
    <h2>${l("Что обычно помогает", "What usually helps")}</h2>
    <ul class="gm-seo-tools">${tools.map(block => `<li><b>${esc(block.title[lang])}</b><span>${esc(block.benefit?.[lang] ?? "")}</span></li>`).join("")}</ul>
    <h2>${l("Вопросы", "Questions")}</h2>
    ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
    <h2>${l("Другие ниши", "Other niches")}</h2>
    <ul class="gm-seo-others">${others}</ul>
  </article>`;
}

export function growthMapSeoFaq(lang, route) {
  const html = renderGrowthMapSeoPage(lang, route, { home: "/" });
  return [...html.matchAll(/<summary>(.*?)<\/summary><p>(.*?)<\/p>/g)].map(m => [m[1], m[2]]);
}

// Three example niches for the homepage teaser: name, route and the rounded monthly loss.
export function seoTeaser(lang, slugs = ["salon", "coffee-shop", "dentistry", "online-school"]) {
  const money = value => new Intl.NumberFormat(lang, { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value);
  return slugs.map(slug => examples.find(item => item.slug === slug)).filter(Boolean).map(example => ({
    route: "growth-map/" + example.slug + "/", name: example.niche.title[lang], money: money(Math.round(example.economies.now.leaking / 1000) * 1000),
  }));
}
