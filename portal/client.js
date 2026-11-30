// Кабинет клиента: данные приходят из /api/me, всё выводится через textContent (без innerHTML с данными).
(() => {
  const base = document.body.dataset.base;
  const root = document.querySelector('[data-root]');
  const sidebar = document.querySelector('[data-workspace-sidebar]');
  const projectPicker = document.querySelector('[data-project-picker]');
  const projectSelect = document.querySelector('[data-project-select]');
  const workspaceTabs = document.querySelector('[data-workspace-tabs]');
  const sidebarLinks = document.querySelector('[data-sidebar-links]');
  const sidebarToggle = sidebarLinks.querySelector('summary');
  const packageOrder = document.querySelector('[data-package-order]');
  const packageUrl = new URL('/start/#order', document.querySelector('.ac-brand').href).href;
  packageOrder.href = packageUrl;
  const narrow = matchMedia('(max-width: 840px)');
  const studioProjects = document.querySelector('[data-studio-projects]');
  const studioList = document.querySelector('[data-studio-project-list]');
  const launchDialog = document.querySelector('[data-studio-launch]');
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
    return el;
  };
  const fmtDate = s => s ? new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const fmtTime = s => new Date(s).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const money = (a, c) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: c || 'RUB', maximumFractionDigits: 2 }).format(a || 0);
  const STATUS = {
    brief: ['Обсуждение задачи', 'mute'], design: ['Дизайн', 'warn'], development: ['Разработка', 'warn'], review: ['Проверка и правки', 'warn'],
    launched: ['Запущен', 'ok'], support: ['Поддержка', 'ok'], paused: ['На паузе', 'mute'],
  };
  const EST = { draft: ['Черновик', 'mute'], sent: ['На согласовании', 'warn'], approved: ['Согласована', 'ok'], declined: ['Отклонена', 'bad'] };
  const INV = { unpaid: ['Ожидает оплаты', 'warn'], paid: ['Оплачен', 'ok'], overdue: ['Просрочен', 'bad'], cancelled: ['Отменён', 'mute'] };
  // Единый набор линейных иконок: сетка 24, обводка 1.75, скруглённые концы.
  const ICONS = {
    design: 'M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3ZM7.5 12.5h.01M9.5 8h.01M14.5 8h.01M17 11.5h.01',
    build: 'M4 5h16v11H4zM2.5 19.5h19M9 9.5l-2 1.5 2 1.5M15 9.5l2 1.5-2 1.5',
    document: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    client: 'M12 16V4M7 9l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
    money: 'M3 7h18v11H3zM3 10.5h18M7 14.5h3',
    chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z',
    check: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12.2l2.7 2.6L16 9.5',
    alert: 'M12 3.5 2.5 20h19zM12 10v4.5M12 17.4h.01',
    stage: 'M5 21V4M5 4h11l-2 4 2 4H5',
    overview: 'M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7zM13.5 13.5h7v7h-7z',
    arrow: 'M4.5 12h14M14 7.5l4.5 4.5-4.5 4.5',
    history: 'M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3.5V8h4.5M12 7.5V12l3 2',
    studio: 'M4 20V9l8-5 8 5v11M9.5 20v-5.5h5V20',
    request: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
    shop: 'M5 7h14l-1.2 12.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9zM9 7a3 3 0 0 1 6 0',
    bot: 'M5 9h14v10H5zM12 5v4M9 13.5h.01M15 13.5h.01M9.5 16.5h5M2.5 13v2.5M21.5 13v2.5',
    mini: 'M7 2.5h10a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM10 18.5h4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0',
  };
  const icon = (name, cls = 'ac-ico') => {
    const ns = 'http://www.w3.org/2000/svg';
    const el = document.createElementNS(ns, 'svg');
    el.setAttribute('viewBox', '0 0 24 24'); el.setAttribute('class', cls); el.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path'); path.setAttribute('d', ICONS[name] || ICONS.document);
    el.append(path); return el;
  };
  const TABS = [
    ['project', 'Обзор', 'overview'], ['money', 'Сметы и счета', 'money'], ['files', 'Файлы', 'document'],
    ['chat', 'Сообщения', 'chat'], ['history', 'История', 'history'],
  ];
  const pill = ([text, tone]) => h('span', { class: 'ac-status', 'data-tone': tone, text });
  const toast = text => { const t = h('div', { class: 'ac-toast', role: 'status', text }); document.body.append(t); setTimeout(() => t.remove(), 2600); };
  const empty = text => h('div', { class: 'ac-empty' }, h('span', { class: 'ac-empty-ico', 'aria-hidden': 'true' }), h('p', { text }));
  const link = item => item.href ? h('a', { href: item.href, target: item.file ? null : '_blank', rel: item.file ? null : 'noopener', text: item.file ? 'Скачать' : 'Открыть' }) : null;

  let state = null, current = 0, tab = 'project';
  let studioLoading = false;

  const studioProducts = { site: ['Сайт', 'build'], bot: ['Бот', 'bot'], mini: ['Мини-приложение', 'mini'] };
  const studioPlatforms = { telegram: 'Telegram', vk: 'ВКонтакте', max: 'MAX' };
  const launchMoney = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format;
  const projectId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  function studioProjectCard({ id, name, products, product, updatedAt }) {
    const choices = [...new Set(products.filter(key => Object.hasOwn(studioProducts, key)))];
    const primary = choices.includes(product) ? product : choices[0];
    const ordered = [primary, ...choices.filter(key => key !== primary)].filter(Boolean);
    return h('li', { class: 'ac-card ac-studio-project' },
      h('div', { class: 'ac-studio-project-name' },
        h('h3', { text: name }),
        h('time', { class: 'ac-note ac-caption', datetime: updatedAt, text: 'Обновлено ' + fmtDate(updatedAt) })),
      h('div', { class: 'ac-studio-project-actions' },
        launchDialog && projectId.test(id) ? h('button', { type: 'button', class: 'ac-btn ac-studio-launch', 'aria-haspopup': 'dialog', 'aria-label': 'Запустить — ' + name, text: 'Запустить', onclick: () => openStudioLaunch(id, name) }) : null,
        ordered.map(key => {
        const [label, symbol] = studioProducts[key];
        const params = new URLSearchParams({ studio: '1', project: id, product: key });
        return h('a', { class: 'ac-btn ac-btn--ghost ac-studio-product',
          href: base + '?' + params, 'aria-label': label + ' — ' + name }, icon(symbol), label);
        })));
  }

  // Запуск проекта Studio и подтверждение оплаты после возврата из ЮKassa.
  let launchSession;
  const launchBody = launchDialog?.querySelector('[data-launch-body]');
  const launchName = launchDialog?.querySelector('[data-launch-name]');
  launchDialog?.querySelector('[data-launch-close]').addEventListener('click', () => launchDialog.close());
  launchDialog?.addEventListener('close', () => {
    launchSession?.controller.abort();
    launchSession = null;
  });

  function studioPaymentUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password && !url.port
        && ['yookassa.ru', 'yoomoney.ru'].some(host => url.hostname === host || url.hostname.endsWith('.' + host))) return url.href;
    } catch { /* A missing or malformed payment link stays hidden. */ }
    return '';
  }

  function launchLink(value, label, className) {
    try {
      const url = new URL(value);
      const local = url.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(url.hostname) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
      if ((url.protocol === 'https:' || local) && !url.username && !url.password) return h('a', { href: url.href, target: '_blank', rel: 'noopener noreferrer', class: className, text: label });
    } catch { /* Show the action only with a usable link from the server. */ }
    return null;
  }

  async function requestLaunch(session, action, payload) {
    const response = await fetch(base + 'api/studio/launch/' + session.id + (action ? '/' + action : ''), {
      cache: 'no-store', credentials: 'same-origin', signal: session.controller.signal,
      ...(action ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {}),
    });
    const data = await response.json().catch(() => null);
    if (response.status === 401) { location.href = location.href; throw new Error('Войдите в кабинет.'); }
    if (!response.ok || !data?.catalog || !Array.isArray(data.project?.products)) throw new Error(typeof data?.message === 'string' ? data.message : 'Не удалось получить данные запуска. Попробуйте ещё раз.');
    return data;
  }

  async function openStudioLaunch(id, name, refresh = false) {
    if (!launchBody || !projectId.test(id) || state?.preview) return;
    launchSession?.controller.abort();
    const session = { id, controller: new AbortController(), busy: false };
    launchSession = session;
    launchName.textContent = name;
    launchBody.replaceChildren(h('p', { class: 'ac-note', role: 'status', text: refresh ? 'Проверяем статус платежа…' : 'Загружаем условия запуска…' }));
    if (!launchDialog.open) launchDialog.showModal();
    try {
      const data = await requestLaunch(session);
      if (launchSession !== session) return;
      renderStudioLaunch(session, data);
      if (refresh && data.launch?.checkout && ['creating', 'pending'].includes(data.launch.checkout.status)) void updateStudioLaunch(session, 'refresh', {});
    } catch (error) {
      if (launchSession === session && !session.controller.signal.aborted) launchBody.replaceChildren(
        h('p', { class: 'ac-form-error', role: 'alert', text: error.message }),
        h('button', { type: 'button', class: 'ac-btn ac-btn--ghost', text: 'Повторить', onclick: () => openStudioLaunch(id, name, refresh) }));
    }
  }

  async function updateStudioLaunch(session, action, payload) {
    if (session.busy || launchSession !== session) return;
    const error = launchBody.querySelector('[data-launch-error]');
    const feedback = launchBody.querySelector('[data-launch-progress]');
    const controls = [...launchBody.querySelectorAll('button:enabled, input:enabled, select:enabled')];
    controls.forEach(control => { control.disabled = true; });
    error.textContent = '';
    const progress = { trial: 'Готовим пробную ссылку…', checkout: 'Готовим оплату…', refresh: 'Проверяем статус платежа…', publish: 'Публикуем изменения…' };
    feedback.textContent = progress[action];
    session.busy = true;
    try {
      const data = await requestLaunch(session, action, payload);
      if (launchSession !== session) return;
      const confirmation = studioPaymentUrl(data.launch?.checkout?.confirmationUrl);
      renderStudioLaunch(session, data);
      launchBody.querySelector('h3')?.focus({ preventScroll: true });
      if (action === 'publish') launchBody.querySelector('[data-launch-progress]').textContent = 'Изменения опубликованы.';
      if (action === 'checkout' && confirmation && data.launch.checkout.status === 'pending') location.assign(confirmation);
    } catch (failure) {
      if (launchSession === session && !session.controller.signal.aborted) {
        error.textContent = failure.message;
        if (!error.matches(':focus')) error.focus({ preventScroll: false });
      }
    } finally {
      session.busy = false;
      controls.forEach(control => { control.disabled = false; });
      feedback.textContent = '';
    }
  }

  function launchTrial(session, products, trials, days) {
    const web = products.filter(product => product === 'site' || product === 'mini');
    const remaining = web.filter(product => !trials.some(trial => trial.product === product));
    const mode = h('select', { name: 'product', id: 'ac-launch-trial-product' }, remaining.map(product => h('option', { value: product, text: studioProducts[product][0] })));
    const term = h('select', { name: 'days', id: 'ac-launch-trial-days' }, days.map(value => h('option', { value, text: value + (value === 3 ? ' дня' : ' дней') })));
    return h('section', { class: 'ac-launch-section ac-stack', 'aria-labelledby': 'ac-launch-trial' },
      h('h3', { id: 'ac-launch-trial', tabindex: '-1', text: 'Пробный доступ' }),
      h('p', { class: 'ac-note', text: web.length ? 'Проверьте опубликованную копию проекта по временной ссылке. Оплата не нужна.' : 'Проверьте ответы и ветвления бота в симуляторе Studio.' }),
      trials.length ? h('ul', { class: 'ac-launch-trial-list' }, trials.map(trial => {
        const label = studioProducts[trial.product][0];
        return h('li', { class: 'ac-launch-inline' }, Date.parse(trial.expiresAt) > Date.now()
          ? [launchLink(trial.url, 'Открыть пробную версию · ' + label, 'ac-btn ac-btn--ghost'), h('span', { class: 'ac-note ac-caption', text: 'До ' + fmtDate(trial.expiresAt) })]
          : h('span', { class: 'ac-note', text: label + ' · пробный период закончился.' }));
      })) : null,
      remaining.length ? h('form', { class: 'ac-launch-inline ac-launch-trial-form', onsubmit: event => {
        event.preventDefault(); void updateStudioLaunch(session, 'trial', { product: mode.value, days: Number(term.value) });
      } }, h('div', { class: 'ac-field' }, h('label', { for: mode.id, text: 'Что попробовать' }), mode), h('div', { class: 'ac-field' }, h('label', { for: term.id, text: 'Срок пробного доступа' }), term),
      h('button', { class: 'ac-btn ac-btn--ghost', type: 'submit', text: 'Получить пробную ссылку' })) : null,
      products.includes('bot') ? h('a', { class: 'ac-launch-bot', href: base + '?' + new URLSearchParams({ studio: '1', project: session.id, product: 'bot' }), text: 'Проверить бота в редакторе' }) : null);
  }

  function launchOptions(session, data, subscription) {
    const { catalog, project, checkoutEnabled, receiptEmailRequired } = data;
    const settings = session.settings;
    const hasSite = project.products.includes('site');
    const hasBot = project.products.includes('bot');
    const ownedSlug = subscription?.slug || '';
    const slug = h('input', { name: 'slug', type: 'text', required: hasSite, value: ownedSlug || settings?.slug || '', readonly: Boolean(ownedSlug), placeholder: 'sever', pattern: '[a-z0-9](?:[a-z0-9]|-){1,48}[a-z0-9]', minlength: '3', maxlength: '50', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'ac-launch-slug-help' });
    const email = h('input', { name: 'email', type: 'email', value: settings?.email, required: receiptEmailRequired, autocomplete: 'email', maxlength: '254' });
    const chosen = settings?.platforms ?? subscription?.platforms ?? ['telegram'];
    const platformInputs = (hasBot ? catalog.platforms : []).map(key => h('input', { type: 'checkbox', name: 'platform', value: key, checked: chosen.includes(key) }));
    const seo = h('input', { type: 'checkbox', name: 'seo', checked: settings?.seo ?? Boolean(subscription?.seo) });
    const indexing = h('input', { type: 'checkbox', name: 'indexing', checked: Boolean(subscription?.indexing || settings?.indexing), disabled: Boolean(subscription?.indexing) });
    const monthlyText = h('strong');
    const dueText = h('strong');
    const oneTimeRow = h('div', { class: 'ac-launch-price-row', hidden: true }, h('span', { text: 'Разовая услуга' }), h('strong', { text: launchMoney(catalog.indexing) }));
    const pay = h('button', { class: 'ac-btn', type: 'submit', disabled: !checkoutEnabled, text: subscription ? 'Продлить через ЮKassa' : 'Оплатить через ЮKassa' });
    const selectedPlatforms = () => platformInputs.filter(input => input.checked).map(input => input.value);
    function changeQuote() {
      const platforms = selectedPlatforms();
      session.settings = { slug: slug.value, email: email.value, seo: seo.checked, indexing: indexing.checked, platforms };
      const basePrice = project.products.length === 1 ? catalog.single : catalog.multiple;
      const monthly = Math.min(catalog.cap, basePrice + Math.max(0, platforms.length - 1) * catalog.platform) + (hasSite && seo.checked ? catalog.seo : 0);
      const oneTime = hasSite && indexing.checked && !subscription?.indexing ? catalog.indexing : 0;
      monthlyText.textContent = launchMoney(monthly) + '/мес.';
      dueText.textContent = launchMoney(monthly + oneTime);
      oneTimeRow.hidden = !oneTime;
      pay.disabled = !checkoutEnabled || (hasBot && !platforms.length);
    }
    function choice(input, title, help) {
      return h('label', { class: 'ac-launch-option' }, input, h('span', {}, h('strong', { text: title }), h('small', { class: 'ac-note', text: help })));
    }
    const form = h('form', { class: 'ac-launch-section ac-stack', 'aria-labelledby': 'ac-launch-configure', oninput: changeQuote, onsubmit: event => {
      event.preventDefault();
      void updateStudioLaunch(session, 'checkout', { slug: hasSite ? slug.value.trim() : '', seo: hasSite && seo.checked, indexing: hasSite && indexing.checked, platforms: selectedPlatforms(), renewFrom: subscription?.activeUntil ?? null, ...(receiptEmailRequired ? { email: email.value.trim() } : {}) });
    } },
    h('h3', { id: 'ac-launch-configure', tabindex: '-1', text: subscription ? 'Следующий месяц' : hasSite ? 'Подписка и публикация' : 'Настройки подписки' }),
    hasSite ? h('label', { class: 'ac-field' }, h('span', { text: 'Адрес сайта' }),
      h('span', { class: 'ac-launch-address' }, slug, h('span', { text: '.' + catalog.domainSuffix })),
      h('small', { id: 'ac-launch-slug-help', class: 'ac-note', text: ownedSlug ? 'Адрес закреплён за проектом.' : 'От 3 до 50 символов. Латиница, цифры и дефис внутри имени.' })) : null,
    hasBot ? h('fieldset', { class: 'ac-launch-platforms' }, h('legend', { text: 'Платформы бота' }),
      h('p', { class: 'ac-note ac-caption', text: 'Одна платформа входит в стоимость. Каждая следующая добавляет до ' + launchMoney(catalog.platform) + '/мес. в пределах тарифа. Подключение согласует команда.' }),
      platformInputs.map(input => h('label', {}, input, studioPlatforms[input.value]))) : null,
    hasSite ? h('div', { class: 'ac-launch-extras' },
      choice(seo, 'SEO-оптимизация · ' + launchMoney(catalog.seo) + '/мес.', 'Команда поможет с заголовками, метаданными и структурой сайта.'),
      choice(indexing, subscription?.indexing ? 'Настройка индексации · оплачено' : 'Настройка индексации · ' + launchMoney(catalog.indexing) + ' разово', 'Поможем подтвердить права и отправить страницы на обход. Сроки определяют поисковые системы.')) : null,
    project.products.includes('mini') ? h('p', { class: 'ac-note ac-caption', text: 'Подключение Mini App в Telegram согласует команда.' }) : null,
    receiptEmailRequired ? h('label', { class: 'ac-field' }, h('span', { text: 'Электронная почта для чека' }), email) : null,
    h('div', { class: 'ac-launch-quote', role: 'status' },
      h('div', { class: 'ac-launch-price-row' }, h('span', { text: 'Подписка' }), monthlyText), oneTimeRow,
      h('div', { class: 'ac-launch-price-row ac-launch-total' }, h('span', { text: 'К оплате сейчас' }), dueText)),
    h('p', { class: 'ac-note ac-caption', text: checkoutEnabled ? 'Оплата за месяц. Продление вручную, без автоматических списаний.' : 'Оплата пока недоступна. Пробную версию можно проверить бесплатно.' }), pay);
    changeQuote();
    return form;
  }

  function renderStudioLaunch(session, data) {
    const { project, catalog, launch = {} } = data;
    const { trial, subscription, checkout } = launch;
    const trials = (Array.isArray(launch.trials) ? launch.trials : trial ? [trial] : []).filter(item => item && (item.product === 'site' || item.product === 'mini'));
    launchName.textContent = project.name || '';
    const active = Date.parse(subscription?.activeUntil) > Date.now();
    const pending = ['creating', 'pending'].includes(checkout?.status);
    const confirmation = studioPaymentUrl(checkout?.confirmationUrl);
    const content = [
      h('p', { role: 'alert', tabindex: '-1', class: 'ac-form-error ac-launch-error', 'data-launch-error': true }),
      h('p', { role: 'status', class: 'ac-note ac-launch-error', 'data-launch-progress': true }),
      subscription ? h('section', { class: 'ac-launch-section ac-stack' },
        h('h3', { tabindex: '-1', text: active ? 'Подписка действует' : 'Период подписки закончился' }),
        h('p', { class: 'ac-note', text: (active ? 'Оплачено до ' : 'Оплаченный период закончился ') + fmtDate(subscription.activeUntil) }),
        active && project.products.includes('site') ? h('div', { class: 'ac-launch-inline' },
          launchLink(subscription.publishedUrl, 'Открыть опубликованный сайт', 'ac-btn ac-btn--ghost'),
          h('button', { type: 'button', class: 'ac-btn ac-btn--ghost', text: 'Опубликовать изменения', onclick: () => { void updateStudioLaunch(session, 'publish', {}); } })) : null) : null,
      pending ? h('section', { class: 'ac-launch-section ac-stack' },
        h('h3', { tabindex: '-1', text: 'Ожидаем подтверждение оплаты' }), h('p', { class: 'ac-note', text: 'Подписка активируется после подтверждения платежа ЮKassa.' }),
        checkout.quote?.total ? h('strong', { text: launchMoney(checkout.quote.total) }) : null,
        h('div', { class: 'ac-launch-inline' }, confirmation ? h('a', { class: 'ac-btn', href: confirmation, text: 'Продолжить оплату' }) : null,
          h('button', { class: 'ac-btn ac-btn--ghost', type: 'button', text: 'Проверить оплату', onclick: () => { void updateStudioLaunch(session, 'refresh', {}); } }))) : null,
      checkout?.status === 'canceled' ? h('p', { class: 'ac-note', role: 'status', text: 'Предыдущий платёж отменён. Можно попробовать снова.' }) : null,
      launchTrial(session, project.products, trials, catalog.trialDays),
      pending ? null : launchOptions(session, data, subscription)];
    launchBody.replaceChildren(...content.filter(Boolean));
  }

  const appStatus = { working: ['Собирается', 'working'], ready: ['Готово', 'ready'], failed: ['Нужна повторная сборка', 'failed'] };
  async function loadStudioApps() {
    const box = document.querySelector('[data-studio-app-list]');
    if (!box || state?.preview) return;
    try {
      const response = await fetch(base + 'api/studio-apps', { credentials: 'same-origin', cache: 'no-store' });
      if (response.status === 401) { location.href = base; return; }
      if (!response.ok) throw new Error('apps unavailable');
      const { apps, studio } = await response.json();
      box.replaceChildren(apps.length
        ? h('ul', { class: 'ac-studio-project-grid', role: 'list' }, apps.map(app => {
          const [label, kind] = appStatus[app.status] || appStatus.ready;
          return h('li', { class: 'ac-card ac-app-card' },
            h('strong', { text: app.title }),
            h('span', { class: 'ac-app-status', 'data-kind': kind, text: label }),
            h('small', { text: 'Версий: ' + app.versions + (app.updatedAt ? ' · ' + fmtDate(app.updatedAt) : '') }),
            h('a', { class: 'ac-btn ac-btn--ghost ac-btn--sm', href: studio + '?view=apps&app=' + encodeURIComponent(app.id), text: 'Открыть' }));
        }))
        : h('p', { class: 'ac-empty', text: 'Приложений пока нет. Нажмите «Собрать приложение» и опишите идею.' }));
    } catch {
      box.replaceChildren(h('p', { class: 'ac-error', role: 'status', text: 'Не удалось загрузить приложения.' }));
    } finally {
      box.removeAttribute('aria-busy');
    }
  }

  async function loadStudioProjects() {
    if (!studioList || studioLoading || state?.preview) return;
    studioLoading = true;
    studioList.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(base + 'api/studio/projects', { credentials: 'same-origin', cache: 'no-store' });
      if (response.status === 401) { location.href = base; return; }
      if (!response.ok) throw new Error('Studio projects are unavailable');
      const { projects } = await response.json();
      if (!Array.isArray(projects)) throw new Error('Invalid Studio projects list');
      const cards = projects.map(studioProjectCard);
      studioList.replaceChildren(cards.length
        ? h('ul', { class: 'ac-studio-project-grid', role: 'list' }, cards)
        : h('p', { class: 'ac-empty', text: 'В Studio пока нет проектов.' }));
    } catch {
      studioList.replaceChildren(h('div', { class: 'ac-card ac-studio-project-error' },
        h('p', { class: 'ac-error', role: 'status', text: 'Не удалось загрузить проекты Studio.' }),
        h('button', { type: 'button', class: 'ac-btn ac-btn--ghost', onclick: loadStudioProjects, text: 'Повторить' })));
    } finally {
      studioLoading = false;
      studioList.removeAttribute('aria-busy');
    }
  }

  function syncClient() {
    const { client, preview } = state;
    const company = document.querySelector('[data-company]');
    const loginId = document.querySelector('[data-login-id]');
    const username = (client.tgUsername || '').replace(/^@/, '');
    document.querySelector('[data-hello]').textContent = client.name?.trim() || 'Личный кабинет';
    company.textContent = client.company || '';
    company.hidden = !company.textContent;
    loginId.textContent = client.login ? 'Логин: ' + client.login
      : username ? 'Telegram @' + username : client.tgId ? 'Telegram ID ' + client.tgId : '';
    loginId.hidden = !loginId.textContent || Boolean(preview);
    document.querySelector('[data-preview]').hidden = !preview;
    document.querySelector('[data-open-profile]').hidden = Boolean(preview);
    document.querySelector('[data-workspace-actions]').hidden = Boolean(preview) || !state.projects.length;
    document.querySelectorAll('[data-studio-nav]').forEach(link => { link.hidden = Boolean(preview); });
    sidebar.hidden = false;
  }

  function stateFromHash() {
    const saved = new URLSearchParams(location.hash.slice(1));
    current = Math.max(0, state.projects.findIndex(project => project.id === saved.get('p')));
    const savedTab = saved.get('t');
    tab = TABS.some(([key]) => key === savedTab) ? savedTab : 'project';
  }

  async function load() {
    const response = await fetch(base + 'api/me', { credentials: 'same-origin' });
    if (response.status === 401) { location.href = base; return; }
    if (!response.ok) throw new Error('Не удалось загрузить кабинет.');
    state = await response.json();
    syncClient();
    studioProjects.hidden = Boolean(state.preview);
    const appsSection = document.querySelector('[data-studio-apps]');
    if (appsSection) appsSection.hidden = Boolean(state.preview);
    if (!state.preview) { void loadStudioApps(); void loadStudioProjects(); }
    stateFromHash();
    const params = new URLSearchParams(location.search);
    const launch = params.get('launch');
    const studioProject = params.get('openLaunch');
    const openStudio = (location.hash === '#studio-projects' || location.hash === '#studio-apps' || projectId.test(launch) || projectId.test(studioProject)) && !state.preview;
    if (tab === 'chat' && state.projects[current]) markRead(state.projects[current]);
    render({ preserveLocation: openStudio });
    if (!openStudio) return;

    studioProjects.focus({ preventScroll: true });
    studioProjects.scrollIntoView();
    if (projectId.test(launch) || projectId.test(studioProject)) {
      const url = new URL(location.href);
      url.searchParams.delete('launch');
      url.searchParams.delete('openLaunch');
      url.hash = 'studio-projects';
      history.replaceState(null, '', url);
      void openStudioLaunch(launch && projectId.test(launch) ? launch : studioProject, '', projectId.test(launch));
    }
  }

  function projectHash(project, key) {
    return '#' + new URLSearchParams({ p: project.id, t: key });
  }

  const unpaidInvoices = project => project.invoices.filter(invoice => invoice.status === 'unpaid' || invoice.status === 'overdue');

  function setTabOrientation() {
    workspaceTabs.querySelector('[role=tablist]')?.setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
  }
  function syncSidebarLayout() {
    if (narrow.matches) projectPicker.after(sidebarLinks);
    else workspaceTabs.after(sidebarLinks);
    sidebarLinks.open = !narrow.matches;
    setTabOrientation();
  }

  function closeSidebarLinks(restoreFocus = false) {
    if (!narrow.matches || !sidebarLinks.open) return;
    sidebarLinks.open = false;
    if (restoreFocus) sidebarToggle.focus({ preventScroll: true });
  }

  narrow.addEventListener('change', syncSidebarLayout);
  syncSidebarLayout();
  document.addEventListener('pointerdown', event => {
    if (!sidebarLinks.contains(event.target)) closeSidebarLinks();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && narrow.matches && sidebarLinks.open) {
      event.preventDefault();
      closeSidebarLinks(true);
    }
  });
  sidebarLinks.addEventListener('click', event => {
    if (event.target.closest('a[href]')) closeSidebarLinks();
  });

  function renderNavigator(project) {
    projectPicker.hidden = !project;
    workspaceTabs.hidden = !project;
    if (!project) return;
    const options = state.projects.map(item => h('option', { value: item.id, text: item.title }));
    projectSelect.replaceChildren(...options);
    projectSelect.value = project.id;
    const badges = { chat: project.unread, money: unpaidInvoices(project).length };
    const list = h('div', { class: 'ac-tabs', role: 'tablist', 'aria-label': 'Разделы проекта', onkeydown: event => {
      if (event.target.getAttribute('role') !== 'tab') return;
      const active = TABS.findIndex(([key]) => key === tab);
      const forward = (active + 1) % TABS.length;
      const back = (active + TABS.length - 1) % TABS.length;
      const keys = narrow.matches ? { ArrowLeft: back, ArrowRight: forward } : { ArrowUp: back, ArrowDown: forward };
      const next = { ...keys, Home: 0, End: TABS.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      openTab(TABS[next][0], project);
    } }, TABS.map(([key, label, symbol]) => h('button', {
      type: 'button', role: 'tab', id: 'tab-' + key, 'aria-controls': 'panel-' + key,
      'aria-selected': String(tab === key), tabindex: tab === key ? '0' : '-1',
      onclick: () => openTab(key, project),
    }, icon(symbol), h('span', { class: 'ac-tab-label', text: label }), badges[key]
      ? h('span', { class: 'ac-badge', 'aria-label': (key === 'chat' ? 'Непрочитано: ' : 'К оплате: ') + badges[key], text: String(badges[key]) }) : null)));
    workspaceTabs.replaceChildren(list);
    setTabOrientation();
  }

  function render({ animate = true, focusTab = false, focusTarget, preserveLocation = false } = {}) {
    root.removeAttribute('aria-busy');
    const project = state.projects[current] || state.projects[0];
    renderNavigator(project);
    if (!project) {
      root.replaceChildren(...welcome());
      return;
    }
    if (!preserveLocation && location.hash !== '#studio-projects') history.replaceState(null, '', projectHash(project, tab));
    const projectHead = h('header', { class: 'ac-project-head' },
      h('div', { class: 'ac-project-meta' },
        pill(STATUS[project.status] || STATUS.brief),
        project.updated ? h('time', { class: 'ac-note ac-caption', datetime: project.updated, text: 'Обновлено ' + fmtDate(project.updated) }) : null),
      h('h1', { text: project.title, tabindex: '-1' }),
      project.summary ? h('p', { class: 'ac-note ac-project-summary', text: project.summary }) : null);
    const panel = h('section', {
      class: 'ac-panel' + (animate ? ' ac-enter' : ''), role: 'tabpanel',
      id: 'panel-' + tab, 'aria-labelledby': 'tab-' + tab, tabindex: '0',
    }, ...{ project: projectPanel, money: moneyPanel, files: filesPanel, chat: chatPanel, history: historyPanel }[tab](project));
    const panels = TABS.map(([key]) => key === tab ? panel : h('section', {
      hidden: true, role: 'tabpanel', id: 'panel-' + key, 'aria-labelledby': 'tab-' + key,
    }));
    root.replaceChildren(projectHead, ...panels);

    if (tab === 'chat') {
      const chat = root.querySelector('.ac-chat');
      chat.scrollTop = chat.scrollHeight;
    }
    if (focusTarget) root.querySelector(focusTarget)?.focus();
    else if (focusTab) workspaceTabs.querySelector('[aria-selected="true"]')?.focus();
  }

  function openTab(key, project, focusTarget) {
    if (tab === key) return;
    tab = key;
    if (key === 'chat') markRead(project);
    history.pushState(null, '', projectHash(project, key));
    render({ preserveLocation: true, focusTab: !focusTarget, focusTarget });
  }

  projectSelect.addEventListener('change', () => {
    const next = state.projects.findIndex(project => project.id === projectSelect.value);
    if (next < 0 || next === current) return;
    current = next;
    const project = state.projects[current];
    if (tab === 'chat') markRead(project);
    history.pushState(null, '', projectHash(project, tab));
    render({ preserveLocation: true });
  });

  window.addEventListener('hashchange', () => {
    if (!state || !location.hash.startsWith('#p=')) return;
    stateFromHash();
    if (tab === 'chat' && state.projects[current]) markRead(state.projects[current]);
    render({ preserveLocation: true, animate: false });
  });

  function projectPanel(project) {
    const { stages } = project;
    const done = stages.filter(stage => stage.state === 'done').length;
    const pct = stages.length ? Math.round(done / stages.length * 100) : 0;
    const active = stages.find(stage => stage.state === 'active');
    const progress = stages.length ? h('div', { class: 'ac-progress-summary' },
      h('div', {
        class: 'ac-progress', role: 'progressbar', 'aria-label': 'Готовность проекта', 'aria-valuenow': pct,
        'aria-valuetext': 'Завершено ' + done + ' из ' + stages.length + ' этапов', 'aria-valuemin': 0, 'aria-valuemax': 100,
      }, h('i', { style: 'width:' + pct + '%' })),
      h('p', { class: 'ac-note ac-caption', text: 'Завершено ' + done + ' из ' + stages.length })) : null;
    const steps = stages.length
      ? h('ol', { class: 'ac-steps' }, stages.map(stage => h('li', { 'data-state': stage.state, 'aria-current': stage === active ? 'step' : null },
        h('span', { class: 'ac-dot', 'aria-hidden': 'true' }),
        h('div', { class: 'ac-stage-copy' }, h('strong', { text: stage.title }), stage.note ? h('small', { text: stage.note }) : null),
        h('div', { class: 'ac-stage-meta' },
          h('span', { text: { done: 'Готово', active: 'В работе', todo: 'В плане' }[stage.state] }),
          stage.date ? h('time', { datetime: stage.date, text: fmtDate(stage.date) }) : null))))
      : empty('Этапы ещё не добавлены.');
    return [
      attentionCard(project),
      h('div', { class: 'ac-overview-detail' },
        h('section', { class: 'ac-card ac-stack ac-timeline' },
          h('div', { class: 'ac-card-head' }, h('h2', { text: 'Этапы проекта' }),
            stages.length ? h('strong', { class: 'ac-progress-number', 'aria-hidden': 'true', text: pct + '%' }) : null),
          progress, steps),
        activityCard(project)),
    ];
  }

  function invoiceTotals(invoices) {
    const totals = new Map();
    for (const invoice of invoices) {
      const currency = invoice.currency || 'RUB';
      totals.set(currency, (totals.get(currency) || 0) + invoice.amount);
    }
    return [...totals].map(([currency, amount]) => money(amount, currency));
  }

  function attentionCard(project) {
    const items = [];
    const due = unpaidInvoices(project);
    const late = due.filter(invoice => invoice.status === 'overdue');
    const toApprove = project.estimates.filter(estimate => estimate.status === 'sent');
    if (late.length) items.push(['money', late.length === 1 ? 'Просрочен счёт' : 'Просрочены счета', invoiceTotals(late).join(' · '), 'Открыть счета', '#ac-invoices']);
    if (toApprove.length) items.push(['money', toApprove.length === 1 ? 'Смета на согласовании' : 'Сметы на согласовании', toApprove.map(estimate => estimate.title).join(', '), 'Открыть сметы', '#ac-estimates']);
    if (due.length && !late.length) items.push(['money', 'Счета к оплате', invoiceTotals(due).join(' · '), 'Открыть счета', '#ac-invoices']);
    if (project.unread) items.push(['chat', 'Новые сообщения', 'Непрочитано: ' + project.unread, 'Открыть переписку', '#ac-messages']);
    const [next, ...other] = items;
    if (!next) return null;
    const action = ([key, title, , label, target], className, secondary = false) => h('button', {
      type: 'button', class: className, onclick: () => openTab(key, project, target),
      'aria-label': secondary ? title + '. ' + label : null,
    }, secondary ? title : label, icon('arrow'));
    return h('section', { class: 'ac-next' },
      h('div', { class: 'ac-next-body' },
        h('div', { class: 'ac-next-copy' }, h('h2', { text: next[1] }), h('p', { text: next[2] })),
        action(next, 'ac-btn ac-next-action')),
      other.length ? h('ul', { class: 'ac-next-list' }, other.map(item => h('li', {},
        action(item, 'ac-next-link', true)))) : null);
  }
  function events(p) {
    if (p.history?.length) return p.history.map(e => [e.at, e.who === 'client' ? 'Вы' : 'Команда', e.text, kindOf(e.text, e.who)]).reverse();
    const ev = [];
    for (const s of p.stages) if (s.date && s.state === 'done') ev.push([s.date, 'Команда', 'Этап завершён: ' + s.title, 'stage']);
    for (const f of p.files) if (f.date) ev.push([f.date, f.byClient ? 'Вы' : 'Команда', 'Файл: ' + f.title, f.byClient ? 'client' : 'document']);
    for (const e of p.estimates) if (e.date) ev.push([e.date, 'Команда', 'Смета: ' + e.title, 'money']);
    for (const i of p.invoices) if (i.date) ev.push([i.date, 'Команда', 'Счёт № ' + i.number, 'money']);
    for (const m of p.messages.slice(-3)) ev.push([m.at, m.from === 'client' ? 'Вы' : 'Команда', m.text.length > 90 ? m.text.slice(0, 90) + '…' : m.text, 'chat']);
    return ev.sort((a, b) => new Date(b[0]) - new Date(a[0]));
  }
  function kindOf(text, who) {
    if (/смет|счёт|оплат/i.test(text)) return 'money';
    if (/файл|макет|верси|документ/i.test(text)) return who === 'client' ? 'client' : 'document';
    if (/этап|статус|создан/i.test(text)) return 'stage';
    if (/сообщ|ответ|переписк/i.test(text)) return 'chat';
    if (/заявк/i.test(text)) return 'request';
    return who === 'client' ? 'user' : 'studio';
  }
  const feedItem = ([at, who, text, kind], timeOnly) => h('li', { 'data-who': who === 'Вы' ? 'client' : 'studio' },
    h('span', { class: 'ac-feed-ico' }, icon(kind)),
    h('div', {}, h('strong', { text }), h('small', { text: who + (at.length === 10 ? '' : ' · ' + (timeOnly === true ? new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : fmtTime(at))) })));
  function activityCard(p) {
    const ev = events(p);
    if (!ev.length) return null;
    return h('section', { class: 'ac-card ac-stack' },
      h('div', { class: 'ac-card-head' }, h('h2', { text: 'Последние события' }),
        h('button', { type: 'button', class: 'ac-link-btn', text: 'Вся история', onclick: () => openTab('history', p, '#ac-history') })),
      h('ol', { class: 'ac-feed' }, ev.slice(0, 5).map(e => feedItem(e))));
  }
  function historyPanel(p) {
    const ev = events(p);
    if (!ev.length) return [empty('Событий пока нет.')];
    const days = new Map();
    for (const e of ev) { const d = fmtDate(e[0].slice(0, 10)); if (!days.has(d)) days.set(d, []); days.get(d).push(e); }
    return [h('section', { class: 'ac-card ac-stack' }, h('h2', { id: 'ac-history', tabindex: '-1', text: 'История' }),
      ...[...days].map(([day, list]) => h('div', { class: 'ac-day' }, h('h4', { class: 'ac-day-title', text: day }), h('ol', { class: 'ac-feed ac-feed--full' }, list.map(e => feedItem(e, true))))))];
  }

  function moneyPanel(p) {
    const table = (rows, head, cells) => h('table', { class: 'ac-table' }, h('thead', {}, h('tr', {}, head.map(x => h('th', { text: x })))), h('tbody', {}, rows.map(r => h('tr', {}, cells(r)))));
    const td = (label, ...kids) => h('td', { 'data-label': label }, ...kids);
    const est = p.estimates.length ? table(p.estimates, ['Смета', 'Сумма', 'Статус', ''], e => [
      td('Смета', h('strong', { text: e.title }), e.note ? h('div', { class: 'ac-muted', text: e.note }) : null),
      h('td', { class: 'num', 'data-label': 'Сумма', text: money(e.amount, e.currency) }), td('Статус', pill(EST[e.status] || EST.sent)),
      td('', link(e), e.status === 'sent' && !state.preview ? h('div', { class: 'ac-decide' },
        h('button', { type: 'button', class: 'ac-btn ac-btn--sm', text: 'Согласовать', onclick: () => decide(p, p.estimates.indexOf(e), 'approved') }),
        h('button', { type: 'button', class: 'ac-btn ac-btn--ghost ac-btn--sm', text: 'Отклонить', onclick: () => decide(p, p.estimates.indexOf(e), 'declined') })) : null)]) : empty('Смет пока нет.');
    const invActions = i => (i.status === 'unpaid' || i.status === 'overdue') && !state.preview ? h('div', { class: 'ac-decide' },
      h('button', { type: 'button', class: 'ac-btn ac-btn--ghost ac-btn--sm', text: 'Скопировать', onclick: async () => {
        try {
          await navigator.clipboard.writeText(`Счёт № ${i.number}, ${money(i.amount, i.currency)}`);
          toast('Номер и сумма скопированы');
        } catch { toast('Не удалось скопировать. Откройте счёт, чтобы посмотреть номер и сумму.'); }
      } }),
      h('button', { type: 'button', class: 'ac-btn ac-btn--sm', text: 'Я оплатил', onclick: () => reportPaid(p, i) })) : null;
    const inv = p.invoices.length ? table(p.invoices, ['Счёт', 'Сумма', 'Статус', 'Срок', ''], i => [
      td('Счёт', h('strong', { text: '№ ' + i.number }), i.title ? h('div', { class: 'ac-muted', text: i.title }) : null),
      h('td', { class: 'num', 'data-label': 'Сумма', text: money(i.amount, i.currency) }), td('Статус', pill(INV[i.status] || INV.unpaid)), td('Срок оплаты', document.createTextNode(fmtDate(i.due) || '—')), td('', link(i), invActions(i))]) : empty('Счетов пока нет.');
    const due = unpaidInvoices(p);
    return [
      due.length ? h('div', { class: 'ac-card ac-invoice-summary' },
        h('h2', { text: 'К оплате' }),
        h('div', { class: 'ac-total-list' }, invoiceTotals(due).map(total => h('strong', { text: total })))) : null,
      h('section', { class: 'ac-card ac-stack' }, h('h2', { text: 'Сметы', id: 'ac-estimates', tabindex: '-1' }), est),
      h('section', { class: 'ac-card ac-stack' }, h('h2', { text: 'Счета', id: 'ac-invoices', tabindex: '-1' }), inv),
    ].filter(Boolean);
  }

  function uploader(p) {
    const input = h('input', { type: 'file', multiple: true, class: 'ac-sr', 'aria-label': 'Выбрать файлы' });
    const bar = h('i'); const status = h('span', { class: 'ac-up-status', 'aria-live': 'polite' });
    const zone = h('label', { class: 'ac-card ac-upload' + (state.preview ? ' is-off' : '') },
      input, h('span', { class: 'ac-upload-ico' }, icon('client')),
      h('span', { class: 'ac-stack ac-upload-copy' }, h('strong', { text: 'Загрузить файлы' }),
        h('span', { class: 'ac-note', text: state.preview ? 'Загрузка недоступна в режиме просмотра.' : 'Выберите или перетащите файлы. До 25 МБ на файл.' })),
      h('span', { class: 'ac-up-bar' }, bar), status);
    const send1 = file => new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('PUT', `${base}upload/${p.id}?name=${encodeURIComponent(file.name)}`);
      x.withCredentials = true;
      x.upload.onprogress = e => { if (e.lengthComputable) bar.style.width = Math.round(e.loaded / e.total * 100) + '%'; };
      x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch {} x.status < 300 ? resolve(d) : reject(new Error(d.error || (x.status === 413 ? 'Файл больше 25 МБ.' : 'Не удалось загрузить файл.'))); };
      x.onerror = () => reject(new Error('Нет связи с сервером.'));
      x.send(file);
    });
    const run = async files => {
      if (state.preview || !files.length) return;
      zone.classList.add('is-busy');
      let ok = 0;
      for (const [n, file] of [...files].entries()) {
        status.textContent = `Загружаем ${n + 1} из ${files.length}: ${file.name}`; bar.style.width = '0%';
        if (file.size > 25 * 1024 * 1024) { toast(`«${file.name}» больше 25 МБ — пришлите ссылкой в сообщениях`); continue; }
        try { const d = await send1(file); Object.assign(p, d.project); ok++; } catch (e) { toast(e.message); }
      }
      zone.classList.remove('is-busy'); status.textContent = '';
      if (ok) { toast(ok === 1 ? 'Файл передан команде' : `Передано файлов: ${ok}`); render({ animate: false }); }
    };
    input.addEventListener('change', () => run(input.files));
    for (const ev of ['dragenter', 'dragover']) zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add('is-drag'); });
    for (const ev of ['dragleave', 'drop']) zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove('is-drag'); });
    zone.addEventListener('drop', e => run(e.dataTransfer.files));
    if (state.preview) input.disabled = true;
    return zone;
  }
  function filesPanel(p) {
    const groups = [['client', 'Ваши файлы'], ['build', 'Тестовые версии и сборки'], ['design', 'Макеты'], ['document', 'Документы'], ['link', 'Ссылки']];
    const lists = groups.map(([kind, title]) => {
      const items = p.files.filter(f => (f.byClient ? 'client' : f.kind) === kind);
      if (!items.length) return null;
      return h('section', { class: 'ac-card ac-stack' }, h('h3', { text: title }),
        h('ul', { class: 'ac-files' }, items.map(f => h('li', {},
          h('span', { class: 'ac-kind', 'data-kind': f.byClient ? 'client' : f.kind }, icon(f.byClient ? 'client' : f.kind)),
          h('div', {}, f.href ? h('a', { href: f.href, target: f.file ? null : '_blank', rel: f.file ? null : 'noopener', text: f.title }) : h('strong', { text: f.title }),
            f.note || f.date ? h('div', { class: 'ac-muted', text: [f.note, fmtDate(f.date)].filter(Boolean).join(' · ') }) : null)))));
    }).filter(Boolean);
    return [uploader(p), ...(lists.length ? lists : [empty('Файлов пока нет.')])];
  }

  function chatPanel(p) {
    const list = h('div', { class: 'ac-chat', role: 'log', 'aria-label': 'Переписка' },
      p.messages.length ? p.messages.map(m => h('div', { class: 'ac-msg', 'data-from': m.from },
        h('span', { class: 'ac-msg-author', text: m.from === 'client' ? 'Вы' : 'Devlarion' }),
        document.createTextNode(m.text), h('time', { datetime: m.at, text: fmtTime(m.at) })))
        : [h('div', { class: 'ac-chat-empty ac-muted' }, h('span', { class: 'ac-empty-ico', 'aria-hidden': 'true' }), h('p', { text: 'Сообщений пока нет. Напишите первое: команда ответит здесь и в Telegram.' }))]);
    const area = h('textarea', { name: 'text', rows: '2', maxlength: '4000', required: true, 'aria-label': 'Сообщение', placeholder: state.preview ? 'В режиме просмотра отправка отключена' : 'Напишите сообщение…', disabled: state.preview });
    const btn = h('button', { class: 'ac-btn', type: 'submit', text: 'Отправить', disabled: state.preview });
    const form = h('form', { class: 'ac-compose', onsubmit: async e => {
      e.preventDefault();
      const text = area.value.trim(); if (!text) return;
      btn.disabled = true;
      try {
        const r = await fetch(`${base}api/projects/${p.id}/messages`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Не удалось отправить');
        p.messages.push(data.message); area.value = ''; render({ animate: false }); root.querySelector('.ac-compose textarea')?.focus(); toast('Сообщение отправлено');
      } catch (err) { toast(err.message); } finally { btn.disabled = false; }
    } }, area, btn);
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit(); });
    return [h('section', { class: 'ac-card ac-stack' }, h('h2', { text: 'Сообщения', id: 'ac-messages', tabindex: '-1' }), list, form)];
  }

  function markRead(p) {
    if (!p.unread || state.preview) return;
    p.unread = 0;
    fetch(`${base}api/projects/${p.id}/read`, { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  }

  // ---- Решения по сметам и оплата счетов ----
  async function decide(p, index, decision) {
    const comment = decision === 'declined' ? (prompt('Что не подошло? Комментарий увидит команда (необязательно).') ?? null) : '';
    if (comment === null) return;
    try {
      const r = await fetch(`${base}api/projects/${p.id}/estimates/${index}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, comment }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Не удалось сохранить решение.');
      Object.assign(p, d.project);
      toast(decision === 'approved' ? 'Смета согласована. Команда получила уведомление' : 'Смета отклонена. Команда свяжется с вами');
      render({ animate: false });
    } catch (e) { toast(e.message); }
  }
  async function reportPaid(p, i) {
    try {
      const r = await fetch(`${base}api/projects/${p.id}/messages`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `Оплатили счёт № ${i.number} на ${money(i.amount, i.currency)}. Проверьте, пожалуйста, поступление.` }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Не удалось отправить.');
      p.messages.push(d.message);
      toast('Отправили команде. Статус обновится после проверки');
    } catch (e) { toast(e.message); }
  }

  function welcome() {
    const team = state.links || {};
    const hero = h('section', { class: 'ac-card ac-welcome' },
      h('div', { class: 'ac-stack' },
        h('h1', { text: 'Ваши проекты' }),
        h('p', { class: 'ac-note', text: state.preview ? 'У клиента пока нет проектов.' : 'Опишите задачу или выберите готовый пакет с сайтом и Telegram-ботом.' }),
        !state.preview ? h('div', { class: 'ac-welcome-actions' },
          h('button', { type: 'button', class: 'ac-btn', onclick: openRequest, text: 'Оставить заявку' }),
          h('a', { class: 'ac-btn ac-btn--ghost', href: packageUrl, referrerpolicy: 'no-referrer', text: packageOrder.textContent })) : null));
    if (state.preview) return [hero];
    return [hero, h('div', { class: 'ac-starter-links' },
      team.shop ? h('a', { href: team.shop }, icon('shop'), 'Магазин услуг и оборудования', icon('arrow')) : null,
      team.bot ? h('a', { href: team.bot }, icon('bot'), 'Бот кабинета', icon('arrow')) : null)];
  }

  // ---- Диалоги: профиль и заявка ----
  const profileDialog = document.querySelector('[data-profile-dialog]');
  const requestDialog = document.querySelector('[data-request-dialog]');
  profileDialog.querySelector('[data-profile-close]').addEventListener('click', () => profileDialog.close());
  for (const d of [profileDialog, requestDialog]) {
    d.querySelector('[data-close-dialog]').addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  }
  function openProfile() {
    if (!state || state.preview) return;
    const f = profileDialog.querySelector('form');
    f.login.value = state.client.login || '';
    f.name.value = state.client.name || '';
    f.company.value = state.client.company || '';
    f.notify.checked = state.client.notify !== false;
    profileDialog.querySelector('[data-profile-error]').textContent = '';
    profileDialog.showModal();
    f.login.focus();
  }
  function openRequest() {
    if (!state || state.preview) return;
    requestDialog.querySelector('[data-request-error]').textContent = '';
    requestDialog.showModal();
    requestDialog.querySelector('textarea').focus();
  }
  document.querySelector('[data-open-profile]').addEventListener('click', openProfile);
  document.querySelector('[data-logout-all]')?.addEventListener('click', async () => {
    if (!confirm('Выйти из кабинета на всех устройствах, включая это?')) return;
    try { await post('api/logout-all', {}); location.href = base; } catch (e) { toast(e.message); }
  });
  document.querySelector('[data-new-request]').addEventListener('click', () => {
    closeSidebarLinks(true);
    openRequest();
  });
  async function post(path, body) {
    const r = await fetch(base + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Не удалось сохранить. Попробуйте ещё раз.');
    return data;
  }
  profileDialog.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, err = profileDialog.querySelector('[data-profile-error]'), btn = f.querySelector('[type=submit]');
    btn.disabled = true; err.textContent = '';
    try {
      const data = await post('api/profile', { login: f.login.value.trim(), name: f.name.value.trim(), company: f.company.value.trim(), notify: f.notify.checked });
      Object.assign(state.client, data.client);
      profileDialog.close();
      toast(data.client.login ? 'Сохранено. Теперь можно входить по логину ' + data.client.login : 'Профиль сохранён');
      syncClient();
    } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  });
  requestDialog.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, err = requestDialog.querySelector('[data-request-error]'), btn = f.querySelector('[type=submit]');
    btn.disabled = true; err.textContent = '';
    try {
      const data = await post('api/requests', { topic: f.topic.value, text: f.text.value.trim(), budget: f.budget.value.trim() });
      state.projects.unshift(data.project);
      current = 0; tab = 'project';
      requestDialog.close(); f.reset();
      toast('Заявка отправлена. Ответим в течение дня');
      syncClient();
      history.pushState(null, '', projectHash(data.project, tab));
      render({ preserveLocation: true, focusTarget: 'h1' });
    } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  });

  window.addEventListener('pageshow', event => {
    if (event.persisted && state && !state.preview) void loadStudioProjects();
  });
  load().catch(() => {
    root.removeAttribute('aria-busy');
    root.replaceChildren(h('section', { class: 'ac-card ac-stack' },
      h('h1', { text: 'Не удалось загрузить кабинет' }),
      h('a', { class: 'ac-btn ac-btn--ghost', href: base, text: 'Обновить страницу' })));
  });
  // новые ответы команды подтягиваются раз в минуту, пока вкладка открыта
  // (не во время набора сообщения — иначе перерисовка стёрла бы текст)
  setInterval(async () => {
    if (document.hidden || !state || root.contains(document.activeElement) || sidebar.contains(document.activeElement)
      || document.querySelector('dialog[open]') || document.querySelector('.ac-compose textarea')?.value) return;
    try {
      const response = await fetch(base + 'api/me', { credentials: 'same-origin' });
      if (!response.ok) return;
      const activeId = state.projects[current]?.id;
      state = await response.json();
      current = Math.max(0, state.projects.findIndex(project => project.id === activeId));
      syncClient();
      render({ animate: false, preserveLocation: true });
    } catch { /* Keep the last loaded workspace when the connection drops. */ }
  }, 60000);
})();
