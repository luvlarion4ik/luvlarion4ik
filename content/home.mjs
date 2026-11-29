// Homepage (v2). One function, RU + EN copy side by side. Data (cases, prices, steps, FAQ, products)
// comes from the other content modules; only layout-specific copy lives here.
import { identity as id, copy } from "./profile.mjs";
import { renderQuiz } from "./pricing.mjs";
import { renderOffers, renderCompanySolutions } from "./solutions.mjs";
import { site, esc, formatStartingPrice, renderTeam, renderProductDetails, renderReferral } from "./site.mjs";
import { growthMapText, renderGrowthMapTeaser } from "./growth-map.mjs";

const pair = (ru, en) => ({ ru, en });
const marquee = pair(
  ["Сайты", "Telegram-боты", "MAX-боты", "Мини-приложения", "CRM", "ИИ-ассистенты", "Личные кабинеты", "Интеграции"],
  ["Websites", "Telegram bots", "MAX bots", "Mini apps", "CRM", "AI assistants", "Client portals", "Integrations"]);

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
  const { lang, icons, asset, home, work, lab, packages, link, tg, beta, social, person, caseRoute, serviceIcon, pic } = ctx;
  const ru = lang === "ru", t = copy[lang], l = (a, b) => ru ? a : b;
  const sec = (key, head, body, cls = "") => `<section id="${key}" class="section wrap ${cls}"><h2 class="duo">${head}</h2>${body}</section>`;
  const featured = work.find(c => c.name === "Orient Logic") ?? work[0];
  const initials = person.split(" ").map(w => w[0]).join("");

  const hero = `<section class="hero2" id="top">
    <div class="wrap hero-meta mono"><span>${esc(t.eyebrow)}</span><span>${l("Кейсов в портфолио", "Projects in portfolio")} · ${work.length}</span></div>
    <div class="wrap"><div class="giant" aria-hidden="true"><span>DEVLARION</span></div></div>
    <a class="hero-stage reveal" href="${home}${caseRoute(featured)}" aria-label="${esc(featured.name)}">
      <div class="hero-browser"><span aria-hidden="true">orientlogic.ru</span><img src="${asset + featured.image}" width="1440" height="900" alt="" fetchpriority="high"></div>
      <img class="hero-phone" src="${asset + featured.mobile}" width="390" height="844" alt="">
      <div class="chip chip--a">${icons.layers}<div><b>${l("Сайт · CRM · кабинет", "Site · CRM · portal")}</b><span>${l("Клиентский проект Orient Logic", "Client project Orient Logic")}</span></div></div>
      <div class="chip chip--b">${icons.bot}<div><b>${l("Бот в Telegram и MAX", "Telegram and MAX bots")}</b><span>${l("Запись и заявки", "Booking and enquiries")}</span></div></div>
    </a>
    <div class="wrap hero-copy2">
      <h1 class="duo">${ru ? "<b>Сайты, боты</b> <span>и ИИ-сервисы</span>" : "<b>Websites, bots</b> <span>and AI services</span>"}</h1>
      <div><p class="intro">${t.intro}</p>
        <div class="actions"><a class="button" href="#small-business" data-goal="packages">${l("Для малого бизнеса", "For small businesses")} ${icons.diagonal}</a><a class="ghost" href="#companies">${l("Для компаний", "For companies")}</a></div>
        <a class="byline" href="#bureau">${person} · ${t.about}</a></div>
    </div></section>`;

  const marq = `<div class="marq" aria-hidden="true"><div class="marq-track">${[...marquee[lang], ...marquee[lang]].map(x => `<span>${x}</span><i></i>`).join("")}</div></div>`;

  const pill = i => `<span class="pill">${pic(work[i % work.length].image, "", [1440, 900])}</span>`;
  const mani = `<section class="mani wrap reveal"><p>${ru
    ? `Сайт должен <b>принимать заявки</b> ${pill(0)} а бот <b>экономить часы</b> ${pill(1)} Поэтому мы проектируем процесс целиком, называем цену заранее и ведём проект <b>одним контактом</b> ${pill(2)} от первого сообщения до сдачи.`
    : `A website should <b>take enquiries</b> ${pill(0)} and a bot should <b>save hours</b> ${pill(1)} So we design the whole workflow, name the price up front and run the project through <b>one point of contact</b> ${pill(2)} from the first message to handover.`}</p>
    <div class="who"><i aria-hidden="true">${esc(initials)}</i><span><b>${person}</b>${t.about}</span></div></section>`;

  const slivers = work.map((p, i) => `<a class="sl${i === 0 ? " on" : ""}" href="${home + caseRoute(p)}" id="${esc(p.id)}" aria-label="${esc(p.name)}">
      <span class="sl-num">${String(i + 1).padStart(2, "0")}</span>${p.concept ? `<span class="sl-tag demo-badge">${l("Демо-данные", "Demo data")}</span>` : ""}
      <img class="sl-img" src="${asset + p.image}" width="${p.size[0]}" height="${p.size[1]}" alt="${esc(p.alt)}" ${i ? 'loading="lazy"' : ""}>
      <span class="sl-cap"><span><small>${esc(p.type)}</small><h3>${esc(p.name)}</h3><p>${esc(p.result)}</p></span><span class="go" aria-hidden="true">${icons.diagonal}</span></span></a>`).join("");
  const workSec = `<section id="work" class="section wrap"><div class="sec-head"><div><span class="mono">${l("Кейсы", "Work")} · 01</span><h2 class="duo">${ru ? "<b>Избранные кейсы.</b> <span>Что получил клиент.</span>" : "<b>Selected work.</b> <span>What the client got.</span>"}</h2></div>
    <div class="sl-ctrl"><span class="mono" id="slcount">01 / ${String(work.length).padStart(2, "0")}</span><button class="round" id="slprev" aria-label="${l("Предыдущий", "Previous")}" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg></button><button class="round" id="slnext" aria-label="${l("Следующий", "Next")}" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
    <div class="sliv" id="sliv">${slivers}</div></section>`;

  const rows = packages.map((p, i) => `<div class="svc-row reveal"><span class="svc-n" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
      <div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></div>
      <div class="svc-price" data-region-price-row><span class="starter-price-prefix">${l("от", "from")}</span><strong class="starter-price-amount" data-region-price="${p.rub}">${formatStartingPrice(p.rub, lang)}</strong></div>
      ${link(l("Обсудить пакет", "Discuss this package"), id.telegram + "?text=" + encodeURIComponent(l("Хочу обсудить пакет «", "I'd like to discuss the “") + p.title + l("».", "”.")), "link", "telegram")}</div>`).join("");
  const services = `<section id="services" class="section wrap"><div class="sec-head"><div><span class="mono">${t.services} · 02</span><h2 class="duo">${ru ? "<b>Услуги.</b> <span>Цена и состав заранее.</span>" : "<b>Services.</b> <span>Price and scope up front.</span>"}</h2></div></div>
    <div id="small-business" class="service-group" style="margin-top:0"><h3>${l("Стартовые пакеты для малого бизнеса", "Starter packages for small businesses")}</h3><p style="color:var(--sub);max-width:62ch;margin:.7rem 0 1.5rem">${l("Для самозанятых, ИП и небольших команд. В каждом пакете один сценарий. Если нужны оплата, CRM или дополнительные функции, оценим их отдельно.", "For freelancers, sole proprietors and small teams. Each package covers one workflow. We quote payment processing, CRM integrations and extra features separately.")}</p><div class="svc">${rows}</div></div>
    <p data-region-note hidden></p>
    <div id="companies" class="service-group"><h3>${l("Решения для компаний", "Solutions for companies")}</h3><p style="color:var(--sub);max-width:62ch;margin:.7rem 0 1.5rem">${l("Выберите направление, чтобы посмотреть состав работ, варианты внедрения и ориентир по бюджету.", "Choose a service to see the scope, deployment options and starting price.")}</p>${renderCompanySolutions(lang, icons, site.pricing)}</div>
    <aside class="service-support"><div><strong>${l("Два месяца поддержки", "Two months of support")}</strong><p>${l("Исправления в согласованном объёме входят в каждый проект.", "Every project includes fixes within the agreed scope.")}</p></div>${link(t.estimate, "#quiz")}</aside></section>`;

  const n = nodes[lang];
  const sys = `<section id="system" class="section wrap"><div class="sec-head"><div><span class="mono">${l("Система", "System")} · 03</span><h2 class="duo">${ru ? "<b>Система целиком.</b> <span>От заявки до кабинета.</span>" : "<b>The whole system.</b> <span>From enquiry to client portal.</span>"}</h2></div><p class="lede">${l("Выберите звено, чтобы увидеть, что оно решает для бизнеса. Берём одно или собираем цепочку.", "Pick a link to see what it solves for the business. Take one or chain them together.")}</p></div>
    <div class="sys reveal"><div class="sys-grid">
      <ol class="sys-nodes" role="tablist" aria-label="${l("Звенья системы", "System links")}">${n.map((x, i) => `<li><button type="button" class="sys-node" role="tab" aria-selected="false"><i>${icons[x.icon] ?? String(i + 1)}</i><b>${x.label}</b></button></li>`).join("")}</ol>
      <div class="sys-info" aria-live="polite">${n.map((x, i) => {
        const href = x.case ? home + "work/" + x.case + "/" : home + x.route;
        return `<div class="sys-panel" role="tabpanel"><span class="mono">${l("Звено", "Link")} 0${i + 1} / 05</span><h3>${x.title}</h3><p>${x.text}</p><span class="ex"><a href="${href}">${x.case ? l("Смотреть кейс", "See the case") : l("Подробнее", "Learn more")} →</a></span></div>`;
      }).join("")}</div></div></div></section>`;

  const process = `<section id="process" class="section wrap"><div class="sec-head"><div><span class="mono">${l("Процесс", "Process")} · 04</span><h2 class="duo">${ru ? "<b>От задачи</b> <span>до запуска</span>" : "<b>From brief</b> <span>to launch</span>"}</h2></div></div>
    <div class="tl" role="tablist" aria-label="${t.process}">${t.steps.map(([h], i) => `<button type="button" class="tl-step" role="tab" aria-selected="false"><span class="k">0${i + 1}</span><b>${h}</b></button>`).join("")}</div>
    <div class="tl-body reveal"><div>${t.steps.map(([h, p], i) => `<div class="tl-panel" role="tabpanel"><span class="mono">${l("Шаг", "Step")} 0${i + 1} / 05</span><h3>${h}</h3><p>${p}</p></div>`).join("")}</div><div class="tl-big" aria-hidden="true">01</div></div></section>`;

  const watchIntro = l("Ассистент для iPhone и Apple Watch в закрытом бета-тестировании. В режиме «Тихий суфлёр» подсказка появляется на затемнённом экране часов.", "An assistant for iPhone and Apple Watch, currently in closed beta. Silent Prompter displays a suggestion on the dimmed watch face.");
  const feature = `<section class="product-feature reveal"><div><small>watchOS / iOS</small><h2>AuraWatch</h2><p style="margin:1rem 0 1.5rem">${watchIntro}</p><div class="actions">${beta}${link(l("Подробнее", "Explore"), home + "aurawatch/")}</div></div><div class="product-visual">${pic("brand/watch.webp", "Apple Watch", [1050, 700])}</div></section>`;
  const products = `<section id="products" class="section wrap"><div class="sec-head"><div><span class="mono">${l("Продукты", "Products")} · 05</span><h2 class="duo">${ru ? "<b>Продукты</b> <span>Devlarion</span>" : "<b>Devlarion</b> <span>products</span>"}</h2></div></div>
    <div class="lab product-list">${lab.map(p => `<article class="${p.preview ? "product-card" : "product-lead"}">${ctx.productPreviews[p.preview] ?? ""}<div><small>${esc(p.status)}</small><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p>${renderProductDetails(lang, p.details)}${p.links.length ? `<div class="product-links">${p.links.map(a => link(a.label, a.href)).join("")}</div>` : ""}</div></article>`).join("")}</div></section>`;

  const about = `<section id="about" class="section wrap"><p class="intro" style="max-width:60ch;font-size:clamp(1.1rem,1.6vw,1.4rem)">${l("Devlarion разрабатывает сайты, ботов, мобильные приложения и ИИ-сервисы для бизнеса. Ведём проект от аналитики и дизайна до запуска и поддержки. Работаем по договору с ИП. Состав, смету и этапы согласуем до начала работ.", "Devlarion builds websites, bots, mobile apps and AI services for businesses. We cover discovery, design, delivery and support, with the scope, budget and milestones agreed before work begins.")}</p></section>`;
  const team = sec("bureau", ru ? "<b>Команда</b>" : "<b>Team</b>", renderTeam(lang, { bio: t.bio, work, home, asset, link }));
  const faq = sec("faq", ru ? "<b>Частые</b> <span>вопросы</span>" : "<b>Common</b> <span>questions</span>", t.faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join(""));
  const quiz = sec("quiz", ru ? "<b>Рассчитать</b> <span>проект</span>" : "<b>Estimate</b> <span>a project</span>", renderQuiz(lang, id.telegram, site.pricing, site.portal) + `<p class="gm-quiz-link"><a class="underlined" href="${home}growth-map/">${esc(growthMapText(lang, "home.quiz.growthMap"))}</a></p>` + renderReferral(lang, id.telegram));

  const book = `<section id="contact" class="book reveal"><div><span class="mono" style="color:inherit;opacity:.7">${l("Контакты", "Contact")}</span><h2 style="margin-top:1rem">${t.ask}</h2><p>${t.close}</p>${social}</div>
    <form class="book-form" data-tg-form="${esc(id.telegram)}"><label>${l("Опишите задачу", "Describe the task")}<textarea name="brief" placeholder="${l("Какой процесс хотите изменить и как он выглядит сейчас", "Which workflow you want to change and how it works today")}"></textarea></label>
      <button class="button" type="submit" data-goal="telegram">${l("Открыть в Telegram", "Open in Telegram")} ${icons.diagonal}</button>
      <p class="mono" style="margin:0">${l("Сообщение не отправляется само: вы увидите черновик в Telegram.", "Nothing is sent automatically: you will see a draft in Telegram.")}</p></form></section>`;

  return [hero, marq, mani, workSec, services, renderOffers(lang, icons, site.ready), sys, process, renderGrowthMapTeaser(lang, home), feature, products, about, team, faq, quiz, book].join("\n");
}
