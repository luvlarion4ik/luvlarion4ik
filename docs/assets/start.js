/* The server recalculates the price and confirms payment status independently of the return URL. */
(() => {
  const root = document.querySelector('[data-start-order]');
  if (!root) return;
  const form = root.querySelector('form');
  const config = JSON.parse(root.querySelector('[data-start-config]').textContent);
  const ru = config.lang === 'ru';
  const fmt = rub => {
    const region = window.devlarionRegion;
    const currency = region?.currency ?? 'RUB';
    const value = new Intl.NumberFormat(config.lang, { style: 'currency', currency, maximumFractionDigits: 0 }).format(rub * (region?.rate ?? 1));
    return (currency === 'RUB' ? '' : '≈ ') + value;
  };
  const byId = (list, id) => list.find(item => item.id === id);
  const state = () => {
    const data = new FormData(form);
    return { plan: data.get('plan'), design: data.get('design'), hosting: data.get('hosting'), addons: data.getAll('addons') };
  };

  function render() {
    const s = state();
    form.querySelectorAll('.st-check').forEach(label => {
      const allowed = label.dataset.plans.split(' ').includes(s.plan);
      label.hidden = !allowed;
      if (!allowed) label.querySelector('input').checked = false;
    });
    const plan = byId(config.plans, s.plan);
    const extras = config.addons.filter(a => s.addons.includes(a.id) && a.plans.includes(s.plan));
    const host = byId(config.hosting, s.hosting);
    const once = plan.price + extras.reduce((sum, a) => sum + a.price, 0);
    const monthly = host.price ? ' + ' + fmt(host.price) + (ru ? ' / мес' : ' / mo') : '';
    for (const amount of root.querySelectorAll('[data-start-once], [data-start-mobile-once]')) amount.textContent = fmt(once);
    for (const amount of root.querySelectorAll('[data-start-monthly], [data-start-mobile-monthly]')) amount.textContent = monthly;
    root.querySelector('[data-start-lines]').replaceChildren(...[
      [plan.name + ' · ' + byId(config.designs, s.design).name, plan.price],
      ...extras.map(a => [a.name, a.price]),
      ...(host.price ? [[host.name, host.price, true]] : []),
    ].map(([name, price, monthly]) => {
      const line = document.createElement('li');
      const label = document.createElement('span');
      const amount = document.createElement('b');
      label.textContent = name;
      amount.textContent = fmt(price) + (monthly ? (ru ? '/мес' : '/mo') : '');
      line.append(label, amount);
      return line;
    }));
    return { ...s, once, monthly: host.price, plan };
  }

  const amounts = root.querySelectorAll('.st-sum, .st-mobile-summary > p');
  let directSelection = false;
  root.addEventListener('pointerup', event => {
    directSelection = Boolean(event.target.closest('.st-option, .st-check'));
  });
  root.addEventListener('keydown', () => { directSelection = false; });
  root.addEventListener('change', event => {
    const old = root.querySelector('[data-start-once]').textContent;
    render();
    if (directSelection && old !== root.querySelector('[data-start-once]').textContent &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      amounts.forEach(amount => {
        amount.getAnimations().forEach(animation => animation.cancel());
        amount.animate([{opacity:.65, transform:'translateY(3px)'}, {opacity:1, transform:'translateY(0)'}],
          {duration:145, easing:'cubic-bezier(.23,1,.32,1)'});
      });
    }
    directSelection = false;
  });
  document.addEventListener('devlarion:regionchange', render);
  document.querySelectorAll('a[data-plan]').forEach(link => link.addEventListener('click', () => {
    const input = form.querySelector('input[name="plan"][value="' + link.dataset.plan + '"]');
    if (input) { input.checked = true; render(); input.dispatchEvent(new Event('input', { bubbles: true })); }
  }));
  render();

  const status = root.querySelector('[data-start-status]');
  const pay = root.querySelector('[data-start-payment]');
  const draft = root.querySelector('[data-start-draft]');
  const button = form.querySelector('button[type="submit"]');
  button.disabled = false;
  let attempt;
  form.addEventListener('input', () => {
    pay.hidden = draft.hidden = true;
    if (!button.disabled) status.textContent = '';
  });
  function telegramDraft(order, fields) {
    const lines = [
      ru ? 'Заказ: сайт и бот' : 'Order: website and bot',
      (ru ? 'Тариф: ' : 'Plan: ') + order.plan.name + ', ' + (ru ? 'дизайн: ' : 'design: ') + byId(config.designs, order.design).name,
      ...(order.addons.length ? [(ru ? 'Доп.: ' : 'Extras: ') + config.addons.filter(a => order.addons.includes(a.id)).map(a => a.name).join(', ')] : []),
      (ru ? 'Хостинг: ' : 'Hosting: ') + byId(config.hosting, order.hosting).name,
      (ru ? 'Итого: ' : 'Total: ') + fmt(order.once) + (order.monthly ? ' + ' + fmt(order.monthly) + (ru ? '/мес' : '/mo') : ''),
      fields.get('name') + ', ' + fields.get('business'), fields.get('contact') + ', ' + fields.get('email'),
      ...(fields.get('notes') ? [fields.get('notes')] : []),
    ];
    return root.dataset.telegram + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const order = render();
    const fields = new FormData(form);
    const data = JSON.stringify({
      lang: config.lang, plan: order.plan.id, design: order.design, addons: order.addons, hosting: order.hosting,
      name: fields.get('name'), business: fields.get('business'), contact: fields.get('contact'),
      email: fields.get('email'), notes: fields.get('notes'), consent: fields.has('agree'),
    });
    if (attempt?.data !== data) attempt = { data, id: crypto.randomUUID() };
    const requestId = attempt.id;
    button.disabled = true;
    const fieldsInProgress = form.querySelectorAll('.st-group');
    fieldsInProgress.forEach(fieldset => { fieldset.inert = true; });
    pay.hidden = draft.hidden = true;
    status.textContent = ru ? 'Создаём заказ…' : 'Creating your order…';
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...JSON.parse(data), requestId }),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error('order');
      if (result.status === 'paid') {
        status.textContent = ru ? 'Оплата подтверждена.' : 'Payment confirmed.';
      } else if (result.status === 'canceled') {
        status.textContent = ru ? 'Платёж отменён. Измените заказ или запросите новую ссылку.' : 'This payment was cancelled. Edit the order or request a new link.';
        draft.href = telegramDraft(order, fields);
        draft.hidden = false;
      } else if (result.paymentUrl && new URL(result.paymentUrl).protocol === 'https:') {
        pay.href = result.paymentUrl;
        pay.hidden = false;
        status.textContent = ru ? 'Заказ создан. Ссылка на оплату готова.' : 'Order created. Your payment link is ready.';
      } else if (result.status === 'awaiting_payment') {
        status.textContent = ru ? 'Заказ ожидает подтверждения оплаты.' : 'The order is awaiting payment confirmation.';
      } else {
        status.textContent = ru
          ? 'Заказ принят. Илья свяжется с вами и пришлёт ссылку на оплату.'
          : 'Order received. Ilia will contact you with a payment link.';
      }
    } catch {
      status.textContent = ru
        ? 'Статус заказа не удалось получить. Повторите попытку или свяжитесь с Ильёй в Telegram.'
        : 'We could not check the order. Retry or contact Ilia on Telegram.';
      draft.href = telegramDraft(order, fields);
      draft.hidden = false;
    } finally {
      fieldsInProgress.forEach(fieldset => { fieldset.inert = false; });
      button.disabled = false;
    }
  });

  const returned = document.querySelector('[data-start-return]');
  const resultStatus = returned.querySelector('[data-start-return-status]');
  const refresh = returned.querySelector('[data-start-refresh]');
  let paymentId = '';
  async function checkStatus() {
    const checkedId = paymentId;
    refresh.disabled = true;
    returned.dataset.state = 'loading';
    resultStatus.textContent = ru ? 'Проверяем статус…' : 'Checking status…';
    const messages = {
      paid: ru ? 'Оплата подтверждена.' : 'Payment confirmed.',
      canceled: ru ? 'Платёж отменён. Свяжитесь с Ильёй, чтобы получить новую ссылку.' : 'Payment cancelled. Contact Ilia for a new link.',
      new: ru ? 'Заказ оформлен. Ссылка на оплату ещё не выдана.' : 'Order received. A payment link has yet to be issued.',
      awaiting_payment: ru ? 'Платёж ещё ожидает подтверждения. Проверьте статус чуть позже.' : 'Payment is awaiting confirmation. Check again shortly.',
    };
    try {
      const response = await fetch(config.endpoint + '?status=' + encodeURIComponent(checkedId), { signal: AbortSignal.timeout(8000) });
      const result = await response.json();
      if (!response.ok || !Object.hasOwn(messages, result.status)) throw new Error('status');
      if (paymentId === checkedId) {
        returned.dataset.state = result.status;
        resultStatus.textContent = messages[result.status];
      }
    } catch {
      if (paymentId === checkedId) {
        returned.dataset.state = 'error';
        resultStatus.textContent = ru ? 'Статус недоступен. Проверьте его снова или свяжитесь с Ильёй.' : 'Status is unavailable. Check again or contact Ilia.';
      }
    } finally {
      if (paymentId === checkedId) refresh.disabled = false;
    }
  }
  function showReturn() {
    paymentId = location.hash.startsWith('#payment=') ? location.hash.slice(9) : '';
    returned.hidden = !paymentId && location.hash !== '#thanks';
    if (returned.hidden) return;
    refresh.hidden = !paymentId;
    returned.dataset.state = 'neutral';
    returned.focus({ preventScroll: true });
    if (paymentId) {
      void checkStatus();
    } else {
      resultStatus.textContent = ru ? 'Проверить оплату по этой ссылке нельзя. Статус можно уточнить у Ильи.' : 'Contact Ilia to check payment from this return link.';
    }
  }
  refresh.addEventListener('click', checkStatus);
  window.addEventListener('hashchange', showReturn);
  showReturn();
})();
