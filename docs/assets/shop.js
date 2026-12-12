function formatShopPrice(rub) {
  const locale = document.documentElement.lang || 'en-GB';
  const region = window.devlarionRegion;
  const convert = region?.currency && region.currency !== 'RUB' && Number.isFinite(region.rate) && region.rate > 0;
  return (convert ? '≈ ' : '') + new Intl.NumberFormat(locale, {
    style: 'currency', currency: convert ? region.currency : 'RUB', maximumFractionDigits: 0,
  }).format(rub * (convert ? region.rate : 1));
}

// Магазин Devlarion: фильтры, поиск, сортировка, корзина с количеством (localStorage), заявка в Telegram.
(() => {
  const shop = document.querySelector('[data-shop]');
  if (!shop) return;
  const t = JSON.parse(shop.dataset.labels);
  const tg = shop.dataset.tg;
  const key = 'devlarion-cart-v2';
  const configKey = 'devlarion-shop-config';
  const browseKey = 'devlarion-shop-browse';
  const items = [...shop.querySelectorAll('.shop-item')];
  const byId = Object.fromEntries(items.map(el => [el.dataset.id, el]));
  const grids = [...shop.querySelectorAll('[data-grid]')];
  const original = new Map(grids.map(g => [g, [...g.children]]));
  const $ = s => document.querySelector(s);
  const fab = $('[data-shop-open]'), count = $('[data-shop-count]'), cart = $('#shop-cart');
  const list = $('[data-shop-list]'), total = $('[data-shop-total]'), send = $('[data-shop-send]'), none = shop.querySelector('[data-none]');
  const clear = $('[data-shop-clear]'), copy = $('[data-shop-copy]'), draft = $('[data-shop-draft]');
  const saveBtn = $('[data-shop-save]'), status = $('[data-shop-status]');
  const filterState = shop.querySelector('[data-shop-filter-state]');
  const applied = shop.querySelector('[data-applied]');
  const searchAll = none.querySelector('[data-search-all]');
  const resultCount = shop.querySelector('[data-shop-results]');
  const search = shop.querySelector('[data-search]'), sort = shop.querySelector('[data-sort]');
  const clearSearch = shop.querySelector('[data-clear-search]');
  const categoryButton = shop.querySelector('[data-categories]');
  const directory = shop.querySelector('#shop-categories');
  const displayFilter = shop.querySelector('[data-display-filter]');
  const displayControl = shop.querySelector('[data-display-control]');
  const priceFilter = shop.querySelector('[data-price-filter]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toolbar = shop.querySelector('.shop-toolbar');
  const refine = shop.querySelector('[data-refine]');
  const options = shop.querySelector('#shop-options');
  const categories = shop.querySelector('.shop-filters');
  const header = $('.sheet > header');
  if (header && 'ResizeObserver' in window) {
    new ResizeObserver(() => shop.style.setProperty('--shop-offset', header.offsetHeight + 'px')).observe(header);
  }

  const priceOnRequest = () => window.devlarionRegion?.code === 'other';
  const normalize = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е')
    .replace(/э?нвиди[ая]/g, 'nvidia').replace(/эпп?л/g, 'apple')
    .replace(/рт(?:х|кс)|эрт[ие]кс/g, 'rtx').replace(/джипиу|гпу/g, 'gpu')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/м(?=\d)/g, 'm')
    .replace(/(rtx|dgx|gb)(?=\d)/g, '$1 ').trim();
  const searchIndex = new Map(items.map(el => {
    const title = el.closest('[data-group]').querySelector('h3').textContent;
    const fields = [...el.querySelectorAll('h3, .shop-vendor, .shop-text, .shop-specs, .shop-config, .shop-more dl')].map(field => field.textContent);
    return [el, normalize([el.dataset.id, el.dataset.searchAlias || '', title, ...fields].join(' '))];
  }));
  let filter = 'all';
  let state = {};
  let busy = false;
  let storageAvailable = true;
  // Позиции с конфигурациями (Mac mini, Mac Studio) лежат в корзине под ключом «id:конфигурация».
  const cfgsOf = el => el._cfgs ??= JSON.parse(el.dataset.configs || 'null');
  const keyOf = el => el.dataset.cfg ? el.dataset.id + ':' + el.dataset.cfg : el.dataset.id;
  // Позиции «под запрос» с несколькими независимыми выборами (MacBook: диагональ, чип, память, SSD).
  const optsOf = el => el._opts ??= JSON.parse(el.dataset.opts);
  const optTitle = (el, sel) => {
    const o = optsOf(el);
    if (sel.length !== o.groups.length) return null;
    const allowed = o.allow[sel[0]] || {};
    const labels = o.groups.map((g, i) =>
      (!allowed[g.id] || allowed[g.id].includes(sel[i])) && g.values.find(v => v.v === sel[i])?.label
    );
    return labels.every(Boolean) ? [o.base, ...labels.filter((_, i) => o.groups[i].id !== 'screen')].join(' · ') : null;
  };
  function pickOpt(el, group, value, refresh = true) {
    const o = optsOf(el);
    const sel = el.dataset.cfg.split('|');
    sel[group] = value;
    // Первая группа (чип) задаёт, какие значения остальных групп доступны.
    const allow = o.allow[sel[0]] || {};
    o.groups.forEach((g, i) => {
      if (!i) return;
      const ok = allow[g.id] || g.values.map(v => v.v);
      if (!ok.includes(sel[i])) sel[i] = ok[0];
      for (const b of el.querySelectorAll(`[data-opt="${i}"]`)) b.hidden = !ok.includes(b.dataset.val);
    });
    for (const b of el.querySelectorAll('[data-opt]')) b.setAttribute('aria-pressed', String(sel[+b.dataset.opt] === b.dataset.val));
    el.dataset.cfg = sel.join('|');
    el.dataset.title = optTitle(el, sel);
    const note = el.querySelector('[data-chip-note]');
    if (note && o.notes) note.textContent = o.notes[sel[0]] || '';
    const displaySize = el.querySelector('[data-display-size]');
    if (displaySize) displaySize.textContent = o.groups[1].values.find(size => size.v === sel[1]).label;
    if (refresh) render();
  }
  function migrateLine(line) {
    const [id, k] = line.split(':');
    return (id === 'macbook-pro' && k?.split('|')[2] === 'proled') ? line.replace('macbook-pro:', 'macbook-pro-touch:') : line;
  }
  function legacyMacBookTitle(el, sel) {
    const [chip, size, screen, mem, ssd] = sel;
    const oldStorage = { M6: ['512'], 'M5 Pro': ['512', '8t'], 'M5 Max': ['1t'] };
    if (sel.length !== 5 || !['macbook-pro', 'macbook-pro-touch'].includes(el.dataset.id) ||
        !Object.hasOwn(oldStorage, chip) || !oldStorage[chip].includes(ssd)) return null;
    const replacement = chip === 'M5 Max' ? '2t' : '1t';
    // Keep old requested hardware visible without implying Apple offers that combination.
    const title = optTitle(el, [chip, size, screen, mem, replacement]);
    const oldSsd = ssd === '512' ? '512 ' + t.gb : optsOf(el).groups[4].values.find(opt => opt.v === ssd).label;
    return title ? title.slice(0, title.lastIndexOf(' · ') + 3) + oldSsd + ' (' + t.verifyConfig + ')' : null;
  }
  function info(line) {
    const [id, k, extra] = line.split(':'), el = Object.hasOwn(byId, id) ? byId[id] : null;
    if (extra !== undefined || k === '') return null;
    if (!el) return null;
    if (el.dataset.opts) {
      const sel = k?.split('|');
      const title = sel && (optTitle(el, sel) || legacyMacBookTitle(el, sel));
      return title ? { title, rub: 0, unit: el.dataset.unit } : null;
    }
    if (!k) return el.dataset.configs ? null : { title: el.dataset.title, rub: +el.dataset.rub || 0, unit: el.dataset.unit };
    const c = cfgsOf(el)?.find(x => x.k === k);
    return c ? { title: c.title, rub: c.rub, unit: el.dataset.unit } : null;
  }
  function readBasket() {
    if (!storageAvailable) return state;
    let source;
    try { source = localStorage.getItem(key); }
    catch { storageAvailable = false; return state; }
    try {
      const stored = JSON.parse(source || '{}');
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
      const basket = {};
      for (const [oldId, value] of Object.entries(stored)) {
        const id = migrateLine(oldId);
        const quantity = typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)) ? Number(value) : 0;
        if (info(id) && Number.isSafeInteger(quantity) && quantity > 0) basket[id] = Math.min(99, (basket[id] || 0) + quantity);
      }
      return basket;
    } catch { return {}; }
  }
  state = readBasket();
  const selections = Object.create(null);
  try {
    for (const [oldId, choice] of Object.entries(JSON.parse(localStorage.getItem(configKey) || '{}') || {})) {
      if (typeof choice !== 'string') continue;
      const id = migrateLine(oldId + ':' + choice).split(':')[0];
      const el = Object.hasOwn(byId, id) && byId[id];
      if (el && (el.dataset.opts ? optTitle(el, choice.split('|')) : info(id + ':' + choice))) selections[id] = choice;
    }
  } catch { /* Compatible defaults remain available. */ }

  function rememberSelection(el) {
    selections[el.dataset.id] = el.dataset.cfg;
    try { localStorage.setItem(configKey, JSON.stringify(selections)); } catch {}
  }

  const qty = () => Object.values(state).reduce((a, b) => a + b, 0);
  const unitText = u => u === 'hour' ? ' ' + t.hour : u === 'month' ? ' ' + t.month : '';
  const lines = () => Object.keys(state).map(id => '• ' + info(id).title + (state[id] > 1 ? ' × ' + state[id] : ''));
  const draftText = () => [t.greeting, ...lines()].join('\n');

  async function mutateBasket(update) {
    const write = () => {
      state = readBasket();
      update();
      if (storageAvailable) {
        try { localStorage.setItem(key, JSON.stringify(state)); }
        catch { storageAvailable = false; }
      }
      render();
    };
    if (!navigator.locks) { write(); return; }
    let acquired = false;
    try {
      await navigator.locks.request(key, () => { acquired = true; write(); });
    } catch (error) {
      if (acquired) throw error;
      write();
    }
  }

  addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    state = readBasket();
    render();
  });

  function render() {
    const n = qty();
    count.textContent = n;
    fab.toggleAttribute('data-has', n > 0);
    const active = document.activeElement;
    const activeCard = active?.closest('.shop-item');
    for (const el of items) {
      const q = state[keyOf(el)] || 0;
      el.toggleAttribute('data-in-cart', q > 0);
      el.querySelector('[data-qty]').hidden = !q;
      el.querySelector('[data-count]').textContent = q;
      el.querySelector('[data-add]').hidden = q > 0;
      el.querySelector('[data-inc]').disabled = q >= 99;
      if (activeCard !== el) continue;
      if (q > 0 && active.matches('[data-add]')) el.querySelector('[data-inc]').focus({ preventScroll: true });
      if (!q && active.closest('[data-qty]')) el.querySelector('.shop-choose, [data-add]').focus({ preventScroll: true });
      if (q >= 99 && active.matches('[data-inc]')) el.querySelector('[data-dec]').focus({ preventScroll: true });
    }
    const ids = Object.keys(state);
    const focused = active?.closest('[data-qty-action]');
    const previousIndex = focused ? [...list.children].indexOf(focused.closest('li')) : -1;
    const requestOnly = priceOnRequest();
    list.replaceChildren(...ids.map(id => {
      const it = info(id), q = state[id], rub = it.rub;
      const li = document.createElement('li');
      li.dataset.line = id;
      const name = document.createElement('strong'); name.textContent = it.title;
      const price = document.createElement('small');
      price.textContent = rub && !requestOnly ? t.from + ' ' + formatShopPrice(rub * q) + unitText(it.unit) + (q > 1 ? ' · ' + q + ' × ' + formatShopPrice(rub) : '') : t.request;
      const ctrl = document.createElement('div'); ctrl.className = 'shop-line-qty';
      const mk = (txt, label, fn, disabled = false) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.dataset.qtyAction = txt; b.disabled = disabled; b.setAttribute('aria-label', label + ': ' + it.title); b.addEventListener('click', fn); return b; };
      const out = document.createElement('output'); out.textContent = q;
      ctrl.append(mk('−', t.less, () => change(id, -1)), out, mk('+', t.more, () => change(id, 1), q >= 99), mk('×', t.remove, () => change(id)));
      const product = byId[id.split(':')[0]];
      const picture = product.querySelector('.shop-product-image, .shop-service-art img');
      if (picture) {
        const image = picture.cloneNode();
        image.className = 'shop-line-art';
        image.alt = '';
        li.append(image);
      }
      li.append(name, price, ctrl);
      return li;
    }));
    if (focused) {
      const replacement = [...list.querySelectorAll('[data-qty-action]')].find(button =>
        !button.disabled && button.dataset.qtyAction === focused.dataset.qtyAction &&
        button.closest('li').dataset.line === focused.closest('li').dataset.line
      );
      const adjacent = list.children[Math.min(previousIndex, ids.length - 1)]?.querySelector('[data-qty-action]:enabled');
      (replacement || adjacent || cart.querySelector('[data-shop-close]')).focus({ preventScroll: true });
    }
    if (!ids.length) {
      const empty = document.createElement('li');
      empty.className = 'shop-empty';
      empty.append(fab.querySelector('svg').cloneNode(true), t.empty);
      list.append(empty);
    }
    const sums = { once: 0, month: 0, hour: 0 };
    let request = false;
    for (const id of ids) { const it = info(id), rub = it.rub; if (!rub || requestOnly) { request = true; continue; } sums[it.unit === 'hour' ? 'hour' : it.unit === 'month' ? 'month' : 'once'] += rub * state[id]; }
    total.replaceChildren(...[[t.total, sums.once, ''], [t.monthly, sums.month, ' ' + t.month], [t.hourly, sums.hour, ' ' + t.hour]].filter(([, v]) => v).map(([label, v, u]) => { const p = document.createElement('p'); p.innerHTML = '<span></span><b></b>'; p.firstChild.textContent = label; p.lastChild.textContent = formatShopPrice(v) + u; return p; }));
    if (request) { const p = document.createElement('p'); p.className = 'shop-total-note'; p.textContent = t.onRequest; total.append(p); }
    const telegram = new URL(tg);
    telegram.searchParams.set('text', draftText());
    send.href = telegram.href;
    cart.toggleAttribute('data-empty', !ids.length);
    cart.querySelector('[data-shop-return]').hidden = Boolean(ids.length);
    send.setAttribute('aria-disabled', String(!ids.length));
    send.toggleAttribute('inert', !ids.length);
    for (const button of [clear, copy]) button.disabled = !ids.length;
    if (saveBtn) saveBtn.disabled = busy || !ids.length;
    if (!draft.hidden) draft.value = ids.length ? draftText() : '';
    if (!ids.length) {
      draft.hidden = true;
      if ([clear, copy, saveBtn, draft].includes(active)) cart.querySelector('[data-shop-return]').focus({ preventScroll: true });
    }
    shop.dispatchEvent(new Event('shop:basketchange'));
  }

  function fly(from) {
    if (motion.matches || !from || cart.open || document.querySelector('.pd[open]') || !from.animate) return;
    const a = from.getBoundingClientRect(), b = fab.getBoundingClientRect();
    if (a.bottom < 0 || a.top > innerHeight || b.bottom < 0 || b.top > innerHeight) return;
    const dot = document.createElement('i');
    dot.className = 'shop-fly';
    dot.style.left = a.left + a.width / 2 + 'px';
    dot.style.top = a.top + a.height / 2 + 'px';
    document.body.append(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    dot.animate([
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * .5}px), calc(-50% + ${dy * .5 - 80}px)) scale(.8)`, opacity: 1, offset: .5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3)`, opacity: .4 },
    ], { duration: 245, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => {
      dot.remove();
      count.animate([{ transform:'scale(.92)' }, { transform:'scale(1)' }], { duration:140, easing:'cubic-bezier(.23,1,.32,1)' });
    };
  }

  function change(id, d, source) {
    return mutateBasket(() => {
      const before = state[id] || 0;
      const next = d === undefined ? 0 : Math.max(0, Math.min(99, before + d));
      if (next) state[id] = next; else delete state[id];
      if (!before && next) fly(source);
      if (!busy) status.textContent = '';
    });
  }

  function updatePrice(el) {
    const row = el.querySelector('.shop-foot .audience-price');
    const market = el.querySelector('.shop-market');
    const rub = Number(el.dataset.rub);
    const quote = !rub || priceOnRequest();
    if (market) market.hidden = quote || !market.textContent;
    row.hidden = false;
    if (quote) {
      row.textContent = t.request.charAt(0).toUpperCase() + t.request.slice(1);
      row.removeAttribute('data-region-price-row');
      return;
    }
    let span = row.querySelector('[data-region-price]');
    if (!span) {
      span = document.createElement('span');
      row.replaceChildren(t.from + ' ', span, unitText(el.dataset.unit));
    }
    row.setAttribute('data-region-price-row', '');
    span.dataset.regionPrice = rub;
    span.textContent = formatShopPrice(rub);
  }

  function select(el, k, refresh = true) {
    const c = cfgsOf(el).find(x => x.k === k);
    if (!c) return;
    el.dataset.cfg = k; el.dataset.rub = c.rub; el.dataset.title = c.title;
    for (const b of el.querySelectorAll('[data-chip]')) b.setAttribute('aria-pressed', String(b.dataset.chip === c.chip));
    for (const b of el.querySelectorAll('[data-pick-cfg]')) {
      const other = cfgsOf(el).find(x => x.k === b.dataset.pickCfg);
      b.hidden = other.chip !== c.chip;
      b.setAttribute('aria-pressed', String(b.dataset.pickCfg === k));
    }
    const note = el.querySelector('[data-chip-note]');
    if (note) note.textContent = JSON.parse(el.dataset.chips)[c.chip];
    const market = el.querySelector('.shop-market');
    if (market) market.textContent = c.market || '';
    updatePrice(el);
    if (refresh) {
      render();
      if (sort.value !== 'default') apply();
    }
  }

  function apply() {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    const activeElement = document.activeElement;
    let shown = 0, matches = 0;
    for (const el of items) {
      const group = el.closest('[data-grid]').dataset.grid;
      let okCat = filter === 'all' || el.dataset.cat === filter || group === filter;
      if (filter === 'hw') okCat = el.dataset.cat.startsWith('hw-') && el.dataset.cat !== 'hw-rent';
      if (filter === 'order') okCat = group === 'svc-order';
      const okText = terms.every(term => searchIndex.get(el).includes(term));
      if (okText) matches++;
      const okPrice = !priceFilter?.value || el.dataset.pricing.split(' ').includes(priceFilter.value);
      const okDisplay = !displayFilter.value || el.dataset.touch === displayFilter.value;
      el.hidden = !(okCat && okText && okPrice && okDisplay);
      if (!el.hidden) shown++;
    }
    for (const g of grids) {
      const kids = original.get(g);
      const sorted = sort.value === 'default' ? kids : [...kids].sort((a, b) => {
        const cmp = el => +el.dataset.rub || Infinity;
        const pa = cmp(a), pb = cmp(b);
        if (pa === pb) return 0;
        if (!Number.isFinite(pa)) return 1;
        if (!Number.isFinite(pb)) return -1;
        return sort.value === 'asc' ? pa - pb : pb - pa;
      });
      if (sorted.some((item, index) => item !== g.children[index])) g.append(...sorted);
      const any = kids.some(k => !k.hidden);
      g.hidden = !any;
      shop.querySelector(`[data-group="${g.dataset.grid}"]`).hidden = !any;
    }
    for (const sec of shop.querySelectorAll('[data-section]')) sec.hidden = ![...sec.querySelectorAll('[data-grid]')].some(g => !g.hidden);
    if (activeElement !== document.activeElement && shop.contains(activeElement) && !activeElement.closest('[hidden]')) {
      activeElement.focus({ preventScroll: true });
    }
    none.hidden = shown > 0;
    const wider = !shown && terms.length > 0 && matches > 0;
    searchAll.hidden = !wider;
    searchAll.querySelector('b').textContent = wider ? matches : '';
    none.querySelector('[data-reset-filters]').hidden = wider;
    none.querySelector('p').textContent = shown || wider ? '' : t.none;
    const family = directory.querySelector('[aria-pressed=true]');
    shop.querySelector('.shop-section-head').hidden = Boolean(family);
    clearSearch.hidden = !search.value;
    categoryButton.toggleAttribute('data-selected', Boolean(family));
    const refined = sort.value !== 'default' || priceFilter.value || displayFilter.value;
    refine.toggleAttribute('data-selected', refined);
    const active = filter !== 'all' || search.value || refined;
    filterState.hidden = !active || (!shown && !wider);
    resultCount.textContent = filterState.hidden ? '' : t.found + ': ' + shown;
    const values = {
      category: family?.firstChild.textContent,
      sort: sort.value !== 'default' && sort.selectedOptions[0].textContent,
      display: displayFilter.value && displayFilter.selectedOptions[0].textContent,
      price: priceFilter.value && priceFilter.selectedOptions[0].textContent,
    };
    applied.hidden = !family && !refined;
    for (const button of applied.children) {
      const value = values[button.dataset.clearFilter];
      button.hidden = !value;
      if (!value || button.textContent === value) continue;
      button.textContent = value;
      button.setAttribute('aria-label', t.remove + ': ' + value);
    }
    try {
      sessionStorage.setItem(browseKey, JSON.stringify({
        filter, search: search.value, sort: sort.value, price: priceFilter?.value, display: displayFilter.value,
      }));
    } catch {}
  }

  const filters = [...shop.querySelectorAll('[data-filter]')];
  function setFilter(next) {
    filter = filters.some(button => button.dataset.filter === next) ? next : 'all';
    displayControl.hidden = filter !== 'hw-apple';
    if (displayControl.hidden) displayFilter.value = '';
    const parent = filter.startsWith('hw-rent-') ? 'hw-rent'
      : filter.startsWith('svc-') ? 'svc'
      : filter.startsWith('hw-') && filter !== 'hw-rent' ? 'hw' : filter;
    for (const button of filters) {
      const current = categories.contains(button) ? parent : filter;
      button.setAttribute('aria-pressed', String(button.dataset.filter === current));
    }
    const active = categories.querySelector('[aria-pressed=true]');
    if (active && categories.scrollWidth > categories.clientWidth) {
      const left = active.offsetLeft - (categories.clientWidth - active.offsetWidth) / 2;
      categories.scrollTo({ left, behavior: 'instant' });
    }
  }

  const panels = [[categoryButton, directory], [refine, options]];
  function showPanel(active) {
    for (const [button, panel] of panels) {
      panel.hidden = panel !== active;
      button.setAttribute('aria-expanded', String(!panel.hidden));
    }
  }
  for (const [button, panel] of panels) {
    button.addEventListener('click', event => {
      panel.toggleAttribute('data-pointer', event.detail > 0);
      button.focus({ preventScroll: true });
      showPanel(panel.hidden ? panel : null);
    });
  }
  toolbar.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = panels.find(([, panel]) => !panel.hidden);
    if (!open) return;
    showPanel(null);
    open[0].focus();
  });
  function dismissPanels(event) {
    for (const [button, panel] of panels) {
      if (!panel.hidden && !panel.contains(event.target) && !button.contains(event.target)) showPanel(null);
    }
  }
  document.addEventListener('click', dismissPanels);
  document.addEventListener('focusin', dismissPanels);

  function browse() {
    apply();
    if (!options.hidden && getComputedStyle(options).position === 'static') return;
    // A filter changed halfway down the page should start at its first result.
    const top = shop.getBoundingClientRect().top;
    const inset = header.offsetHeight;
    if (top < inset - 1) window.scrollBy({top: top - inset, behavior: 'instant'});
  }

  function restoreBrowse() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(browseKey) || '{}') || {};
      setFilter(saved.filter === 'svc' && saved.service ? saved.service : saved.filter);
      search.value = typeof saved.search === 'string' ? saved.search.slice(0, search.maxLength) : '';
      for (const [input, value] of [[sort, saved.sort], [priceFilter, saved.price], [displayFilter, filter === 'hw-apple' ? saved.display : '']]) {
        if (input && [...input.options].some(option => option.value === value)) input.value = value;
      }
    } catch {}
  }

  function resetBrowse(keepSearch = false) {
    if (!keepSearch) search.value = '';
    sort.value = 'default';
    if (priceFilter) priceFilter.value = '';
    setFilter('all');
    showPanel(null);
    browse();
  }

  shop.addEventListener('click', event => {
    const item = event.target.closest('.shop-item');
    if (event.target.closest('[data-add]')) change(keyOf(item), 1, event.detail ? event.target.closest('[data-add]') : null);
    else if (event.target.closest('[data-inc]')) change(keyOf(item), 1);
    else if (event.target.closest('[data-dec]')) change(keyOf(item), -1);
    const opt = event.target.closest('[data-opt]');
    if (opt && item && !opt.hidden) {
      pickOpt(item, +opt.dataset.opt, opt.dataset.val);
      rememberSelection(item);
    }
    const chip = event.target.closest('[data-chip]'), pickCfg = event.target.closest('[data-pick-cfg]');
    if (chip && item) {
      // Новый чип: оставляем ту же память и SSD, если такая есть, иначе первую конфигурацию чипа.
      const list = cfgsOf(item), now = list.find(c => c.k === item.dataset.cfg);
      const same = list.filter(c => c.chip === chip.dataset.chip);
      const label = c => c.title.slice(c.title.indexOf(' · '));
      select(item, (same.find(c => label(c) === label(now)) || same[0]).k);
      rememberSelection(item);
    } else if (pickCfg && item && !pickCfg.hidden) {
      select(item, pickCfg.dataset.pickCfg);
      rememberSelection(item);
    }
    const f = event.target.closest('[data-filter]');
    if (f) {
      const previous = categories.querySelector('[aria-pressed=true]');
      setFilter(f.dataset.filter);
      const next = categories.querySelector('[aria-pressed=true]');
      if (event.detail && previous && next && next !== previous && !motion.matches && next.animate &&
          window.KeyframeEffect && 'pseudoElement' in KeyframeEffect.prototype) {
        // Follow the selected section even when the horizontal rail scrolls.
        const dx = previous.offsetLeft - next.offsetLeft;
        const scale = previous.offsetWidth / next.offsetWidth;
        next.animate([{ transform: `translateX(${dx}px) scaleX(${scale})` }, { transform: 'none' }],
          { pseudoElement: '::after', duration: 230, easing: 'cubic-bezier(.23,1,.32,1)' });
      }
      showPanel(null);
      if (directory.contains(f)) categoryButton.focus({ preventScroll: true });
      browse();
    }
    const remove = event.target.closest('[data-clear-filter]');
    if (remove) {
      const key = remove.dataset.clearFilter;
      if (key === 'category') setFilter('all');
      else if (key === 'sort') sort.value = 'default';
      else if (key === 'display') displayFilter.value = '';
      else priceFilter.value = '';
      browse();
      (key === 'category' ? categoryButton : refine).focus({ preventScroll: true });
    }
    if (event.target.closest('[data-search-all]')) {
      resetBrowse(true);
      categories.querySelector('[data-filter=all]').focus({ preventScroll: true });
    }
    if (event.target.closest('[data-reset-filters], [data-reset-catalog]')) {
      resetBrowse();
      search.focus();
    }
  });
  search.addEventListener('input', browse);
  sort.addEventListener('change', browse);
  clearSearch.addEventListener('click', () => {
    search.value = '';
    search.focus({ preventScroll: true });
    browse();
  });
  displayFilter.addEventListener('change', browse);
  priceFilter?.addEventListener('change', browse);
  document.addEventListener('devlarion:regionchange', () => {
    items.forEach(updatePrice);
    render();
  });

  let returnTo = fab;
  function openBasket(opener, pointer) {
    if (cart.open) return;
    returnTo = opener;
    cart.toggleAttribute('data-pointer', pointer);
    cart.showModal();
    fab.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('shop-locked');
  }
  fab.addEventListener('click', event => openBasket(fab, event.detail > 0));
  shop.addEventListener('shop:openbasket', event => openBasket(event.detail.opener, event.detail.pointer));
  cart.addEventListener('close', () => {
    fab.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('shop-locked');
    restoreFocus(returnTo);
    returnTo = fab;
  });
  function restoreFocus(opener) {
    const target = opener?.getClientRects().length ? opener : opener?.closest('.shop-item')?.querySelector('.shop-open') || fab;
    target.focus({ preventScroll: true });
    const bounds = target.getBoundingClientRect();
    const top = target === fab ? header.offsetHeight : toolbar.getBoundingClientRect().bottom;
    if (bounds.top < top || bounds.bottom > innerHeight) {
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
  shop.addEventListener('shop:return', event => {
    restoreFocus(event.detail);
  });
  cart.addEventListener('click', event => {
    if (event.target !== cart) return;
    const bounds = cart.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) cart.close();
  });
  $('[data-shop-close]').addEventListener('click', () => cart.close());
  $('[data-shop-return]').addEventListener('click', () => cart.close());
  clear.addEventListener('click', () => mutateBasket(() => {
    state = {};
    if (!busy) status.textContent = '';
  }));
  send.addEventListener('click', e => { if (!qty()) e.preventDefault(); });
  copy.addEventListener('click', async () => {
    if (!qty()) return;
    const text = draftText();
    try {
      await navigator.clipboard.writeText(text);
      draft.hidden = true;
      status.textContent = t.copied;
    } catch {
      draft.hidden = false;
      draft.value = text;
      draft.focus();
      draft.select();
      status.textContent = t.manualCopy;
    }
  });
  saveBtn?.addEventListener('click', async () => {
    if (busy) return;
    state = readBasket();
    if (!qty()) { status.textContent = t.empty; return; }
    const submitted = { ...state };
    const text = ['Позиции для расчёта:', ...lines()].join('\n');
    if (text.length > 3000) {
      status.textContent = t.lang === 'ru' ? 'Подборка слишком длинная. Уберите часть позиций перед отправкой.' : 'This list is too long. Remove a few items before sending it.';
      return;
    }
    busy = true;
    saveBtn.disabled = true;
    status.textContent = t.lang === 'ru' ? 'Отправляем заявку…' : 'Sending the enquiry…';
    try {
      const r = await fetch(saveBtn.dataset.shopSave, {
        method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: 'Смета по подборке из каталога', text }),
      });
      if (r.status === 401) { const a = document.createElement('a'); a.href = shop.dataset.account; a.textContent = t.open; status.replaceChildren(t.login + ' ', a); return; }
      const data = await r.json().catch(() => ({}));
      if (!r.ok || typeof data.project?.id !== 'string') {
        status.textContent = typeof data.error === 'string' && data.error ? data.error : t.attemptFailed;
        return;
      }
      document.dispatchEvent(new CustomEvent('bureau-goal', {detail: 'shop_enquiry_saved'}));
      let changed = false;
      await mutateBasket(() => {
        changed = Object.keys(state).length !== Object.keys(submitted).length
          || Object.entries(submitted).some(([id, quantity]) => state[id] !== quantity);
        if (!changed) state = {};
      });
      status.textContent = changed ? t.savedChanged : t.saved;
    } catch {
      status.textContent = t.attemptFailed;
    } finally {
      busy = false;
      saveBtn.disabled = !qty();
    }
  });

  let highlighted;
  function highlightItem() {
    let key;
    try { key = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = Object.hasOwn(byId, key) ? byId[key] : null;
    if (!target) return;
    highlighted?.classList.remove('shop-focus');
    highlighted = target;
    if (target.hidden) resetBrowse();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
    target.classList.add('shop-focus');
    setTimeout(() => target.classList.remove('shop-focus'), 2400);
  }
  // Reveal each product once. No animation for search, keyboard navigation or restored scroll.
  if ('IntersectionObserver' in window && !motion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (motion.matches || boundingClientRect.top < innerHeight * .74 || !target.animate ||
            document.activeElement.matches('input, select, :focus-visible')) continue;
        target.animate([{ opacity: .68, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
          { duration: 255, easing: 'cubic-bezier(.23,1,.32,1)' });
      }
    });
    for (const card of items) observer.observe(card);
  }
  addEventListener('hashchange', highlightItem);
  for (const el of items) {
    const id = el.dataset.id;
    const legacy = Object.keys(state).findLast(key => key.startsWith(id + ':'));
    const choice = selections[id] || legacy?.slice(id.length + 1);
    if (el.dataset.opts) {
      if (choice) el.dataset.cfg = choice;
      pickOpt(el, 0, el.dataset.cfg.split('|')[0], false);
    } else if (el.dataset.configs && choice) {
      select(el, choice, false);
    }
  }
  restoreBrowse();
  items.forEach(updatePrice);
  render();
  apply();
  highlightItem();
})();

