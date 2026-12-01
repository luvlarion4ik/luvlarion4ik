import { copy } from "./profile.mjs";
import { builderAddons, packageBasePrice } from "./package-offer.mjs";
import { esc, formatStartingPrice } from "./site.mjs";

const pair = (ru, en) => ({ ru, en });
const nodes = pair([
  { icon: "web", route: "website/", label: "Сайт", title: "Сайт, который принимает заявки", text: "Каталог, калькулятор или форма: посетитель видит состав работ и ориентир по цене до звонка, а заявка уходит к вам без ручной переписки." },
  { icon: "bot", route: "telegram-bot/", label: "Бот в Telegram или MAX", title: "Клиент пишет там, где ему удобно", text: "Запись, уточняющие вопросы и напоминания в мессенджере. Менеджер получает готовую заявку в рабочий чат." },
  { icon: "layers", route: "", case: "orient-logic", label: "CRM и интеграции", title: "Что получает менеджер в CRM", text: "В CRM попадает всё, что выбрал клиент и что он спросил. Данные связываются с учётом и документами, чтобы не переносить их вручную." },
  { icon: "support", route: "cabinet/", label: "Личный кабинет", title: "Статус заказа без лишних звонков", text: "Клиент видит заявку, смету, версии работы и счета в одном месте, а команда меньше отвечает на вопросы «как там мой заказ»." },
  { icon: "ai", route: "ai-assistant/", label: "ИИ-ассистент", title: "Ответы по вашим материалам", text: "Отвечает на типовые вопросы и передаёт сложные случаи менеджеру. Модель можно развернуть на ваших серверах, если данные нельзя выносить наружу." }
], [
  { icon: "web", route: "website/", label: "Website", title: "A website that takes enquiries", text: "A catalogue, calculator or form: visitors see the scope and a price guide before the call, and the enquiry reaches you without manual back and forth." },
  { icon: "bot", route: "telegram-bot/", label: "Telegram or MAX bot", title: "Clients write where it suits them", text: "Booking, follow-up questions and reminders inside the messenger. A manager receives a ready enquiry in the team chat." },
  { icon: "layers", route: "", case: "orient-logic", label: "CRM and integrations", title: "What reaches the CRM", text: "The CRM receives what the client chose and asked. Data connects to accounting and documents so nobody retypes it." },
  { icon: "support", route: "cabinet/", label: "Client portal", title: "Order status without the extra calls", text: "Clients see the request, estimate, work versions and invoices in one place, and your team answers fewer “where is my order” messages." },
  { icon: "ai", route: "ai-assistant/", label: "AI assistant", title: "Answers from your own material", text: "Answers common questions and hands difficult cases to a manager. The model can run on your servers when data must stay inside." }
]);

