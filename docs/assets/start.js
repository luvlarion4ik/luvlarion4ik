/* "Website + bot" order form: live total, then POST /api/order. The server recomputes the price and
   answers with a payment link. Without the server (or without a payment provider yet) the order opens
   as a Telegram draft, so a visitor can always finish. */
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
    root.querySelector('[data-start-once]').textContent = fmt(once);
    root.querySelector('[data-start-monthly]').textContent = host.price ? ' + ' + fmt(host.price) + (ru ? ' / мес' : ' / mo') : '';
    root.querySelector('[data-start-lines]').innerHTML = [
      [plan.name + ' · ' + byId(config.designs, s.design).name, plan.price],
      ...extras.map(a => [a.name, a.price]),
      ...(host.price ? [[host.name, host.price, true]] : []),
    ].map(([name, price, monthly]) => '<li><span>' + name.replace(/[<&]/g, '') + '</span><b>' + fmt(price) + (monthly ? (ru ? '/мес' : '/mo') : '') + '</b></li>').join('');
    return { ...s, once, monthly: host.price, plan };
  }

  root.addEventListener('change', render);
  document.addEventListener('devlarion:regionchange', render);
  document.querySelectorAll('a[data-plan]').forEach(link => link.addEventListener('click', () => {
    const input = form.querySelector('input[name="plan"][value="' + link.dataset.plan + '"]');
    if (input) { input.checked = true; render(); }
  }));
  render();

  const status = root.querySelector('[data-start-status]');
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
    const url = root.dataset.telegram + '?text=' + encodeURIComponent(lines.join('\n'));
    window.open(url, '_blank', 'noopener');
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const order = render();
    const fields = new FormData(form);
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = ru ? 'Создаём заказ…' : 'Creating your order…';
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          lang: config.lang, plan: order.plan.id, design: order.design, addons: order.addons, hosting: order.hosting,
          name: fields.get('name'), business: fields.get('business'), contact: fields.get('contact'), email: fields.get('email'), notes: fields.get('notes'),
          returnUrl: location.origin + location.pathname + '#thanks',
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'order');
      if (result.paymentUrl) { location.href = result.paymentUrl; return; }
      status.textContent = ru ? 'Заказ принят. Илья напишет вам в течение рабочего дня и пришлёт ссылку на оплату.' : 'Order received. Ilia will message you within a working day with a payment link.';
    } catch {
      status.textContent = ru ? 'Онлайн-оплата пока недоступна. Открываем Telegram с вашим заказом.' : 'Online payment is unavailable right now. Opening Telegram with your order.';
      telegramDraft(order, fields);
    } finally {
      button.disabled = false;
    }
  });

  if (location.hash === '#thanks') status.textContent = ru ? 'Спасибо! Оплата прошла. Мы напишем вам, чтобы уточнить детали.' : 'Thank you! Payment received. We’ll message you to confirm the details.';
})();
