// "Website + Telegram bot for 12,990 ₽": a ready-made package a visitor can configure and pay for online.
// Prices live here (and only here); the order server reads the same file, so the page and the charge never differ.
// To change a price: edit `plans`, `addons` or `hosting`, run `npm run build`, redeploy the site and restart devlarion-orders.
import { esc, formatStartingPrice } from "./site.mjs";

export const plans = [
  {
    id: "start", price: 12990, anchor: 45000, days: "1–3",
    ru: { name: "Старт", who: "Самозанятым, мастерам и небольшим командам", items: ["Сайт-визитка по готовому дизайну: до 5 блоков", "Telegram-бот: меню, заявка и уведомление вам в чат", "Форма заявки на сайте с отправкой в Telegram", "Подключение домена и SSL", "2 раунда правок текстов и фото"] },
    en: { name: "Start", who: "Freelancers, specialists and small teams", items: ["A one-page website on a ready design, up to 5 sections", "A Telegram bot: menu, enquiry and an alert in your chat", "An enquiry form on the site that posts to Telegram", "Domain and SSL connected", "2 rounds of text and photo edits"] },
  },
  {
    id: "business", price: 29990, anchor: 75000, days: "3–5", popular: true,
    ru: { name: "Бизнес", who: "Салонам, студиям, магазинам и сервисам", items: ["Сайт до 5 страниц: услуги, цены, примеры, контакты", "Telegram-бот с записью или каталогом", "Бот в MAX с теми же сценариями", "Заявки в таблицу или CRM", "Яндекс Метрика с целями", "3 раунда правок"] },
    en: { name: "Business", who: "Salons, studios, shops and service companies", items: ["A website up to 5 pages: services, prices, examples, contacts", "A Telegram bot with booking or a catalogue", "A MAX bot with the same flows", "Enquiries in a spreadsheet or CRM", "Yandex Metrica with goals", "3 rounds of edits"] },
  },
  {
    id: "company", price: null, anchor: null, days: null,
    ru: { name: "Компания", who: "Компаниям с несколькими отделами и интеграциями", items: ["Индивидуальный дизайн и структура", "Интеграции с 1С, CRM, складом и оплатой", "ИИ-ассистент на ваших данных", "Личный кабинет клиента", "Договор, NDA и закрывающие документы"] },
    en: { name: "Company", who: "Companies with several teams and integrations", items: ["Bespoke design and structure", "Integrations with 1C, CRM, stock and payments", "An AI assistant on your data", "A client portal", "Contract, NDA and closing documents"] },
  },
];

export const addons = [
  { id: "max", price: 4990, plans: ["start"], ru: "Бот в MAX с тем же сценарием", en: "A MAX bot with the same flow" },
  { id: "booking", price: 6990, plans: ["start"], ru: "Онлайн-запись в боте", en: "Online booking in the bot" },
  { id: "page", price: 2990, plans: ["start", "business"], ru: "Дополнительная страница сайта", en: "An extra website page" },
  { id: "texts", price: 3990, plans: ["start", "business"], ru: "Тексты для сайта под ключ", en: "Website copy written for you" },
];

export const hosting = [
  { id: "none", price: 0, ru: { name: "Свой хостинг", text: "Передадим файлы и инструкцию" }, en: { name: "Own hosting", text: "We hand over the files and a guide" } },
  { id: "basic", price: 490, ru: { name: "Хостинг", text: "Сайт и бот на сервере в России, SSL, ежедневные копии" }, en: { name: "Hosting", text: "Site and bot on a server in Russia, SSL, daily backups" } },
  { id: "care", price: 1490, popular: true, ru: { name: "Хостинг и забота", text: "Всё из «Хостинга» плюс мониторинг и 1 час правок в месяц" }, en: { name: "Hosting and care", text: "Everything in Hosting plus monitoring and 1 hour of edits a month" } },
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
  const extras = addons.filter(item => chosen.includes(item.id) && item.plans.includes(plan));
  const h = hosting.find(item => item.id === host) ?? hosting[0];
  return { plan: p.id, once: p.price + extras.reduce((sum, item) => sum + item.price, 0), monthly: h.price, addons: extras.map(item => item.id), hosting: h.id };
}

