// Search landing pages for the Growth Map: "where a coffee shop loses money", one page per popular niche.
// Each page runs the real engine at build time on sample figures, shows that example and
// links to the calculator with the niche already filled in. Each row in seoNiches has a matching entry in scenarios.
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { esc, formatStartingPrice } from "./site.mjs";
import { scenarios } from "./growth-map-scenarios.mjs";
import { portalBotLink } from "./profile.mjs";

const context = createContext({ window: {} });
for (const name of ["gm-copy.js", "gm-catalog.js", "gm-engine.js"]) {
  runInContext(readFileSync(new URL("../docs/assets/growth-map/" + name, import.meta.url), "utf8"), context, { filename: name });
}
const { engine, catalog } = context.window.DevlarionGM;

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
  const sample = scenarios[slug];
  const { leads, lost, closePct, check, marginPct } = sample;
  const brief = engine.normalizeBrief({
    leads, dropPct: lost / leads * 100, closePct, check, marginPct, includesRepeats: true,
    category, niche, size, sources: pick(sources, sourceIds), intake: pick(intake, intakeIds),
    currency: lang === "ru" ? "RUB" : "EUR",
  }, catalog);
  const variants = engine.buildAll(brief, catalog);
  const now = engine.economy(brief, variants.now, catalog);
  const nicheData = catalog.categories.find(c => c.id === category).niches.find(n => n.id === niche);
  return { slug, brief, now, niche: nicheData, copy: sample[lang] };
}

const examples = {
  ru: seoNiches.map(niche => exampleFor(niche, "ru")),
  en: seoNiches.map(niche => exampleFor(niche, "en")),
};
const copyLanguage = lang => lang === "ru" ? "ru" : "en";
const exampleRoute = example => "growth-map/" + example.slug + "/";
const roundedLoss = (example, step) => Math.round(example.now.leaking / step) * step;
const money = (rubles, lang) => formatStartingPrice(rubles, lang).replace(/^≈\s*/, "");
export const seoRoutes = examples.en.map(exampleRoute);

const base64url = text => Buffer.from(text, "utf8").toString("base64url");
function mapLink(home, example, lang) {
  const now = new Date("2026-11-30T00:00:00Z");
  const record = { format: "devlarion.growthmap", version: 1, compact: true, id: "gm_seo_" + example.slug, createdAt: now.toISOString(), updatedAt: now.toISOString(), lang: copyLanguage(lang), source: "manual", brief: example.brief, active: "boost", variants: {} };
  return home + "growth-map/#map=u." + base64url(JSON.stringify(record));
}

function lookup(lang, route) {
  return examples[copyLanguage(lang)].find(item => exampleRoute(item) === route);
}

export function growthMapSeoMeta(lang, route) {
  const example = lookup(lang, route);
  if (!example) return null;
  const [title, scenario] = example.copy;
  return { title, description: (lang === "ru" ? "Пример расчёта. " : "Growth Map example. ") + scenario };
}

// Keep the same plain text in the visible FAQ and its JSON-LD.
export function growthMapSeoFaq(lang, route) {
  if (!lookup(lang, route)) return [];
  return lang === "ru" ? [
    ["Откуда взяты цифры?", "Это вымышленный пример за один месяц. В калькуляторе замените числа своими. Если не знаете долю оплат, проверьте несколько вариантов и сравните результаты."],
    ["Как оценить эффект?", "Сравните одинаковые периоды до и после изменения. Из дополнительной выручки вычтите переменные расходы, затем учтите стоимость внедрения и поддержки."],
    ["Куда попадают мои данные?", "Базовый расчёт работает в браузере. Если включить ИИ-разбор, CLODEX получит ответы без названия компании и контактов, а также расчётные показатели. Для передачи текстового описания нужно отдельное разрешение."],
  ] : [
    ["Where do the numbers come from?", "This monthly example uses fictional business figures. Replace them in the calculator. If you are unsure about conversion, try several rates and compare the results."],
    ["How can I measure the impact?", "Compare equivalent periods before and after the change. Deduct variable costs from additional revenue, then account for implementation and support."],
    ["Where does my data go?", "The basic calculation runs in your browser. If you enable AI analysis, CLODEX receives your answers without the company name or contact details, along with calculated figures. Sending free text requires separate permission."],
  ];
}

