// Search landing pages for the Growth Map: "where a coffee shop loses money", one page per popular niche.
// Each page runs the real engine at build time on sample figures, shows that example and
// links to the calculator with the niche already filled in. Add a niche: append to `seoNiches`.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { esc, formatStartingPrice, site } from "./site.mjs";
import { estimator, serviceRate } from "./pricing.mjs";
import { portalBotLink } from "./profile.mjs";

const context = createContext({ window: {} });
for (const name of ["gm-copy.js", "gm-catalog.js", "gm-engine.js"]) {
  runInContext(readFileSync(new URL("../docs/assets/growth-map/" + name, import.meta.url), "utf8"), context, { filename: name });
}
const { engine, catalog, local } = context.window.DevlarionGM;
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

const internationalSources = {
  barbershop: ["src_maps", "src_word", "src_insta"],
  psychologist: ["src_word", "src_site"],
  "coffee-shop": ["src_maps", "src_offline", "src_insta"],
  "fitness-club": ["src_maps", "src_insta", "src_word"],
  renovation: ["src_avito", "src_word"],
  "custom-furniture": ["src_avito", "src_word", "src_site"],
  "online-school": ["src_youtube", "src_email"],
  tutor: ["src_word", "src_site"],
  "online-store": ["src_direct", "src_seo"],
  cleaning: ["src_word", "src_direct"],
};
const intakeIds = new Set(catalog.intake.map(row => row.id));
const sourceIds = new Set(catalog.sources.map(block => block.id));
const pick = (wanted, available) => wanted.filter(id => available.has(id));

function exampleFor([slug, category, niche, size, defaultSources, intake], lang) {
  const sources = lang === "ru" ? defaultSources : (internationalSources[slug] ?? defaultSources);
  const brief = engine.normalizeBrief({
    category, niche, size, sources: pick(sources, sourceIds), intake: pick(intake, intakeIds),
    currency: lang === "ru" ? "RUB" : "EUR",
  }, catalog);
  const variants = engine.buildAll(brief, catalog);
  const { economies } = engine.compare(brief, variants, catalog, { pricing });
  const blocks = Object.fromEntries(catalog.blocks.map(block => [block.id, block]));
  const leaks = [...new Set(variants.now.edges.filter(edge => edge.leak).map(edge => edge.from))]
    .map(id => variants.now.nodes.find(node => node.id === id)).filter(Boolean).map(node => blocks[node.block]);
  const nicheData = catalog.categories.find(c => c.id === category).niches.find(n => n.id === niche);
  return { slug, brief, economies, leaks, niche: nicheData, boost: variants.boost.nodes.map(node => blocks[node.block]) };
}

const examples = {
  ru: seoNiches.map(niche => exampleFor(niche, "ru")),
  en: seoNiches.map(niche => exampleFor(niche, "en")),
};
const copyLanguage = lang => lang === "ru" ? "ru" : "en";
const exampleRoute = example => "growth-map/" + example.slug + "/";
const roundedLoss = (example, step) => Math.round(example.economies.now.leaking / step) * step;
const money = (rubles, lang) => formatStartingPrice(rubles, lang).replace(/^≈\s*/, "");
export const seoRoutes = examples.en.map(exampleRoute);

const base64url = text => Buffer.from(text, "utf8").toString("base64url");
function mapLink(home, example, lang) {
  const now = new Date("2026-11-30T00:00:00Z");
  const record = { format: "devlarion.growthmap", version: 1, compact: true, id: "gm_seo_" + example.slug, createdAt: now.toISOString(), updatedAt: now.toISOString(), lang: copyLanguage(lang), source: "manual", brief: example.brief, active: "boost", variants: {} };
  return home + "growth-map/#map=u." + base64url(JSON.stringify(record));
}

const titles = {
  ru: name => `Где ${name.toLowerCase()} теряет деньги: расчёт за 3 минуты`,
  en: name => `Where a ${name.toLowerCase()} loses money: a 3-minute estimate`,
};

export function growthMapSeoMeta(lang, route) {
  const labels = copyLanguage(lang);
  const example = examples[labels].find(item => exampleRoute(item) === route);
  if (!example) return null;
  const name = example.niche.title[labels];
  const amount = money(roundedLoss(example, 1000), lang);
  return {
    title: titles[labels](name),
    description: lang === "ru"
      ? `${name}: в среднем ≈ ${amount} в месяц уходит с заявками без ответа. Бесплатный расчёт: где теряются клиенты и как их вернуть.`
      : `Explore a Growth Map example for ${name.toLowerCase()}. See how missed enquiries are estimated and try the calculator with your own figures.`,
  };
}