// Сторителлинг: кадры меняются, пока листаете шаги.
(() => {
  const story = document.querySelector('[data-story]');
  if (!story) return;
  const frames = [...story.querySelectorAll('.story-frame')], steps = [...story.querySelectorAll('.story-step')];
  const num = story.querySelector('[data-story-n]'), stage = story.querySelector('.story-stage');
  function show(i) {
    frames.forEach((f, n) => f.classList.toggle('is-on', n === i));
    steps.forEach((s, n) => s.classList.toggle('is-on', n === i));
    stage.style.setProperty('--p', (i + 1) / steps.length);
    if (num) num.textContent = String(i + 1).padStart(2, '0');
  }
  show(0);
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) show(+e.target.dataset.step);
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => io.observe(s));
})();

// Калькулятор: память модели с учётом квантизации, контекста и пользователей; варианты железа с количеством и ценой.
(() => {
  const box = document.querySelector('[data-gpucalc]');
  if (!box) return;
  const ru = box.dataset.lang === 'ru';
  const locale = document.documentElement.lang || 'en-GB';
  const text = (russian, english, values = {}) => {
    const message = ru ? russian : globalThis.devlarionTranslate?.(english) ?? english;
    return message.replace(/\{(\w+)\}/g, (token, key) => values[key] ?? token);
  };
  const f = n => Math.round(n).toLocaleString(locale);
  const gb = n => text('{memory} ГБ', '{memory} GB', {
    memory: n < 10 ? n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : f(n),
  });
  // Catalogue ID, name, memory per unit, price per unit and illustrative grouping limit.
  const options = [
    ['rtx5090-ws', text('ИИ-станция RTX 5090', 'RTX 5090 workstation'), 32, 1490000, 1, 'buy'],
    ['dgx-spark', 'DGX Spark', 128, 939000, 2, 'buy'],
    ['rtx-pro-ws', text('Станция RTX PRO 6000', 'RTX PRO 6000 workstation'), 96, 3150000, 1, 'buy'],
    ['rtx-pro-server', text('Сервер 4× RTX PRO 6000', '4× RTX PRO 6000 server'), 384, 12300000, 4, 'buy'],
    ['hgx-h200', 'HGX 8× H200', 1128, 68900000, 4, 'buy'],
    ['rent-h100', text('Аренда H100 80 ГБ', 'Rent H100 80 GB'), 80, 640 * 720, 16, 'rent'],
    ['rent-h200', text('Аренда H200 141 ГБ', 'Rent H200 141 GB'), 141, 770 * 720, 16, 'rent'],
  ];
  const singleMemory = new Set(['rtx5090-ws', 'dgx-spark', 'rtx-pro-ws']);
  const form = box.querySelector('form');
  const $ = s => box.querySelector(s);
  function need(p, q, ctx, users) {
    const w = p * q;
    const k = users * (ctx / 8192) * 0.035 * p * Math.min(1, q);
    const o = (w + k) * 0.1;
    return { w, k, o, total: w + k + o };
  }
  function calc() {
    const d = new FormData(form);
    const p = +d.get('m'), q = +d.get('q'), ctx = +d.get('c'), users = +d.get('u');
    const r = need(p, q, ctx, users);
    $('[data-u]').textContent = users;
    $('[data-mem]').textContent = gb(r.total);
    const sum = r.total || 1;
    let offset = 0;
    for (const bar of box.querySelectorAll('[data-bar]')) {
      const fraction = r[bar.dataset.bar] / sum;
      bar.style.transform = `translateX(${offset * 100}%) scaleX(${fraction})`;
      offset += fraction;
    }
    const bytes = text(q === 1 ? '{n} байт' : '{n} байта', q === 1 ? '{n} byte' : '{n} bytes', { n: q.toLocaleString(locale) });
    $('[data-why]').textContent = text(
      'Веса: {weights} ({parameters} млрд × {bytes}) · кэш контекста: {cache} · запас: {margin}',
      'Weights: {weights} ({parameters}B × {bytes}) · context cache: {cache} · margin: {margin}',
      { weights: gb(r.w), parameters: f(p), bytes, cache: gb(r.k), margin: gb(r.o) },
    );
    $('[data-matrix]').replaceChildren(...[[2, 'FP16'], [1, 'FP8'], [0.55, text('4 бита', '4 bit')]].map(([qq, label]) => {
      const el = document.createElement('div');
      el.className = 'calc-cell' + (qq === q ? ' is-on' : '');
      el.innerHTML = '<span></span><b></b>';
      el.firstChild.textContent = label; el.lastChild.textContent = gb(need(p, qq, ctx, users).total);
      return el;
    }));
    let best = null;
    const rows = options.map(([id, name, mem, price, max, kind]) => {
      const units = Math.ceil(r.total / (mem * 0.9));
      const ok = units <= max;
      const cost = units * price;
      if (ok && units === 1 && singleMemory.has(id) && (!best || cost < best.cost)) best = { id, cost };
      return { id, name, mem, units, ok, cost, kind };
    });
    $('[data-options]').replaceChildren(...[{ head: true }, ...rows].map(o => {
      const row = document.createElement('div');
      const featured = !o.head && best?.id === o.id;
      row.className = 'calc-row' + (o.head ? ' calc-head' : '') + (!o.head && !o.ok ? ' is-no' : '') + (featured ? ' is-best' : '');
      row.setAttribute('role', 'row');
      const cells = o.head
        ? [text('Вариант', 'Option'), text('Память', 'Memory'), text('Количество', 'Units needed'), text('Стоимость', 'Cost')]
        : [o.name, text('{memory} на устройство', '{memory} each', { memory: gb(o.mem) }),
           o.ok ? text('{units} шт.', o.units === 1 ? '{units} unit' : '{units} units', { units: f(o.units) }) : text('Нужен кластер', 'Cluster required'),
           !o.ok ? '—' : window.devlarionRegion?.code === 'other' ? text('По запросу', 'On request')
             : o.kind === 'rent' ? text('от {amount}/мес.', 'from {amount}/month', { amount: formatShopPrice(o.cost) })
               : text('от {amount}', 'from {amount}', { amount: formatShopPrice(o.cost) })];
      cells.forEach((c, i) => {
        const cell = document.createElement('span');
        cell.setAttribute('role', o.head ? 'columnheader' : i ? 'cell' : 'rowheader');
        if (o.head || i) {
          cell.textContent = c;
        } else {
          const link = document.createElement('a');
          link.href = (box.dataset.calcShop || '/shop/') + '#' + o.id;
          link.textContent = c;
          cell.append(link);
          if (featured) {
            const badge = document.createElement('small');
            badge.className = 'calc-estimate';
            badge.textContent = text('Минимум для одного устройства', 'Lowest single-device estimate');
            cell.append(badge);
          }
        }
        row.append(cell);
      });
      return row;
    }));
    const contact = $('[data-calc-contact]');
    if (contact) {
      const url = new URL(contact.href);
      const model = form.m.selectedOptions[0].textContent, quant = form.q.selectedOptions[0].textContent.split(' — ')[0];
      const message = text(
        'Здравствуйте! Хочу обсудить подбор оборудования для {model}, {quant}. Пользователей одновременно — {users}. Оценка памяти — {memory}.',
        'Hello! I’d like advice on hardware for {model}, {quant}. Concurrent users: {users}. Estimated memory: {memory}.',
        { model, quant, users, memory: gb(r.total) },
      );
      url.searchParams.set('text', message);
      $('[data-calc-link]').href = url.href;
    }
  }
  form.addEventListener('input', event => {
    box.classList.toggle('animate-bars', event.target.tagName === 'SELECT' && !event.target.matches(':focus-visible'));
    calc();
  });
  document.addEventListener('devlarion:regionchange', calc);
  calc();
})();

