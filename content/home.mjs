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
  const totalLabel = l("Разово", "One-time total");
  const fixedLabel = l("Фиксированная часть", "Fixed subtotal");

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
