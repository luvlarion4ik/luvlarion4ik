// Homepage (v2). One function, RU + EN copy side by side. Data (cases, prices, steps, FAQ, products)
// comes from the other content modules; only layout-specific copy lives here.
import { identity as id, copy } from "./profile.mjs";
import { renderQuiz } from "./pricing.mjs";
import { renderOffers, renderCompanySolutions } from "./solutions.mjs";
import { site, esc, formatStartingPrice, renderTeam, renderProductDetails, renderReferral } from "./site.mjs";
import { growthMapText, renderGrowthMapTeaser } from "./growth-map.mjs";

const pair = (ru, en) => ({ ru, en });
const nodes = pair([
  { icon: "web", route: "website/", label: "Сайт", title: "Сайт, который принимает заявки", text: "Каталог, калькулятор или форма: посетитель видит состав работ и ориентир по цене до звонка, а заявка уходит к вам без ручной переписки." },
  { icon: "bot", route: "telegram-bot/", label: "Бот в Telegram или MAX", title: "Клиент пишет там, где ему удобно", text: "Запись, уточняющие вопросы и напоминания в мессенджере. Менеджер получает готовую заявку в рабочий чат." },
  { icon: "layers", route: "", case: "orient-logic", label: "CRM и интеграции", title: "Заявка с контекстом, а не просто текст", text: "В CRM попадает всё, что выбрал клиент и что он спросил. Данные связываются с учётом и документами, чтобы не переносить их вручную." },
  { icon: "support", route: "cabinet/", label: "Личный кабинет", title: "Статус заказа без лишних звонков", text: "Клиент видит заявку, смету, версии работы и счета в одном месте, а команда меньше отвечает на вопросы «как там мой заказ»." },
  { icon: "ai", route: "ai-assistant/", label: "ИИ-ассистент", title: "Ответы по вашим материалам", text: "Отвечает на типовые вопросы и передаёт сложные случаи менеджеру. Модель можно развернуть на ваших серверах, если данные нельзя выносить наружу." }
], [
  { icon: "web", route: "website/", label: "Website", title: "A website that takes enquiries", text: "A catalogue, calculator or form: visitors see the scope and a price guide before the call, and the enquiry reaches you without manual back and forth." },
  { icon: "bot", route: "telegram-bot/", label: "Telegram or MAX bot", title: "Clients write where it suits them", text: "Booking, follow-up questions and reminders inside the messenger. A manager receives a ready enquiry in the team chat." },
  { icon: "layers", route: "", case: "orient-logic", label: "CRM and integrations", title: "An enquiry with context, not a bare message", text: "The CRM receives what the client chose and asked. Data connects to accounting and documents so nobody retypes it." },
  { icon: "support", route: "cabinet/", label: "Client portal", title: "Order status without the extra calls", text: "Clients see the request, estimate, work versions and invoices in one place, and your team answers fewer “where is my order” messages." },
  { icon: "ai", route: "ai-assistant/", label: "AI assistant", title: "Answers from your own material", text: "Answers common questions and hands difficult cases to a manager. The model can run on your servers when data must stay inside." }
]);

