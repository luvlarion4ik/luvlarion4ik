// "Website + Telegram bot for 12,990 ₽": a ready-made package a visitor can configure and pay for online.
// The site and order server read the same plans, extras and hosting rates.
import { esc, formatStartingPrice } from "./site.mjs";
import { contacts } from "./work.mjs";
import { builderAddons, marketingChannels, marketingServices, packageBasePrice } from "./package-offer.mjs";
import { renderStudioOffers, studioOffers } from "./studio-offers.mjs";

const orderLanguages = ["ru", "en", "es", "de", "fr"];
export const orderLanguage = value => orderLanguages.includes(value) ? value : "ru";

export const plans = [
  {
    id: "start", price: packageBasePrice, days: "1–3",
    ru: { name: "Старт", who: "Самозанятым, мастерам и небольшим командам, кто хочет начать получать заявки уже на этой неделе", items: ["Сайт-визитка по готовому дизайну: до 5 блоков", "Telegram-бот: меню, заявка и уведомление вам в чат", "Форма заявки на сайте с отправкой в Telegram", "Подключение домена и SSL", "2 раунда правок текстов и фото"] },
    en: { name: "Start", who: "Freelancers, specialists and small teams who want enquiries coming in this week", items: ["A one-page website on a ready design, up to 5 sections", "A Telegram bot: menu, enquiry and an alert in your chat", "An enquiry form on the site that posts to Telegram", "Domain and SSL connected", "2 rounds of text and photo edits"] },
  },
  {
    id: "business", price: 29990, days: "3–5",
    ru: { name: "Бизнес", who: "Салонам, студиям, магазинам и сервисам", items: ["Сайт до 5 страниц: услуги, цены, примеры, контакты", "Telegram-бот с записью или каталогом", "Бот в MAX с теми же сценариями", "Заявки в таблицу или CRM", "Яндекс Метрика с целями", "3 раунда правок"] },
    en: { name: "Business", who: "Salons, studios, shops and service companies", items: ["A website up to 5 pages: services, prices, examples, contacts", "A Telegram bot with booking or a catalogue", "A MAX bot with the same flows", "Enquiries in a spreadsheet or CRM", "Yandex Metrica with goals", "3 rounds of edits"] },
  },
  {
    id: "company", price: null, startingPrice: studioOffers.find(offer => offer.id === "enterprise").rub, days: null,
    ru: { name: "Компания", who: "Компаниям с несколькими отделами и интеграциями", items: ["Индивидуальный дизайн и структура", "Интеграции с 1С, CRM, складом и оплатой", "ИИ-ассистент на ваших данных", "Личный кабинет клиента", "Договор, NDA и закрывающие документы"] },
    en: { name: "Company", who: "Companies with several teams and integrations", items: ["Bespoke design and structure", "Integrations with 1C, CRM, stock and payments", "An AI assistant on your data", "A client portal", "Contract, NDA and closing documents"] },
  },
];

export const addons = [
  ...builderAddons,
  { id: "booking", price: 6990, plans: ["start"], ru: "Онлайн-запись в боте", en: "Online booking in the bot" },
  { id: "page", price: 2990, plans: ["start", "business"], ru: "Дополнительная страница сайта", en: "An extra website page" },
  { id: "texts", price: 3990, plans: ["start", "business"], ru: "Тексты для сайта под ключ", en: "Website copy written for you" },
];

export const hosting = [
  { id: "none", price: 0, ru: { name: "Свой хостинг", text: "Передадим файлы и инструкцию" }, en: { name: "Own hosting", text: "We hand over the files and a guide" } },
  { id: "basic", price: 490, ru: { name: "Хостинг", text: "Сайт и бот на сервере в России, SSL, ежедневные копии" }, en: { name: "Hosting", text: "Site and bot on a server in Russia, SSL, daily backups" } },
  { id: "care", price: 1490, ru: { name: "Хостинг и поддержка", text: "Хостинг, мониторинг и 1 час правок в месяц" }, en: { name: "Hosting and support", text: "Hosting, monitoring and one hour of edits a month" } },
];

