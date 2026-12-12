(() => {
  'use strict';

  const root = document.querySelector('[data-gm-app]');
  if (!root) return;

  const { catalog, engine, icons, createCanvas, createPanel, t: translate, example: exampleFor } = window.DevlarionGM;
  const locale = document.documentElement.lang;
  const lang = locale === 'ru' ? 'ru' : 'en';
  const t = (key, values) => translate(key, lang, values);
  const fromEnglish = text => window.devlarionTranslate?.(text) ?? text;
  const find = selector => root.querySelector(selector);
  const action = name => find(`[data-gm-action="${name}"]`);
  const fromJSON = id => JSON.parse(document.getElementById(id).textContent);
  const pricing = fromJSON('gm-pricing');
  const config = fromJSON('gm-config');
  const exchangeRates = fromJSON('gm-fx');
  const variants = ['now', 'base', 'boost', 'auto'];
  const mapsKey = 'devlarion-growth-maps';
  const activeKey = 'devlarion-growth-map-active';
  const format = 'devlarion.growthmap';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = find('[data-gm-stage]');
  const guide = find('[data-gm-guide]');
  const actions = find('[data-gm-actions]');
  const importField = find('[data-gm-import]');
  const shareField = find('[data-gm-share-field]');
  const shareDialog = find('[data-gm-share-dialog]');
  const shareUrlField = find('[data-gm-map-url]');
  const shareStatus = find('[data-gm-share-status]');
  const shareNote = find('[data-gm-share-note]');
  const shareFile = find('[data-gm-share-file]');
  const shareCopy = action('copy-map-link');
  const shareSend = action('send-map-link');
  const feedback = find('[data-gm-feedback]');
  const status = find('[data-gm-status]');
  const portalLink = find('[data-gm-portal]');
  const pdfDialog = find('[data-gm-pdf-dialog]');
  const pdfStatus = find('[data-gm-pdf-status]');
  const pdfSave = document.createElement('a');
  pdfSave.className = 'button';
  pdfSave.dataset.gmPdfSave = '';
  pdfSave.append(find('[data-gm-pdf-template]').content.cloneNode(true));
  const pdfLabel = pdfSave.querySelector('[data-gm-pdf-label]');
  const pdfFormats = find('[data-gm-pdf-formats]');
  const fileLimit = 400000;
  const sessionGoals = new Set();
  function demoFor(id) {
    const local = exampleFor(locale, id);
    const rate = local && exchangeRates[local.brief.currency]?.rate;
    const brief = rate > 0
      ? { ...local.brief, check: local.brief.check / rate }
      : { ...engine.parseText(t('auto.example' + id + '.text'), catalog, lang).brief, name: t('auto.example' + id + '.label') };
    const now = { key: 'now', nodes: [], edges: [] };
    return { id, brief, economy: engine.economy(brief, now, catalog) };
  }
  let demo = demoFor(4);
  const toolIcons = {
    undo: 'undo', redo: 'redo', layout: 'layout', fit: 'fit',
    minus: 'minus', plus: 'plus', '3d': 'cube', list: 'list',
  };
  for (const [name, icon] of Object.entries(toolIcons)) action(name).innerHTML = icons[icon];

  let doc = null;
  let pending = null;
  let phase = 'choose';
  let source = 'manual';
  let draft = {};
  let detected = [];
  let step = 1;
  let tab = 'compare';
  let selected = '';
  let volume = false;
  let listBeforeVolume = false;
  let list = false;
  let example = false;
  let shared = false;
  let comparison;
  let historyByVariant = {};
  let description = '';
  // Keep the author's draft in memory while they compare examples.
  let savedDescription;
  let activeSample = 0;
  let parseFailed = false;
  let aiFailed = false;
  let parseRequest = 0;
  let saveTimer, economyTimer;
  let storageWarned = false;

  // Optional AI layer (content/site.json → growthMap.ai = "on" + endpoint). Every failure falls back to the local engine.
  const aiBase = String(config.endpoint || '').replace(/\/+$/, '');
  const aiOn = config.ai === 'on' && /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$))/.test(aiBase);
  const aiPref = (key, fallback) => { try { const v = sessionStorage.getItem(key); return v === null ? fallback : v === '1'; } catch { return fallback; } };
  const aiSave = (key, value) => { try { sessionStorage.setItem(key, value ? '1' : '0'); } catch {} };
  let aiConsent = aiPref('devlarion-gm-ai', false);
  let aiTextConsent = aiPref('devlarion-gm-ai-text', false);
  let aiPending = false;
  let lastAdvice = null;
  let pendingPlanKey = null;
  let aiAbort = null;
  let captchaScript;
  function loadCaptcha() {
    if (window.ddgcaptcha) return Promise.resolve(window.ddgcaptcha);
    captchaScript ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(fail, 10000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        captchaScript = undefined;
        reject(new Error('captcha script unavailable'));
      }
      script.async = true;
      script.src = 'https://captcha.ddos-guard.net/static/api.js?render=explicit&hl=' + (lang === 'en' ? 'en' : 'ru');
      script.onload = () => {
        if (!window.ddgcaptcha) return fail();
        clearTimeout(timer);
        resolve(window.ddgcaptcha);
      };
      script.onerror = fail;
      document.head.append(script);
    });
    return captchaScript;
  }

  function captchaToken(siteKey, signal) {
    signal.throwIfAborted();
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = 'gm-captcha-overlay';
      overlay.innerHTML = '<section class="gm-dialog gm-captcha" role="dialog" aria-modal="true" aria-labelledby="gm-captcha-title">' +
        '<h2 id="gm-captcha-title"></h2><div id="gm-captcha-widget"></div><p role="status"></p>' +
        '<button type="button" class="button"></button></section>';
      overlay.querySelector('h2').textContent = lang === 'en' ? fromEnglish('Verify to use AI') : 'Пройдите проверку для работы с ИИ';
      const status = overlay.querySelector('p');
      status.textContent = lang === 'en' ? fromEnglish('Loading verification…') : 'Загружаем проверку…';
      const cancel = overlay.querySelector('button');
      cancel.textContent = lang === 'en' ? fromEnglish('Continue without AI') : 'Продолжить без ИИ';
      const focus = document.activeElement;
      const wasInert = root.inert;
      const resumeAssembly = canvas.pauseAssembly();
      let widget;

      function finish(token) {
        if (!overlay.isConnected) return;
        signal.removeEventListener('abort', abort);
        if (widget !== undefined) window.ddgcaptcha.remove(widget);
        overlay.remove();
        root.inert = wasInert;
        resumeAssembly?.();
        if (focus instanceof HTMLElement && focus.isConnected) focus.focus({ preventScroll: true });
        resolve(token);
      }
      function abort() { finish(); }
      signal.addEventListener('abort', abort, { once: true });
      cancel.addEventListener('click', abort);
      overlay.addEventListener('keydown', event => { if (event.key === 'Escape') abort(); });
      root.inert = true;
      document.body.append(overlay);
      cancel.focus();
      loadCaptcha().then(api => api.ready(() => {
        if (!overlay.isConnected) return;
        widget = api.render('#gm-captcha-widget', { sitekey: siteKey, callback: finish }, false);
        status.textContent = '';
      })).catch(() => {
        status.textContent = lang === 'en' ? fromEnglish('Verification is unavailable.') : 'Проверка недоступна.';
      });
    });
  }

  async function aiCall(path, body, timeout = 39500) {
    aiAbort?.abort();
    const controller = aiAbort = new AbortController();
    const requestBody = JSON.stringify(body);
    async function send(token) {
      const headers = { 'content-type': 'application/json' };
      if (token) headers['x-studio-captcha'] = token;
      const timer = setTimeout(() => controller.abort(), timeout);
      try {
        const response = await fetch(aiBase + path, {
          method: 'POST', headers, body: requestBody, signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        return { response, data };
      } finally {
        clearTimeout(timer);
      }
    }
    try {
      let { response, data } = await send();
      if (response.status === 403 && data?.code === 'captcha_required' && typeof data.siteKey === 'string' && data.siteKey) {
        const token = await captchaToken(data.siteKey, controller.signal);
        if (!token) throw new DOMException('Verification cancelled', 'AbortError');
        ({ response, data } = await send(token));
      }
      if (!response.ok || !data) throw Object.assign(new Error('http ' + response.status), { status: response.status });
      return data;
    } finally {
      if (aiAbort === controller) aiAbort = null;
    }
  }
  // The model advises on the journey. Keep amounts, margins and order counts in the calculator.
  const briefFields = ['signals', 'category', 'niche', 'nicheCustom', 'models', 'items', 'cycle', 'size',
    'sources', 'mainSource', 'intake', 'payment', 'pains', 'wishes', 'timing'];
  const publicBrief = brief => Object.fromEntries(briefFields.filter(key => brief[key] !== undefined && brief[key] !== null && brief[key] !== '')
    .map(key => [key, brief[key]]));
  function cleanAiBrief(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const ids = rows => new Set(rows.map(row => row.id));
    const lists = {
      models: ids(catalog.models), sources: ids(catalog.sources), intake: ids(catalog.intake), payment: ids(catalog.payment),
      pains: ids(catalog.pains), wishes: ids(catalog.wishes),
    };
    const out = {};
    for (const [key, allowed] of Object.entries(lists)) {
      if (Array.isArray(raw[key])) out[key] = [...new Set(raw[key].filter(id => allowed.has(id)))].slice(0, key === 'pains' ? 3 : 12);
      if (!out[key]?.length) delete out[key];
    }
    if (Array.isArray(raw.signals)) out.signals = engine.businessSignals(raw.signals);
    const category = catalog.categoryById[raw.category];
    if (category) {
      out.category = category.id;
      if (category.niches.some(item => item.id === raw.niche)) out.niche = raw.niche;
    }
    if (lists.sources.has(raw.mainSource)) out.mainSource = raw.mainSource;
    if (Number.isFinite(raw.check) && raw.check > 0 && raw.check <= 1e9) out.check = raw.check;
    if (Number.isFinite(raw.leads) && raw.leads >= 0 && raw.leads <= 1e9) out.leads = Math.round(raw.leads);
    if (Number.isInteger(raw.revenueBand) && raw.revenueBand >= 0 && raw.revenueBand <= 4) out.revenueBand = raw.revenueBand;
    if (Number.isInteger(raw.repeatBand) && raw.repeatBand >= 0 && raw.repeatBand <= 2) out.repeatBand = raw.repeatBand;
    if (['solo', 'team', 'mid', 'large'].includes(raw.size)) out.size = raw.size;
    if (['day', 'week', 'month', 'long'].includes(raw.cycle)) out.cycle = raw.cycle;
    if (Array.isArray(raw.items)) out.items = raw.items.filter(item => typeof item === 'string').map(item => item.trim().slice(0, 60)).filter(Boolean).slice(0, 12);
    if (typeof raw.currency === 'string' && /^[A-Z]{3}$/.test(raw.currency)) out.currency = raw.currency;
    return out;
  }
  function publicLocationMetrics(locations) {
    const report = engine.locationSummary?.(locations);
    if (!report?.locations.length) return undefined;
    const points = report.locations.map((point, index) => ({
      point: index + 1,
      visits: point.visits,
      sales: point.sales,
      averageCheck: point.averageCheck,
      campaignTotals: { spend: point.spend, reach: point.reach, leads: point.leads },
      campaigns: point.campaigns.map(({ channel, spend, reach, leads }) => ({ channel, spend, reach, leads })),
    }));
    return { totals: report.totals, coverage: report.coverage, points };
  }

  function analyzePayload(generated, previous) {
    const data = generated.brief;
    const brief = publicBrief(data);
    const outcome = value => value == null ? 'unknown' : value <= 0 ? 'none' : value >= 100 ? 'all' : 'some';
    brief.flow = {
      traffic: !data.filled.leads && !data.locationFacts ? 'unknown' : data.leads ? 'some' : 'none',
      lost: outcome(data.dropPct),
      paid: outcome(data.closePct ?? (data.locationFacts?.conversion != null ? data.locationFacts.conversion * 100 : null)),
    };
    brief.estimatedFields = Object.keys(brief.flow).filter(field => brief.flow[field] === 'unknown');
    brief.locationMetrics = publicLocationMetrics(generated.brief.locations);
    if (previous && brief.locationMetrics &&
        JSON.stringify(previous.brief.locations) !== JSON.stringify(generated.brief.locations)) {
      brief.refinement = {
        previousBrief: publicBrief(previous.brief),
        previousTotals: engine.locationSummary?.(previous.brief.locations)?.totals,
        previousAnalysis: previous.ai ? { headline: previous.ai.headline, reasons: previous.ai.reasons } : undefined,
      };
    }
    const payload = {
      lang: locale, brief,
      variants: { now: [...new Set(generated.variants.now.nodes.map(node => node.block))] },
    };
    if (brief.locationMetrics && new TextEncoder().encode(JSON.stringify(payload)).byteLength > 19000) {
      brief.locationMetrics.points = brief.locationMetrics.points.map(({ campaigns, ...point }) => point);
    }
    return payload;
  }
  function applyAi(generated, result) {
    if (!result || typeof result !== 'object' || !result.variants) return;
    const blockOk = id => catalog.byId[id] && (catalog.byId[id].tier > 0 || catalog.byId[id].stage === 'traffic');
    const sets = {};
    for (const key of ['base', 'boost', 'auto']) {
      const current = generated.variants[key].nodes.map(node => node.block);
      const change = result.variants[key] || {};
      const remove = new Set((Array.isArray(change.remove) ? change.remove : []).slice(0, 6));
      const add = (Array.isArray(change.add) ? change.add : []).filter(blockOk).slice(0, 6);
      sets[key] = [...current.filter(id => !remove.has(id)), ...add];
    }
    const changes = ['base', 'boost', 'auto'].some(key => result.variants[key]?.add?.length || result.variants[key]?.remove?.length);
    const rebuilt = changes ? engine.rebuild(generated.brief, generated.variants, sets, catalog) : generated.variants;
    const ai = engine.sanitizeAi({
      headline: result.headline, reasons: result.reasons, gaps: result.gaps, objections: result.objections,
      pitch: Object.fromEntries(['base', 'boost', 'auto'].map(key => [key, result.variants[key]?.pitch])),
      notes: Object.assign({}, ...['base', 'boost', 'auto'].map(key => result.variants[key]?.notes || {})),
    }, catalog);
    if (!ai?.reasons.length) return;
    for (const key of ['base', 'boost', 'auto']) {
      if (generated.variants[key].edited || key === generated.active || (!changes && !Object.keys(ai.notes).length)) continue;
      generated.variants[key] = { ...rebuilt[key], nodes: rebuilt[key].nodes.map(node => ({ ...node, note: ai.notes[node.block] || '' })) };
    }
    generated.ai = ai;
    generated.source = 'ai';
  }

  function money(rubles) {
    const region = window.devlarionRegion;
    const currency = region?.currency ?? 'RUB';
    const amount = Number(rubles) * (region?.rate ?? 1);
    const formatted = new Intl.NumberFormat(locale, {
      currency, style: 'currency', maximumFractionDigits: 0,
    }).format(amount);
    return (currency === 'RUB' ? '' : '≈ ') + formatted;
  }

  const canvas = createCanvas(stage, { lang, catalog, t });
  const panel = createPanel(root, { lang, catalog, t, money, config, pricing });

  function goal(name, once = false) {
    const event = 'growthmap_' + name;
    if (once) {
      try {
        if (sessionStorage.getItem(event) === '1') return;
        sessionStorage.setItem(event, '1');
      } catch {
        if (sessionGoals.has(event)) return;
        sessionGoals.add(event);
      }
    }
    document.dispatchEvent(new CustomEvent('bureau-goal', { detail: event }));
  }

  function notify(key, { portal = false, link = '' } = {}) {
    feedback.hidden = !key;
    status.textContent = key ? t(key) : '';
    portalLink.hidden = !portal;
    shareField.hidden = !link;
    shareField.value = link;
    if (link) {
      shareField.focus();
      shareField.select();
    }
  }

  function storageUnavailable() {
    if (storageWarned) return;
    storageWarned = true;
    notify('act.storage.off');
  }

  function storedMaps() {
    try {
      const records = JSON.parse(localStorage.getItem(mapsKey) ?? '[]');
      return Array.isArray(records) ? records.filter(item => item?.format === format) : [];
    } catch {
      return [];
    }
  }

  function saveNow() {
    if (!doc || example || shared) return false;
    clearTimeout(saveTimer);
    saveTimer = undefined;
    try {
      const existing = storedMaps().filter(record => record.id !== doc.id);
      localStorage.setItem(mapsKey, JSON.stringify([doc, ...existing].slice(0, 10)));
      localStorage.setItem(activeKey, doc.id);
      return true;
    } catch {
      storageUnavailable();
      return false;
    }
  }

  function scheduleSave() {
    if (!doc || example || shared) return;
    doc.updatedAt = new Date().toISOString();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 600);
  }

  function revise() {
    comparison = doc && engine.compare(doc.brief, doc.variants, catalog, { lang, money, pricing });
  }

  function variantHistory() {
    return historyByVariant[doc.active] ??= { past: [], future: [] };
  }

  const displayName = record => record?.brief?.name || t('act.nameFallback');
  const readOnly = () => volume;

  const overview = find('[data-gm-overview]');
  const verdictBox = root.querySelector('[data-gm-verdict]');
  let lastPlan = '', lastOverview = '';
  function renderVerdict() {
    verdictBox.hidden = phase !== 'map' || !doc || !comparison;
    overview.hidden = verdictBox.hidden;
    if (verdictBox.hidden) {
      overview.replaceChildren();
      lastOverview = '';
      verdictBox.replaceChildren();
      lastPlan = '';
      return;
    }
    const summary = panel.overviewHtml();
    if (summary !== lastOverview) {
      const current = overview.contains(document.activeElement) && document.activeElement;
      overview.innerHTML = lastOverview = summary;
      if (current) overview.querySelector(current.id ? '#gm-route-title' : '[data-gm-action="plan"]')?.focus({ preventScroll: true });
    }
    const html = panel.planHtml();
    if (html === lastPlan) return;
    const expanded = verdictBox.querySelector('details')?.open;
    const retained = verdictBox.querySelector('[data-gm-retained]')?.value;
    const focused = verdictBox.contains(document.activeElement) && document.activeElement;
    const previousVariant = focused?.dataset?.gmVariant;
    verdictBox.innerHTML = lastPlan = html;
    if (expanded) verdictBox.querySelector('details').open = true;
    const control = verdictBox.querySelector('[data-gm-retained]');
    if (control && retained != null) {
      control.value = retained;
      control.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (focused) {
      const selector = previousVariant ? '[data-gm-variant="' + previousVariant + '"]' :
        focused.matches('summary') ? 'summary' : focused.matches('input') ? 'input' :
        focused.id === 'gm-steps-title' ? '#gm-steps-title' : focused.dataset.gmAction ? '[data-gm-action="' + focused.dataset.gmAction + '"]' : '#gm-result-title';
      verdictBox.querySelector(selector)?.focus({ preventScroll: true });
    }
  }

  verdictBox.addEventListener('input', event => {
    if (!event.target.matches('[data-gm-retained]') || !comparison) return;
    const n = event.target.valueAsNumber;
    const total = Number(event.target.max);
    const box = event.target.closest('.gm-sensitivity');
    const label = doc.brief.actual ? t('actual.return', { n: n.toLocaleString(locale), total: total.toLocaleString(locale) }) :
      t('fast.saved', { n });
    box.querySelector('label').textContent = label;
    box.querySelector('output').textContent = money(comparison.economies.now.leaking * n / total);
    event.target.style.setProperty('--share', n / total * 100 + '%');
    event.target.setAttribute('aria-valuetext', doc.brief.actual ? label : n + '%');
  });

  function refreshPanel() {
    const variant = doc?.variants[doc.active];
    panel.render({
      phase, brief: phase === 'map' ? doc.brief : draft, draft, detected, source, step, tab,
      variant, variants: doc?.variants, comparison, selected, readOnly: readOnly(),
      briefDirty: Boolean(doc && JSON.stringify(draft) !== JSON.stringify(editableBrief(doc.brief))),
      example, shared, resumeName: displayName(pending), description, activeSample, canRestore: Boolean(savedDescription), sample: demo.economy, sampleId: demo.id, sampleVisits: !!engine.profileFor(demo.brief), parseFailed, aiFailed, ai: phase === 'map' ? doc?.ai : undefined,
      aiOn, aiConsent, aiTextConsent, aiPending: aiPending && (phase === 'map' || !pendingPlanKey),
    });
    renderVerdict();
  }

  function render({ animate = false, fit = false, canvasOnly = false, assemble = false } = {}) {
    root.dataset.phase = phase;
    const isMap = phase === 'map' && !!doc;
    stage.inert = !isMap;
    actions.hidden = !isMap || example;
    find('[data-gm-currency]').hidden = phase !== 'brief' && !isMap;
    const active = isMap ? doc.active : phase === 'brief' ? 'now' : 'boost';
    for (const button of root.querySelectorAll('[data-gm-variant]')) {
      const key = button.dataset.gmVariant;
      button.setAttribute('aria-pressed', String(key === active));
      button.toggleAttribute('data-edited', Boolean(isMap && doc.variants[key].edited));
      button.disabled = !isMap;
    }
    action('undo').disabled = !isMap || readOnly() || !variantHistory().past.length;
    action('redo').disabled = !isMap || readOnly() || !variantHistory().future.length;
    action('layout').disabled = !isMap || readOnly();
    action('reset').disabled = !isMap || readOnly();
    action('3d').setAttribute('aria-pressed', String(volume));
    action('3d').setAttribute('aria-label', t(volume ? 'tb.3d.exit' : 'tb.3d'));
    action('3d').title = t(volume ? 'tb.3d.hint' : 'tb.3d');
    action('list').setAttribute('aria-pressed', String(list));
    action('list').setAttribute('aria-label', t(list ? 'tb.map' : 'tb.list'));
    action('list').title = t(list ? 'tb.map' : 'tb.list');
    if (isMap) {
      const existing = doc.variants.now.nodes.map(node => node.block);
      canvas.render(doc.variants[active], {
        brief: doc.brief, existing, animate, assemble, analyzing: aiPending, locked: readOnly(), economy: comparison?.economies[active],
      });
      canvas.setSelected(selected);
      if (fit && !assemble) requestAnimationFrame(() => canvas.fit());
    }
    if (!canvasOnly) refreshPanel();
  }

  function createDoc(brief, resolved = engine.buildAll(brief, catalog)) {
    const now = new Date();
    return {
      format, version: 1, id: 'gm_' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 6),
      createdAt: now.toISOString(), updatedAt: now.toISOString(), lang, source,
      brief: engine.normalizeBrief(brief, catalog), active: 'now', variants: resolved,
    };
  }

  function editableBrief(brief) {
    const copy = { ...brief, filled: { ...brief.filled } };
    for (const field of ['check', 'leads', 'cycle']) {
      if (copy.filled[field] === false) copy[field] = null;
    }
    return copy;
  }

  function cancelAnalysis() {
    if (!aiPending) return;
    parseRequest++;
    pendingPlanKey = null;
    aiPending = false;
    aiAbort?.abort();
  }

  function showOverview() {
    overview.scrollIntoView({ block: 'start', behavior: 'instant' });
    find('#gm-route-title')?.focus({ preventScroll: true });
  }

  function openMap(record, options = {}) {
    clearTimeout(economyTimer);
    doc = record;
    aiFailed = options.aiFailed || false;
    setPanelCollapsed(false);
    example = !!options.example;
    shared = !!options.shared;
    source = record.source === 'ai' ? 'manual' : record.source;
    phase = 'map';
    root.toggleAttribute('data-arrive', !!options.reveal && !reduced.matches);
    if (root.hasAttribute('data-arrive')) setTimeout(() => root.removeAttribute('data-arrive'), 1800);
    step = 1;
    if (!options.keepPlan) cancelAnalysis();
    tab = 'compare';
    draft = editableBrief(record.brief);
    detected = [];
    selected = '';
    volume = false;
    list = false;
    canvas.setVolume(false);
    canvas.setList(list);
    historyByVariant = {};
    guide.hidden = true;
    aiPending = !!options.analyzing;
    revise();
    render({ fit: true, animate: true, assemble: !!options.reveal });
    if (options.reveal) showOverview();
    if (!options.example && !options.shared) scheduleSave();
  }

  const bringIntoView = () => find('.gm-workbench').scrollIntoView({ block: 'start', behavior: 'instant' });

  function chooseMode(mode) {
    if (saveTimer) saveNow();
    if (mode !== 'back' || !doc || !pendingPlanKey) cancelAnalysis();
    parseFailed = false;
    if (mode === 'back' && doc) {
      phase = 'map';
      draft = editableBrief(doc.brief);
      step = 1;
      tab = 'compare';
      render({ fit: true });
      showOverview();
      return;
    }
    if (mode === 'restart') {
      if (!example) {
        description = '';
        demo = demoFor(4);
      } else if (savedDescription !== undefined) {
        description = savedDescription;
      }
      savedDescription = undefined;
      activeSample = 0;
    }
    notify('');
    if (mode === 'resume' && pending) {
      openMap(pending, { reveal: true });
      pending = null;
      return;
    }
    if (mode === 'example') {
      source = 'manual';
      goal('example');
      openMap(createDoc(demo.brief), { example: true, reveal: true });
      return;
    }
    lastAdvice = null;
    pending = doc = null;
    comparison = undefined;
    example = shared = false;
    draft = {};
    detected = [];
    step = 1;
    tab = 'brief';
    selected = '';
    volume = list = false;
    canvas.setVolume(false);
    canvas.setList(false);
    if (mode === 'restart') {
      try { localStorage.removeItem(activeKey); } catch {}
    }
    phase = mode === 'manual' ? 'brief' : 'choose';
    source = 'manual';
    if (mode === 'manual') goal('mode_manual');
    render();
    bringIntoView();
  }

  function analyze(nextDraft) {
    if (phase !== 'brief' && (phase !== 'map' || readOnly())) return;
    draft = nextDraft ?? draft;
    goal('analyze');
    const generated = createDoc(draft);
    if (doc) {
      const previous = doc;
      generated.id = previous.id;
      generated.active = previous.active;
      generated.createdAt = previous.createdAt;
      if (previous.saved) generated.saved = true;
      for (const key of variants) {
        if (previous.variants[key].edited && !confirm(t('brief.rebuild.ask', { variant: t('v.' + key) }))) {
          generated.variants[key] = previous.variants[key];
        }
      }
    }
    const payload = aiOn && aiConsent ? analyzePayload(generated, doc) : null;
    // Only reuse a validated answer from this open map. Money changes update every
    // scenario locally. A different journey, consent or zero traffic invalidates it.
    const key = payload && JSON.stringify(payload);
    if (key && doc?.ai && lastAdvice?.key === key && lastAdvice.ai === doc.ai) {
      generated.ai = doc.ai;
      generated.source = 'ai';
    } else lastAdvice = null;
    pending = null;
    const keepPlan = key && key === pendingPlanKey;
    openMap(generated, { reveal: true, analyzing: !!payload && !generated.ai, keepPlan });
    if (!payload || generated.ai || keepPlan) return;
    pendingPlanKey = key;
    const request = ++parseRequest;
    goal('ai_analyze', true);
    // The local map is already interactive. A late reply must never reopen it or discard edits.
    const active = () => request === parseRequest && pendingPlanKey === key && doc?.id === generated.id;
    aiCall('/analyze', payload)
      .then(result => {
        if (!active()) return;
        applyAi(doc, result);
        aiFailed = !doc.ai;
        if (doc.ai && aiConsent) lastAdvice = { key, ai: doc.ai };
      })
      .catch(error => {
        if (active()) aiFailed = error.status === 429 ? 'limit' : error.message !== 'Verification cancelled';
      })
      .finally(() => {
        if (!active()) return;
        pendingPlanKey = null;
        aiPending = false;
        revise();
        if (phase === 'map') refreshPanel();
        scheduleSave();
      });
  }

  function chooseVariant(key) {
    if (phase !== 'map' || !variants.includes(key) || doc.active === key) return;
    doc.active = key;
    selected = '';
    if (tab === 'block') tab = 'compare';
    if (key !== 'now') goal('variant_' + key, true);
    render({ animate: true });
    scheduleSave();
  }

  function commitVariant(next, { added = false } = {}) {
    if (phase !== 'map' || readOnly()) return;
    const prior = doc.variants[doc.active];
    const { past, future } = variantHistory();
    past.push(prior);
    if (past.length > 50) past.shift();
    future.length = 0;
    doc.variants[doc.active] = { ...prior, ...next, edited: next.edited ?? true };
    if (selected && !next.nodes.some(node => node.id === selected)) {
      selected = '';
      tab = 'compare';
    }
    goal('edit', true);
    if (added) goal('block_add', true);
    render({ canvasOnly: true });
    clearTimeout(economyTimer);
    economyTimer = setTimeout(() => { revise(); refreshPanel(); }, 120);
    scheduleSave();
  }

  function restoreHistory(direction) {
    if (!doc || readOnly()) return;
    const { past, future } = variantHistory();
    const [from, to] = direction === 'undo' ? [past, future] : [future, past];
    if (!from.length) return;
    to.push(doc.variants[doc.active]);
    doc.variants[doc.active] = from.pop();
    selected = '';
    if (tab === 'block') tab = 'compare';
    revise();
    render();
    scheduleSave();
  }

  function addBlock(block, position) {
    if (!doc || readOnly() || !Object.hasOwn(catalog.byId, block)) return;
    const current = doc.variants[doc.active];
    if (current.nodes.length >= 60) {
      notify('canvas.limit');
      return;
    }
    let index = current.nodes.length + 1;
    while (current.nodes.some(node => node.id === 'n' + index)) index += 1;
    const node = { id: 'n' + index, block, x: 0, y: 0, settings: {}, note: '' };
    const nodes = [...current.nodes, node];
    const placed = position && Number.isFinite(position.x) && Number.isFinite(position.y)
      ? position : engine.layout({ ...current, nodes }, catalog, { force: true }).nodes.at(-1);
    node.x = placed.x;
    node.y = placed.y;
    selected = node.id;
    tab = 'block';
    commitVariant({ nodes, edges: current.edges }, { added: true });
  }

  function updateNodes(ids, update) {
    if (!doc || readOnly()) return;
    const current = doc.variants[doc.active];
    const nodes = current.nodes.map(node => ids.includes(node.id) ? update(node) : node).filter(Boolean);
    const keep = new Set(nodes.map(node => node.id));
    commitVariant({ nodes, edges: current.edges.filter(edge => keep.has(edge.from) && keep.has(edge.to)) });
  }

  function toggleVolume(enabled = !volume) {
    volume = enabled;
    if (volume) {
      listBeforeVolume = list;
      list = false;
      canvas.setList(false);
    }
    canvas.setVolume(volume);
    if (volume) goal('3d');
    else if (listBeforeVolume) {
      list = true;
      canvas.setList(true);
    }
    render();
  }

  function resetVariant(ask = true) {
    if (!doc || readOnly() || (ask && !confirm(t('tb.reset.ask')))) return;
    commitVariant({ ...engine.buildAll(doc.brief, catalog)[doc.active], edited: false });
    canvas.fit();
  }

  function asBase64(bytes) {
    let binary = '';
    for (let index = 0; index < bytes.length; index += 8192) {
      binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
    }
    return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  }

  async function encode(record) {
    const bytes = new TextEncoder().encode(JSON.stringify(record));
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
      return 'z.' + asBase64(compressed);
    } catch {
      return 'u.' + asBase64(bytes);
    }
  }

  async function decode(value) {
    if (value.length > fileLimit * 1.4 || !/^[uz]\.[A-Za-z0-9_-]+$/.test(value)) throw new Error('invalid');
    const bytes = Uint8Array.from(atob(value.slice(2).replaceAll('-', '+').replaceAll('_', '/')), ch => ch.charCodeAt(0));
    const decoder = new TextDecoder('utf-8', { fatal: true });
    if (value.startsWith('u.')) return JSON.parse(decoder.decode(bytes));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    let content = '';
    let size = 0;
    for (;;) {
      const { value: chunk, done } = await reader.read();
      if (done) return JSON.parse(content + decoder.decode());
      size += chunk.length;
      if (size > fileLimit) {
        await reader.cancel();
        throw new Error('invalid');
      }
      content += decoder.decode(chunk, { stream: true });
    }
  }

  async function shareURL(record, { limit = 6000, forceCompact = false, preserveActive = false } = {}) {
    const publicMap = engine.publicRecord(record, catalog);
    const origin = location.origin + location.pathname;
    const linkTo = async item => origin + '#map=' + await encode(item);
    if (!forceCompact) {
      const full = await linkTo(publicMap);
      if (full.length <= limit) return { url: full, shortened: false };
    }
    const { variants: options, ...briefOnly } = publicMap;
    const activeOnly = await linkTo({ ...briefOnly, compact: true, variants: { [record.active]: options[record.active] } });
    if (activeOnly.length <= limit || preserveActive) return { url: activeOnly, shortened: true };
    const onlyBrief = await linkTo({ ...briefOnly, compact: true });
    if (onlyBrief.length <= limit || !briefOnly.brief.locations?.length) return { url: onlyBrief, shortened: true };
    const { locations, locationFacts, ...compactBrief } = briefOnly.brief;
    return { url: await linkTo({ ...briefOnly, brief: compactBrief, compact: true }), shortened: true };
  }

  function importRecord(data) {
    if (data?.compact === true && data.format === format) {
      if (data.version > 1) throw new Error('newer');
      const { compact, ...record } = data;
      data = { ...record, variants: { ...engine.buildAll(record.brief, catalog), ...record.variants } };
    }
    const record = engine.migrate(data, catalog);
    return { ...record, brief: engine.normalizeBrief(record.brief, catalog) };
  }

  function importError(error) {
    console.warn('Growth Map import:', error.message);
    notify(error.message === 'newer' ? 'act.newer' : 'act.import.bad');
  }

  async function handleHash() {
    const hash = location.hash;
    if (hash.startsWith('#map=')) {
      try {
        const record = importRecord(await decode(hash.slice(5)));
        if (location.hash === hash) openMap(record, { shared: true, reveal: true, example: record.id.startsWith('gm_seo_') });
      } catch (error) {
        if (location.hash === hash) importError(error);
      }
    } else if (hash.startsWith('#open=')) {
      const record = storedMaps().find(item => item.id === hash.slice(6));
      try {
        if (record) openMap(importRecord(record));
        else notify('act.notFound');
      } catch (error) {
        importError(error);
      }
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  }

  function saveCopy(portal) {
    if (!doc || example) return;
    if (shared) {
      const id = createDoc(doc.brief, doc.variants).id;
      doc = { ...doc, id, lang };
      shared = false;
      if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    }
    const wasSaved = !!doc.saved;
    if (portal) doc.saved = true;
    doc.updatedAt = new Date().toISOString();
    if (!saveNow()) {
      if (!wasSaved) delete doc.saved;
      return;
    }
    goal('cabinet');
    refreshPanel();
    notify('act.cabinet.done', { portal: true });
  }

  let pdfAbort;
  let pdfTimer;

  function releasePdf() {
    pdfAbort?.abort();
    clearTimeout(pdfTimer);
    const previous = pdfSave.getAttribute('href');
    pdfSave.removeAttribute('href');
    pdfSave.remove();
    if (previous) setTimeout(() => URL.revokeObjectURL(previous), 5000);
  }

  function updatePdf(delay = 140) {
    releasePdf();
    const keys = [...pdfDialog.querySelectorAll('[name="gm-pdf-variant"]:checked')].map(input => input.value);
    pdfFormats.hidden = keys.length < 2;
    if (!keys.length) {
      pdfStatus.textContent = t('pdf.empty');
      return;
    }
    const orientation = pdfDialog.querySelector('[name="gm-pdf-orientation"]:checked').value;
    const mode = keys.length === 1 ? 'single' : pdfFormats.querySelector('[name="gm-pdf-format"]:checked').value;
    pdfStatus.textContent = t('pdf.preparing');
    pdfAbort = new AbortController();
    const { signal } = pdfAbort;
    pdfTimer = setTimeout(() => preparePdf(signal, keys, orientation, mode), delay);
  }

  async function preparePdf(signal, keys, orientation, mode) {
    const current = () => !signal.aborted && pdfDialog.open;
    if (!current()) return;
    try {
      const { brief, variants: maps, active } = doc;
      const report = engine.compare(brief, maps, catalog, { lang, money, pricing });
      const options = {
        catalog, rows: variants.map(key => report.economies[key]), lang, t, money,
        logo: root.dataset.gmLogo, portrait: orientation === 'portrait', name: brief.name, example, brief,
        comparison: report, baseline: maps.now,
        locationSummary: engine.locationSummary?.(brief.locations), explanations: panel.reportCopy?.(), signal,
      };
      const exportStage = document.createElement('div');
      const exportCanvas = keys.some(key => key !== active) ? createCanvas(exportStage, { lang, catalog, t, exportOnly: true }) : null;
      const existing = maps.now.nodes.map(node => node.block);
      const scenarios = keys.map(key => ({
        variant: maps[key],
        stage: () => {
          signal.throwIfAborted();
          if (key === active) return stage;
          exportCanvas.render(maps[key], { brief, existing, animate: false, locked: true, economy: report.economies[key] });
          return exportStage;
        },
      }));
      let blob;
      let filename;
      let label;
      if (mode === 'pdf') {
        blob = await window.DevlarionGM.createGrowthMapCombinedPdf(options, scenarios);
        filename = `devlarion-growth-map-comparison-${orientation}.pdf`;
        label = t('pdf.combined');
      } else {
        const files = [];
        for (const scenario of scenarios) {
          if (!current()) return;
          if (mode === 'zip') pdfStatus.textContent = t('pdf.progress', { current: files.length + 1, total: scenarios.length });
          const { variant, stage: renderStage } = scenario;
          const pdf = await window.DevlarionGM.createGrowthMapPdf({ ...options, variant, stage: renderStage() });
          files.push({ name: `devlarion-growth-map-${variant.key}-${orientation}.pdf`, blob: pdf });
        }
        if (!current()) return;
        blob = mode === 'zip' ? await window.DevlarionGM.createGrowthMapArchive(files) : files[0].blob;
        filename = mode === 'zip' ? `devlarion-growth-map-${orientation}.zip` : files[0].name;
        label = mode === 'zip' ? t('pdf.archive', { count: files.length }) : t('pdf.download');
      }
      if (!current()) return;
      pdfSave.href = URL.createObjectURL(blob);
      pdfSave.download = filename;
      pdfLabel.textContent = label;
      pdfDialog.append(pdfSave);
      pdfStatus.textContent = '';
    } catch {
      if (current()) pdfStatus.textContent = t('pdf.error');
    }
  }

  function openPdf() {
    if (phase !== 'map' || !comparison || !pdfDialog || pdfDialog.open) return;
    for (const input of pdfDialog.querySelectorAll('[name="gm-pdf-variant"]')) input.checked = input.value === doc.active;
    pdfFormats.querySelector('[name="gm-pdf-format"][value="pdf"]').checked = true;
    pdfDialog.showModal();
    updatePdf(0);
  }

  pdfDialog?.addEventListener('change', () => updatePdf());
  pdfDialog?.addEventListener('close', () => { if (!pdfDialog.open) releasePdf(); });
  pdfSave?.addEventListener('click', () => goal('pdf'));

  function download() {
    const slug = doc.brief.name.toLocaleLowerCase(lang).replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '');
    const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `devlarion-growth-map-${slug || 'map'}-${new Date().toISOString().slice(0, 10)}.json`;
    root.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    goal('download');
  }

  let shareRequest = 0;
  const currentShare = request => shareDialog.open && request === shareRequest;
  const shareData = url => ({ title: t('intro.eyebrow'), url });

  async function openShare() {
    if (phase !== 'map' || !doc || shareDialog.open) return;
    const request = ++shareRequest;
    shareUrlField.value = '';
    shareUrlField.hidden = shareNote.hidden = shareFile.hidden = shareCopy.hidden = shareSend.hidden = true;
    shareSend.disabled = false;
    shareStatus.textContent = t('act.share.preparing');
    shareDialog.showModal();
    try {
      const { url, shortened } = await shareURL(doc, { preserveActive: true });
      if (!currentShare(request)) return;
      shareUrlField.value = url;
      shareUrlField.hidden = shareCopy.hidden = false;
      shareNote.textContent = shortened ? t('act.share.short') : '';
      shareNote.hidden = shareFile.hidden = !shortened;
      shareSend.hidden = typeof navigator.share !== 'function' ||
        (typeof navigator.canShare === 'function' && !navigator.canShare(shareData(url)));
      shareStatus.textContent = '';
    } catch {
      if (!currentShare(request)) return;
      shareFile.hidden = false;
      shareStatus.textContent = t('act.share.unavailable');
    }
  }

  async function copyMapLink() {
    const request = shareRequest;
    const url = shareUrlField.value;
    if (!shareDialog.open || !url) return;
    try {
      await navigator.clipboard.writeText(url);
      if (currentShare(request)) shareStatus.textContent = t('act.share.done');
      goal('share');
    } catch {
      if (!currentShare(request)) return;
      shareUrlField.focus();
      shareUrlField.select();
      shareStatus.textContent = t('act.share.error');
    }
  }

  async function sendMapLink() {
    const request = shareRequest;
    const url = shareUrlField.value;
    if (!shareDialog.open || !url || shareSend.hidden) return;
    shareSend.disabled = true;
    try {
      await navigator.share(shareData(url));
      if (currentShare(request)) shareDialog.close();
      goal('share');
    } catch (error) {
      if (currentShare(request) && error.name !== 'AbortError') shareStatus.textContent = t('act.share.sendError');
    } finally {
      if (currentShare(request)) shareSend.disabled = false;
    }
  }

  function telegramText(record, shareUrl) {
    const brief = record.brief;
    const category = catalog.categoryById[brief.category];
    const niche = category?.niches.find(item => item.id === brief.niche)?.title[lang]
      || brief.nicheCustom || category?.title[lang] || '';
    const { economies } = engine.compare(brief, record.variants, catalog, { lang, money, pricing });
    const wishes = catalog.wishes.filter(item => brief.wishes.includes(item.id) && item.id !== 'advise')
      .map(item => item.title[lang]).join(', ');
    return [
      t('telegram.greeting'), '',
      brief.name ? t('telegram.business', { name: brief.name, niche }) : niche,
      t('telegram.size', { size: t('brief.size.' + brief.size), revenue: money(economies.now.revenue) }),
      t('telegram.variant', { variant: t('v.' + record.active), growth: Math.round(economies[record.active].growth * 100) }),
      wishes ? t('telegram.wishes', { wishes }) : null,
      '', t('telegram.map', { shareUrl }), config.handoffNote || null,
    ].filter(line => line != null).join('\n');
  }

  async function handoff() {
    const record = doc;
    const popup = window.open('about:blank', '_blank');
    if (!popup) {
      notify('act.handoff.error', { link: (await shareURL(record)).url });
      return;
    }
    popup.opener = null;
    const full = await shareURL(record);
    let body = telegramText(record, full.url);
    if (encodeURIComponent(body).length > 3500) {
      const remainder = 3500 - encodeURIComponent(telegramText(record, '')).length;
      const compact = await shareURL(record, { limit: remainder - 18, forceCompact: true });
      body = telegramText(record, compact.url);
    }
    const destination = new URL(root.dataset.telegram);
    destination.searchParams.set('text', body);
    popup.location.replace(destination.href);
    goal('handoff');
  }

  function setPanelCollapsed(collapsed) {
    root.classList.toggle('is-panel-collapsed', collapsed);
    action('panel').setAttribute('aria-expanded', String(!collapsed));
  }

  function openPanelTab(nextTab) {
    if (phase !== 'map') return;
    tab = nextTab;
    refreshPanel();
    if (panel.showOnMobile()) return;
    setPanelCollapsed(false);
    find('[data-gm-panel] [role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
  }

  function openGuideBlock() {
    if (phase !== 'map') return;
    if (volume) toggleVolume(false);
    const { nodes } = doc.variants[doc.active];
    const node = nodes.find(item => item.id === selected) || nodes.find(item => catalog.byId[item.block]?.settings) || nodes[0];
    if (node) {
      selected = node.id;
      canvas.setSelected(selected);
    }
    openPanelTab(node ? 'block' : 'blocks');
  }

  function showGuide() {
    if (phase !== 'map') return;
    guide.hidden = false;
    guide.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
    guide.querySelector('h2').focus({ preventScroll: true });
  }

  function hideGuide() {
    guide.hidden = true;
    action('pdf').focus({ preventScroll: true });
  }

  async function copyColumns() {
    const button = action('copy-columns');
    const field = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(field.value);
      button.textContent = t('sheet.done');
      setTimeout(() => { button.textContent = t('sheet.copy'); }, 3200);
    } catch {
      field.hidden = false;
      field.focus();
      field.select();
    }
  }

  const toolbarHandlers = {
    'copy-columns': copyColumns,
    plan: () => {
      const stacked = getComputedStyle(verdictBox).gridTemplateColumns.split(' ').length === 1;
      const target = stacked ? find('.gm-plan') : verdictBox;
      target.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
      find('#gm-steps-title')?.focus({ preventScroll: true });
    },
    'edit-inputs': () => {
      if (volume) toggleVolume(false);
      setPanelCollapsed(false);
      phase = 'brief';
      step = 7;
      tab = 'brief';
      guide.hidden = true;
      render();
      find('.gm-workbench').scrollIntoView({ block: 'start', behavior: 'instant' });
    },
    undo: () => restoreHistory('undo'),
    redo: () => restoreHistory('redo'),
    layout: () => { commitVariant({ ...engine.layout(doc.variants[doc.active], catalog, { force: true }), edited: true }); canvas.fit(); },
    fit: () => canvas.fitOverview(),
    panel: () => {
      if (panel.showOnMobile()) return;
      setPanelCollapsed(!root.classList.contains('is-panel-collapsed'));
    },
    compare: () => openPanelTab('compare'), guide: showGuide, 'guide-block': openGuideBlock, 'guide-hide': hideGuide,
    minus: () => canvas.zoomBy(1 / 1.18),
    plus: () => canvas.zoomBy(1.18),
    '3d': () => toggleVolume(),
    list: () => {
      if (volume) {
        listBeforeVolume = true;
        toggleVolume(false);
        return;
      }
      list = !list;
      canvas.setList(list);
      render();
    },
    reset: () => resetVariant(),
    import: () => importField.click(),
    pdf: openPdf, download, share: openShare, 'copy-map-link': copyMapLink, 'send-map-link': sendMapLink,
    handoff, save: () => saveCopy(true), dismiss: () => notify(''),
  };

  root.addEventListener('click', event => {
    const variant = event.target.closest('[data-gm-variant]');
    if (variant) {
      chooseVariant(variant.dataset.gmVariant);
      if (variant.classList.contains('gm-path')) {
        const toolbar = find('[data-gm-toolbar]');
        toolbar.closest('.gm-workbench').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
        toolbar.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      }
    }
    const button = event.target.closest('[data-gm-action]');
    if (!button || button.disabled) return;
    button.closest('details')?.removeAttribute('open');
    toolbarHandlers[button.dataset.gmAction]?.();
  });

  root.addEventListener('change', event => {
    if (event.target.matches('[data-gm-ai]')) {
      aiConsent = event.target.checked;
      if (!aiConsent) {
        lastAdvice = null;
        if (pendingPlanKey) {
          cancelAnalysis();
          if (phase === 'map') refreshPanel();
        }
      }
      aiSave('devlarion-gm-ai', aiConsent);
      const recalc = find('[data-gm-p-recalc]');
      if (recalc) recalc.disabled = false;
    }
    if (event.target.matches('[data-gm-ai-text]')) { aiTextConsent = event.target.checked; aiSave('devlarion-gm-ai-text', aiTextConsent); }
  });

  importField.addEventListener('change', async () => {
    const file = importField.files[0];
    importField.value = '';
    if (!file) return;
    try {
      if (file.size > fileLimit) throw new Error('invalid');
      if (saveTimer) saveNow();
      openMap(importRecord(JSON.parse(await file.text())), { reveal: true });
    } catch (error) {
      importError(error);
    }
  });

  const on = (event, handler) => document.addEventListener('gm:' + event, received => handler(received.detail ?? {}));
  on('mode', ({ mode }) => chooseMode(mode));
  on('description', ({ text, exampleId, restore }) => {
    const id = Number(exampleId) || 0;
    if (restore || (id && activeSample === id)) {
      description = savedDescription ?? '';
      savedDescription = undefined;
      activeSample = 0;
    } else if (id) {
      savedDescription ??= description;
      activeSample = id;
      description = text;
      demo = demoFor(id);
    } else {
      description = text;
      activeSample = 0;
      if (!savedDescription) savedDescription = undefined;
      return;
    }
    refreshPanel();
    find(restore ? '#gm-business-text' : '[data-gm-p-example="' + id + '"]')?.focus({ preventScroll: true });
  });
  function reviewParsed(parsed) {
    const selectedRegion = window.devlarionRegion;
    const currency = parsed.brief.currency ?? selectedRegion?.currency ?? 'RUB';
    const rate = currency === 'RUB' ? 1 : selectedRegion?.currency === currency
      ? selectedRegion.rate : exchangeRates[currency]?.rate;
    draft = { ...parsed.brief, currency };
    if (Number.isFinite(draft.check) && rate > 0) draft.check = draft.check / rate;
    else if (Number.isFinite(draft.check)) {
      delete draft.check;
      draft.currency = selectedRegion?.currency ?? 'RUB';
      parseFailed = 'currency';
    }
    if (Number.isFinite(draft.leads)) draft.leads = Math.round(draft.leads);
    detected = [...parsed.detected];
    // A customer with a recognised business can check the numbers immediately.
    step = (draft.category && draft.category !== 'other') || (draft.leads != null && draft.check > 0) ? 7 : 1;
    tab = 'brief';
    phase = 'brief';
    render();
  }

  function stopParsing() {
    if (phase !== 'brief' || !aiPending || pendingPlanKey) return;
    cancelAnalysis();
    find('[data-gm-parsing]')?.remove();
  }

  on('parse', async ({ text }) => {
    if (phase !== 'choose' || aiPending) return;
    const request = ++parseRequest;
    goal('mode_text');
    source = 'text';
    description = text;
    parseFailed = false;
    const exampleId = [1, 2, 3, 4].find(id =>
      (exampleFor(locale, id)?.text ?? t('auto.example' + id + '.text')) === text.trim());
    const sample = exampleId && exampleFor(locale, exampleId);
    const parsed = sample
      ? { brief: { ...sample.brief }, detected: Object.keys(sample.brief) }
      : engine.parseText(text, catalog, lang);
    // A concrete recognised problem already gives the planner its context.
    // The optional extractor only fills gaps and never gates the review screen.
    const recognised = parsed.brief.niche && parsed.brief.signals?.length;
    aiPending = !!(!exampleId && !recognised && aiOn && aiTextConsent);
    reviewParsed(parsed);
    goal('parse');
    bringIntoView();
    if (!aiPending) return;
    try {
      const result = await aiCall('/parse', { lang: locale, text: text.slice(0, 2000) });
      if (request !== parseRequest || phase !== 'brief') return;
      const extra = cleanAiBrief(result?.brief);
      if (!Object.keys(extra).length) parseFailed = true;
      // The model can add context, but cannot overwrite explicit figures, including zero.
      for (const key of ['check', 'leads', 'currency', 'marginPct', 'dropPct', 'closePct']) {
        if (parsed.brief[key] != null) delete extra[key];
      }
      if (extra.category && extra.category !== parsed.brief.category && !extra.niche) delete parsed.brief.niche;
      for (const key of ['signals', 'pains']) {
        if (extra[key]) extra[key] = [...new Set([...(parsed.brief[key] || []), ...extra[key]])].slice(0, 3);
      }
      parsed.brief = { ...parsed.brief, ...extra };
      parsed.detected = [...new Set([...parsed.detected, ...Object.keys(extra).filter(key => key !== 'currency')])];
      goal('ai_parse', true);
    } catch (error) {
      if (request !== parseRequest) return;
      parseFailed = error.status === 429 ? 'limit' : error.message !== 'Verification cancelled';
    }
    if (request !== parseRequest || phase !== 'brief') return;
    aiPending = false;
    reviewParsed(parsed);
  });
  on('brief', ({ draft: next }) => {
    stopParsing();
    draft = next;
  });
  on('step', ({ step: next }) => {
    stopParsing();
    step = Math.min(7, Math.max(1, next));
    refreshPanel();
    if (phase === 'brief') find('.gm-workbench').scrollIntoView({ block: 'start', behavior: 'instant' });
    else panel.showOnMobile();
  });
  on('analyze', ({ draft: next }) => analyze(next));
  on('skip', () => {
    aiConsent = false;
    lastAdvice = null;
    aiSave('devlarion-gm-ai', false);
    cancelAnalysis();
    refreshPanel();
  });
  on('import', () => importField.click());
  on('tab', ({ tab: next }) => {
    tab = next;
    refreshPanel();
  });
  on('variant', ({ key }) => chooseVariant(key));
  on('change', next => {
    if (Array.isArray(next.nodes) && Array.isArray(next.edges)) commitVariant(next);
  });
  on('select', ({ id }) => {
    if (phase !== 'map') return;
    selected = id ?? '';
    if (selected) {
      tab = 'block';
      setPanelCollapsed(false);
    }
    else if (tab === 'block') tab = 'compare';
    refreshPanel();
    if (selected) panel.showOnMobile();
  });
  on('add', ({ block, position }) => addBlock(block, position));
  on('delete', ({ ids }) => updateNodes(ids, () => null));
  on('replace', ({ id, block }) => {
    if (Object.hasOwn(catalog.byId, block)) updateNodes([id], node => ({ ...node, block, settings: {}, note: '' }));
  });
  on('settings', ({ id, settings }) => updateNodes([id], node => ({ ...node, settings })));
  on('connect', ({ from, to }) => { if (!readOnly()) canvas.connect(from, to); });
  on('reconnect', ({ id, to }) => { if (!readOnly()) canvas.reconnect(id, to); });
  on('zoom', ({ scale }) => { find('[data-gm-zoom]').textContent = Math.round(scale * 100) + '%'; });
  on('volume', ({ enabled }) => { if (enabled !== volume) toggleVolume(enabled); });
  on('restore', () => resetVariant(false));
  on('save-shared', () => saveCopy(true));

  document.addEventListener('devlarion:regionchange', () => {
    revise();
    refreshPanel();
  });

  document.addEventListener('keydown', event => {
    if (phase !== 'map' || pdfDialog?.open || shareDialog.open || event.target.closest('input,select,textarea,[contenteditable]')) return;
    if (/^[1-4]$/.test(event.key)) chooseVariant(variants[Number(event.key) - 1]);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !readOnly()) {
      event.preventDefault();
      restoreHistory(event.shiftKey ? 'redo' : 'undo');
    }
    if (event.key === 'Escape' && volume) toggleVolume(false);
  });

  window.addEventListener('hashchange', handleHash);
  window.addEventListener('pagehide', () => { if (saveTimer) saveNow(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && saveTimer) saveNow();
  });

  root.hidden = false;
  root.inert = false;
  try {
    const id = localStorage.getItem(activeKey);
    const last = id && storedMaps().find(record => record.id === id);
    if (last && !/^#(?:map|open)=/.test(location.hash)) {
      pending = importRecord(last);
      phase = 'resume';
      // A saved map is taller than this prompt. Restoring its old scroll offset can land in the footer.
      window.addEventListener('pageshow', () => requestAnimationFrame(() => {
        if (phase !== 'resume' || location.hash) return;
        const prompt = find('.gm-resume-panel');
        if (prompt && prompt.getBoundingClientRect().bottom < 60) {
          prompt.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      }), { once: true });
    }
    localStorage.setItem('devlarion-growth-map-check', '1');
    localStorage.removeItem('devlarion-growth-map-check');
  } catch (error) {
    if (error instanceof DOMException && ['QuotaExceededError', 'SecurityError'].includes(error.name)) storageUnavailable();
  }
  render({ fit: true });
  handleHash();
  goal('open', true);
})();
