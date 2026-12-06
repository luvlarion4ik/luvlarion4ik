import { renderHomeCaseReel } from "./home-case-reel.mjs";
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
    <input type="hidden" data-package-currency disabled>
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


// A ring of live product cards that travels around the copper ring while the
// visitor scrolls the opening. All art is HTML, so it costs no extra requests.
function renderOrbit(lang, asset) {
  const l = (ru, en) => lang === "ru" ? ru : en;
  const chapters = [
    { id: "site", name: l("Сайты", "Websites"), line: l("Сайт на задачу: лендинг, каталог или магазин с расчётом и заявкой, которая работает без звонка. Быстрый, под поиск и под телефоны.", "A site built for one job: a landing page, catalogue or shop with a quote and an enquiry form that works without a call. Fast, search-ready and mobile-first."), tags: l("Лендинги · Каталоги · Магазины", "Landing pages · Catalogues · Shops") },
    { id: "bot", name: l("Боты", "Bots"), line: l("Бот принимает записи, отвечает на вопросы и передаёт менеджеру готовую заявку. Telegram, VK и MAX.", "A bot takes bookings, answers questions and hands a ready enquiry to a manager. Telegram, VK and MAX."), tags: l("Telegram · VK · MAX", "Telegram · VK · MAX") },
    { id: "crm", name: "CRM", line: l("Каждая заявка попадает менеджеру со всеми деталями: источник, этапы, напоминания и счёт.", "Every enquiry reaches a manager with all details: source, stages, reminders and invoice."), tags: l("Воронка · Задачи · Счета", "Pipeline · Tasks · Invoices") },
    { id: "portal", name: l("Кабинеты", "Portals"), line: l("Клиент сам видит статус заказа, смету и счета, а менеджер больше не отвечает на одни и те же вопросы.", "Clients see the order status, estimate and invoices themselves, so managers stop answering the same questions."), tags: l("Статусы · Сметы · Оплата", "Status · Estimates · Payment") },
    { id: "ai", name: l("ИИ", "AI"), line: l("Ассистент отвечает по вашим материалам и на ваших серверах. Данные остаются внутри компании.", "An assistant answers from your own material, on your own servers. Your data stays inside."), tags: l("Локальные модели · База знаний · Приватность", "Local models · Knowledge base · Privacy") },
    { id: "flow", name: l("Интеграции", "Automation"), line: l("Оплата, Telegram и учёт работают как один процесс: счёт выставляется, менеджер уведомляется, данные никто не переносит руками.", "Payments, Telegram and your accounting work as one flow: the invoice goes out, the manager is notified and nobody copies data by hand."), tags: l("Платежи · Telegram · Учёт", "Payments · Telegram · Accounting") },
    { id: "brand", name: l("Дизайн", "Design"), line: l("Единый стиль для сайта, бота и документов: логотип, цвета, шрифты и шаблоны, которые выглядят как одна компания.", "One brand style for the site, the bot and the documents: logo, colours, type and templates that look like one company."), tags: l("Логотип · Типографика · Шаблоны", "Logo · Typography · Templates") },
    { id: "host", name: l("Хостинг", "Hosting"), line: l("Обновления, резервные копии и мониторинг после запуска. Сайт работает, а вы не думаете о серверах.", "Updates, backups and monitoring after launch. The site stays up and you never think about servers."), tags: l("Хостинг · Копии · Мониторинг", "Hosting · Backups · Monitoring") },
    { id: "stats", name: l("Аналитика", "Analytics"), line: l("Видно, где бизнес теряет деньги и что чинить первым: заявки без ответа, слабые этапы воронки, цена каждой ошибки.", "See where the business loses money and what to fix first: unanswered enquiries, weak funnel stages, the price of each mistake."), tags: l("Карта роста · Отчёты · Метрики", "Growth map · Reports · Metrics") },
  ];
  const card = {
    site: `<div class="oc-bar"><i></i><i></i><i></i><span>orientlogic.ru</span></div>
      <img src="${asset}work/orient-compact.webp" width="760" height="475" alt="" decoding="async">`,
    bot: `<div class="oc-head"><b>Telegram</b><span>${l("запись", "booking")}</span></div>
      <p class="oc-msg oc-in">${l("Можно в пятницу вечером?", "Friday evening?")}</p>
      <p class="oc-msg oc-out">${l("Есть 17:30 и 19:00", "17:30 or 19:00 is free")}</p>
      <div class="oc-keys"><span>17:30</span><span>19:00</span></div>`,
    crm: `<div class="oc-head"><b>${l("Новая заявка", "New enquiry")}</b><span>CRM</span></div>
      <div class="oc-route"><span>${l("Шэньчжэнь", "Shenzhen")}</span><i></i><span>${l("Москва", "Moscow")}</span></div>
      <div class="oc-chips"><span class="on">${l("Новая", "New")}</span><span>${l("В работе", "In progress")}</span><span>${l("Счёт", "Invoice")}</span></div>`,
    portal: `<div class="oc-head"><b>${l("Заказ", "Order")} №1042</b><span>${l("кабинет", "portal")}</span></div>
      <ol class="oc-steps"><li class="done">${l("Смета", "Estimate")}</li><li class="done">${l("Оплата", "Payment")}</li><li class="now">${l("Работа", "In progress")}</li><li>${l("Сдача", "Handover")}</li></ol>`,
    ai: `<div class="oc-head"><b>${l("Ассистент", "Assistant")}</b><span>${l("ИИ", "AI")}</span></div>
      <p class="oc-msg oc-in">${l("Сколько занимает доставка?", "How long does delivery take?")}</p>
      <p class="oc-msg oc-out">${l("Обычно 18–25 дней. Источник: ваш прайс.", "Usually 18–25 days. Source: your price list.")}</p>
      <div class="oc-lock">${l("Работает на вашем сервере", "Runs on your server")}</div>`,
    flow: `<div class="oc-head"><b>${l("Сценарий", "Scenario")}</b><span>${l("авто", "auto")}</span></div>
      <ol class="oc-steps"><li class="done">${l("Оплата получена", "Payment received")}</li><li class="done">${l("Счёт отправлен", "Invoice sent")}</li><li class="now">${l("Менеджер уведомлён", "Manager notified")}</li></ol>`,
    brand: `<div class="oc-head"><b>${l("Стиль бренда", "Brand style")}</b><span>${l("дизайн", "design")}</span></div>
      <div class="oc-swatches"><i style="background:#e79d70"></i><i style="background:#b9714c"></i><i style="background:#1f2b3b"></i><i style="background:#f6e7d8"></i></div>
      <p class="oc-type"><b>Aa</b><span>Golos Text</span></p>`,
    host: `<div class="oc-head"><b>${l("Работа сайта", "Uptime")}</b><span>${l("хостинг", "hosting")}</span></div>
      <p class="oc-big">99.98%</p>
      <div class="oc-uptime">${Array.from({ length: 18 }, (_, i) => `<i${i === 11 ? ' class="dip"' : ""}></i>`).join("")}</div>
      <div class="oc-chips"><span class="on">${l("SSL активен", "SSL active")}</span><span>${l("Копия 03:00", "Backup 03:00")}</span></div>`,
    stats: `<div class="oc-head"><b>${l("Карта роста", "Growth map")}</b><span>${l("аналитика", "analytics")}</span></div>
      <svg class="oc-chart" viewBox="0 0 120 42" aria-hidden="true"><path d="M2 34 22 28 42 31 62 18 82 21 102 8 118 11" fill="none" stroke="#e79d70" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 34 22 28 42 31 62 18 82 21 102 8 118 11V42H2Z" fill="#e79d7022"/></svg>
      <p class="oc-loss"><span>${l("Потери в месяц", "Loss per month")}</span><b>${l("−184 000 ₽", "−$2,100")}</b></p>`,
  };
  const orbit = `<div class="studio-orbit" data-studio-orbit aria-hidden="true">
    <svg class="studio-orbit-thread" data-orbit-thread focusable="false"><defs><linearGradient id="studio-orbit-copper" x1="0" x2="1" y1="1" y2="0"><stop offset="0" class="orbit-stop-a"/><stop offset=".55" class="orbit-stop-b"/><stop offset="1" class="orbit-stop-c"/></linearGradient></defs>
      <ellipse class="orbit-line orbit-line-dash" data-orbit-line="dash"/><ellipse class="orbit-line orbit-line-main" data-orbit-line="main"/>
      <circle class="orbit-glint" data-orbit-glint r="3.4"/></svg>
    ${chapters.map(({ id }, index) => `<div class="oc oc-${id}" data-orbit-card="${index}">${card[id]}</div>`).join("")}
  </div>`;
  const rail = `<div class="studio-orbit-rail" data-orbit-rail>
    <ol class="studio-orbit-names" aria-label="${l("Направления работы", "What we build")}">${chapters.map(({ name, line, tags }, index) => `<li data-orbit-name="${index}" data-description="${esc(line)}" data-tags="${esc(tags)}"><button type="button" data-orbit-go="${index}"><span>0${index + 1}</span>${esc(name)}</button></li>`).join("")}</ol>
    <p data-orbit-line-text aria-live="polite">${esc(chapters[0].line)}</p>
    <p class="studio-orbit-tags" data-orbit-tags aria-hidden="true">${esc(chapters[0].tags)}</p>
    <i class="studio-orbit-progress"><b data-orbit-bar></b></i>
  </div>`;
  return { orbit, rail };
}

