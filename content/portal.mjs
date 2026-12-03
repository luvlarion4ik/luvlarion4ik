import { esc } from './site.mjs';
import { portalBotLink } from './profile.mjs';
import { contacts } from './work.mjs';

// Страница «Личный кабинет». Кабинет — отдельное приложение, поэтому до его запуска страница
// честно называется предпросмотром, а вход включается одной строкой в content/site.json:
// "portal": { "status": "open", "url": "https://devlarion.ru/account/" }.

export function portalState(portal = {}) {
  const open = portal.status === 'open' && Boolean(portal.url);
  return { open, url: open ? portal.url : '' };
}

export function portalLoginLink(lang, portal, tg, classes = 'button') {
  const ru = lang === 'ru';
  const { open, url } = portalState(portal);
  if (open) {
    const russianSignIn = new URL(url).hostname === 'devlarion.ru';
    const label = ru ? 'Войти в кабинет' : russianSignIn ? 'Sign in to the portal (Russian)' : 'Sign in to the portal';
    return `<a class="${classes}" href="${esc(url)}" data-goal="portal_login"${russianSignIn ? ' hreflang="ru"' : ''}>${label}</a>`;
  }
  const text = encodeURIComponent(ru ? 'Хочу получить доступ к личному кабинету Devlarion.' : 'I’d like access to the Devlarion client portal.');
  return `<a class="${classes}" href="${esc(tg + (tg.includes('?') ? '&' : '?') + 'text=' + text)}" data-goal="portal_waitlist">${ru ? 'Запросить доступ' : 'Request access'}</a>`;
}