export function renderStartPage(lang, { home, tg, icons }) {
  const ru = lang === "ru", l = (a, b) => ru ? a : b;
  const money = rub => `<span data-region-price="${rub}">${formatStartingPrice(rub, lang)}</span>`;
  const check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l4 4 10-10"/></svg>`;
  const start = plans[0];

  const hero = `<section class="st-hero wrap">
    <div class="st-hero-copy">
      <p class="eyebrow">${l("Готовый пакет · запуск за 1–3 дня", "Ready package · live in 1–3 days")}</p>
      <h1>${l("Сайт и Telegram-бот для заявок за 12 990 ₽", "A website and a Telegram bot for enquiries, 12,990 ₽")}</h1>
      <p class="intro">${l("Выбираете дизайн, заполняете короткую анкету и оплачиваете онлайн. Через 1–3 рабочих дня у вас сайт на своём домене и бот, который принимает заявки и присылает их вам в Telegram.", "Pick a design, fill in a short form and pay online. In 1–3 working days you have a website on your own domain and a bot that takes enquiries and sends them to you in Telegram.")}</p>
      <div class="actions"><a class="button" href="#order" data-goal="start_order">${l("Собрать заказ", "Build my order")}</a><a class="ghost" href="#plans">${l("Сравнить тарифы", "Compare plans")}</a></div>
      <p class="st-anchor">${l("При индивидуальной разработке сайт и бот стоят от", "Built from scratch, a website and bot start at")} <s>${money(start.anchor)}</s></p>
    </div>
    <div class="st-hero-art" style="--st-hero-image:url('/assets/start/hero-site-bot.png')" aria-hidden="true">
      <div class="st-device st-device--site"><span></span><b>${l("Студия «Лето»", "Summer Studio")}</b><i></i><i></i><em>${l("Записаться", "Book now")}</em></div>
      <div class="st-device st-device--bot"><p class="st-msg st-msg--in">${l("Здравствуйте! Хочу записаться на субботу", "Hi! I’d like to book for Saturday")}</p><p class="st-msg st-msg--out">${l("Выберите время: 11:00 · 13:30 · 16:00", "Pick a time: 11:00 · 13:30 · 16:00")}</p><p class="st-msg st-msg--note">${l("Новая заявка отправлена владельцу", "New enquiry sent to the owner")}</p></div>
    </div>
  </section>`;

  const facts = `<section class="wrap st-facts">${[
    [l("1–3 дня", "1–3 days"), l("от оплаты до запуска", "from payment to launch")],
    [l("2 раунда", "2 rounds"), l("правок уже входят в цену", "of edits are included")],
    [l("24/7", "24/7"), l("бот отвечает, пока вы заняты", "the bot answers while you’re busy")],
    [l("Ваше", "Yours"), l("сайт, бот и домен оформлены на вас", "the site, bot and domain are registered to you")],
  ].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("")}</section>`;

  const steps = `<section class="section wrap"><h2>${l("Как это работает", "How it works")}</h2><ol class="st-steps">${(ru
    ? [["Выберите тариф и дизайн", "Ниже на странице, это займёт пару минут."], ["Расскажите о бизнесе", "Название, услуги, цены, контакты и фото. Можно прислать позже в Telegram."], ["Оплатите", "Ссылку на оплату вы получите сразу после заказа или от Ильи в Telegram. Чек придёт на почту."], ["Получите сайт и бота", "Через 1–3 рабочих дня пришлём ссылки и покажем, как всё работает."]]
    : [["Choose a plan and design", "Further down this page, it takes a couple of minutes."], ["Tell us about the business", "Name, services, prices, contacts and photos. You can send them later in Telegram."], ["Pay", "You get a payment link right after ordering. Crypto (USDT via xRocket) and invoices are supported."], ["Get your site and bot", "In 1–3 working days we send the links and show you how it all works."]]
  ).map(([h, p], i) => `<li class="reveal" style="--d:${i * 70}ms"><span>${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join("")}</ol></section>`;

  const planCards = `<section id="plans" class="section wrap"><div class="sec-head"><h2>${l("Тарифы", "Plans")}</h2><p class="lede">${l("Небольшим компаниям хватит «Старта». Если нужны запись, MAX и CRM, берите «Бизнес». Для задач крупнее соберём проект под вас.", "Start covers most small businesses. Choose Business for booking, MAX and a CRM. For bigger needs we scope a project with you.")}</p></div>
    <div class="st-plans">${plans.map(p => `<article class="st-plan${p.popular ? " is-popular" : ""}">
      ${p.popular ? `<span class="st-badge">${l("Чаще всего берут", "Most popular")}</span>` : ""}
      <h3>${p[lang].name}</h3><p class="st-who">${p[lang].who}</p>
      <p class="st-price">${p.price === null ? l("от 75 000 ₽", "from 75,000 ₽") : money(p.price)}${p.anchor ? `<s>${money(p.anchor)}</s>` : ""}</p>
      <p class="st-days">${p.days ? l(`Запуск за ${p.days} рабочих дня`, `Live in ${p.days} working days`) : l("Сроки и смета после созвона", "Timeline and estimate after a call")}</p>
      <ul>${p[lang].items.map(item => `<li>${check}${esc(item)}</li>`).join("")}</ul>
      ${p.price === null
        ? `<a class="ghost" href="${home}business/">${l("Обсудить проект", "Discuss a project")}</a>`
        : `<a class="button" href="#order" data-plan="${p.id}">${l("Выбрать", "Choose")} ${p[lang].name}</a>`}
    </article>`).join("")}</div></section>`;

  const audiences = `<section class="section wrap st-split">
    <article><h2>${l("Если вы только начинаете", "If you’re just starting")}</h2><p>${l("Не нужно разбираться в конструкторах и искать отдельно дизайнера, программиста и хостинг. За 12 990 ₽ вы получаете рабочий канал заявок: клиент открывает сайт, нажимает кнопку и попадает в бота, а вы видите заявку в Telegram.", "No need to learn a site builder or hire a designer, a developer and a host separately. For 12,990 ₽ you get a working enquiry channel: customers open the site, tap a button and land in the bot, and you see the enquiry in Telegram.")}</p></article>
    <article><h2>${l("Если у вас уже есть команда", "If you already have a team")}</h2><p>${l("Тариф «Бизнес» добавляет запись, MAX-бота и передачу заявок в таблицу или CRM, чтобы ни одна заявка не потерялась между администраторами. Когда понадобятся интеграции с 1С и ИИ, проект можно развить без переделки с нуля.", "Business adds booking, a MAX bot and enquiries in a spreadsheet or CRM, so nothing gets lost between staff. When you need 1C integrations and AI, the project grows without starting over.")}</p></article>
  </section>`;

  const order = `<section id="order" class="section wrap st-order" data-start-order data-telegram="${esc(tg)}">
    <div class="sec-head"><h2>${l("Соберите заказ", "Build your order")}</h2><p class="lede">${l("Итог пересчитывается сразу. Оплата проходит по защищённой ссылке платёжного сервиса.", "The total updates as you go. Payment happens through a secure link from the payment service.")}</p></div>
    <form class="st-form" novalidate>
      <fieldset class="st-group"><legend>${l("1. Тариф", "1. Plan")}</legend><div class="st-options">${plans.filter(p => p.price !== null).map((p, i) => `<label class="st-option"><input type="radio" name="plan" value="${p.id}" ${i === 0 ? "checked" : ""}><span><b>${p[lang].name}</b><small>${money(p.price)}</small></span></label>`).join("")}</div></fieldset>
      <fieldset class="st-group"><legend>${l("2. Дизайн", "2. Design")}</legend><div class="st-designs">${designs.map((d, i) => `<label class="st-design" style="--a:${d.colors[0]};--b:${d.colors[1]};--c:${d.colors[2]}">
        <input type="radio" name="design" value="${d.id}" ${i === 0 ? "checked" : ""}>
        <span class="st-swatch" style="background-image:url('/assets/start/design-${d.id}.png')" aria-hidden="true"></span>
        <span class="st-design-caption"><b>${d[lang][0]}</b><span class="st-palette" aria-hidden="true"><i></i><i></i><i></i></span></span>
        <small>${d[lang][1]}</small>
      </label>`).join("")}</div></fieldset>
      <fieldset class="st-group"><legend>${l("3. Дополнительно", "3. Extras")}</legend><div class="st-checks">${addons.map(a => `<label class="st-check" data-plans="${a.plans.join(" ")}"><input type="checkbox" name="addons" value="${a.id}"><span>${esc(a[lang])}</span><small>+ ${money(a.price)}</small></label>`).join("")}</div></fieldset>
      <fieldset class="st-group"><legend>${l("4. Хостинг", "4. Hosting")}</legend><div class="st-options">${hosting.map(h => `<label class="st-option"><input type="radio" name="hosting" value="${h.id}" ${h.popular ? "checked" : ""}><span><b>${h[lang].name}</b><small>${h.price ? money(h.price) + l(" / мес", " / mo") : l("бесплатно", "free")}</small><em>${esc(h[lang].text)}</em></span></label>`).join("")}</div></fieldset>
      <fieldset class="st-group st-contact"><legend>${l("5. Контакты", "5. Contacts")}</legend>
        <label>${l("Как к вам обращаться", "Your name")}<input name="name" autocomplete="name" required maxlength="80"></label>
        <label>${l("Бизнес и город", "Business and city")}<input name="business" required maxlength="120" placeholder="${l("Например: барбершоп в Казани", "For example: barbershop in Kazan")}"></label>
        <label>${l("Telegram или телефон", "Telegram or phone")}<input name="contact" required maxlength="80" placeholder="@username"></label>
        <label>${l("Почта для чека", "Email for the receipt")}<input name="email" type="email" autocomplete="email" required maxlength="120"></label>
        <label class="st-wide">${l("Пожелания (необязательно)", "Notes (optional)")}<textarea name="notes" maxlength="1000" placeholder="${l("Домен, цвета, что важно показать", "Domain, colours, what matters most")}"></textarea></label>
        <label class="st-wide st-agree"><input type="checkbox" name="agree" required> <span>${l("Согласен с", "I agree to the")} <a href="${home}privacy/">${l("обработкой данных", "data processing terms")}</a></span></label>
      </fieldset>
      <aside class="st-total" aria-live="polite">
        <p class="label">${l("Итого", "Total")}</p>
        <p class="st-sum"><b data-start-once>${money(start.price)}</b><span data-start-monthly></span></p>
        <ul data-start-lines></ul>
        <button class="button" type="submit" data-goal="start_pay">${l("Перейти к оплате", "Go to payment")}</button>
        <p class="st-fine" data-start-status>${l("Сейчас оплачивается разовая сумма. Хостинг оплачивается помесячно с даты запуска. Если онлайн-оплата недоступна, заказ уйдёт Илье в Telegram, и он пришлёт ссылку на оплату.", "You pay the one-off amount now. Hosting is billed monthly from launch. If online payment is unavailable, the order goes to Ilia in Telegram and he sends a payment link.")}</p>
      </aside>
      <script type="application/json" data-start-config>${JSON.stringify({ plans: plans.map(({ id, price }) => ({ id, price, name: plans.find(p => p.id === id)[lang].name })), addons: addons.map(a => ({ id: a.id, price: a.price, plans: a.plans, name: a[lang] })), hosting: hosting.map(h => ({ id: h.id, price: h.price, name: h[lang].name })), designs: designs.map(d => ({ id: d.id, name: d[lang][0] })), lang, endpoint: "/api/order" }).replaceAll("<", "\\u003c")}</script>
    </form>
  </section>`;

  const faq = `<section id="faq" class="section wrap"><h2>${l("Вопросы", "Questions")}</h2>${(ru ? [
    ["Чем пакет отличается от индивидуальной разработки?", "Пакет собирается на готовом дизайне и проверенном сценарии бота, поэтому он дешевле и быстрее. Индивидуальный проект начинается от 25 000 ₽ за сайт и 20 000 ₽ за бота, зато структура и функции делаются под вас."],
    ["Что нужно от меня?", "Название, список услуг с ценами, контакты, логотип и несколько фото. Если чего-то нет, подберём фото и напишем тексты (это доп. опция)."],
    ["Кому принадлежат сайт и бот?", "Вам. Домен регистрируем на вас, бота создаём в вашем аккаунте Telegram, исходники передаём по запросу."],
    ["Можно потом расширить?", "Да. Пакет можно развить до «Бизнеса» или полноценного проекта: доплачиваете только разницу в работах."],
    ["Как проходит оплата?", "По ссылке на оплату, которую вы получите после заказа. Компаниям выставляем счёт: напишите в Telegram."],
  ] : [
    ["How is the package different from bespoke work?", "The package uses a ready design and a tested bot flow, so it’s cheaper and faster. Bespoke projects start at 25,000 ₽ for a site and 20,000 ₽ for a bot, with structure and features made for you."],
    ["What do you need from me?", "Name, services and prices, contacts, a logo and a few photos. If something is missing, we can pick photos and write copy (an extra)."],
    ["Who owns the site and bot?", "You do. The domain is registered to you, the bot is created in your Telegram account and source files are handed over on request."],
    ["Can I extend it later?", "Yes. You can grow it into Business or a full project and pay only for the difference in work."],
    ["How does payment work?", "You pay by a link you receive after ordering: crypto (USDT through xRocket) or an invoice for companies. Message us in Telegram for other options."],
  ]).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;

  return `<div class="st-page">${hero}${facts}${steps}${planCards}${audiences}${order}${faq}</div>`;
}

export const startMeta = {
  ru: { title: "Сайт и Telegram-бот за 12 990 ₽: запуск за 1–3 дня", description: "Готовый сайт-визитка и Telegram-бот для заявок за 12 990 ₽. Выберите дизайн, оплатите онлайн и получите сайт на своём домене через 1–3 рабочих дня. Хостинг от 490 ₽ в месяц." },
  en: { title: "A website and Telegram bot for 12,990 ₽, live in 1–3 days", description: "A ready one-page website and a Telegram enquiry bot for 12,990 ₽. Pick a design, pay online and get a site on your own domain in 1–3 working days. Hosting from 490 ₽ a month." },
};