export function renderGrowthMapSeoPage(lang, route, { home }) {
  const labels = copyLanguage(lang);
  const example = examples[labels].find(item => exampleRoute(item) === route);
  if (!example) return "";
  const ru = lang === "ru", l = (a, b) => ru ? a : b;
  const pct = value => (value > 0 ? "+" : "") + Math.round(value * 100) + "%";
  const name = example.niche.title[labels];
  const lossRubles = roundedLoss(example, 100);
  const e = example.economies;
  const variantName = { base: l("Фундамент", "Foundation"), boost: l("Ускорение", "Momentum"), auto: l("Автопилот", "Autopilot") };
  const link = mapLink(home, example, lang);
  const tools = example.boost.filter(block => !["traffic"].includes(block.stage)).slice(0, 6);
  const others = examples[labels].filter(item => item !== example).map(item => `<li><a href="${home}growth-map/${item.slug}/">${esc(titles[labels](item.niche.title[labels]).split(":")[0])}</a></li>`).join("");
  const faq = ru ? [
    [`Откуда берутся цифры для ниши «${name}»?`, "Из средних показателей по нише: типичный чек, конверсия, доля повторных клиентов и доля заявок, которые остаются без ответа, когда их принимают в личных сообщениях или по телефону. Чтобы посчитать свой бизнес, укажите свои цифры в калькуляторе."],
    ["Это бесплатно?", "Да. Регистрация не нужна, ответы остаются в вашем браузере. Карту можно скачать или отправить нам, если захотите разобрать её вместе."],
    ["Что делать с результатом?", "Начните с самых больших потерь: обычно это заявки, на которые не успели ответить. Их закрывают бот, онлайн-запись и уведомления менеджеру. Остальное можно добавлять по шагам."],
  ] : [
    [`Where do the ${name.toLowerCase()} figures come from?`, "These are fictional inputs for order value, conversion, repeat customers and missed enquiries. Currency conversions are approximate. Enter your own figures for an estimate of your business."],
    ["Is it free?", "Yes. No sign-up, and your answers stay in your browser. You can download the map or send it to us if you want to go through it together."],
    ["What do I do with the result?", "Start with the biggest loss: usually enquiries nobody answered in time. A bot, online booking and team alerts close that gap. Add the rest step by step."],
  ];
  return `<article class="wrap sub gm-seo">
    <nav class="gm-seo-crumbs" aria-label="${l("Навигация", "Breadcrumbs")}"><a href="${home}growth-map/">${l("Карта роста", "Growth Map")}</a> / <span>${esc(name)}</span></nav>
    <h1>${esc(titles[labels](name).split(":")[0])}</h1>
    <p class="intro">${l(`Пример расчёта для ниши «${esc(name)}» на средних показателях. Чтобы увидеть свои цифры, откройте калькулятор: ниша уже заполнена.`, "This example uses fictional business figures to show how the calculation works. Open the calculator to enter your own figures.")}</p>
    <div class="gm-seo-verdict">
      <div><p class="label">${l("Теряет в месяц", "Lost each month")}</p><p class="gm-seo-sum"${ru ? "" : ` data-region-price="${lossRubles}"`}>≈ ${money(lossRubles, lang)}</p><p>${l(`≈ ${Math.round(e.now.lostLeads)} заявок остаются без ответа`, `≈ ${Math.round(e.now.lostLeads)} enquiries go unanswered`)}</p></div>
      ${example.leaks.length ? `<div><p class="label">${l("Где уходят заявки", "Where enquiries get lost")}</p><ul>${example.leaks.map(block => `<li>${esc(local(block.title, lang))}</li>`).join("")}</ul></div>` : ""}
    </div>
    <div class="actions"><a class="button" href="${link}" data-goal="gm_seo_open">${l("Посчитать свой бизнес", "Calculate my business")}</a><a class="ghost" href="${portalBotLink(labels, "map")}">${l("Спросить в Telegram-боте", "Ask the Telegram bot")}</a></div>
    <h2>${l("Три способа вернуть деньги", "Three ways to win it back")}</h2>
    <div class="gm-seo-paths">${["base", "boost", "auto"].map(key => `<div><b>${variantName[key]}</b><strong>${pct(e[key].growth)}</strong><span>${l("к выручке", "revenue")}</span>${e[key].payback ? `<span>${l(`окупается ≈ за ${e[key].payback} мес.`, `pays back in ≈ ${e[key].payback} mo`)}</span>` : ""}</div>`).join("")}</div>
    <h2>${l("Что обычно помогает", "What usually helps")}</h2>
    <ul class="gm-seo-tools">${tools.map(block => `<li><b>${esc(local(block.title, lang))}</b><span>${esc(local(block.benefit, lang))}</span></li>`).join("")}</ul>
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
  const labels = copyLanguage(lang);
  return slugs.map(slug => examples[labels].find(item => item.slug === slug)).filter(Boolean).map(example => {
    const rubles = roundedLoss(example, 1000);
    return { route: exampleRoute(example), name: example.niche.title[labels], rubles, money: money(rubles, lang) };
  });
}