// Кадры «Вычислений» подстраиваются под выбранную тему сайта.
(() => {
  const story = document.querySelector('[data-story]');
  if (!story) return;
  const names = ['spark', 'server', 'rack', 'park'];
  const base = story.querySelector('.story-frame img').src.replace(/\/photos\/.*$/, '/photos/');
  const themeOf = () => {
    const t = document.documentElement.dataset.theme;
    if (t === 'copper') return 'copper-light';
    if (t === 'midnight' || t === 'sage' || t === 'bordeaux') return t;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'copper-light';
  };
  const probe = new Map();
  async function apply() {
    const theme = themeOf();
    const first = base + 'themes/' + theme + '/frame-1-spark.jpg';
    if (!probe.has(theme)) probe.set(theme, await fetch(first, { method: 'HEAD' }).then(r => r.ok, () => false));
    const ok = probe.get(theme);
    story.querySelectorAll('.story-frame').forEach((f, i) => {
      const img = f.querySelector('img'), src = f.querySelector('source');
      const name = ['frame-1-spark', 'frame-2-server', 'frame-3-rack', 'frame-4-park'][i];
      const dir = ok ? 'themes/' + theme + '/' : '';
      img.src = base + dir + name + '.jpg';
      if (src) src.srcset = `${base}${dir}${name}-960.jpg 960w, ${base}${dir}${name}.jpg 1672w`;
    });
  }
  apply();
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', apply);
})();