export const designs = [
  { id: "warm", ru: ["Тёплый", "Спокойный светлый, подходит салонам и мастерам"], en: ["Warm", "Calm and light, suits salons and specialists"], colors: ["#f5efe6", "#9a4a2e", "#1f1a16"] },
  { id: "clean", ru: ["Деловой", "Строгий белый с синим акцентом, для услуг и B2B"], en: ["Business", "Crisp white with a blue accent, for services and B2B"], colors: ["#ffffff", "#245f9e", "#14181b"] },
  { id: "bright", ru: ["Яркий", "Смелый цвет и крупные фото, для кафе и магазинов"], en: ["Bright", "Bold colour and large photos, for cafés and shops"], colors: ["#fff4d6", "#e2552d", "#231a12"] },
  { id: "dark", ru: ["Тёмный", "Премиальный тёмный, для студий и автосервисов"], en: ["Dark", "Premium dark, for studios and car services"], colors: ["#16191c", "#e4a585", "#eeeae3"] },
];

// Server-side price check: the order server recomputes the total from this function and never trusts the browser.
export function quote({ plan, addons: chosen = [], hosting: host = "none" }) {
  const p = plans.find(item => item.id === plan);
  if (!p || p.price === null) return null;
  const available = addons.filter(item => chosen.includes(item.id) && item.plans.includes(plan));
  const extras = available.filter(item => !available.some(other => other.id === item.includedWith));
  const h = hosting.find(item => item.id === host) ?? hosting[0];
  return {
    plan: p.id,
    once: p.price + extras.reduce((sum, item) => sum + (item.price ?? 0), 0),
    monthly: h.price,
    addons: extras.map(item => item.id),
    hosting: h.id,
    ...(extras.some(item => item.price === null) ? { reviewRequired: true } : {}),
  };
}

