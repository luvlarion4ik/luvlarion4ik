import { copy } from "./profile.mjs";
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

export function renderHome({ lang, icons, asset, home, work, caseRoute, packagePrice }) {
  const t = copy[lang];
  const l = (ru, en) => lang === "ru" ? ru : en;
  const featured = work.find(project => project.id === "orient-logic") ?? work[0];
  const stages = [
    [l("Сайт", "Website"), l("Клиент начинает расчёт", "The client starts a quote")],
    [l("Расчёт", "Quote"), l("Маршрут и параметры груза", "Route and shipment details")],
    [l("CRM", "CRM"), l("Менеджер получает заявку", "A manager receives the enquiry")],
    [l("Кабинет", "Portal"), l("Клиент следит за заказом", "The client tracks the order")],
  ];
  const hero = `<section class="studio-hero-area" id="top"><div class="studio-hero wrap">
    <div class="studio-hero-copy">
      <h1>${esc(t.title)}</h1>
      <p>${esc(t.intro)}</p>
      <div class="studio-hero-actions">
        <a class="button" href="${home}links/" data-goal="contact_open">${esc(t.cta)} <span aria-hidden="true">↗</span></a>
        <a class="studio-text-link" href="#work">${l("Смотреть работы", "View our work")} <span aria-hidden="true">↓</span></a>
      </div>
      <a class="studio-ready-link" href="${home}start/" data-goal="start_home">${l("Готовый сайт с ботом", "Website and Telegram bot package")} <span>· ${l("от", "from")} <b data-region-price="${packagePrice}">${formatStartingPrice(packagePrice,lang)}</b></span></a>
    </div>
    <figure class="studio-hero-project" data-case-explainer>
      <div class="studio-project-depth"><div class="studio-project-frame">
        <img src="${asset}${featured.image}"${featured.id === "orient-logic" ? ` srcset="${asset}work/orient-compact.webp 760w, ${asset}${featured.image} 1440w" sizes="(max-width: 950px) 92vw, 44vw"` : ""} width="${featured.size[0]}" height="${featured.size[1]}" alt="${esc(featured.alt)}" fetchpriority="high">
        <div class="studio-project-path" id="hero-project-path" inert aria-hidden="true">
          <h2>${l("Путь заявки", "From enquiry to order")}</h2>
          <ol>${stages.map(([name, detail]) => `<li><b>${name}</b><span>${detail}</span></li>`).join("")}</ol>
        </div>
      </div></div>
      <figcaption>
        <a id="hero-project-name" href="${home}${caseRoute(featured)}">${esc(featured.name)} <span aria-hidden="true">↗</span></a>
        <button type="button" class="studio-project-switch" aria-pressed="false" aria-controls="hero-project-path" data-case-path hidden>${l("Путь заявки", "Enquiry flow")} <span aria-hidden="true">↗</span></button>
      </figcaption>
    </figure>
  </div></section>`;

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
  return { hero, sys };
}