export function renderHome(ctx) {
  const { lang, icons, asset, home, work, lab, packages, link, beta, social, person, caseRoute, pic, segmentPicker = "", audienceLabel = "" } = ctx;
  const ru = lang === "ru", t = copy[lang], l = (a, b) => ru ? a : b;
  const head = (h, lede = "") => `<div class="sec-head"><h2>${h}</h2>${lede ? `<p class="lede">${lede}</p>` : ""}</div>`;
  const featured = work.find(c => c.name === "Orient Logic") ?? work[0];
  const initials = person.split(" ").map(w => w[0]).join("");
  const clientCount = work.filter(p => !p.concept).length, demoCount = work.length - clientCount;

  const hero = `<section class="hero2" id="top">
    <div class="wrap"><div class="giant" aria-hidden="true"><span>Devlarion</span></div></div>
    <a class="hero-stage" href="${home}${caseRoute(featured)}" aria-label="${esc(featured.name)}">
      <div class="hero-browser"><span aria-hidden="true">orientlogic.ru</span><img src="${asset + featured.image}" width="1440" height="900" alt="" fetchpriority="high"></div>
      <img class="hero-phone" src="${asset + featured.mobile}" width="390" height="844" alt="">
    </a>
    <p class="hero-caption"><span>${l("Orient Logic: сайт с расчётом доставки, заявки в CRM и личный кабинет клиента", "Orient Logic: a website with delivery quotes, enquiries in the CRM and a client portal")}</span><a href="${home}${caseRoute(featured)}">${l("Как это сделано", "How it was built")} →</a></p>
    <div class="wrap hero-copy2">
      <h1>${t.title}</h1>
      <div><p class="intro">${t.intro}</p>
        <div class="actions"><a class="button" href="#small-business" data-goal="packages">${l("Цены для малого бизнеса", "Prices for small businesses")}</a><a class="ghost" href="#companies">${l("Для компаний", "For companies")}</a></div>
        <a class="byline" href="#bureau">${person}, ${l("основатель Devlarion", "founder of Devlarion")}</a></div>
    </div></section>`;

  const mani = `<section class="mani wrap reveal"><p>${ru
    ? `Сайт нужен, чтобы <b>приходили заявки</b>, а бот — чтобы <b>меньше отвечать руками</b>. Поэтому я начинаю с того, как у вас сейчас идёт работа, называю цену до старта и остаюсь на связи сам, от первого сообщения до сдачи.`
    : `A website is there to <b>bring in enquiries</b>, and a bot is there so you <b>answer fewer of them by hand</b>. So I start with how your work runs today, give you the price before we begin, and stay your contact myself, from the first message to handover.`}</p>
    <div class="who"><i aria-hidden="true">${esc(initials)}</i><span><b>${person}</b>${t.about}</span></div></section>`;

  const slivers = work.map((p, i) => `<a class="sl${i === 0 ? " on" : ""}" href="${home + caseRoute(p)}" id="${esc(p.id)}" aria-label="${esc(p.name)}">
      <span class="sl-num" aria-hidden="true">${i + 1}</span>${p.concept ? `<span class="sl-tag demo-badge">${l("Демо", "Demo")}</span>` : ""}
      <img class="sl-img" src="${asset + p.image}" width="${p.size[0]}" height="${p.size[1]}" alt="${esc(p.alt)}" ${i ? 'loading="lazy"' : ""}>
      <span class="sl-cap"><span><small>${esc(p.type)}</small><h3>${esc(p.name)}</h3><p>${esc(p.result)}</p></span><span class="go">${l("Открыть кейс", "Open case")} ${icons.diagonal}</span></span></a>`).join("");
  const arrow = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const workSec = `<section id="work" class="section wrap"><div class="sec-head"><div><h2>${t.work}</h2><p class="lede" style="margin-top:.8rem">${ru ? `${clientCount} клиентских проекта и ${demoCount} демонстрационных. Наведите или нажмите, чтобы раскрыть.` : `${clientCount} client projects and ${demoCount} demos. Hover or tap to open one.`}</p></div>
    <div class="sl-ctrl"><span id="slcount">1 ${l("из", "of")} ${work.length}</span><button class="round" id="slprev" aria-label="${l("Предыдущий кейс", "Previous case")}" type="button">${arrow("M15 6l-6 6 6 6")}</button><button class="round" id="slnext" aria-label="${l("Следующий кейс", "Next case")}" type="button">${arrow("M9 6l6 6-6 6")}</button></div></div>
    <div class="sliv" id="sliv">${slivers}</div></section>`;

  const rows = packages.map((p, i) => `<div class="svc-row"><span class="svc-n" aria-hidden="true">${i + 1}</span>
      <div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></div>
      <div class="svc-price" data-region-price-row><span class="starter-price-prefix">${l("от", "from")}</span><strong class="starter-price-amount" data-region-price="${p.rub}">${formatStartingPrice(p.rub, lang)}</strong></div>
      ${link(l("Обсудить", "Discuss"), id.telegram + "?text=" + encodeURIComponent(l("Хочу обсудить пакет «", "I'd like to discuss the “") + p.title + l("».", "”.")), "link", "telegram")}</div>`).join("");
  const services = `<section id="services" class="section wrap">${head(l("Услуги и цены", "Services and prices"), l("Цены «от» для типовых задач. Точную сумму называем после созвона, до начала работ.", "Starting prices for typical work. You get the exact figure after a call, before anything starts."))}
    <div id="small-business" class="service-group" style="margin-top:0"><h3>${l("Для малого бизнеса", "For small businesses")}</h3><p>${l("Для самозанятых, ИП и небольших команд. В каждом пакете один сценарий. Оплату, CRM и другие функции оцениваем отдельно.", "For freelancers, sole proprietors and small teams. Each package covers one workflow. Payments, CRM and other features are quoted separately.")}</p><div class="svc">${rows}</div></div>
    <p data-region-note hidden></p>
    <div id="companies" class="service-group"><h3>${l("Для компаний", "For companies")}</h3><p>${l("Выберите направление, чтобы посмотреть состав работ, варианты внедрения и ориентир по бюджету.", "Choose a service to see the scope, deployment options and starting price.")}</p>${renderCompanySolutions(lang, icons, site.pricing)}</div>
    <aside class="service-support"><div><strong>${l("Два месяца поддержки", "Two months of support")}</strong><p>${l("Исправления в согласованном объёме входят в каждый проект.", "Every project includes fixes within the agreed scope.")}</p></div>${link(t.estimate, "#quiz")}</aside></section>`;

  const n = nodes[lang];
  const sys = `<section id="system" class="section wrap">${head(l("Из чего собирается система", "What the system is made of"), l("Можно заказать одно звено или связать несколько. Нажмите на звено, чтобы увидеть, зачем оно нужно.", "Order one piece or connect several. Select one to see what it is for."))}
    <div class="sys reveal"><div class="sys-grid">
      <ol class="sys-nodes" role="tablist" aria-label="${l("Звенья системы", "System parts")}">${n.map((x, i) => `<li><button type="button" class="sys-node" role="tab" aria-selected="false"><i>${icons[x.icon] ?? String(i + 1)}</i><b>${x.label}</b></button></li>`).join("")}</ol>
      <div class="sys-info" aria-live="polite">${n.map(x => {
        const href = x.case ? home + "work/" + x.case + "/" : home + x.route;
        return `<div class="sys-panel" role="tabpanel"><span class="label">${x.label}</span><h3>${x.title}</h3><p>${x.text}</p><span class="ex"><a href="${href}">${x.case ? l("Пример: Orient Logic", "Example: Orient Logic") : l("Подробнее", "Learn more")} →</a></span></div>`;
      }).join("")}</div></div></div></section>`;

  const process = `<section id="process" class="section wrap">${head(l("Как идёт работа", "How the work goes"), l("Пять шагов от первого сообщения до поддержки после сдачи.", "Five steps from the first message to support after handover."))}
    <div class="tl" role="tablist" aria-label="${t.process}">${t.steps.map(([h], i) => `<button type="button" class="tl-step" role="tab" aria-selected="false"><span class="k">${i + 1}</span><b>${h}</b></button>`).join("")}</div>
    <div class="tl-body reveal">${t.steps.map(([h, p], i) => `<div class="tl-panel" role="tabpanel"><span class="label">${l("Шаг", "Step")} ${i + 1} ${l("из", "of")} ${t.steps.length}</span><h3>${h}</h3><p>${p}</p></div>`).join("")}</div></section>`;

  const watchIntro = l("Ассистент для iPhone и Apple Watch в закрытом бета-тестировании. В режиме «Тихий суфлёр» подсказка появляется на затемнённом экране часов.", "An assistant for iPhone and Apple Watch, currently in closed beta. Silent Prompter displays a suggestion on the dimmed watch face.");
  const feature = `<section class="product-feature reveal"><div><small>watchOS / iOS</small><h2>AuraWatch</h2><p style="margin:1rem 0 1.5rem">${watchIntro}</p><div class="actions">${beta}${link(l("Подробнее", "Explore"), home + "aurawatch/")}</div></div><div class="product-visual">${pic("brand/watch.webp", "Apple Watch", [1050, 700])}</div></section>`;
  const products = `<section id="products" class="section wrap">${head(l("Свои продукты", "Our own products"), l("То, что мы делаем для себя. Часть уже в бете, часть готовим к выпуску.", "What we build for ourselves. Some are in beta, some are being prepared for release."))}
    <div class="lab product-list">${lab.map(p => `<article class="${p.preview ? "product-card" : "product-lead"}">${ctx.productPreviews[p.preview] ?? ""}<div><small>${esc(p.status)}</small><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p>${renderProductDetails(lang, p.details)}${p.links.length ? `<div class="product-links">${p.links.map(a => link(a.label, a.href)).join("")}</div>` : ""}</div></article>`).join("")}</div></section>`;

  const about = `<section id="about" class="section wrap"><p class="intro" style="max-width:60ch;font-size:clamp(1.1rem,1.6vw,1.3rem)">${l("Devlarion разрабатывает сайты, ботов, мобильные приложения и ИИ-сервисы для бизнеса. Ведём проект от аналитики и дизайна до запуска и поддержки. Работаем по договору с ИП. Состав, смету и этапы согласуем до начала работ.", "Devlarion builds websites, bots, mobile apps and AI services for businesses. We cover discovery, design, delivery and support, with the scope, budget and milestones agreed before work begins.")}</p></section>`;
  const team = `<section id="bureau" class="section wrap"><h2>${t.bureau}</h2>${renderTeam(lang, { bio: t.bio, work, home, asset, link })}</section>`;
  const faq = `<section id="faq" class="section wrap"><h2>${t.faq}</h2>${t.faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;
  const quiz = `<section id="quiz" class="section wrap"><h2>${l("Рассчитать стоимость", "Estimate the cost")}</h2>${renderQuiz(lang, id.telegram, site.pricing, site.portal)}<p class="gm-quiz-link"><a class="underlined" href="${home}growth-map/">${esc(growthMapText(lang, "home.quiz.growthMap"))}</a></p>${renderReferral(lang, id.telegram)}</section>`;

  const book = `<section id="contact" class="book reveal"><div><h2>${l("Расскажите о задаче", "Tell us about the task")}</h2><p>${t.close}</p>${social}</div>
    <form class="book-form" data-tg-form="${esc(id.telegram)}"><label>${l("Что нужно сделать", "What needs doing")}<textarea name="brief" placeholder="${l("Например: заявки приходят в WhatsApp и теряются, хочу бота и таблицу", "For example: enquiries arrive in WhatsApp and get lost, I want a bot and a spreadsheet")}"></textarea></label>
      <button class="button" type="submit" data-goal="telegram">${l("Продолжить в Telegram", "Continue in Telegram")}</button>
      <p>${l("Откроется Telegram с этим текстом. Отправляете вы сами.", "Telegram opens with this text. You send it yourself.")}</p></form></section>`;

  const audience = segmentPicker ? `<section id="audience" class="section wrap">${head(audienceLabel || l("Для кого", "Who it’s for"), l("Выберите, что ближе: цены и состав работ на каждой странице свои.", "Pick what fits: each page has its own prices and scope."))}${segmentPicker}</section>` : "";

  const startStrip = `<section class="section"><div class="st-strip reveal"><div><h2>${l("Сайт и Telegram-бот за 12 990 ₽", "A website and Telegram bot for 12,990 ₽")}</h2><p>${l("Готовый дизайн, заявки в Telegram, запуск за 1–3 дня. Оплата онлайн.", "Ready design, enquiries in Telegram, live in 1–3 days. Pay online.")}</p></div><a class="button" href="${home}start/" data-goal="start_home">${l("Собрать заказ", "Build my order")}</a></div></section>`;

  if (ctx.parts) return { hero, startStrip, mani, sys };
  return [hero, startStrip, mani, audience, workSec, services, renderOffers(lang, icons, site.ready), sys, process, renderGrowthMapTeaser(lang, home), feature, products, about, team, faq, quiz, book].join("\n");
}