export function renderHomeV3({ lang, asset, home, work, caseRoute, ribbonUrls, steps, teaser = [], botLink = "" }) {
  const ru = lang === "ru", l = (a, b) => ru ? a : b;
  const featured = work.find(project => project.id === "orient-logic") ?? work[0];
  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l4 4 10-10"/></svg>';
  const { orbit, rail } = renderOrbit(lang, asset);
  const hero = `<section class="studio-cover" id="top" aria-labelledby="studio-cover-title" data-studio-cover>
    <div class="studio-cover-panel">
      <div class="wrap studio-cover-layout">
        <div class="studio-cover-copy">
          <p class="studio-cover-label">${l("Студия разработки", "Development studio")}</p>
          <h1 id="studio-cover-title"><span>${l("Сайты, боты", "Websites, bots")}</span> <em>${l("и системы", "and systems")}</em></h1>
          <p class="studio-cover-intro">${l("Проектируем интерфейсы, автоматизируем продажи и разворачиваем ИИ в контуре компании.", "We design interfaces, automate sales and run AI on your own infrastructure.")}</p>
          <div class="studio-cover-links">
            <a class="studio-cover-primary" href="#studio-offers" data-goal="hero_pricing">${l("Форматы и цены", "Formats and pricing")} <span aria-hidden="true">↓</span></a>
            <a class="studio-cover-secondary" href="${home}projects/">${l("Смотреть проекты", "Explore projects")} <span aria-hidden="true">↗</span></a>
          </div>
          ${rail}
        </div>
        <div class="studio-cover-window">
          <div class="studio-cover-art" data-renderer="${asset}ribbon/ribbon-renderer.js" data-scene="${asset}ribbon/copper-scene.bin" aria-hidden="true"
            data-overview-wide="${asset}ribbon/overview-wide.webp" data-overview-compact="${asset}ribbon/overview-compact.webp"
            data-frames-wide="${ribbonUrls.wide}" data-frames-compact="${ribbonUrls.compact}">
            <picture>
              <source media="(max-width: 700px), (max-width: 950px) and (orientation: portrait)" srcset="${asset}home-copper-loop-small.webp" width="800" height="800">
              <img src="${asset}home-copper-loop.webp" width="1536" height="1024" alt="" fetchpriority="high">
            </picture>
          </div>
          ${orbit}
          <a class="studio-cover-case" href="${home}${caseRoute(featured)}" hidden inert>
            <img data-project-cover="${esc(featured.id)}" src="${asset}work/orient-compact.webp" width="760" height="475" alt="" decoding="async">
            <div class="studio-cover-credit"><strong>${esc(featured.name)}</strong><span>${l("Открыть кейс", "Open case")} <i aria-hidden="true">↗</i></span></div>
          </a>
        </div>
      </div>
    </div>
  </section>`;

  const pack = `<section id="package" class="section wrap pk">
    <div class="pk-copy">
      <h2>${l("Соберите свой стартовый пакет", "Build your starter package")}</h2>
      <p class="pk-lede">${l("Пришлите тексты, фотографии и контакты. Мы соберём страницы по готовому дизайну и настроим доставку заявок в ваш Telegram.", "Send us your copy, photos and contact details. We adapt the website design and set up enquiry notifications in Telegram.")}</p>
      <p class="pk-links"><a class="link" href="${home}start/">${l("Посмотреть варианты дизайна", "Browse the designs")} →</a></p>
    </div>
    <div class="pk-builder">${renderPackageBuilder(lang, home)}</div>
  </section>`;

  const gm = `<section id="growth" class="section wrap gmt">
    <div class="gmt-copy">
      <p class="eyebrow">${l("Карта роста · бесплатно", "Growth Map · free")}</p>
      <h2>${l("Сколько денег вы теряете на заявках без ответа?", "How much money do unanswered enquiries cost you?")}</h2>
      <p class="lede">${l("Ответьте на пару вопросов о бизнесе. За 3 минуты Карта роста посчитает потери в рублях и покажет, что их закроет и когда окупится. В примерах ниже использованы вымышленные данные. Для своего расчёта подставьте показатели бизнеса.", "Enter a few details to estimate what missed enquiries might cost and see where you could improve the process. No sign-up. The figures shown here are illustrative monthly scenarios.")}</p>
      <div class="actions"><a class="button" href="${home}growth-map/" data-goal="home_growth_map">${l("Оценить потери на заявках", "Estimate missed enquiries")}</a>${botLink ? `<a class="ghost" href="${botLink}" data-goal="home_growth_bot">${l("Спросить в Telegram-боте", "Ask the Telegram bot")}</a>` : ""}</div>
    </div>
    <ul class="gmt-examples">${teaser.map(item => `<li><a href="${home}${item.route}"><span>${esc(item.name)}</span><b data-region-price="${item.rubles}">≈ ${item.money}</b><small>${l("в месяц", "a month")}</small></a></li>`).join("")}</ul>
  </section>`;

  const workSec = renderHomeCaseReel({ lang, home, asset, work, caseRoute });

  const timeline = `<section id="process" class="section wrap"><div class="sec-head"><h2>${l("Как идёт работа", "How a project runs")}</h2><p class="lede">${l("Пять шагов от первого сообщения до поддержки после сдачи. Работаем по договору.", "Five steps from your first message to support after handover. We agree the work in writing before we start.")}</p></div>
    <div class="tl" role="tablist" aria-label="${l("Шаги работы", "Steps")}" hidden>${steps.map(([h], i) => `<button type="button" class="tl-step" role="tab" id="process-step-${i + 1}" aria-controls="process-panel-${i + 1}" aria-selected="${i === 0}"><span class="k">${i + 1}</span><b>${h}</b></button>`).join("")}</div>
    <div class="tl-body">${steps.map(([h, text], i) => `<div class="tl-panel" id="process-panel-${i + 1}" role="tabpanel" aria-labelledby="process-step-${i + 1}" tabindex="0"><span class="label">${l("Шаг", "Step")} ${i + 1} ${l("из", "of")} ${steps.length}</span><h3>${h}</h3><p>${text}</p></div>`).join("")}</div></section>`;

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