export function renderGrowthMapSeoPage(lang, route, { home }) {
  const example = lookup(lang, route);
  if (!example) return "";
  const labels = copyLanguage(lang);
  const l = (ru, en) => lang === "ru" ? ru : en;
  const { brief, now, copy: [heading, scenario, check] } = example;
  const lost = Math.round(now.lostLeads);
  const revenue = Math.round(now.lostLeads * now.conv * now.check);
  const contribution = roundedLoss(example, 100);
  const amount = rubles => `<span data-region-price="${rubles}">${formatStartingPrice(rubles, lang)}</span>`;
  const others = examples[labels].filter(item => item !== example).map(item =>
    `<li><a href="${home}${exampleRoute(item)}">${esc(item.niche.title[labels])}</a></li>`).join("");
  return `<article class="wrap sub gm-seo">
    <nav class="gm-seo-crumbs" aria-label="${l("Навигация", "Breadcrumbs")}"><a href="${home}growth-map/">${l("Карта роста", "Growth Map")}</a> / <span>${esc(example.niche.title[labels])}</span></nav>
    <h1>${esc(heading)}</h1>
    <p class="label">${l("Пример за месяц на вымышленных данных", "Monthly example with fictional figures")}</p>
    <p class="intro">${esc(scenario)}</p>
    <div class="gm-seo-verdict">
      <div>
        <p class="label">${l("После переменных расходов", "After variable costs")}</p>
        <p class="gm-seo-sum" data-region-price="${contribution}">≈ ${money(contribution, lang)}</p>
        <p>${l("Возможная выручка", "Potential revenue")} · ${amount(revenue)}</p>
      </div>
      <div>
        <p class="label">${l("Как получилась сумма", "How the estimate works")}</p>
        <p>${amount(brief.check)} × ${lost} × ${brief.closePct}% → ${amount(revenue)}</p>
        <p>${amount(revenue)} × ${brief.marginPct}% → ${amount(contribution)}</p>
      </div>
    </div>
    <div class="actions"><a class="button" href="${mapLink(home, example, lang)}" data-goal="gm_seo_open">${l("Открыть пример в калькуляторе", "Open example in calculator")}</a><a class="ghost" href="${portalBotLink(labels, "map")}">${l("Спросить в Telegram-боте", "Ask the Telegram bot")}</a></div>
    <p>${l("Умножили число упущенных возможностей на долю оплат и средний чек. Из выручки вычли переменные расходы. Чтобы получить чистую прибыль, нужно учесть и остальные затраты.", "Multiply missed opportunities by the conversion rate and average sale. Deduct variable costs from revenue. All remaining expenses still need to be accounted for to get net profit.")}</p>
    <h2>${l("Что проверить у себя", "What to check in your business")}</h2>
    <p class="intro">${esc(check)}</p>
    <h2>${l("Вопросы", "Questions")}</h2>
    ${growthMapSeoFaq(lang, route).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
    <p><a class="link" href="${home}privacy/">${l("Как обрабатываются данные", "How your data is handled")}</a></p>
    <h2>${l("Другие ниши", "Other niches")}</h2>
    <ul class="gm-seo-others">${others}</ul>
  </article>`;
}

// Homepage teasers use the same examples as their linked pages.
export function seoTeaser(lang, slugs = ["salon", "coffee-shop", "dentistry", "online-school"]) {
  const labels = copyLanguage(lang);
  return slugs.map(slug => examples[labels].find(item => item.slug === slug)).filter(Boolean).map(example => {
    const rubles = roundedLoss(example, 1000);
    return { route: exampleRoute(example), name: example.niche.title[labels], rubles, money: money(rubles, lang) };
  });
}