function renderPackageBuilder(lang, home) {
  const l = (ru, en) => lang === "ru" ? ru : en;
  const names = l(
    { max: "MAX", vk: "ВКонтакте", seo: "SEO", geo: "GEO", indexing: "Индексация", smm: "SMM" },
    { max: "MAX", vk: "VK", seo: "SEO", geo: "GEO", indexing: "Indexing", smm: "SMM" },
  );
  const option = ({ id, price, label, description, includedWith }) => `<label class="package-builder-option">
    <input type="checkbox" name="addons" value="${esc(id)}" aria-labelledby="builder-name-${esc(id)}" aria-describedby="builder-price-${esc(id)} builder-detail-${esc(id)}"${price === null ? "" : ` data-price="${price}"`}${includedWith ? ` data-included-with="${esc(includedWith)}"` : ""}>
    <span><strong id="builder-name-${esc(id)}">${names[id] ?? esc(label[lang])}</strong>
      <small id="builder-price-${esc(id)}"><span data-option-price>${price === null ? l("По запросу", "On request") : `<span data-region-price="${price}">${formatStartingPrice(price, lang)}</span>`}</span>${includedWith ? `<span data-option-included hidden>${l("Включено в SEO", "Included with SEO")}</span>` : ""}</small>
      <span id="builder-detail-${esc(id)}" class="sr-only">${esc(description[lang])}</span>
    </span></label>`;
  const readyLabel = l("Перейти к заказу", "Continue to order");
  const quoteLabel = l("Запросить расчёт", "Request a quote");
  const totalLabel = l("Разово", "One-time estimate");
  const fixedLabel = l("Фиксированная часть", "Estimated subtotal");

  return `<form id="package-builder" class="package-builder" data-package-builder data-base-price="${packageBasePrice}" data-ready-label="${readyLabel}" data-quote-label="${quoteLabel}" data-total-label="${totalLabel}" data-fixed-label="${fixedLabel}" action="${home}start/#order" method="get" aria-labelledby="package-builder-title">
    <input type="hidden" name="plan" value="start">
    <div class="package-builder-head">
      <div><h2 id="package-builder-title">${l("Сайт и Telegram-бот", "Website and Telegram bot")}</h2>
        <p>${l("Сайт до пяти блоков, меню бота и заявки.", "Up to five website sections, a bot menu and enquiries.")}</p></div>
      <div class="package-builder-total" aria-live="polite" aria-atomic="true">
        <span data-total-label>${totalLabel}</span>
        <strong data-package-subtotal>${formatStartingPrice(packageBasePrice, lang)}</strong>
        <span class="sr-only" data-package-quote hidden>${l("Остальные позиции оценим отдельно.", "Other items will be quoted separately.")}</span>
      </div>
    </div>
    <fieldset class="package-builder-options"><legend>${l("Дополнения", "Extras")}</legend>
      <div class="package-builder-grid">${builderAddons.filter(addon => addon.plans.includes("start")).map(option).join("")}</div>
    </fieldset>
    <button type="submit" class="button package-builder-submit"><span data-package-submit>${readyLabel}</span><span aria-hidden="true">→</span></button>
  </form>`;
}