export function renderPortalPage(lang, { home, tg, icons, portal, referral, studio, alternate: alt }) {
  const ru = lang === 'ru';
  const l = (a, b) => ru ? a : b;
  const { open, url } = portalState(portal);
  const portalUrlWith = (key, value) => {
    const target = new URL(url);
    target.searchParams.set(key, value);
    return esc(target.href);
  };
  const russianAccount = open && new URL(url).hostname === 'devlarion.ru';
  const accountLanguage = russianAccount ? ' hreflang="ru"' : '';
  const authLink = mode => portalUrlWith('mode', mode);
  const resetUrl = open ? authLink('reset') : '';
  const studioUrl = open ? portalUrlWith('studio', '1') : studio;
  const actions = `<div class="actions">${portalLoginLink(lang, portal, tg)}
    ${open ? `<a class="ghost" href="${authLink('register')}" data-goal="portal_register"${accountLanguage}>${l('Создать аккаунт', russianAccount ? 'Create an account (Russian)' : 'Create an account')}</a>` : ''}
    <a class="ghost" href="#portal-demo">${l('Открыть демо', 'Open the demo')}</a>
    ${ru ? '' : `<a class="underlined" href="mailto:${esc(contacts.email)}">Email for portal help</a>`}
  </div>`;
  const cap = referral?.cap ?? 15;

  const tabs = [
    ['project', l('Мой проект', 'My project'), 'spark'],
    ['versions', l('Версии', 'Versions'), 'layers'],
    ['support', l('Поддержка', 'Support'), 'support'],
    ['billing', l('Счета', 'Invoices'), 'server'],
    ['offers', l('Предложения', 'Offers'), 'design'],
    ['settings', l('Настройки', 'Settings'), 'ai'],
  ];

  // Все направления, в которых работает студия. Из карточки можно сразу запросить расчёт.
  const directions = [
    ['sites', 'web', l('Сайты, приложения, боты и CRM', 'Websites, apps, bots and CRM'),
      l('Сайты и кабинеты, мобильные и мини-приложения, боты и ИИ-ассистенты, CRM и интеграции с вашими сервисами.', 'Websites and portals, mobile and mini apps, bots and AI assistants, CRM and integrations with your services.'), home + '#small-business'],
    ['fintech', 'layers', 'FinTech',
      l('Виртуальные карты через API эмитента, платёжные кабинеты, интеграции платформ и системы обмена.', 'Virtual cards via issuer APIs, payment dashboards, platform integrations and exchange systems.'), home + 'fintech/'],
    ['edtech', 'spark', 'EduTech',
      l('Школы, курсы и учебные платформы: кабинеты педагогов, учеников и родителей, задания, отчёты и оплата.', 'Schools, courses and learning platforms: dashboards for teachers, students and parents, assignments, reports and payments.'), home + 'edtech/'],
    ['models', 'ai', l('Подбор и дообучение ИИ-моделей', 'AI model selection and fine-tuning'),
      l('Выбираем модель под задачу, готовим данные, дообучаем и внедряем в ваш процесс.', 'We select a model for the task, prepare the data, fine-tune and deploy it into your workflow.'), home + '#companies'],
    ['gpu', 'server', l('Аренда GPU и кластеров', 'GPU and cluster rental'),
      l('Вычислительные мощности для обучения и запуска моделей: аренда или собственный контур.', 'Compute for training and running models: rented or in your own environment.'), home + '#companies'],
    ['hardware', 'mini', l('Поставка серверов и оборудования', 'Servers and hardware supply'),
      l('Подбираем, поставляем и настраиваем серверы и оборудование под ваши ИИ-задачи.', 'We select, supply and configure servers and hardware for your AI workloads.'), home + '#companies'],
  ];

  const stages = [l('Разбор', 'Scoping'), l('Проектирование', 'Design'), l('Разработка', 'Build'), l('Приёмка', 'Review'), l('Сопровождение', 'Support')];
  const stageList = stages.map((name, i) => `<li class="${i < 2 ? 'done' : i === 2 ? 'now' : ''}" ${i === 2 ? 'aria-current="step"' : ''}><i></i><span>${name}</span></li>`).join('');
  const channels = [l('Ответы', 'Replies'), l('Согласования', 'Approvals'), l('Документы', 'Documents'), l('Акции', 'Offers')];
  const channelRows = channels.map((name, i) => `<tr><th scope="row">${name}</th>
      <td><label class="pt-switch"><input type="checkbox" ${i < 3 ? 'checked' : ''} aria-label="${name}: ${l('почта', 'email')}"><span></span></label></td>
      <td><label class="pt-switch"><input type="checkbox" ${i < 2 ? 'checked' : ''} aria-label="${name}: Telegram"><span></span></label></td></tr>`).join('');

  const themes = [['auto', l('Авто', 'Auto')], ['copper', l('Медь', 'Copper')], ['sky', l('Небо', 'Sky')], ['midnight', l('Тёмная', 'Midnight')]];
  const alternate = alt ?? (ru ? home.replace(/ru\/$/, '') + 'cabinet/' : home + 'ru/cabinet/');
  const englishCabinet = ru ? alternate : home + 'cabinet/';
  const englishBase = new URL('../', englishCabinet);
  const demoLocales = [
    ['ru', 'Русский', ru ? home + 'cabinet/' : alternate],
    ['en', 'English', englishCabinet],
    ['es', 'Español', new URL('es/cabinet/', englishBase).href],
    ['de', 'Deutsch', new URL('de/cabinet/', englishBase).href],
    ['fr', 'Français', new URL('fr/cabinet/', englishBase).href],
  ];
  const sampleFormat = new Intl.NumberFormat(ru ? 'ru-RU' : 'en-GB', {
    style: 'currency', currency: ru ? 'RUB' : 'EUR', currencyDisplay: ru ? 'symbol' : 'code', maximumFractionDigits: 0,
  });
  const sampleMoney = number => `<span data-pt-money="${number}">${sampleFormat.format(number)}</span>`;
  const sampleContract = l(40000, 1600);
  const sampleInvoice = l(35000, 1400);
  const samplePayment = l(15000, 600);
  const sampleBudget = l(100000, 4000);
  const sampleDiscount = Math.min(17, cap);
  const sampleSaving = Math.round(sampleBudget * sampleDiscount / 100);
  const sampleDate = day => `<time datetime="2026-11-${day}">${l(day + '.11', day + ' Nov')}</time>`;

  const thumb = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4v-9h3Zm0 0 4-7c1.7 0 2.5 1.2 2.2 3L12.8 10H19a2 2 0 0 1 2 2.4l-1.2 6A2 2 0 0 1 17.9 20H7"/></svg>';
  const thumbDown = thumb.replace('aria-hidden="true"', 'aria-hidden="true" style="transform:scaleY(-1)"');

  const mock = `<div class="pt-mode" role="group" aria-label="${l('Режим демонстрации', 'Demo mode')}">
      <button type="button" aria-pressed="true" data-pt-mode="active">${l('Проект в работе', 'Project in progress')}</button>
      <button type="button" aria-pressed="false" data-pt-mode="new">${l('Новый клиент', 'New client')}</button>
    </div>
  <div class="pt-app ym-hide-content" data-pt-app data-state="active" role="group" aria-label="${l('Демонстрация личного кабинета', 'Client portal demo')}">
    <div class="pt-topbar">
      <div class="pt-brand"><devlarion-logo variant="mark" height="22" aria-hidden="true"></devlarion-logo><strong>${l('Кабинет', 'Portal')}</strong></div>
      <span class="pt-demo-badge">${l('Демо', 'Demo')}</span>
    </div>
    <div class="pt-body">
      <div class="pt-rail" role="tablist" aria-orientation="vertical" aria-label="${l('Разделы кабинета', 'Portal sections')}">
        ${tabs.map(([id, name, icon], i) => `<button type="button" role="tab" id="pt-tab-${id}" aria-controls="pt-panel-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-pt-tab="${id}">${icons[icon]}<span>${name}</span>${id === 'support' ? '<b class="pt-badge" data-pt-unread data-only="active">1</b>' : ''}</button>`).join('')}
      </div>
      <div class="pt-main">

        <section class="pt-panel" role="tabpanel" id="pt-panel-project" aria-labelledby="pt-tab-project">
          <div data-only="new">
            <header><h3>${l('Ваш проект', 'Your project')}</h3><p>${l('Опишите задачу. Менеджер уточнит детали и подготовит предложение. После согласования проект появится здесь.', 'Describe your project. A manager will clarify the details and prepare a proposal. Once agreed, the project will appear here.')}</p></header>
            <form class="pt-request" data-pt-request novalidate>
              <div class="pt-fields">
                <label>${l('Направление', 'Area')}<select name="direction" data-pt-direction>
                  ${directions.map(([id,, name]) => `<option value="${id}">${name}</option>`).join('')}<option value="other">${l('Другое или не знаю', 'Other or not sure')}</option></select></label>
                <label>${l('Желаемый срок', 'Target date')}<select name="timeline"><option value="">${l('Гибкий', 'Flexible')}</option><option value="${l('В течение месяца', 'Within a month')}">${l('В течение месяца', 'Within a month')}</option><option value="${l('В течение квартала', 'Within a quarter')}">${l('В течение квартала', 'Within a quarter')}</option></select></label>
                <label class="pt-fields-wide">${l('Опишите задачу', 'Describe the task')}<textarea name="task" rows="4" maxlength="1200" data-pt-task placeholder="${l('Что нужно сделать, для кого и зачем. Если есть примеры или ссылки, добавьте их.', 'What needs to be done, for whom and why. Add examples or links if you have them.')}"></textarea></label>
                <label>${l('Как с вами связаться', 'How to reach you')}<input name="contact" maxlength="120" autocomplete="email" data-pt-contact placeholder="${l('E-mail или Telegram', 'Email or Telegram')}"></label>
              </div>
              <p class="pt-hint pt-hint--error" role="alert" data-pt-request-error hidden>${l('Укажите контакт и опишите задачу. Минимальная длина описания — 12 символов.', 'Add a contact and describe the task in at least 12 characters.')}</p>
              <div class="pt-actions"><button class="pt-btn pt-btn--primary" type="submit">${l('Подготовить заявку', 'Prepare request')}</button></div>
            </form>
            <article class="pt-card pt-sent" data-pt-sent tabindex="-1" aria-label="${l('Заявка готова к отправке', 'Request ready to send')}" hidden>
              <div class="pt-sent-head"><span class="pt-check-art" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" pathLength="1"/><path d="M14 25l7 7 13-15" pathLength="1"/></svg></span>
                <div><small>${l('Заявка', 'Request')} <b data-pt-id></b></small><strong>${l('Заявка готова к отправке', 'Request ready to send')}</strong></div></div>
              <p>${l('Отправьте черновик в Telegram. Менеджер ответит в рабочие часы.', 'Send the draft in Telegram. A manager will reply during working hours.')}</p>
              <div class="pt-actions"><a class="pt-btn pt-btn--primary" data-pt-telegram data-base="${esc(tg)}" href="${esc(tg)}" target="_blank" rel="noopener">${l('Открыть Telegram', 'Open Telegram')}</a><button type="button" class="pt-btn" data-pt-go="support">${l('Демо-чат', 'Chat demo')}</button><button type="button" class="pt-btn" data-pt-edit-request>${l('Изменить заявку', 'Edit request')}</button></div>
            </article>
            <article class="pt-card pt-hint-card">
              <div><strong>${l('Когда откроется доступ к проекту', 'When you can access your project')}</strong><p>${l('После согласования заявки и договора менеджер подключит проект к аккаунту. Здесь появятся этапы, версии, счета и контакты куратора.', 'After you agree on the brief and contract, a manager will link the project to your account. You’ll see the stages, versions, invoices and your project contact.')}</p></div></article>
          </div>

          <div data-only="active">
            <header><h3>${l('Сайт и ИИ-ассистент для заявок', 'Website and enquiry assistant')}</h3><p>${l('Этап «Разработка» · на согласовании версия 2', 'Build stage · version 2 ready for review')}</p></header>
            <ol class="pt-stages" aria-label="${l('Этапы проекта', 'Project stages')}">${stageList}</ol>
            <div class="pt-grid">
              <article class="pt-card pt-card--action">
                <strong data-pt-action-title>${l('Согласовать версию 2', 'Approve version 2')}</strong>
                <p data-pt-action-text>${l('Главная страница и форма заявки. После согласования запускаем подключение ассистента.', 'Home page and enquiry form. Once approved, we start connecting the assistant.')}</p>
                <button type="button" class="pt-btn pt-btn--primary" data-pt-go="versions">${l('Открыть версию', 'Open version')}</button>
              </article>
              <article class="pt-card">
                <small>${l('Куратор', 'Account lead')}</small>
                <div class="pt-person"><span class="pt-avatar" aria-hidden="true">${l('ИЛ', 'IL')}</span><div><strong>${l('Илья Ларионов', 'Ilya Larionov')}</strong><span>${l('Отвечает в рабочие часы', 'Replies during working hours')}</span></div></div>
                <button type="button" class="pt-btn" data-pt-go="support">${l('Написать куратору', 'Message your lead')}</button>
              </article>
              <article class="pt-card pt-card--wide">
                <small>${l('История обновлений', 'Activity')}</small>
                <ul class="pt-log" data-pt-log>
                  <li>${sampleDate(12)}${l('Версия 1 принята', 'Version 1 approved')}</li>
                  <li>${sampleDate(14)}${l('Выставлен счёт №2026-014', 'Invoice 2026-014 issued')}</li>
                  <li>${sampleDate(19)}${l('Загружена версия 2 на согласование', 'Version 2 uploaded for approval')}</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section class="pt-panel" role="tabpanel" id="pt-panel-versions" aria-labelledby="pt-tab-versions" hidden>
          <header><h3>${l('Материалы и версии', 'Materials and versions')}</h3><p>${l('В истории видно, кто и когда согласовал версию или запросил правки.', 'See who approved a version or requested changes, and when.')}</p></header>
          <div class="pt-empty" data-only="new">
            <h4>${l('Версий пока нет', 'No versions yet')}</h4>
            <p>${l('Когда начнётся работа, здесь появятся версии со ссылками на GitHub. Сможете посмотреть изменения и принять версию или запросить правки.', 'Once work starts, versions will appear here with GitHub links. You can review the changes, then approve a version or request revisions.')}</p></div>
          <div data-only="active">
            <article class="pt-card pt-version">
              <div class="pt-version-head"><div><small>${l('Версия 2', 'Version 2')}</small><strong>${l('Главная страница и форма заявки', 'Home page and enquiry form')}</strong></div><span class="pt-chip pt-chip--wait" data-pt-version-state>${l('На согласовании', 'Awaiting approval')}</span></div>
              <p class="pt-repo">${icons.github}<span>github.com/devlarion-demo/enquiry-site</span><code>v2 · 7c1e4fa</code></p>
              <div class="pt-actions" data-pt-version-actions>
                <button type="button" class="pt-btn pt-btn--primary" data-pt-approve>${l('Принять', 'Approve')}</button>
                <button type="button" class="pt-btn" data-pt-revise>${l('Запросить правки', 'Request changes')}</button>
              </div>
              <form class="pt-revise" data-pt-revise-form novalidate hidden>
                <label>${l('Что нужно изменить', 'What should change')}<textarea rows="3" data-pt-comment placeholder="${l('Например: увеличить кнопку заявки и заменить фото', 'For example: make the enquiry button larger and replace the photo')}"></textarea></label>
                <p class="pt-hint pt-hint--error" role="alert" data-pt-error hidden>${l('Укажите, что нужно изменить.', 'Say what you’d like to change.')}</p>
                <div class="pt-actions"><button class="pt-btn pt-btn--primary" type="submit">${l('Отправить правки', 'Send changes')}</button><button class="pt-btn" type="button" data-pt-cancel>${l('Отмена', 'Cancel')}</button></div>
              </form>
              <p class="pt-hint" data-pt-version-note role="status" aria-live="polite"></p>
            </article>
            <article class="pt-card"><small>${l('Версия 1', 'Version 1')}</small><div class="pt-version-head"><strong>${l('Структура и первый экран', 'Structure and first screen')}</strong><span class="pt-chip pt-chip--done">${l('Принято 12.11', 'Approved 12 Nov')}</span></div>
              <p class="pt-repo">${icons.github}<span>github.com/devlarion-demo/enquiry-site</span><code>v1 · a31f9c0</code></p></article>
            <button type="button" class="pt-reset" data-pt-reset>${l('Сбросить демо', 'Reset demo')}</button>
          </div>
        </section>

        <section class="pt-panel" role="tabpanel" id="pt-panel-support" aria-labelledby="pt-tab-support" hidden>
          <header><h3>${l('Поддержка', 'Support')}</h3><p>${l('Сообщения и оценки в этом примере видны только вам.', 'Messages and ratings in this demo are visible only to you.')}</p></header>
          <div class="pt-grid pt-grid--support">
            <article class="pt-card pt-chat">
              <small>${l('Демо-чат', 'Demo chat')}</small>
              <div class="pt-messages" data-pt-messages aria-live="polite">
                <p class="pt-msg pt-msg--them" data-only="new">${l('Здравствуйте! Какие задачи хотите обсудить?', 'Hello! What would you like to work on?')}</p>
                <p class="pt-msg pt-msg--them" data-only="active">${l('Версия 2 готова. Если что-то нужно уточнить, пишите сюда.', 'Version 2 is ready. If anything needs clarifying, write here.')}</p>
              </div>
              <form class="pt-compose" data-pt-compose novalidate><label><span class="pt-sr">${l('Сообщение', 'Message')}</span><input type="text" maxlength="300" placeholder="${l('Ваше сообщение', 'Your message')}"></label><button class="pt-btn pt-btn--primary" type="submit">${l('Отправить', 'Send')}</button></form>
            </article>
            <article class="pt-card pt-feedback">
              <small>${l('Обратная связь', 'Feedback')}</small>
              <strong>${l('Помогла ли поддержка?', 'Did support help?')}</strong>
              <div class="pt-rate" role="group" aria-label="${l('Оценка поддержки', 'Rate support')}">
                <button type="button" class="pt-btn" data-pt-rate="up" aria-pressed="false">${thumb}<span>${l('Да', 'Yes')}</span></button>
                <button type="button" class="pt-btn" data-pt-rate="down" aria-pressed="false">${thumbDown}<span>${l('Не совсем', 'Not quite')}</span></button>
              </div>
              <p class="pt-hint" data-pt-rate-note role="status"></p>
            </article>
          </div>
        </section>

        <section class="pt-panel" role="tabpanel" id="pt-panel-billing" aria-labelledby="pt-tab-billing" hidden>
          <header><h3>${l('Договоры и счета', 'Contracts and invoices')}</h3><p>${l('Суммы в примере указаны в рублях.', 'Sample amounts are in euros (EUR).')}</p></header>
          <div class="pt-empty" data-only="new">
            <h4>${l('Счетов пока нет', 'No invoices yet')}</h4>
            <p>${l('После подписания договора здесь появятся счета и история оплат.', 'Invoices and payment history appear here once the contract is signed.')}</p></div>
          <div data-only="active">
            <div class="pt-table-wrap"><table class="pt-table">
              <thead><tr><th>${l('Договор', 'Contract')}</th><th>${l('Счёт', 'Invoice')}</th><th>${l('Сумма', 'Amount')}</th><th>${l('Статус', 'Status')}</th></tr></thead>
              <tbody>
                <tr><td>${l('№Д-2026-07 · PDF', 'D-2026-07 · PDF')}</td><td>${l('№2026-014 · PDF', '2026-014 · PDF')}</td><td>${sampleMoney(sampleContract)}</td><td><span class="pt-chip pt-chip--done">${l('Оплачен', 'Paid')}</span></td></tr>
                <tr><td>${l('Допсоглашение №1 · PDF', 'Addendum 1 · PDF')}</td><td>${l('№2026-021 · PDF', '2026-021 · PDF')}</td><td>${sampleMoney(sampleInvoice)}</td><td><span class="pt-chip pt-chip--wait">${l('Оплачен частично', 'Partly paid')}</span></td></tr>
              </tbody></table></div>
            <article class="pt-card"><small>${l('История оплат по счёту №2026-021', 'Payments on invoice 2026-021')}</small>
              <ul class="pt-log"><li>${sampleDate(19)}${l('Платёж', 'Payment')} ${sampleMoney(samplePayment)}</li></ul>
              <p class="pt-balance">${l('Остаток по счёту', 'Balance due')}: <strong>${sampleMoney(sampleInvoice - samplePayment)}</strong></p></article>
          </div>
        </section>

        <section class="pt-panel" role="tabpanel" id="pt-panel-offers" aria-labelledby="pt-tab-offers" hidden>
          <header><h3>${l('Услуги студии', 'Studio services')}</h3><p>${l('Выберите услугу, чтобы запросить расчёт.', 'Choose a service to request an estimate.')}</p></header>
          <div class="pt-directions">${directions.map(([id, icon, name, text, href]) => `<article class="pt-direction">
            <span class="pt-direction-icon">${icons[icon]}</span><h4>${name}</h4><p>${text}</p>
            <div class="pt-actions"><button type="button" class="pt-btn pt-btn--primary" data-pt-request-for="${id}">${l('Запросить расчёт', 'Request an estimate')}</button><a class="pt-link" href="${href}">${l('Подробнее', 'Details')}</a></div></article>`).join('')}</div>
          <article class="pt-card pt-calc" data-pt-calc data-cap="${cap}" data-base="${sampleBudget}">
            <small>${l('Скидки: пример для работ на', 'Discount example for work worth')} ${sampleMoney(sampleBudget)}</small>
            <p>${l(`Скидки складываются, но не больше общего предела ${cap}% на работы.`, `Discounts stack, up to an overall cap of ${cap}% on the work.`)}</p>
            <fieldset><legend class="pt-sr">${l('Скидки', 'Discounts')}</legend>
              <label class="pt-check"><input type="checkbox" value="8" checked><span>${l('Комплект услуг', 'Service bundle')} <b>8%</b></span></label>
              <label class="pt-check"><input type="checkbox" value="4" checked><span>${l('Промокод', 'Promo code')} <b>4%</b></span></label>
              <label class="pt-check"><input type="checkbox" value="5" checked><span>${l('Рекомендация клиента', 'Client referral')} <b>5%</b></span></label>
            </fieldset>
            <dl class="pt-sums"><div><dt>${l('Сумма скидок', 'Combined')}</dt><dd data-pt-sum>17%</dd></div><div><dt>${l('Применено с учётом предела', 'Applied after the cap')}</dt><dd data-pt-applied>${sampleDiscount}%</dd></div><div><dt>${l('Экономия', 'You save')}</dt><dd data-pt-saving>${sampleMoney(sampleSaving)}</dd></div><div class="pt-total"><dt>${l('Итого', 'Total')}</dt><dd data-pt-total>${sampleMoney(sampleBudget - sampleSaving)}</dd></div></dl>
            <p class="pt-hint">${l('Ставки в примере условные. Рекомендательная скидка действует после оплаты первого этапа приглашённым клиентом.', 'Rates here are illustrative. A referral discount applies once the referred client has paid for their first stage.')}</p>
          </article>
        </section>

        <section class="pt-panel" role="tabpanel" id="pt-panel-settings" aria-labelledby="pt-tab-settings" hidden>
          <header><h3>${l('Настройки', 'Settings')}</h3><p>${l('Профиль, язык и тема, уведомления, безопасность и доступы.', 'Profile, language and theme, notifications, security and access.')}</p></header>
          <div class="pt-grid">
            <article class="pt-card"><small>${l('Профиль', 'Profile')}</small>
              <form class="pt-profile" data-pt-profile novalidate>
                <label>${l('Имя', 'Name')}<input name="name" value="${l('Анна Ковалёва', 'Anna Kovaleva')}" autocomplete="name"></label>
                <label>${l('Компания', 'Company')}<input name="company" value="${l('ООО «Пример»', 'Example LLC')}" autocomplete="organization"></label>
                <label>E-mail<input name="email" type="email" value="anna@example.com" autocomplete="email"></label>
                <label>Telegram<input name="telegram" value="@anna_example"></label>
                <label>${l('GitHub для доступа к репозиторию', 'GitHub account for repository access')}<input name="github" placeholder="username"></label>
                <div class="pt-actions"><button class="pt-btn pt-btn--primary" type="submit">${l('Сохранить', 'Save')}</button><span class="pt-hint" role="status" data-pt-profile-note></span></div>
              </form></article>
            <article class="pt-card"><small>${l('Язык и тема', 'Language and theme')}</small>
              <div class="pt-lang">${demoLocales.map(([code, label, href]) =>
                `<a class="pt-btn" href="${esc(href)}" data-language-link lang="${code}" hreflang="${code}">${label}</a>`
              ).join('')}</div>
              <div class="pt-themes" role="group" aria-label="${l('Цветовая тема', 'Colour theme')}">${themes.map(([id, name]) => `<button type="button" data-pt-theme="${id}" aria-pressed="false"><i class="sw sw--${id}"></i>${name}</button>`).join('')}</div>
              <small>${l('Уведомления', 'Notifications')}</small>
              <table class="pt-table pt-table--compact"><thead><tr><th></th><th>${l('Почта', 'Email')}</th><th>Telegram</th></tr></thead><tbody>${channelRows}</tbody></table>
              <p class="pt-hint">${l('Коды для регистрации и восстановления доступа приходят в привязанный Telegram.', 'Registration and account recovery codes go to your linked Telegram account.')}</p></article>
            <article class="pt-card"><small>${l('Безопасность', 'Security')}</small>
              <ul class="pt-sessions" data-pt-sessions>
                <li><div><strong>${l('Этот браузер', 'This browser')}</strong><span>${l('Краснодар · сейчас', 'Krasnodar · now')}</span></div><span class="pt-chip pt-chip--done">${l('Текущий', 'Current')}</span></li>
                <li><div><strong>iPhone</strong><span>${l('Краснодар · вчера', 'Krasnodar · yesterday')}</span></div><button type="button" class="pt-btn" data-pt-end-session>${l('Завершить', 'End')}</button></li>
              </ul>
              <div class="pt-actions"><button type="button" class="pt-btn" data-pt-note="password">${l('Сменить пароль', 'Change password')}</button><button type="button" class="pt-btn" data-pt-note="mfa">${l('Двухфакторный вход', 'Two-factor sign-in')}</button></div>
              <p class="pt-hint" role="status" data-pt-security-note></p></article>
            <article class="pt-card"><small>${l('Коллеги', 'Colleagues')}</small>
              <ul class="pt-people">
                <li><div><strong>${l('Мария Н.', 'Maria N.')}</strong><span>${l('Проект: сайт и ассистент', 'Project: website and assistant')}</span></div>
                  <label class="pt-check pt-check--small"><input type="checkbox" checked><span>${l('Согласует материалы', 'Can approve')}</span></label>
                  <label class="pt-check pt-check--small"><input type="checkbox"><span>${l('Видит финансы', 'Sees finance')}</span></label></li>
              </ul>
              <button type="button" class="pt-btn" data-pt-invite>${l('Пригласить коллегу', 'Invite a colleague')}</button>
              <p class="pt-hint" role="status" data-pt-invite-note></p>
              <small>${l('Аккаунт', 'Account')}</small>
              <button type="button" class="pt-btn pt-btn--danger" data-pt-note="delete">${l('Удалить аккаунт', 'Delete account')}</button></article>
          </div>
        </section>

      </div>
    </div>
  </div>`;

  const steps = [
    [l('Заявка', 'Request'), l('Опишите задачу или выберите услугу. Расчёт из калькулятора добавится в заявку.', 'Describe the task or choose a service. Your calculator estimate will be added to the request.')],
    [l('Согласование', 'Agreement'), l('Менеджер уточняет детали, прикладывает предложение и готовит договор.', 'A manager clarifies details, attaches a proposal and prepares the contract.')],
    [l('Доступ к проекту', 'Project access'), l('Менеджер подключает проект к аккаунту. В кабинете появятся этапы, версии, счета и контакты куратора.', 'A manager links the project to your account. You’ll see the stages, versions, invoices and your project contact.')],
    [l('Работа и приёмка', 'Work and review'), l('Принимаете версии, оплачиваете счета и пишете в поддержку.', 'You approve versions, pay invoices and message support.')],
  ];

  const roles = [
    [l('Клиент', 'Client'), l('Открывает проекты, которые студия подключила к его аккаунту. Может согласовать версию, оставить комментарий и посмотреть документы проекта.', 'Views projects linked to their account. They can review a version, leave a comment and access project documents.')],
    [l('Администратор студии', 'Studio administrator'), l('Подключает проект к аккаунту клиента, ведёт этапы, переписку, версии и счета.', 'Links projects to client accounts and manages stages, messages, versions and invoices.')],
  ];

  const faqs = [
    [l('Кабинет уже работает?', 'Is the portal live?'), open
      ? l('Да. После регистрации аккаунт доступен сразу. Менеджер отдельно подключит проект после согласования заявки и договора.', 'Yes. You can access your account as soon as you register. Your manager links your project separately after agreeing the brief and contract.')
      : l('Пока доступно демо. Запросите доступ, чтобы узнать об открытии регистрации.', 'You can try the demo now. Request access to hear when registration opens.')],
    ...(open ? [[l('Как восстановить пароль?', 'How do I reset my password?'),
      l(`Откройте <a href="${resetUrl}">восстановление доступа</a>, получите одноразовый код в привязанном Telegram и задайте новый пароль.`,
        `Open <a href="${resetUrl}"${accountLanguage}>${russianAccount ? 'account recovery (Russian)' : 'account recovery'}</a>, get a one-time code in your linked Telegram account and set a new password.`)]] : []),
    [l('Нужно ли регистрироваться, чтобы получить смету?', 'Do I need an account to get a quote?'), l('Нет. Расчёт и заявку можно отправить в Telegram без кабинета. Кабинет нужен, чтобы вести проект, версии, счета и поддержку в одном месте.', 'No. You can send an estimate and request through Telegram without the portal. The portal is for running the project, versions, invoices and support in one place.')],
    [l('Как проект появляется в кабинете?', 'How does a project appear in the portal?'), l('Менеджер подключит проект к аккаунту после согласования заявки и договора. Тогда станут доступны версии и счета.', 'A manager links the project to your account after you agree on the brief and contract. Versions and invoices then become available.')],
    [l('Как работает согласование версий?', 'How does version approval work?'), l('Открываете конкретную версию со ссылкой на репозиторий и нажимаете «Принять» или «Запросить правки». Для правок нужен комментарий. Решение остаётся в истории с автором и временем.', 'You open a specific version with its repository link and choose Approve or Request changes. Changes need a comment. The decision stays on record with its author and time.')],
  ];

  return `<div class="portal-page">
    <section class="wrap pt-hero">
      <div class="pt-hero-copy">
        <h1>${l('Личный кабинет Devlarion', 'Devlarion client portal')}</h1>
        <p class="intro">${l('Следите за этапами проекта, согласовывайте версии и проверяйте счета.', 'Track project milestones, approve versions and check invoices.')}</p>
        ${actions}
        <div class="pt-account-help">
          <a class="pt-link" href="${portalBotLink(lang)}" data-goal="bot">${l('Бот Devlarion', 'Devlarion bot')}</a>
          <a class="pt-link" href="${studioUrl}"${accountLanguage}>${l('Открыть DevLarion Studio', russianAccount ? 'Open DevLarion Studio (Russian)' : 'Open DevLarion Studio')}</a>
          <a class="pt-link" href="${esc(tg)}">${l('Написать команде', 'Message the team')}</a>
          ${open ? '' : `<p class="pt-status">${l('Регистрация пока закрыта.', 'Registration has not opened yet.')}</p>`}
          ${open ? `<a class="pt-link" href="${resetUrl}"${accountLanguage}>${l('Забыли пароль?', russianAccount ? 'Reset your password (Russian)' : 'Forgot your password?')}</a>` : ''}
        </div>
      </div>
    </section>
    <section id="portal-demo" class="wrap pt-stage" aria-labelledby="pt-demo-title">
      <h2 id="pt-demo-title">${l('Демонстрация кабинета', 'Portal demo')}</h2>
      <p class="pt-lead">${l('В демо можно посмотреть кабинет нового клиента и кабинет с проектом в работе.', 'Preview the portal before a project starts or while work is in progress.')}</p>
      ${mock}
    </section>
    <section class="wrap pt-section"><h2>${l('С чего начинается работа', 'How it starts')}</h2>
      <ol class="pt-steps">${steps.map(([h, p], i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></section>
    <section class="wrap pt-section"><h2>${l('Роли и доступы', 'Roles and access')}</h2>
      <div class="pt-roles">${roles.map(([h, p]) => `<article><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></section>
    <section class="wrap pt-section"><h2>${l('Вопросы о кабинете', 'Portal questions')}</h2>${faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
  </div>`;
}