export function renderStartPage(lang, { home, tg, studio }) {
  const ru = lang === "ru", l = (a, b) => ru ? a : b;
  const money = rub => `<span data-region-price="${rub}">${formatStartingPrice(rub, lang)}</span>`;
  const russianStudio = new URL(studio).hostname === 'studio.devlarion.ru';
  const portfolioExamples = !ru && russianStudio;
  const examplesUrl = portfolioExamples ? home + '#work' : studio + '#examples';
  const check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l4 4 10-10"/></svg>`;
  const start = plans[0];
  const readyPlans = plans.filter(plan => plan.price !== null);
  const bespokeTitle = l("Индивидуальные проекты", "Bespoke projects");

  const hero = `<section class="st-hero wrap">
    <div class="st-hero-copy">
      <p class="eyebrow">${l("Для малого бизнеса и самозанятых", "For small businesses and freelancers")}</p>
      <h1>${l(`Сайт и Telegram-бот за ${money(start.price)}`, `A website and Telegram bot for ${money(start.price)}`)}</h1>
      <p class="intro">${l("Для тех, кто хочет сразу получить результат и не переплачивать. Клиент открывает сайт, нажимает «Записаться» и попадает в бота. Бот принимает заявку круглосуточно и тут же присылает её вам в Telegram. Запуск за 1–3 рабочих дня.", "For anyone who wants results right away without overpaying. A customer opens the site, taps Book and lands in the bot. The bot takes the enquiry around the clock and sends it to you in Telegram straight away. Live in 1–3 working days.")}</p>
      <ul class="hero-trust"><li>${l("Готовый дизайн и сценарий бота", "A ready design and bot workflow")}</li><li>${l("Сайт, бот и домен — ваши", "The site, bot and domain are yours")}</li><li>${l("2 раунда правок включены", "2 rounds of edits included")}</li></ul>
      <div class="actions"><a class="button" href="#order" data-goal="start_order">${l("Собрать заказ", "Build your order")}</a><a class="ghost" href="#plans">${l("Сравнить тарифы", "Compare plans")}</a></div>
    </div>
    <figure class="st-package-art"><img src="/assets/start/hero-site-bot-copper.webp" data-theme-image="/assets/start/hero-site-bot" fetchpriority="high" alt="${l("Эскиз сайта и бота для студии записи", "Illustration of a booking website and bot")}" width="1100" height="825"><figcaption>${l("Пример оформления и диалога", "Example design and conversation")}</figcaption></figure>
  </section>`;

  const paymentResult = `<section class="wrap st-payment-result" data-start-return hidden tabindex="-1" aria-labelledby="st-return-title">
    <h2 id="st-return-title">${l("Статус заказа", "Order status")}</h2>
    <p role="status" data-start-return-status></p>
    <button class="ghost" type="button" data-start-refresh>${l("Проверить статус", "Check status")}</button>
  </section>`;

  const steps = `<section class="section wrap"><h2>${l("Как это работает", "How it works")}</h2><ol class="st-steps">${(ru
    ? [["Выберите состав", "Сайт и Telegram-бот входят в каждый готовый тариф. Добавьте нужные каналы и продвижение."], ["Расскажите о бизнесе", "Понадобятся название, услуги, цены и контакты. Материалы можно прислать позже."], ["Получите ссылку или смету", "Для готового пакета оформим оплату. Если нужны работы по смете, сначала согласуем объём и цену."], ["Запустите сайт и бота", "Передадим ссылки, покажем, как приходят заявки, и согласуем сроки дополнительных работ."]]
    : [["Choose what to include", "Every ready package includes a website and a Telegram bot. Add the channels and promotion you need."], ["Tell us about the business", "We need your name, services, prices and contacts. You can share your materials later."], ["Get a payment link or quote", "We arrange payment for ready packages. For custom work, we agree the scope and price first."], ["Launch your site and bot", "We share the links, show how enquiries arrive and agree the timing of any additional work."]]
  ).map(([h, p], i) => `<li class="reveal" style="--d:${i * 70}ms"><span>${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join("")}</ol></section>`;

  const planCards = `<section id="plans" class="section wrap"><div class="sec-head"><h2>${l("Тарифы", "Plans")}</h2><p class="lede">${l("В «Старте» сайт и бот для входящих заявок. В «Бизнесе» также есть запись или каталог, MAX и передача заявок в таблицу или CRM.", "Start includes a site and bot for enquiries. Business adds booking or a catalogue, MAX and routing to a spreadsheet or CRM.")}</p></div>
    <div class="st-plans">${readyPlans.map(p => `<article class="st-plan">
      <h3>${p[lang].name}</h3><p class="st-who">${p[lang].who}</p>
      <p class="st-price">${money(p.price)}</p>
      <p class="st-fine" data-start-base-price="${p.price}"${ru ? " hidden" : ""}><span>${l("Базовая цена", "Base price")}</span> · <span data-start-base-amount>${new Intl.NumberFormat("ru-RU").format(p.price) + " RUB"}</span></p>
      <p class="st-days">${l(`Базовый пакет за ${p.days} рабочих дня`, `Base package in ${p.days} working days`)}</p>
      <ul>${p[lang].items.map(item => `<li>${check}${esc(item)}</li>`).join("")}</ul>
      <a class="button" href="?plan=${p.id}#order" data-plan="${p.id}">${l("Выбрать", "Choose")} ${p[lang].name}</a>
    </article>`).join("")}</div>
    <p class="st-options-note"><a class="link" href="#studio-offers">${bespokeTitle}</a></p></section>`;

  const bespokeOffers = renderStudioOffers(lang, {
    home, tg, title: bespokeTitle, offers: studioOffers.filter(offer => offer.id !== "start"),
  });

  const packageNotes = `<section class="section wrap st-split">
    <article><h2>${l("Если вы только начинаете", "If you’re just starting")}</h2><p>${l("Посетитель оставляет заявку на сайте или в боте. Уведомление приходит в ваш чат Telegram.", "Visitors can enquire on the website or in the bot. Enquiry alerts go to your Telegram chat.")}</p></article>
    <article><h2>${l("Если у вас уже есть команда", "If you already have a team")}</h2><p>${l("В «Бизнес» входят запись или каталог, бот в MAX и передача заявок в выбранную таблицу или CRM.", "Business adds booking or a catalogue, a MAX bot and enquiries in your chosen spreadsheet or CRM.")}</p></article>
  </section>`;

  const marketing = `<section id="marketing" class="section wrap st-marketing-offer">
    <div class="sec-head"><h2>${l("SMM для сайта и бота", "Social media for your website and bot")}</h2>
      <p class="lede">${l("Подготовим каналы и свяжем публикации с записью, каталогом или формой заявки.", "We prepare your channels and connect posts to booking, your catalogue or an enquiry form.")}</p></div>
    <div class="st-marketing-offers">${marketingServices.map(service => `<article><h3>${esc(service[lang][0])}</h3><p>${esc(service[lang][1])}</p></article>`).join("")}</div>
    <a class="ghost" href="?addons=smm#order" data-add-marketing>${l("Добавить SMM к пакету", "Add SMM to your package")} <span aria-hidden="true">→</span></a>
  </section>`;

  const addonGroups = [
    ["channels", l("Мессенджеры", "Messaging")],
    ["growth", l("Поиск и соцсети", "Search and social media")],
    ["site", l("Сайт и сценарии", "Website and workflows")],
  ];
  const renderAddon = a => `<label class="st-check" data-plans="${a.plans.join(" ")}">
    <input type="checkbox" name="addons" value="${a.id}">
    <span><strong>${esc(a[lang])}</strong>${a.description ? `<span class="st-addon-detail">${esc(a.description[lang])}</span>` : ""}</span>
    <small>${a.includedWith ? `<span data-addon-included hidden>${l("Входит в SEO", "Included in SEO")}</span>` : ""}
      <span data-addon-price>${a.price === null ? l("По смете", "By quote") : "+ " + money(a.price)}</span></small>
  </label>`;

  const order = `<section id="order" class="section wrap st-order" data-start-order data-telegram="${esc(tg)}">
    <div class="sec-head"><h2>${l("Соберите заказ", "Build your order")}</h2><p class="lede">${l("Подтвердите состав, выберите оформление и оставьте контакт. Итог обновляется при каждом изменении.", "Confirm what you want, choose a design and leave a contact. Your total updates with each change.")}</p></div>
    <div class="st-mobile-summary">
      <p><b data-start-mobile-once>${money(start.price)}</b><span data-start-mobile-monthly></span></p>
      <a href="#checkout-summary">${l("К итогу", "View total")}</a>
    </div>
    <form class="st-form ym-hide-content" action="/api/order" method="post">
      <div class="st-form-fields">
      <fieldset class="st-group"><legend>${l("1. Тариф", "1. Plan")}</legend><div class="st-options st-plan-options">${readyPlans.map((p, i) => `<label class="st-option"><input type="radio" name="plan" value="${p.id}" ${i === 0 ? "checked" : ""}><span><b>${p[lang].name}</b><small>${money(p.price)}</small></span></label>`).join("")}</div></fieldset>
      <fieldset class="st-group st-addons"><legend>${l("2. Что добавить", "2. What to add")}</legend>
        <p class="st-options-note" data-start-max-included hidden>${l("Бот в MAX уже входит в «Бизнес».", "Business already includes a MAX bot.")}</p>
        ${addonGroups.map(([key, title]) => `<div class="st-addon-group"><h3>${esc(title)}</h3><div class="st-checks">${addons.filter(a => (a.group ?? "site") === key).map(renderAddon).join("")}</div></div>`).join("")}
        <p class="st-options-note">${l("Решение об индексации принимают поисковые системы.", "Search engines decide which pages to index.")}</p>
      </fieldset>
      <fieldset class="st-group st-marketing" data-start-marketing hidden disabled><legend>${l("Что нужно для SMM", "Social media brief")}</legend>
        <div class="st-options">${marketingServices.map((service, i) => `<label class="st-option"><input type="radio" name="marketing-service" value="${service.id}" ${i === 0 ? "checked" : ""}><span><b>${esc(service[lang][0])}</b><small>${esc(service[lang][1])}</small></span></label>`).join("")}</div>
        <div class="st-marketing-channels" role="group" aria-label="${l("Площадки для SMM", "Social media channels")}">${marketingChannels.map(channel => `<label><input type="checkbox" name="marketing-channels" value="${channel.id}"> ${esc(channel[lang])}</label>`).join("")}</div>
        <p class="st-options-note">${l("Ссылки на действующие каналы можно оставить в пожеланиях.", "Add links to your current channels in the order notes.")}</p>
      </fieldset>
      <fieldset class="st-group"><legend>${l("3. Дизайн", "3. Design")}</legend><div class="st-designs">${designs.map((d, i) => `<div class="st-design-item">
        <label class="st-design">
          <input type="radio" name="design" value="${d.id}" ${i === 0 ? "checked" : ""}>
          <img src="/assets/start/design-${d.id}.png" alt="" width="800" height="500" loading="lazy">
          <b>${d[lang][0]}</b><small>${d[lang][1]}</small>
        </label>
        <a href="/assets/start/design-${d.id}.png" target="_blank" rel="noopener">${l("Увеличить эскиз", "Enlarge sketch")}<span class="sr-only"> ${d[lang][0]}</span></a>
      </div>`).join("")}</div>
      <p class="st-options-note"><a class="link" href="${esc(examplesUrl)}"${ru && russianStudio ? ' hreflang="ru"' : ''}>${l("Посмотреть интерактивные примеры в Studio", portfolioExamples ? "See examples in our portfolio" : "Explore interactive examples in Studio")}</a></p></fieldset>
      <fieldset class="st-group"><legend>${l("4. Хостинг", "4. Hosting")}</legend><div class="st-options">${hosting.map(h => `<label class="st-option"><input type="radio" name="hosting" value="${h.id}" ${h.id === "none" ? "checked" : ""}><span><b>${h[lang].name}</b><small>${h.price ? money(h.price) + l(" / мес", " / mo") : l("без доплаты за хостинг", "No hosting charge")}</small><em>${esc(h[lang].text)}</em></span></label>`).join("")}</div></fieldset>
      <fieldset class="st-group st-contact"><legend>${l("5. Контакты", "5. Contacts")}</legend>
        <label>${l("Как к вам обращаться", "Your name")}<input name="name" autocomplete="name" required maxlength="80"></label>
        <label>${l("Бизнес и город", "Business and city")}<input name="business" required maxlength="120" placeholder="${l("Например: барбершоп в Казани", "For example: a barbershop in Leeds")}"></label>
        <label>${l("Telegram или телефон", "Telegram or phone")}<input name="contact" required maxlength="80" placeholder="@username"></label>
        <label>${l("Электронная почта", "Email address")}<input name="email" type="email" autocomplete="email" required maxlength="120"></label>
        <label class="st-wide">${l("Пожелания (необязательно)", "Notes (optional)")}<textarea name="notes" maxlength="1000" placeholder="${l("Домен, цвета, что важно показать", "Domain, colours, what matters most")}"></textarea></label>
        <label class="st-wide st-agree"><input type="checkbox" name="agree" required> <span>${l("Согласен с", "I agree to the")} <a href="${home}privacy/">${l("обработкой данных", "data processing terms")}</a></span></label>
      </fieldset>
      </div>
      <aside class="st-total" id="checkout-summary">
        <div aria-live="polite">
          <p class="label" data-start-total-label>${l("Разовая оплата", "One-off total")}</p>
          <p class="st-sum"><b data-start-once>${money(start.price)}</b><span data-start-monthly></span></p>
          <ul data-start-lines></ul>
        </div>
        <p class="st-fine" data-start-quote-note hidden>${l("Дополнения по смете согласуем с вами до оплаты.", "We will agree the price of custom extras with you before payment.")}</p>
        <p class="st-fine">${l("Базовые цены указаны в рублях. Суммы в других валютах ориентировочные. Проверьте сумму и валюту в счёте или по платёжной ссылке. Платный хостинг оплачивается ежемесячно с даты запуска.", "Prices are set in RUB. Other currencies are estimates. Check the currency and amount on your payment link or invoice. Paid hosting is billed monthly from launch.")}</p>
        <button class="button" type="submit" data-goal="start_pay" disabled>${l("Оформить заказ", "Place order")}</button>
        ${ru ? "" : `<a class="st-draft" href="mailto:${esc(contacts.email)}">Email for a written quote or to discuss payment</a>`}
        <a class="button" data-start-payment href="#checkout-summary" hidden>${l("Открыть ссылку на оплату", "Open payment link")}</a>
        <p class="st-fine" data-start-status role="status"></p>
        <a class="st-draft" data-start-reference href="#checkout-summary" hidden>${l("Статус заказа", "Order status")}</a>
        <noscript><a class="st-draft" href="${esc(tg)}">${l("Обсудить заказ в Telegram", "Discuss the order on Telegram")}</a></noscript>
        <a class="st-draft" data-start-draft href="${esc(tg)}" hidden target="_blank" rel="noopener">${l("Открыть черновик в Telegram", "Open a draft in Telegram")}</a>
      </aside>
      <script type="application/json" data-start-config>${JSON.stringify({
        plans: readyPlans.map(p => ({ id: p.id, price: p.price, name: p[lang].name })),
        addons: addons.map(a => ({ id: a.id, price: a.price, plans: a.plans, name: a[lang], includedWith: a.includedWith })),
        hosting: hosting.map(h => ({ id: h.id, price: h.price, name: h[lang].name })),
        designs: designs.map(d => ({ id: d.id, name: d[lang][0] })),
        marketingChannels: marketingChannels.map(c => ({ id: c.id, name: c[lang] })),
        marketingServices: marketingServices.map(s => ({ id: s.id, name: s[lang][0] })),
        lang, endpoint: "/api/order",
      }).replaceAll("<", "\\u003c")}</script>
    </form>
  </section>`;

  const faq = `<section id="faq" class="section wrap"><h2>${l("Вопросы", "Questions")}</h2>${(ru ? [
    ["Чем пакет отличается от индивидуальной разработки?", "Для готового пакета мы настраиваем дизайн и сценарий бота. Для индивидуального проекта подбираем дизайн, структуру и функции по вашему брифу."],
    ["Что нужно от меня?", "Название, список услуг с ценами, контакты, логотип и несколько фото. Если чего-то нет, подберём фото и напишем тексты (это доп. опция)."],
    ["Кому принадлежат сайт и бот?", "Вам. Домен регистрируем на вас, бота создаём в вашем аккаунте Telegram, исходники передаём по запросу."],
    ["Можно потом расширить?", "Да. Пакет можно развить до «Бизнеса» или полноценного проекта: доплачиваете только разницу в работах."],
    ["Как проходит оплата?", "По ссылке на оплату, которую вы получите после заказа. Компаниям выставляем счёт: напишите в Telegram."],
  ] : [
    ["How is the package different from bespoke work?", "We configure a ready design and bot workflow for the package. For bespoke work, we design the site and agree on its structure and features from your brief."],
    ["What do you need from me?", "Name, services and prices, contacts, a logo and a few photos. If something is missing, we can pick photos and write copy (an extra)."],
    ["Who owns the site and bot?", "You do. The domain is registered to you, the bot is created in your Telegram account and source files are handed over on request."],
    ["Can I extend it later?", "Yes. You can grow it into Business or a full project and pay only for the difference in work."],
    ["How does payment work?", "You pay by a link you receive after ordering: crypto (USDT through xRocket) or an invoice for companies. Message us in Telegram for other options."],
  ]).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;

  return `<div class="st-page">${paymentResult}${hero}${planCards}${order}${bespokeOffers}${steps}${marketing}${packageNotes}${faq}</div>`;
}

const startMetaPrice = formatStartingPrice(packageBasePrice, "ru");
export const startMeta = {
  ru: { title: `Сайт и Telegram-бот за ${startMetaPrice}: запуск за 1–3 дня`, description: `Готовый сайт-визитка и Telegram-бот для заявок за ${startMetaPrice}. Сравните тарифы и выберите дизайн перед заказом. Хостинг от 490 ₽ в месяц.` },
  en: { title: "Website and Telegram bot package", description: "A ready one-page website and a Telegram enquiry bot. Compare plans, pick a design and choose hosting before ordering." },
};