// Conversion homepage pieces (v3). The hero keeps the approved look (giant wordmark over a real case),
// the first offer is the ready package, the second is the free Growth Map.
export function renderHomeV3({ lang, icons, asset, home, work, caseRoute, steps, teaser = [], botLink = "" }) {
  const ru = lang === "ru", l = (a, b) => ru ? a : b;
  const featured = work.find(project => project.id === "orient-logic") ?? work[0];
  const check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l4 4 10-10"/></svg>`;
  const arrow = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const price = formatStartingPrice(packageBasePrice, lang);
  const livePrice = `<span data-region-price="${packageBasePrice}">${price}</span>`;

  const heroPreview = `
    <a class="hero-stage" href="${home}${caseRoute(featured)}" aria-labelledby="featured-case-domain featured-case-caption">
      <div class="hero-browser"><span id="featured-case-domain">${l("orientlogic.ru", featured.name)}</span><img src="${asset + featured.image}" width="${featured.size[0]}" height="${featured.size[1]}" alt="" fetchpriority="high"></div>
      ${ru ? `<img class="hero-phone" src="${asset + featured.mobile}" width="390" height="844" alt="">` : ""}
    </a>
    <p class="hero-caption"><span id="featured-case-caption">${l("Orient Logic: расчёт доставки на сайте, заявки в CRM и личный кабинет клиента", "Orient Logic freight quote form, shown in a localized preview")}</span><a href="${home}${caseRoute(featured)}">${l("Как это сделано", "How it was built")} →</a></p>`;
  const heroCopy = `<div class="${ru ? "wrap " : ""}hero-copy2">
      <h1>${l("Сайты и боты, которые приносят заявки", "Websites and Telegram bots for small businesses")}</h1>
      <div><p class="intro">${l(`Клиент находит вас, оставляет заявку, а вы сразу видите её в Telegram. Начните с готового сайта и бота за ${livePrice} или посчитайте бесплатно, сколько заявок вы теряете сейчас.`, "Show your services and take enquiries on your site. The Telegram bot forwards each request to your team so you can follow up.")}</p>
        <div class="actions"><a class="button" href="#package" data-goal="hero_package"><span>${l(`Сайт и бот за ${livePrice}`, "Website and bot package")}</span></a><a class="ghost" href="${home}growth-map/" data-goal="hero_growth_map">${l("Сколько я теряю? Бесплатно", "Estimate missed enquiries")}</a></div>
        <ul class="hero-trust">${ru ? "<li>Запуск за 1–3 рабочих дня</li>" : ""}<li>${l("Работаем по договору", "Written contract")}</li><li>${l("2 месяца поддержки включены", "Two months of support for delivered work")}</li></ul>${ru ? "" : `<p class="byline"><a class="underlined" href="${home}#contact">Email or message Ilia</a></p>`}</div>
    </div>`;
  const hero = `<section class="hero2${ru ? "" : " hero2--international"}" id="top">
    <div class="wrap"><div class="giant" aria-hidden="true"><span>Devlarion</span></div></div>
    ${ru ? heroPreview + heroCopy : `<div class="wrap hero-layout">${heroCopy}<div class="hero-preview">${heroPreview}</div></div>`}
  </section>`;

  const pack = `<section id="package" class="section wrap pk">
    <div class="pk-copy">
      <p class="eyebrow">${l("Готовый пакет «Старт»", "Start package")}</p>
      <h2>${l(`Сайт + Telegram-бот за ${livePrice}`, `Website and Telegram bot for ${livePrice}`)}</h2>
      <p class="pk-lede">${l("Для тех, кто хочет сразу получить максимальный результат при минимальных вложениях. Идеальный старт для малого бизнеса и самозанятых: мастеров, салонов, студий, репетиторов, кофеен и небольших магазинов.", "Start with a small site and one place to receive enquiries. The package is for teams like salons, studios and cafés, as well as independent professionals.")}</p>
      <ul class="pk-list">${(ru ? [
        "Сайт по готовому дизайну: услуги, цены, фото и контакты",
        "Telegram-бот принимает заявки круглосуточно и сразу пересылает их вам",
        "Кнопка «Записаться» на сайте ведёт прямо в бота, без звонков",
        "Запуск за 1–3 рабочих дня после оплаты",
        "Сайт, бот и домен оформлены на вас",
      ] : [
        "A website with your services, prices, photos and contact details",
        "A Telegram bot takes enquiries around the clock and forwards them to you",
        "The booking button opens the bot in Telegram",
        "Live in 1–3 working days after payment",
        "The site, bot and domain are registered to you",
      ]).map(item => `<li>${check}${item}</li>`).join("")}</ul>
      <p class="pk-why">${l(`<b>Почему так недорого?</b> Дизайн и сценарий бота уже готовы и проверены. Мы не рисуем с нуля, а настраиваем их под ваш бизнес. Отдельно сайт и бот стоят от <span data-region-price="45000">${formatStartingPrice(45000, lang)}</span>.`, "We configure an existing website layout and bot workflow for your business. Displayed prices are estimates. If you’re in Europe, include your country and preferred currency when you ask for a quote. We’ll confirm the price and billing currency in writing.")}</p>
      <p class="pk-links"><a class="link" href="${home}start/">${l("Тарифы, дизайны и что входит", "Plans, designs and what’s included")} →</a></p>
    </div>
    <div class="pk-builder">${renderPackageBuilder(lang, home)}</div>
  </section>`;

  const gm = `<section id="growth" class="section wrap gmt">
    <div class="gmt-copy">
      <p class="eyebrow">${l("Карта роста · бесплатно", "Growth Map · free")}</p>
      <h2>${l("Сколько денег вы теряете на заявках без ответа?", "How much money do unanswered enquiries cost you?")}</h2>
      <p class="lede">${l("Ответьте на пару вопросов о бизнесе. За 3 минуты Карта роста посчитает потери в рублях и покажет, что их закроет и когда окупится. Без регистрации.", "Enter a few details to estimate what missed enquiries might cost and see where you could improve the process. No sign-up. The figures shown here are illustrative monthly scenarios.")}</p>
      <div class="actions"><a class="button" href="${home}growth-map/" data-goal="home_growth_map">${l("Оценить потери на заявках", "Estimate missed enquiries")}</a>${botLink ? `<a class="ghost" href="${botLink}" data-goal="home_growth_bot">${l("Спросить в Telegram-боте", "Ask the Telegram bot")}</a>` : ""}</div>
    </div>
    <ul class="gmt-examples">${teaser.map(item => `<li><a href="${home}${item.route}"><span>${esc(item.name)}</span><b data-region-price="${item.rubles}">≈ ${item.money}</b><small>${l("в месяц", "a month")}</small></a></li>`).join("")}</ul>
  </section>`;

  const clients = work.filter(p => !p.concept).length, demos = work.length - clients;
  const projectId = project => project.id === "orient-logic" ? "orient-logic" : `work-case-${esc(project.id)}`;
  const workCards = work.map((p, i) => `<a class="sl${i === 0 ? " on" : ""}" id="${projectId(p)}" href="${home + caseRoute(p)}" aria-labelledby="work-name-${esc(p.id)}">
      <img class="sl-img" src="${asset + p.image}" width="${p.size[0]}" height="${p.size[1]}" alt="${esc(p.alt)}" loading="lazy" decoding="async">
      <div class="sl-cap"><div><div class="sl-meta"><small>${esc(p.type)}</small>${p.concept ? `<span class="demo-badge">${l("Демо", "Demo")}</span>` : ""}</div>
      <h3 id="work-name-${esc(p.id)}">${esc(p.name)}</h3><p>${esc(p.result)}</p></div><span class="go" aria-hidden="true">${l("Открыть кейс", "Open case")} ${icons.diagonal}</span></div></a>`).join("");
  const workChoices = work.map((p, i) => `<button class="sl-choice" type="button" aria-controls="${projectId(p)}" aria-pressed="${i === 0}"><strong>${esc(p.name)}</strong><small>${esc(p.type)}</small></button>`).join("");
  const workSec = `<section id="work" class="section wrap" aria-labelledby="work-title"><div class="sec-head"><div><h2 id="work-title">${l("Работы", "Work")}</h2><p class="lede" style="margin-top:.8rem">${l(`${clients} клиентских проекта и ${demos} демонстрационных.`, `${clients} client projects and ${demos} demos.`)}</p></div>
    <div class="sl-ctrl"><span id="slcount" aria-live="polite" aria-atomic="true">1 ${l("из", "of")} ${work.length}</span><button class="round" id="slprev" aria-label="${l("Предыдущий кейс", "Previous case")}" type="button">${arrow("M15 6l-6 6 6 6")}</button><button class="round" id="slnext" aria-label="${l("Следующий кейс", "Next case")}" type="button">${arrow("M9 6l6 6-6 6")}</button></div></div>
    <div class="sliv"><div class="sl-choices" role="group" aria-labelledby="work-title">${workChoices}</div><div class="sl-previews">${workCards}</div></div></section>`;

  const timeline = `<section id="process" class="section wrap"><div class="sec-head"><h2>${l("Как идёт работа", "How a project runs")}</h2><p class="lede">${l("Пять шагов от первого сообщения до поддержки после сдачи. Работаем по договору.", "Five steps from your first message to support after handover. We agree the work in writing before we start.")}</p></div>
    <div class="tl" role="tablist" aria-label="${l("Шаги работы", "Steps")}">${steps.map(([h], i) => `<button type="button" class="tl-step${i === 0 ? " on" : ""}" role="tab" aria-selected="${i === 0}"><span class="k">${i + 1}</span><b>${h}</b></button>`).join("")}</div>
    <div class="tl-body">${steps.map(([h, text], i) => `<div class="tl-panel" role="tabpanel"${i ? " hidden" : ""}><span class="label">${l("Шаг", "Step")} ${i + 1} ${l("из", "of")} ${steps.length}</span><h3>${h}</h3><p>${text}</p></div>`).join("")}</div></section>`;

  const bot = botLink ? `<section id="bot" class="section wrap botb">
    <figure class="botb-art" aria-hidden="true">
      <svg class="botsvg" viewBox="0 0 640 360" role="img" focusable="false">
        <g class="bs-flow" fill="none" stroke="currentColor" stroke-width="2">
          <path class="bs-line" d="M136 70H196M276 70H356M436 70H504" stroke-dasharray="4 8"/><circle class="bs-dot" r="6" fill="var(--accent)" stroke="none" cx="136" cy="70"/>
          <g class="bs-node"><rect x="56" y="40" width="80" height="60" rx="10" fill="var(--paper)"/><path d="M56 58H136"/><circle cx="68" cy="49" r="2" fill="currentColor"/><circle cx="77" cy="49" r="2" fill="currentColor"/></g>
          <g class="bs-node"><rect x="196" y="40" width="80" height="60" rx="10" fill="var(--paper)"/><path transform="translate(222 56) scale(1.15)" fill-rule="evenodd" fill="currentColor" stroke="none" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></g>
          <g class="bs-node"><rect x="356" y="40" width="80" height="60" rx="10" fill="var(--paper)"/><path d="M376 58h40M376 70h40M376 82h24"/></g>
          <g class="bs-node"><rect x="504" y="40" width="80" height="60" rx="10" fill="var(--paper)"/><path d="M516 54h56v14h-56zM516 76h56v14h-56z"/></g>
          
        </g>
        <g class="bs-chat">
          <rect class="bs-phone" x="200" y="128" width="240" height="212" rx="22" fill="var(--paper)" stroke="currentColor" stroke-width="2"/>
          <g class="bs-msg bs-in"><rect x="218" y="150" width="150" height="34" rx="12" fill="var(--surface)"/><rect x="230" y="162" width="90" height="6" rx="3" fill="currentColor" opacity=".35"/></g>
          <g class="bs-msg bs-out"><rect x="262" y="196" width="160" height="48" rx="12" fill="var(--accent)"/><rect x="274" y="208" width="100" height="6" rx="3" fill="var(--paper)" opacity=".85"/><rect x="274" y="222" width="70" height="6" rx="3" fill="var(--paper)" opacity=".6"/></g>
          <g class="bs-msg bs-type"><rect x="218" y="258" width="64" height="30" rx="12" fill="var(--surface)"/><circle class="bs-d1" cx="238" cy="273" r="3.5" fill="currentColor"/><circle class="bs-d2" cx="250" cy="273" r="3.5" fill="currentColor"/><circle class="bs-d3" cx="262" cy="273" r="3.5" fill="currentColor"/></g>
          <rect x="218" y="304" width="204" height="22" rx="11" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".4"/>
        </g>
      </svg>
    </figure>
    <div class="botb-copy">
      <p class="eyebrow">${l("Telegram-бот Devlarion", "The Devlarion Telegram bot")}</p>
      <h2>${l("Всё о проекте прямо в Telegram", "Your project, right in Telegram")}</h2>
      <ul class="pk-list">${(ru ? [
        "Посчитает, сколько теряет ваш бизнес: опишите его одним сообщением",
        "Пришлёт статус проекта, счета и новые версии работы",
        "Код для входа в личный кабинет без паролей",
      ] : [
        "Estimates the cost of missed enquiries from a short description of your business",
        "Sends project status, invoices and new work versions",
        "Gives you a sign-in code for the client portal, no passwords",
      ]).map(item => `<li>${check}${item}</li>`).join("")}</ul>
      <div class="actions"><a class="button" href="${botLink}" data-goal="home_bot">${l("Открыть бота", "Open the bot")}</a></div>
    </div>
  </section>` : "";

  return { hero, pack, gm, workSec, timeline, bot };
}