// Карточка товара: окно с галереей, описанием и характеристиками.
(() => {
  const shop = document.querySelector('[data-shop]');
  if (!shop) return;
  const labels = JSON.parse(shop.dataset.labels);
  let dlg, items = [], idx = 0, current = null, trigger = null;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'pd';
    dlg.setAttribute('aria-labelledby', 'shop-product-title');
    dlg.innerHTML = `<button type="button" class="pd-close" aria-label="${labels.close}">×</button><div class="pd-card">
      <div class="pd-gallery"><div class="pd-main"><img alt=""><span class="pd-credit"></span><button type="button" class="pd-nav pd-prev" aria-label="${labels.prev}"></button><button type="button" class="pd-nav pd-next" aria-label="${labels.next}"></button></div><div class="pd-thumbs"></div></div>
      <div class="pd-info">
        <h2 class="pd-title" id="shop-product-title"></h2>
        <p class="pd-text"></p>
        <div class="pd-config"></div>
        <details class="shop-more pd-detail"><summary>${labels.specs}</summary>
          <ul class="shop-specs pd-specs"></ul><dl class="pd-more"></dl>
        </details>
        <div class="pd-order">
          <div class="pd-price" aria-live="polite"></div>
          <div class="pd-actions"></div>
          <p class="pd-status" role="status" hidden></p>
        </div>
      </div></div>`;
    document.body.append(dlg);
    dlg.querySelector('.pd-close').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) {
        shop.dispatchEvent(new CustomEvent('shop:return', { detail: trigger }));
      }
    });
    dlg.querySelector('.pd-prev').onclick = e => show(idx - 1, e.detail > 0);
    dlg.querySelector('.pd-next').onclick = e => show(idx + 1, e.detail > 0);
    dlg.addEventListener('keydown', e => {
      if (!e.target.closest('.pd-gallery')) return;
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      show(idx + (e.key === 'ArrowLeft' ? -1 : 1), false);
      if (e.target.closest('.pd-thumbs')) dlg.querySelector('.pd-thumbs [aria-current=true]').focus({ preventScroll: true });
    });
    let x0 = null;
    const main = dlg.querySelector('.pd-main');
    main.querySelector('img').draggable = false;
    main.addEventListener('pointerdown', e => { x0 = e.target.closest('button') ? null : e.clientX; });
    main.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) show(idx + (e.clientX < x0 ? 1 : -1)); x0 = null; });
    main.addEventListener('pointercancel', () => { x0 = null; });
    const config = dlg.querySelector('.pd-config');
    config.addEventListener('click', event => {
      const picked = event.target.closest('button');
      const index = [...config.querySelectorAll('button')].indexOf(picked);
      if (index < 0) return;
      current.querySelectorAll('.shop-config button')[index]?.click();
      syncConfig();
    });
    document.addEventListener('devlarion:regionchange', () => { if (dlg.open) syncConfig(); });
    shop.addEventListener('shop:basketchange', () => { if (dlg.open) syncBasket(); });
  }
  function show(i, animate = true) {
    if (!items.length) return;
    const direction = Math.sign(i - idx);
    idx = (i + items.length) % items.length;
    const img = dlg.querySelector('.pd-main img');
    img.src = items[idx][0]; img.alt = current.dataset.title;
    img.getAnimations?.().forEach(animation => animation.cancel());
    if (animate && direction && !matchMedia('(prefers-reduced-motion: reduce)').matches && img.animate) {
      img.animate([{ opacity:.55, transform:`translateX(${direction * 4}%)` }, { opacity:1, transform:'none' }],
        {duration:180, easing:'cubic-bezier(.23,1,.32,1)'});
    }
    const manufacturer = items[idx][1];
    dlg.querySelector('.pd-credit').textContent = manufacturer ? (labels.photo + ' ') + manufacturer : (labels.illustration);
    const rail = dlg.querySelector('.pd-thumbs');
    Array.from(rail.children).forEach((button, n) => button.setAttribute('aria-current', String(n === idx)));
    const active = rail.children[idx];
    if (rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({ left: active.offsetLeft + (active.offsetWidth - rail.clientWidth) / 2, behavior: 'instant' });
    }
  }
  function syncBasket() {
    const count = Number(current.querySelector('[data-count]').textContent);
    const add = dlg.querySelector('[data-pd-add]');
    const limit = count >= 99;
    add.setAttribute('aria-disabled', String(limit));
    add.textContent = limit ? (labels.limit)
      : count ? (labels.again) : (labels.add);
    const basket = dlg.querySelector('[data-view-basket]');
    basket.hidden = !current.hasAttribute('data-in-cart');
    const status = dlg.querySelector('.pd-status');
    status.hidden = !count;
    status.textContent = count ? (labels.added + ': ') + count : '';
  }

  function syncConfig() {
    dlg.querySelector('.pd-title').textContent = current.querySelector('.shop-open').textContent;
    dlg.querySelector('.pd-main img').alt = current.dataset.title;
    const sourceButtons = current.querySelectorAll('.shop-config button');
    dlg.querySelectorAll('.pd-config button').forEach((button, i) => {
      button.hidden = sourceButtons[i].hidden;
      button.setAttribute('aria-pressed', sourceButtons[i].getAttribute('aria-pressed'));
    });
    const note = dlg.querySelector('.pd-config [data-chip-note]');
    if (note) note.textContent = current.querySelector('.shop-config [data-chip-note]').textContent;
    const displaySize = dlg.querySelector('.pd-config [data-display-size]');
    if (displaySize) displaySize.textContent = current.querySelector('[data-display-size]').textContent;
    const price = [...current.querySelectorAll('.shop-foot .audience-price:not([hidden]), .shop-foot .shop-market:not([hidden])')];
    dlg.querySelector('.pd-price').replaceChildren(...price.map(el => el.cloneNode(true)));
    syncBasket();
  }

  function open(card, opener, pointer) {
    if (!dlg) build();
    current = card;
    trigger = opener.matches('button') ? opener : card.querySelector('[data-open-product]');
    items = JSON.parse(card.dataset.gallery || '[]');
    dlg.querySelector('.pd-text').textContent = card.querySelector('.shop-text')?.textContent || '';
    dlg.querySelector('.pd-detail').open = false;
    dlg.querySelector('.pd-specs').replaceChildren(...[...card.querySelectorAll('.shop-specs > li')].map(el => el.cloneNode(true)));
    dlg.querySelector('.pd-more').replaceChildren(...[...card.querySelectorAll('.shop-more dl > div')].map(el => el.cloneNode(true)));
    const config = card.querySelector('.shop-config');
    dlg.querySelector('.pd-config').replaceChildren(...(config ? [config.cloneNode(true)] : []));
    const actions = dlg.querySelector('.pd-actions');
    actions.replaceChildren();
    const add = document.createElement('button'); add.type = 'button'; add.className = 'button'; add.dataset.pdAdd = '';
    add.onclick = () => {
      if (add.getAttribute('aria-disabled') === 'true') return;
      card.querySelector(card.hasAttribute('data-in-cart') ? '[data-inc]' : '[data-add]')?.click();
    };
    const basket = document.createElement('button');
    basket.type = 'button';
    basket.className = 'ghost';
    basket.dataset.viewBasket = '';
    basket.textContent = labels.basket;
    basket.onclick = event => {
      dlg.close();
      shop.dispatchEvent(new CustomEvent('shop:openbasket', { detail: { opener: trigger, pointer: event.detail > 0 } }));
    };
    actions.append(add, basket);
    const m3d = card.querySelector('[data-open3d]');
    if (m3d) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ghost';
      button.textContent = m3d.textContent;
      button.onclick = () => {
        dlg.close();
        m3d.click();
        document.querySelector('.v3d-dialog[open]')?.addEventListener('close', () => {
          card.querySelector('.shop-open')?.focus({ preventScroll: true });
        }, { once: true });
      };
      actions.append(button);
    }
    const thumbs = dlg.querySelector('.pd-thumbs');
    thumbs.replaceChildren(...items.map((it, n) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', labels.image + ' ' + (n + 1) + ' / ' + items.length);
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.src = it[0];
      button.append(image);
      button.onclick = event => show(n, event.detail > 0);
      return button;
    }));
    dlg.querySelectorAll('.pd-nav').forEach(b => { b.hidden = items.length < 2; });
    thumbs.hidden = items.length < 2;
    dlg.toggleAttribute('data-pointer', pointer);
    dlg.showModal();
    dlg.scrollTop = 0;
    show(0, false);
    syncConfig();
  }
  shop.addEventListener('click', e => {
    const t = e.target.closest('[data-open-product], .shop-art');
    if (!t) return;
    const card = t.closest('.shop-item');
    if (card?.dataset.gallery) open(card, t, e.detail > 0);
  });
})();