export function renderHome({ lang, icons, asset, home, work, caseRoute }) {
  const t = copy[lang];
  const l = (ru, en) => lang === "ru" ? ru : en;
  const featured = work.find(project => project.id === "orient-logic") ?? work[0];
  const stages = [
    [l("Сайт", "Website"), l("Клиент начинает расчёт", "The client starts a quote")],
    [l("Расчёт", "Quote"), l("Маршрут и параметры груза", "Route and shipment details")],
    [l("CRM", "CRM"), l("Менеджер получает заявку", "A manager receives the enquiry")],
    [l("Кабинет", "Portal"), l("Клиент следит за заказом", "The client tracks the order")],
  ];
  const hero = `<section class="studio-hero-area" id="top"><div class="studio-hero studio-package-hero wrap">
    <div class="studio-hero-copy">
      <h1>${esc(t.title)}</h1>
      <p>${l("Проектируем сайты, приложения и ИИ-системы. Подключаем CRM и автоматизируем процессы.", "We build websites, apps and AI systems that connect to your existing tools.")}</p>
      <div class="studio-hero-actions">
        <a class="studio-text-link studio-package-jump" href="#package-builder">${l("Собрать пакет", "Build a package")} <span aria-hidden="true">↓</span></a>
        <a class="studio-text-link" href="${home}enterprise/" data-goal="enterprise_home">${l("Для компаний", "Enterprise projects")} <span aria-hidden="true">↗</span></a>
        <a class="studio-text-link" href="#work">${l("Смотреть работы", "View our work")} <span aria-hidden="true">↓</span></a>
      </div>
    </div>
    ${renderPackageBuilder(lang, home)}
  </div></section>`;

  const project = `<figure class="studio-hero-project" data-case-explainer>
      <div class="studio-project-depth"><div class="studio-project-frame">
        <img src="${asset}${featured.image}"${featured.id === "orient-logic" ? ` srcset="${asset}work/orient-compact.webp 760w, ${asset}${featured.image} 1440w" sizes="(max-width: 740px) 92vw, 44vw"` : ""} width="${featured.size[0]}" height="${featured.size[1]}" alt="${esc(featured.alt)}" loading="lazy" decoding="async">
        <div class="studio-project-path" id="hero-project-path" inert aria-hidden="true">
          <h2>${l("Путь заявки", "From enquiry to order")}</h2>
          <ol>${stages.map(([name, detail]) => `<li><b>${name}</b><span>${detail}</span></li>`).join("")}</ol>
        </div>
      </div></div>
      <figcaption>
        <a id="hero-project-name" href="${home}${caseRoute(featured)}">${esc(featured.name)} <span aria-hidden="true">↗</span></a>
        <button type="button" class="studio-project-switch" aria-pressed="false" aria-controls="hero-project-path" data-case-path hidden>${l("Путь заявки", "Enquiry flow")} <span aria-hidden="true">↗</span></button>
      </figcaption>
    </figure>`;

  const sys = `<section id="system" class="section wrap">
    <div class="sec-head"><h2>${l("Как связаны части проекта", "How the parts work together")}</h2>
      <p class="lede">${l("У каждого звена своя задача. Выберите звено, чтобы посмотреть, что оно передаёт дальше.", "Select a part to see its role and what it passes on.")}</p>
    </div>
    <div class="sys"><div class="sys-grid">
      <div class="sys-steps"><div class="sys-track" aria-hidden="true"><span></span></div><ol class="sys-nodes" role="tablist" aria-label="${l("Звенья системы", "System parts")}">${nodes[lang].map((item, i) => `<li role="presentation"><button type="button" id="system-tab-${i}" class="sys-node" role="tab" aria-controls="system-panel-${i}" aria-selected="${i === 0}"><i aria-hidden="true">${icons[item.icon]}</i><b>${item.label}</b></button></li>`).join("")}</ol></div>
      <div class="sys-info">${nodes[lang].map((item, i) => `
        <div class="sys-panel" id="system-panel-${i}" role="tabpanel" aria-labelledby="system-tab-${i}" tabindex="0">
          <h3>${item.title}</h3><p>${item.text}</p>
          <a href="${item.case ? home + "work/" + item.case + "/" : home + item.route}">${item.case ? l("Кейс Orient Logic", "Orient Logic case study") : l("Подробнее", "Learn more")} <span aria-hidden="true">→</span></a>
        </div>`).join("")}</div></div></div>
  </section>`;
  return { hero, project, sys };
}
