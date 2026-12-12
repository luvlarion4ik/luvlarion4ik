(() => {
  'use strict';

  const gm = window.DevlarionGM;
  const variants = ['now', 'base', 'boost', 'auto'];
  const campaignChannels = ['search', 'maps', 'social', 'influencer', 'offline', 'other'];
  const locationMeasures = ['visits', 'sales', 'averageCheck'];
  const campaignMeasures = ['spend', 'reach', 'leads'];
  const quickBusinesses = [
    { id: 'coffee', category: 'food', niche: 'coffee' },
    { id: 'barber', category: 'beauty', niche: 'barber' },
    { id: 'location', category: 'other', niche: '', models: ['in_person'] },
  ];
  const physicalSources = ['src_offline', 'src_maps', 'src_word', 'src_insta', 'src_vk', 'src_tg', 'src_site', 'src_direct'];
  const physicalChoices = {
    food: {
      formats: ['counter', 'pickup', 'local_delivery'],
      intake: ['phone', 'dm', 'site', 'telegram', 'whatsapp', 'table', 'crm'],
      payment: ['terminal', 'cash', 'sbp', 'online', 'invoice'],
      pains: ['few_walkins', 'queues', 'no_repeat', 'no_numbers', 'manual', 'ads_cost'],
      wishes: ['more_visits', 'counter_flow', 'loyalty', 'payments', 'advise'],
    },
    appointments: {
      intake: ['counter', 'appointments', 'phone', 'dm', 'site', 'whatsapp', 'telegram', 'crm', 'table'],
      payment: ['terminal', 'cash', 'sbp', 'online', 'card'],
      pains: ['few_walkins', 'no_shows', 'lose_leads', 'slow_reply', 'no_repeat', 'no_numbers'],
      wishes: ['more_visits', 'booking', 'loyalty', 'crm', 'advise'],
    },
    location: {
      intake: ['counter', 'pickup', 'appointments', 'local_delivery', 'phone', 'dm', 'site', 'crm', 'table'],
      payment: ['terminal', 'cash', 'sbp', 'online', 'invoice'],
      pains: ['few_walkins', 'queues', 'no_repeat', 'no_numbers', 'manual', 'ads_cost'],
      wishes: ['more_visits', 'counter_flow', 'loyalty', 'booking', 'advise'],
    },
  };
  const physicalOnly = {
    intake: new Set(['counter', 'pickup', 'appointments', 'local_delivery']),
    payment: new Set(['sbp']),
    pains: new Set(['few_walkins', 'queues', 'no_shows']),
    wishes: new Set(['more_visits', 'loyalty', 'booking', 'counter_flow']),
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent('gm:' + name, { detail }));
  const normalize = text => text.toLocaleLowerCase().replaceAll('ё', 'е').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const attrs = dataset => Object.entries(dataset).map(([key, value]) =>
    'data-gm-p-' + key + '="' + escape(value) + '"').join(' ');
  const valueOf = button => button.dataset.gmPValue;
  const list = value => Array.isArray(value) ? value : [];

  const button = (tag, title, data, extra = '') =>
    '<button type="button" class="' + tag + '" ' + attrs(data) + ' ' + extra + '>' + title + '</button>';

  // Horizontal slices stay proportional to the share at risk, even for small percentages.
  function flowFigure(text, row, visits, format) {
    const risk = row?.leak ?? .18;
    const strands = 40;
    const lines = Array.from({ length: strands }, (_, i) => {
      const lost = (i + .5) / strands < risk;
      const start = 44 + i * 2.42;
      const end = start + (lost ? -39 : 39);
      const mid = start + (lost ? -12 : 12) + 10 * Math.sin(i / strands * Math.PI);
      const path = `M0 ${start} C105 ${start + 18} 132 ${mid - 14} 206 ${mid} S322 ${end} 420 ${end}`;
      const beam = lost && i === 0;
      return '<path class="' + (beam ? 'gm-beam' : lost ? 'gm-drop' : 'gm-through') + '" d="' + path + '"/>' +
        (beam || i === strands - 1 ? '<path class="gm-pulse" d="' + path + '"/>' : '');
    }).join('');
    return '<div class="gm-stream"><div class="gm-stream-values"><span>' + text(visits ? 'plan.visits' : 'plan.leads') +
      '<b>' + (row ? format(row.leads) : '—') + '</b></span><span>' + text('fast.loss') +
      '<b>' + (row ? format(Math.round(row.lostLeads)) + ' · ' + format(risk * 100) + '%' : '—') + '</b></span></div>' +
      (row?.leads === 0 ? '' : '<svg viewBox="0 0 420 184" preserveAspectRatio="none" aria-hidden="true" fill="none">' + lines + '</svg>') + '</div>';
  }

  function renderChooser(text, icon, state = {}) {
    const examples = [4, 1, 2, 3].map(index => button('gm-chip', text('auto.example' + index + '.label'), { example: index }, 'aria-pressed="' + (state.activeSample === index) + '"')).join('');
    return '<div class="gm-start"><form class="gm-text-form" data-gm-p-form="text" aria-labelledby="gm-mode-title">' +
      '<h2 id="gm-mode-title" tabindex="-1"><label for="gm-business-text">' + text('auto.title') + '</label></h2>' +
      '<textarea id="gm-business-text" maxlength="2000" rows="4" required placeholder="' + text('auto.hint') + '" aria-describedby="gm-text-counter">' +
      escape(state.description) + '</textarea>' +
      '<div class="gm-text-meta">' +
      (state.canRestore ? button('gm-restore-text', icon('undo') + text('act.nameFallback'), { restore: '' }) : '') +
      '<output id="gm-text-counter">' + (state.description == null ? '' : text('auto.counter', { n: state.description.length })) + '</output></div>' +
      '<fieldset><legend>' + text('auto.examples') + '</legend><div class="gm-chip-list">' + examples + '</div></fieldset>' +
      (state.aiOn ? '<label class="gm-ai-consent"><input type="checkbox" data-gm-ai-text' + (state.aiTextConsent ? ' checked' : '') + '>' +
        icon('sparkle') + '<span>' + text('ai.consent.text') + '</span></label>' : '') +
      '<div class="gm-text-form-footer"><button type="submit" class="button"' + (state.description?.trim() ? '' : ' disabled') + '>' + text('auto.parse') +
      '</button>' + button('gm-text-button', text('mode.manual.title'), { mode: 'manual' }) + '</div></form>' +
      '<aside class="gm-sample"><h2><span>' + text('fast.demo') + '</span> ' + text('auto.example' + (state.sampleId || 4) + '.label') + '</h2>' +
      '<small>' + text('plan.loss') + ' · ' + text('verdict.unit') + '</small><strong>' + escape(state.sampleLoss || '—') + '</strong>' +
      flowFigure(text, state.sample, state.sampleVisits ?? true, state.formatCount) +
      button('gm-text-button', text('mode.example') + icon('arrow'), { mode: 'example' }) + '</aside></div>' +
      button('gm-text-button gm-import', text('act.import'), { import: '' });
  }

  function createPanel(root, { lang, catalog, t = (key, values) => gm.t(key, lang, values), money, config = {}, pricing = {} }) {
    const panel = root.querySelector('[data-gm-panel]');
    const content = root.querySelector('[data-gm-panel-content]');
    const overlay = root.querySelector('[data-gm-overlay]');
    const economy = root.querySelector('[data-gm-economy]');
    const toolbar = root.querySelector('[data-gm-toolbar]');
    const panelToggle = toolbar.querySelector('[data-gm-action="panel"]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(max-width: 899px), (max-width: 1024px) and (pointer: coarse)');
    const text = (key, values) => escape(t(key, values));
    const local = record => gm.local(record, lang);
    const label = record => escape(local(record?.title));
    const icon = id => gm.icon?.(id) ?? gm.icons?.[id] ?? '';
    const numbers = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 });
    const shortMoney = amount => money(amount).replace(/^≈\s*/, '');
    const amountText = amount => escape(money(amount));
    const formatPct = value => (value > 0 ? '+' : '') + numbers.format(Math.round(value * 100)) + '%';
    const choice = (id, key) => ({ id, title: { [lang]: t(key) } });
    const region = () => window.devlarionRegion ?? { currency: 'RUB', rate: 1 };
    const inputId = field => 'gm-brief-' + field;
    const selectedNode = value => typeof value === 'object' ? value?.id : value;
    const pressed = value => 'aria-pressed="' + Boolean(value) + '"';

    let state;
    let categoryFilter = '';
    let allCategories = false;
    let formatPick = '';
    const popularCategories = ['beauty', 'food', 'health', 'repair', 'education', 'retail'];
    let blockFilter = '';
    let openGroups = new Set(['suggested']);
    let previous = { phase: '', tab: '', step: 0 };
    let briefMountKey = '';
    let furthestStep = 1;
    let economyOpen = false;
    let economyKey = '';
    let announce = 0;
    let lastAnnouncement = 0;
    let editing = false;
    let pendingItem = '';
    const actualCache = new WeakMap();
    let locationChoice = '';
    let openLocationReport = false;
    const openLocationRows = new Map();

    const draft = () => state.draft ?? state.brief ?? {};
    const selected = () => state.variant?.nodes.find(node => node.id === selectedNode(state.selected));
    const currentEconomy = () => state.comparison?.economies?.[state.variant?.key];
    const tabName = () => (state.tab === 'block' && !selected() ? 'compare' : state.tab) || 'compare';
    const isEditable = () => !state.readOnly;
    const has = (field, id) => (draft()[field] ?? []).includes(id);
    const profileOf = value => gm.engine?.profileFor?.(value) ?? '';
    const nicheProfile = ({ category, niche }) => profileOf({ category, niche });
    const briefText = name => t('brief.' + name + '.' + profileOf(draft())) || t('brief.' + name);
    const physicalRecords = (field, ids, keepSelected = true) => {
      const records = catalog[field];
      if (!ids) return records.filter(record => !physicalOnly[field]?.has(record.id) || has(field, record.id));
      const byId = new Map(records.map(record => [record.id, record]));
      const preferred = ids.map(id => byId.get(id)).filter(Boolean);
      const shown = keepSelected ? [...preferred, ...records.filter(record => !ids.includes(record.id) && has(field, record.id))]
        : preferred;
      const profile = profileOf(draft());
      return shown.map(record => {
        const title = t('brief.choice.' + profile + '.' + record.id);
        return title ? { ...record, title: { [lang]: title } } : record;
      });
    };

    function overlayHtml() {
      if (state.phase === 'choose') return renderChooser(text, icon, {
        ...state, sampleLoss: money(state.sample.leaking), formatCount: n => numbers.format(n),
      });
      if (state.phase === 'resume') {
        return '<section class="gm-entry-panel gm-resume-panel" aria-labelledby="gm-mode-title"><h2 id="gm-mode-title" tabindex="-1">' +
          text('mode.resume', { name: state.resumeName || t('act.nameFallback') }) + '</h2><div class="gm-form-actions">' +
          button('button', text('mode.resume.yes'), { mode: 'resume' }) +
          button('gm-secondary', text('mode.resume.no'), { mode: 'restart' }) + '</div>' +
          button('gm-text-button', text('act.import'), { import: '' }) + '</section>';
      }
      if (state.phase === 'brief') {
        const data = draft();
        const category = catalog.categoryById[data.category];
        const niche = category?.niches.find(item => item.id === data.niche) || category;
        const source = catalog.sources.find(item => item.id === data.mainSource);
        const { brief, row, count } = estimate(data);
        if (data.actual) {
          return '<aside class="gm-summary"><h2>' + text('plan.data') + '</h2>' +
            actualSummary(brief, row) + '</aside>';
        }
        const facts = brief.locationFacts;
        const check = facts?.averageCheck ?? data.check;
        const leads = facts?.visits ?? data.leads;
        const rows = [
          ['brief.category', label(niche)], ['brief.check', check > 0 ? amountText(check) : ''],
          [profileOf(data) ? 'plan.visits' : 'plan.leads', leads != null ? numbers.format(leads) : ''],
          ['plan.source', label(source) || escape(data.sourcesOther)],
        ];
        return '<aside class="gm-summary"><h2>' + text('plan.data') + '</h2><dl>' + rows.map(([key, value]) =>
          '<div><dt>' + text(key) + '</dt><dd>' + (value || '—') + '</dd></div>').join('') +
          '</dl><div class="gm-preview-total"><small>' + text('plan.loss') + ' · ' + text('verdict.unit') + '</small>' +
          '<strong>' + (count ? amountText(row.leaking) : '—') + '</strong><span>' + text('fast.count', { n: count }) +
          '</span></div><p>' + text('plan.formula') + '</p></aside>';
      }
      return '';
    }

    function chips(field, records, { multiple = false, icons = false, limit = Infinity } = {}) {
      return '<div class="gm-chip-list">' + records.map(record => {
        const active = multiple ? has(field, record.id) : String(draft()[field]) === String(record.id);
        const disabled = multiple && !active && (draft()[field]?.length ?? 0) >= limit;
        return button('gm-chip', (icons ? icon(record.icon) : '') + label(record),
          { field, value: record.id, ...multiple && { multi: 'true' } },
          pressed(active) + (disabled ? ' disabled' : ''));
      }).join('') + '</div>';
    }

    function field(id, body, { name = id, caption = '', forInput = false, detected = [id] } = {}) {
      const hit = detected.some(key => state.detected?.includes(key));
      const tip = hit ? '<span class="gm-detected-label">' + icon('spark') + text('auto.detected') + '</span>' : '';
      const heading = escape(id === 'quick' ? t('brief.quick') : briefText(name));
      const extra = caption ? '<small>' + escape(caption) + '</small>' : '';
      return (forInput
        ? '<div class="gm-brief-field" data-field="' + id + '"' + (hit ? ' data-detected' : '') + '><label for="' + inputId(id) + '">' + heading + '</label>'
        : '<fieldset class="gm-brief-field" data-field="' + id + '"' + (hit ? ' data-detected' : '') + '><legend>' + heading + '</legend>') +
        tip + body + extra + (forInput ? '</div>' : '</fieldset>');
    }

    function input(id, { type = 'text', maxLength, placeholder = '', value = draft()[id], extra = '' } = {}) {
      return '<input id="' + inputId(id) + '" type="' + type + '" data-gm-p-input="' + id +
        '" value="' + escape(value) + '" placeholder="' + escape(placeholder) + '" ' +
        (maxLength ? 'maxlength="' + maxLength + '"' : '') + ' ' + extra + '>';
    }

    function categoryOptions() {
      const query = normalize(categoryFilter.trim());
      const selected = draft().category;
      // Without a search, start with six common industries; the rest open on request. A chosen industry
      // collapses the list to itself so the next question (the niche) sits right under the finger.
      if (!query && selected && !allCategories) {
        const chosen = catalog.categories.filter(category => category.id === selected);
        return chips('category', chosen, { icons: true }) + button('gm-text-button gm-all-categories', text('brief.category.change'), { allcats: '' });
      }
      if (!query && !allCategories) {
        const popular = catalog.categories.filter(category => popularCategories.includes(category.id));
        return chips('category', popular, { icons: true }) + button('gm-text-button gm-all-categories', text('brief.category.all'), { allcats: '' });
      }
      const matches = catalog.categories.filter(category => !query || normalize([
        local(category.title), ...category.niches.flatMap(niche => [local(niche.title), ...niche.keywords]),
      ].join(' ')).includes(query));
      return matches.length ? chips('category', matches, { icons: true }) :
        '<p class="gm-field-note">' + text('brief.search.empty') + '</p>';
    }

    function itemEditor(niche) {
      const items = draft().items ?? [];
      const suggestions = (local(niche?.itemsHint) || []).filter(item => !items.includes(item));
      return '<div class="gm-item-editor"><div class="gm-chip-list">' + items.map(item =>
        button('gm-chip gm-item-remove', escape(item) + '<span aria-hidden="true">×</span>',
          { removeitem: item }, 'aria-label="' + text('brief.item.remove', { item }) + '"')).join('') +
        '</div>' + input('items', { value: pendingItem, placeholder: briefText('items.ph'), maxLength: 100, extra: items.length >= 12 ? 'disabled' : '' }) +
        '<div class="gm-chip-list gm-item-suggestions">' + suggestions.map(item =>
          button('gm-chip', '<span aria-hidden="true">+</span>' + escape(item), { additem: item }, items.length >= 12 ? 'disabled' : '')).join('') +
        '</div></div>';
    }

    function revenueBand(index) {
      if (index === 0) return t('brief.revenue.below', { money: shortMoney(300000) });
      if (index === 4) return t('brief.revenue.above', { money: shortMoney(20000000) });
      if (!index || index < 0) return t('brief.band.unset');
      const thresholds = [300000, 1000000, 5000000, 20000000];
      return t('brief.revenue.range', { min: shortMoney(thresholds[index - 1]), max: shortMoney(thresholds[index]) });
    }

    function locationInput(field, value, location, campaign = null) {
      const monetary = field === 'averageCheck' || field === 'spend';
      const properties = campaign ? { 'campaign-field': field, campaign: campaign.id } : { 'location-field': field };
      const id = ['gm-location', location.id, campaign?.id, field].filter(Boolean).join('-');
      const attr = attrs(properties) + ' id="' + escape(id) + '"';
      if (field === 'name') {
        const caption = campaign ? 'locations.campaignName' : 'locations.name';
        return '<label for="' + escape(id) + '">' + text(caption) + '<input type="text" maxlength="100" ' + attr +
          ' value="' + escape(value) + '" placeholder="' + text(caption + '.ph') + '"></label>';
      }
      const caption = field === 'reach' && campaign?.channel === 'influencer' ? 'locations.influencerReach' : 'locations.' + field;
      const moneyRate = region().rate || 1;
      const displayed = value == null ? '' : monetary ? +(value * moneyRate).toFixed(2) : value;
      const maximum = field === 'sales' ? (location.visits ?? 1e9) : monetary ? Math.floor(1e9 * moneyRate * 100) / 100 : 1e9;
      return '<label for="' + escape(id) + '"><span>' + text(caption) + (monetary ? ' · ' + escape(region().currency) : '') +
        '</span><input type="number" inputmode="' + (monetary ? 'decimal' : 'numeric') + '" min="0" max="' + maximum +
        '" step="' + (monetary ? 'any' : '1') + '" ' + attr + ' value="' + escape(displayed) + '"></label>';
    }

    function campaignEditor(location, campaign, index) {
      const id = 'gm-location-' + location.id + '-' + campaign.id + '-channel';
      const channels = campaign.channel && !campaignChannels.includes(campaign.channel) ? [...campaignChannels, campaign.channel] : campaignChannels;
      return '<fieldset class="gm-location-campaign"><legend>' + text('locations.campaign', { n: index + 1 }) + '</legend>' +
        '<div class="gm-location-grid"><label for="' + escape(id) + '">' + text('locations.channel') +
        '<select id="' + escape(id) + '" ' + attrs({ 'campaign-field': 'channel', campaign: campaign.id }) + '><option value="">' +
        text('locations.selectChannel') + '</option>' + channels.map(id => '<option value="' + escape(id) + '"' +
          (campaign.channel === id ? ' selected' : '') + '>' + (text('locations.channel.' + id) || escape(id)) + '</option>').join('') +
        '</select></label>' + locationInput('name', campaign.name, location, campaign) + campaignMeasures.map(field =>
          locationInput(field, campaign[field], location, campaign)).join('') + '</div>' +
        button('gm-text-button gm-location-remove', text('locations.removeCampaign'), { 'remove-campaign': campaign.id },
          'aria-label="' + text('locations.removeCampaignNumber', { n: index + 1 }) + '"') + '</fieldset>';
    }

    function locationTitle(location, index) {
      return location.name?.trim() || t('locations.point', { n: index + 1 });
    }

    function locationEditor() {
      const locations = list(draft().locations);
      const limit = gm.engine.locationLimits?.locations ?? 20;
      const campaignLimit = gm.engine.locationLimits?.campaigns ?? 8;
      const yes = locations.length > 0;
      return '<section class="gm-locations" aria-labelledby="gm-locations-title"><fieldset class="gm-location-presence">' +
        '<legend id="gm-locations-title">' + text('locations.question') + '</legend><p>' + text('locations.intro') + '</p>' +
        '<div class="gm-chip-list">' + button('gm-chip', text('locations.yes'), { 'location-presence': 'yes' }, pressed(yes)) +
        button('gm-chip', text('locations.no'), { 'location-presence': 'no' }, pressed(!yes && locationChoice === 'no')) +
        '</div></fieldset>' + (yes ? '<label class="gm-location-count" for="gm-location-count">' + text('locations.count') +
          '<select id="gm-location-count" data-gm-p-location-count>' + Array.from({ length: limit }, (_, index) => {
            const n = index + 1;
            return '<option value="' + n + '"' + (locations.length === n ? ' selected' : '') + '>' + n + '</option>';
          }).join('') + '</select></label><p>' + text('locations.visitNote') + '</p>' +
          locations.map((location, index) => {
            const campaigns = list(location.campaigns);
            return '<details class="gm-location-card" data-gm-p-location="' + escape(location.id) + '"' +
              (openLocationRows.get(location.id) ?? index === 0 ? ' open' : '') +
              '><summary id="gm-location-summary-' + escape(location.id) + '">' + escape(locationTitle(location, index)) + '</summary>' +
              '<div class="gm-location-body"><div class="gm-location-grid">' + locationInput('name', location.name, location) +
              locationMeasures.map(field => locationInput(field, location[field], location)).join('') + '</div>' +
              '<h3>' + text('locations.campaigns') + '</h3><p>' + text('locations.reachNote') + '</p>' +
              campaigns.map((campaign, index) => campaignEditor(location, campaign, index)).join('') +
              '<div class="gm-location-actions">' + button('gm-secondary', text('locations.addCampaign'), { 'add-campaign': location.id },
                campaigns.length >= campaignLimit ? 'disabled' : '') +
              button('gm-text-button gm-location-remove', text('locations.removePoint'), { 'remove-location': location.id },
                'aria-label="' + text('locations.removeNamedPoint', { name: locationTitle(location, index) }) + '"') +
              '</div></div></details>';
          }).join('') + '<p>' + text('locations.scales') + '</p>' : '') + '</section>';
    }

    function briefFields(step) {
      const data = draft();
      const category = catalog.categoryById[data.category];
      const niche = category?.niches.find(item => item.id === data.niche);
      const profile = profileOf(data);
      const choices = physicalChoices[profile];
      if (step === 1) {
        const categories = '<input id="' + inputId('category') + '" type="search" data-gm-p-category-filter value="' +
          escape(categoryFilter) + '" placeholder="' + text('brief.category.ph') + '">' +
          '<div class="gm-category-options" data-gm-p-category-options>' + categoryOptions() + '</div>';
        const niches = data.category === 'other'
          ? field('nicheCustom', input('nicheCustom', { maxLength: 100, placeholder: t('brief.niche.ph') }), { name: 'niche', forInput: true })
          : category?.niches.length ? field('niche', chips('niche', category.niches)) : '';
        const quick = '<div class="gm-chip-list">' + quickBusinesses.map(business => button('gm-chip',
          text('brief.quick.' + business.id), { business: business.id }, pressed(data.category === business.category &&
            (data.niche ?? '') === business.niche && (!business.models || has('models', 'in_person'))))).join('') + '</div>';
        const fmt = formatShown(data);
        const formatCards = '<div class="gm-format-cards">' + ['offline', 'online', 'mixed'].map(id => button('gm-format-card',
          '<strong>' + text('brief.format.' + id) + '</strong><small>' + text('brief.format.' + id + '.hint') + '</small>',
          { format: id }, pressed(fmt === id))).join('') + '</div>';
        // One question at a time: how clients reach you, then the industry, then the niche, then how you sell.
        return field('format', formatCards) +
          (fmt && fmt !== 'online' && !data.category ? field('quick', quick) : '') +
          (fmt ? field('category', categories, { forInput: true }) + niches : '') +
          (fmt && data.category && !nicheProfile(data) ? field('models', chips('models', catalog.models.filter(model => model.id !== 'in_person'), { multiple: true }), { name: 'model' }) : '');
      }
      if (step === 2) {
        const current = data.filled?.check === false ? '' : data.check;
        const converted = current > 0 ? Math.round(current * region().rate * 100) / 100 : '';
        const cash = '<div class="gm-number-unit">' + input('check', { type: 'number', value: converted, extra: 'min="0.01" max="1000000000" step="any" inputmode="decimal"' }) +
          '<span>' + escape(region().currency) + '</span></div>';
        return field('items', itemEditor(niche), { forInput: true }) + field('check', cash, { forInput: true }) +
          (choices?.formats ? field('intake', chips('intake', physicalRecords('intake', choices.formats, false),
            { multiple: true, icons: true }), { name: 'formats', caption: briefText('formats.hint') })
            : choices ? '' : field('cycle', chips('cycle', ['day', 'week', 'month', 'long'].map(id => choice(id, 'brief.cycle.' + id)))));
      }
      if (step === 3) {
        // Revenue is five tappable bands plus "not sure": easier on a phone than dragging a slider.
        const range = data.revenueBand ?? -1;
        const model = gm.engine.normalizeBrief({ ...data, dropPct: null, closePct: null, marginPct: null }, catalog);
        const percentages = [['dropPct', model.leak0], ['closePct', model.conv], ['marginPct', model.margin]].map(([id, rate]) =>
          field(id, input(id, { type: 'number', placeholder: numbers.format(rate * 100),
            extra: 'min="0" max="100" step="any" inputmode="decimal"' }), { forInput: true })).join('');
        const revenue = '<div class="gm-chip-list">' + [0, 1, 2, 3, 4, -1].map(index => button('gm-chip', escape(revenueBand(index)),
          { field: 'revenueBand', value: String(index) }, pressed(range === index))).join('') + '</div>';
        return field('size', chips('size', ['solo', 'team', 'mid', 'large'].map(id => choice(id, 'brief.size.' + id)))) +
          (formatShown(data) === 'online' ? '' : locationEditor()) +
          field('revenueBand', revenue, { name: 'revenue' }) +
          field('leads', input('leads', { type: 'number', value: data.filled?.leads === false ? '' : data.leads, extra: 'inputmode="numeric" min="0" max="1000000000" step="1"' }),
            { forInput: true, caption: briefText('leads.hint') }) +
          field('repeatBand', chips('repeatBand', [0, 1, 2].map(id => choice(id, 'brief.repeat.' + id))), { name: 'repeat' }) +
          '<details class="gm-assumptions"' + (data.dropPct != null || data.marginPct != null || data.closePct != null ? ' open' : '') +
          '><summary>' + text('plan.assumptions') + '</summary><p>' + text('plan.assumeHint') + '</p>' + percentages + '</details>' +
          '<p class="gm-field-note">' + escape(briefText('scale.why')) + '</p>';
      }
      if (step === 4) {
        // An online business is not asked about signs, flyers, walk-ins, neighbours or trade shows.
        const offlineOnly = new Set(['src_offline', 'src_maps', 'src_local_partners', 'src_events']);
        const sources = physicalRecords('sources', choices && physicalSources)
          .filter(source => formatShown(data) !== 'online' || !offlineOnly.has(source.id) || has('sources', source.id)).map(source => {
          const live = has('sources', source.id);
          const main = data.mainSource === source.id;
          return '<div class="gm-source-row">' + button('gm-chip', icon(source.icon) + label(source),
            { field: 'sources', value: source.id, multi: true }, pressed(live)) +
            (live ? button('gm-source-star', icon('star'), { main: source.id },
              pressed(main) + ' aria-label="' + text('brief.source.star', { source: local(source.title) }) + '"') : '') + '</div>';
        }).join('');
        return field('sources', '<div class="gm-sources">' + sources + '</div>', { caption: briefText('sources.main') }) +
          field('sourcesOther', input('sourcesOther', { maxLength: 120, placeholder: t('brief.sources.other.ph') }),
            { name: 'sources.other', forInput: true }) +
          (lang === 'ru' ? '<p class="gm-field-note">' + text('brief.insta.note') + '</p>' : '');
      }
      if (step === 5) {
        const intake = physicalRecords('intake', choices?.intake).filter(record => !choices?.formats?.includes(record.id));
        return field('intake', chips('intake', intake, { multiple: true, icons: true }), { caption: briefText('intake.hint') }) +
          field('payment', chips('payment', physicalRecords('payment', choices?.payment), { multiple: true, icons: true })) +
          field('pains', chips('pains', physicalRecords('pains', choices?.pains), { multiple: true, limit: 3 }),
            { caption: briefText('pains.hint') });
      }
      return reviewInputs() + aiChoice() + field('wishes', chips('wishes', physicalRecords('wishes', choices?.wishes), { multiple: true, icons: true })) +
        field('name', input('name', { maxLength: 60, placeholder: briefText('name.ph') }), { forInput: true, caption: text('brief.name.optional') }) +
        field('timing', chips('timing', ['asap', 'soon', 'browsing'].map(id => choice(id, 'brief.timing.' + id))));
    }

    function aiChoice() {
      return state.aiOn ? '<label class="gm-ai-consent"><input type="checkbox" data-gm-ai' + (state.aiConsent ? ' checked' : '') + '>' +
        icon('sparkle') + '<span>' + text(draft().locations?.length ? 'ai.consent' : 'fast.ai') + '</span></label>' : '';
    }

    // All three views use the same effective factors, including measured multi-location data.
    function factors(brief, row) {
      const facts = brief.locationFacts;
      const pct = n => Math.round(n * 10000) / 100;
      return [
        ['leads', profileOf(brief) ? 'plan.visits' : 'plan.leads', row.leads, brief.filled.leads, facts?.visits != null],
        ['check', 'brief.check', Math.round(row.check * region().rate * 100) / 100, brief.filled.check, facts?.averageCheck != null],
        ['dropPct', 'fast.drop', pct(row.leak), brief.dropPct != null && Math.abs(brief.dropPct - row.leak * 100) < .001,
          brief.dropPct != null && brief.dropPct > row.leak * 100 + .001],
        ['closePct', 'fast.close', pct(row.conv), brief.closePct != null, facts?.conversion != null],
        ['marginPct', 'fast.margin', pct(brief.margin), brief.marginPct != null],
      ].map(([id, title, value, entered, measured]) => ({
        id, title, value, measured, entered: !!(entered || measured), step: id === 'check' ? 2 : 3,
        display: id === 'check' ? amountText(row.check) : numbers.format(value) + (id === 'leads' ? '' : '%'),
      }));
    }

    function estimate(data) {
      const brief = gm.engine.normalizeBrief(data, catalog);
      const row = gm.engine.economy(brief, { key: 'now', nodes: [], edges: [] }, catalog);
      const inputs = factors(brief, row);
      return { brief, row, inputs, count: inputs.filter(field => field.entered).length };
    }

    function reviewInputs() {
      return '<section class="gm-review"><h3>' + text('plan.review') + '</h3>' + estimate(draft()).inputs.map(field =>
        button('gm-review-input', '<span>' + text(field.title) + '<small>' +
          text(field.measured ? 'fast.locations' : field.entered ? 'fast.known' : 'fast.assumed') +
          '</small></span><strong>' + field.display + '</strong>' + icon('settings'), { step: field.step })).join('') + '</section>';
    }

    function parseNote() {
      if (state.phase === 'brief' && state.aiPending) {
        return '<p class="gm-field-note gm-text-review" role="status" data-gm-parsing>' + text('fast.parsing') + '</p>';
      }
      if (!state.parseFailed) return '';
      return '<p class="gm-field-note gm-text-review" role="status">' + text(state.parseFailed === 'limit' ? 'fast.limit' :
        state.parseFailed === 'currency' ? 'fast.noRate' : 'plan.parseFailed') + '</p>';
    }

    function actualFormula({ leads, lost, paid }) {
      return text('actual.formula', { processed: numbers.format(leads - lost), lost: numbers.format(lost), paid: numbers.format(paid) });
    }

    function actualSummary(brief, row) {
      const { leads, lost, paid, revenue, costs } = brief.actual ?? draft().actual;
      const error = brief.actual ? '' : gm.engine.actualFigures(draft().actual).error;
      const gross = revenue > 0 && costs != null && costs >= 0 && costs <= revenue ? revenue - costs : null;
      const { rate, currency } = region();
      const formatter = new Intl.NumberFormat(document.documentElement.lang, {
        style: 'currency', currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
      });
      const amount = value => escape(formatter.format(value * rate));
      const ratio = value => numbers.format(value * 100) + '%';
      const stats = [
        ['actual.gross', gross == null ? '—' : amount(gross)],
        ['brief.check', revenue > 0 && paid > 0 ? amount(revenue / paid) : '—'],
        ['fast.close', lost != null && paid > 0 && paid <= leads - lost ? ratio(paid / (leads - lost)) : '—'],
        ['fast.margin', gross == null ? '—' : ratio(gross / revenue)],
      ];
      return '<dl>' + stats.map(([id, value]) => '<div><dt>' + text(id) + '</dt><dd>' +
        (error && error !== 'missing' ? '—' : value) + '</dd></div>').join('') +
        '</dl><div class="gm-preview-total"><small>' + text('plan.loss') + ' · ' + text('verdict.unit') +
        '</small><strong>' + (error ? '—' : amountText(row.leaking)) + '</strong>' +
        (error ? '' : '<span class="gm-unit-cost">' + text(profileOf(brief) ? 'actual.unitVisit' : 'actual.unit') +
          ' · <b>' + amount(gross / (leads - lost)) + '</b></span>') + '</div><p>' +
        (error ? text('actual.' + error) : actualFormula(brief.actual)) + '</p>';
    }

    function actualFields(values, visits) {
      return [
        ['leads', visits ? 'plan.visits' : 'plan.leads'],
        ['lost', visits ? 'actual.left' : 'actual.lost'],
        ['paid', 'actual.paid'],
        ['revenue', 'actual.revenue', true],
        ['costs', 'actual.costs', true],
      ].map(([id, title, cash]) => {
        const value = values[id] == null ? '' : cash ? Number((values[id] * region().rate).toFixed(2)) : values[id];
        return '<label class="gm-number-row"><span>' + text(title) +
          (cash ? ', ' + escape(region().currency) : '') +
          (id === 'costs' ? '<small>' + text('actual.costHint') + '</small>' : '') +
          '</span><span class="gm-value"><input type="number" data-gm-actual="' + id + '" required min="0" value="' +
          escape(value) + '" placeholder="—" ' + (cash ? 'step="any" inputmode="decimal"' : 'step="1" max="1000000000" inputmode="numeric"') +
          '></span></label>';
      }).join('');
    }

    function actualStatus(brief, row) {
      if (!brief.actual) return '<p class="gm-field-note">' + text('actual.' + gm.engine.actualFigures(draft().actual).error) + '</p>';
      return '<div class="gm-actual-inline">' + actualSummary(brief, row) + '</div>';
    }

    function quickReview() {
      const { brief, inputs, count, row } = estimate(draft());
      const category = catalog.categoryById[brief.category];
      const niche = category?.niches.find(item => item.id === brief.niche);
      const actual = draft().actual;
      const mode = brief.locations?.length ? '' : '<div class="gm-figure-switch">' +
        button('gm-text-button', text('actual.percent'), { figures: 'percent' }, pressed(!actual)) +
        button('gm-text-button', text('actual.mode'), { figures: 'actual' }, pressed(!!actual)) + '</div>';
      const fields = actual ? actualFields(actual, profileOf(brief)) : inputs.map(({ id, title, value, entered, measured }) => {
        const unit = id === 'leads' ? '' : id === 'check' ? region().currency : '%';
        const limits = id === 'check' ? 'min="0.01" max="1000000000" step="any"' :
          id === 'leads' ? 'min="0" max="1000000000" step="1"' : 'min="0" max="100" step="any"';
        return '<label class="gm-number-row"><span>' + text(title) + '<small>' +
          text(measured ? 'fast.locations' : entered ? 'fast.known' : 'fast.assumed') + '</small></span>' +
          '<span class="gm-value">' + input(id, { type: 'number', placeholder: value, value: entered ? value : '',
            extra: limits + ' inputmode="' + (id === 'leads' ? 'numeric' : 'decimal') + '"' + (measured ? ' readonly' : '') }) +
          '<span>' + escape(unit) + '</span></span></label>';
      }).join('');
      return '<form class="gm-brief gm-fast" data-gm-p-form="quick"><div class="gm-pane gm-brief-body" data-step="7">' +
        '<div class="gm-quick-cap"><span>' + (brief.filled.category ? label(niche || category) : text('brief.category')) + '</span>' +
        button('gm-text-button', text('fast.more'), { step: 1 }) + '</div><h2 tabindex="-1">' + text('fast.title') + '</h2>' +
        parseNote() + mode + '<p>' + text(actual ? 'actual.hint' : 'fast.hint') + '</p>' + fields +
        (actual ? '<div class="gm-actual-status" aria-live="polite">' + actualStatus(brief, row) + '</div>' :
        (inputs.some(f => f.measured) ? '<p class="gm-field-note">' + text('fast.prior') + '</p>' : '') +
        '<div class="gm-fast-total" aria-live="polite"><span>' + text('fast.predict') +
        '<small>' + text('fast.count', { n: count }) + '</small></span><strong>' + amountText(row.leaking) + '</strong></div>') +
        aiChoice() + '</div><div class="gm-form-actions">' +
        button('gm-text-button', text('brief.back'), { mode: 'back' }) +
        '<button type="submit" class="button"' + (actual && !brief.actual ? ' disabled' : '') + '>' + text('fast.run') + '</button></div></form>';
    }

    function updateReview() {
      const form = content.querySelector('.gm-fast');
      if (!form) return;
      const { brief, inputs, row, count } = estimate(draft());
      const status = form.querySelector('.gm-actual-status');
      if (status) {
        status.innerHTML = actualStatus(brief, row);
        form.querySelector('[type=submit]').disabled = !brief.actual;
        return;
      }
      for (const field of inputs) {
        const control = form.querySelector('[data-gm-p-input="' + field.id + '"]');
        control.placeholder = field.value;
        control.closest('label').querySelector('small').textContent =
          t(field.measured ? 'fast.locations' : field.entered ? 'fast.known' : 'fast.assumed');
      }
      form.querySelector('.gm-fast-total strong').textContent = money(row.leaking);
      form.querySelector('.gm-fast-total small').textContent = t('fast.count', { n: count });
    }

    function briefHtml() {
      if (state.step === 7) return quickReview();
      const step = state.step || 1;
      const progress = [1, 2, 3, 4, 5, 6].map(index => '<li>' + button('gm-progress-step',
        '<span>' + index + '</span><small>' + escape(briefText('step' + index)) + '</small>',
        { step: index }, (index === step ? 'aria-current="step"' : '') +
          (index > furthestStep && state.phase !== 'map' ? ' disabled' : '')) + '</li>').join('');
      const quick = state.phase === 'brief' && state.source === 'text' && (draft().category || (draft().leads != null && draft().check > 0));
      const check = step === 1 && state.phase === 'brief' && state.source === 'text' ? '<p class="gm-field-note gm-text-review">' +
        text(state.detected?.includes('category') ? 'auto.check' : 'auto.noCategory') + '</p>' : '';
      const recalc = state.phase === 'map' ? button('gm-secondary gm-recalc', text('brief.recalc'),
        { recalc: '' }, state.briefDirty || editing || state.aiFailed || (state.aiOn && state.aiConsent !== !!state.ai) ? '' : 'disabled') : '';
      const next = state.phase === 'map' && step === 6 ? '' : '<button type="submit" class="button">' +
        text(step === 6 ? 'brief.analyze' : 'brief.next') + '</button>';
      return '<form class="gm-brief" data-gm-p-form="brief"><ol class="gm-progress" aria-label="' +
        text('brief.progress', { step }) + '">' + progress + '</ol><div class="gm-pane gm-brief-body" data-step="' + step + '">' +
        '<div class="gm-pane-heading"><h2 tabindex="-1">' + escape(briefText('step' + step)) + '</h2>' + recalc + '</div>' +
        (check ? parseNote() : '') + check + briefFields(step) + '<p class="gm-brief-error" role="alert" hidden></p></div>' +
        '<div class="gm-form-actions">' + (step > 1 ? button('gm-secondary', text('brief.back'), { step: step - 1 }) : state.phase === 'brief' ? button('gm-secondary', text('brief.back'), quick ? { step: 7 } : { mode: 'back' }) : '') +
        (quick && step > 1 && step < 6 ? button('gm-text-button', text('fast.quick'), { step: 7 }) : '') +
        next + '</div></form>';
    }

    function effect(block) {
      const key = ['t', 'leak', 'conv', 'repeat', 'check', 'hours'].find(id => block.fx[id] > 0);
      return key ? text('fx.' + key, { n: numbers.format(block.fx[key] * (key === 'hours' ? 1 : 100)) }) : '';
    }

    function libraryGroup(id, title, rows, groupIcon, color) {
      if (!rows.length) return '';
      const onMap = new Set(state.variant.nodes.map(node => node.block));
      const disabled = state.variant.nodes.length >= 60;
      return '<details class="gm-library-group" data-gm-p-group="' + id + '" ' +
        (openGroups.has(id) || blockFilter.trim() ? 'open' : '') + '><summary>' + icon(groupIcon) +
        '<span>' + title + '</span></summary><div class="gm-library-list" style="--gm-stage-color:' + color + '">' +
        rows.map(block => {
          const on = onMap.has(block.id);
          return button('gm-library-card' + (on ? ' gm-library-present' : ''),
            '<span class="gm-library-icon">' + icon(block.icon) + '</span><span class="gm-library-card-text">' +
            '<strong>' + label(block) + '</strong><small>' + escape(local(block.benefit)) + '</small>' +
            '<span class="gm-library-effect">' + (on ? text('lib.onMap') : effect(block)) + '</span></span>' +
            '<span class="gm-library-plus" aria-hidden="true">' + icon(on ? 'check' : 'plus') + '</span>' +
            '<span class="gm-sr">' + text('lib.add') + '</span>',
            { add: block.id }, disabled ? 'disabled' : mobile.matches ? '' : 'draggable="true"');
        }).join('') + '</div></details>';
    }

    function libraryGroups() {
      const query = normalize(blockFilter.trim());
      const profile = profileOf(state.brief);
      const localFit = block => block.when?.profiles?.includes(profile) &&
        (!block.when.intake || block.when.intake.some(id => state.brief?.intake?.includes(id)));
      const eligible = catalog.blocks.filter(block =>
        (block.tier > 0 || block.stage === 'traffic' || localFit(block)) && (!query || normalize(
          [local(block.title), local(block.benefit), ...(block.keywords ?? [])].join(' '),
        ).includes(query)));
      const next = variants[variants.indexOf(state.variant.key) + 1];
      const addition = state.comparison?.differences.find(diff => diff.from === state.variant.key);
      const onMap = new Set(state.variant.nodes.map(node => node.block));
      const candidates = [...new Set(state.variants?.[next]?.nodes.map(node => node.block) ?? [])]
        .filter(id => !onMap.has(id));
      const ranked = next && gm.engine.uplift
        ? gm.engine.uplift(state.brief, state.variant, candidates, catalog).slice(0, 5)
        : addition?.top ?? [];
      const localSuggestions = eligible.filter(block => localFit(block) && !onMap.has(block.id));
      const suggested = query ? [] : [...new Set([...ranked.map(row => catalog.byId[row.block]), ...localSuggestions])]
        .filter(Boolean).slice(0, 5);
      return libraryGroup('suggested', text('lib.suggested'), suggested, 'spark', 'var(--accent)') +
        catalog.stages.map(stage => libraryGroup(stage.id, label(stage), eligible.filter(block => block.stage === stage.id),
          stage.icon, stage.color)).join('') +
        (eligible.length ? '' : '<p class="gm-field-note">' + text('lib.empty') + '</p>');
    }

    function libraryHtml() {
      if (!isEditable()) return '<div class="gm-pane"><p class="gm-field-note">' + text('insp.readOnly') + '</p></div>';
      const count = state.variant.nodes.length;
      const limit = count >= 60 ? '<p class="gm-field-note">' + text('canvas.limit') + ' <a href="' +
        escape(root.dataset.telegram) + '">' + text('lib.limit.action') + '</a></p>' : '';
      return '<section class="gm-pane gm-library"><h2 tabindex="-1">' + text('tab.blocks') + '</h2>' + limit +
        '<input type="search" data-gm-p-block-filter value="' + escape(blockFilter) + '" aria-label="' +
        text('lib.search') + '" placeholder="' + text('lib.search') + '">' +
        '<div data-gm-p-library-groups>' + libraryGroups() + '</div></section>';
    }

    function priceLabel(row) {
      if (row.price.quote || !row.price.max) return text('cmp.quote');
      if (row.price.min === row.price.max) return amountText(row.price.min);
      return text('eco.range', { min: money(row.price.min), max: shortMoney(row.price.max) });
    }

    function paybackLabel(row) {
      return row.payback && !row.price.quote
        ? text('cmp.months', { n: numbers.format(row.payback) }) : text('cmp.paybackLong');
    }

    // Sales layer. Every number comes from the engine; AI texts use {placeholders} that are filled here,
    // so the words and the table can never disagree after edits.
    function salesValues() {
      const e = state.comparison.economies;
      const m = value => shortMoney(Math.max(0, value));
      const mid = row => row.price.quote ? NaN : (row.price.min + row.price.max) / 2;
      const values = { lose: m(e.now.leaking), lose_year: m(e.now.leaking * 12), leads_lost: numbers.format(Math.round(e.now.lostLeads)) };
      for (const key of ['base', 'boost', 'auto']) {
        const row = e[key];
        values['rev.' + key] = m(row.revenue);
        values['gain.' + key] = m(row.profit - e.now.profit);
        values['year.' + key] = m(row.yearProfit);
        values['payback.' + key] = row.payback && !row.price.quote ? t('cmp.months', { n: numbers.format(row.payback) }) : t('cmp.paybackLong');
        values['price.' + key] = row.price.quote || !row.price.max ? t('cmp.quote') : t('eco.range', { min: m(row.price.min), max: m(row.price.max) });
        values['weeks.' + key] = row.weeks.length ? t('cmp.weeks', { from: row.weeks[0], to: row.weeks[1] }) : '';
        values['growth.' + key] = formatPct(row.growth);
      }
      values['gap.base_boost'] = m(e.boost.profit - e.base.profit);
      values['gap.boost_auto'] = m(e.auto.profit - e.boost.profit);
      const upgrade = (mid(e.boost) - mid(e.base)) / (e.boost.profit - e.base.profit);
      values.upgrade = Number.isFinite(upgrade) && upgrade > 0 && upgrade <= 24
        ? t('cmp.months', { n: numbers.format(Math.max(1, Math.ceil(upgrade * 2) / 2)) }) : '';
      const top = state.comparison.differences[1]?.top ?? [];
      values.t1 = local(catalog.byId[top[0]?.block]?.title);
      values.t2 = local(catalog.byId[top[1]?.block]?.title);
      return values;
    }

    const fill = (template, values) => escape(template.replace(/(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)[\uFE0F\u200D]*/gu, '')).replace(/\{([a-z0-9_.]+)\}/g, (all, key) => escape(values[key] ?? ''))
      .replace(/(?<!\.)\.\.(?!\.)/g, '.').replace(/\s{2,}/g, ' ');

    function observation() {
      const { signals, pains } = state.brief;
      return signals?.[0] || (pains.includes('no_shows') ? 'missed_booking' : pains.includes('queues') ? 'counter_wait' : '');
    }

    function overviewHtml() {
      const { variant, brief, comparison, aiPending, ai } = state;
      const category = catalog.categoryById[brief.category];
      const niche = category?.niches.find(item => item.id === brief.niche);
      const signal = observation();
      const risk = variant.edges.some(edge => edge.leak > 0) && comparison.economies.now.leads > 0;
      const type = brief.filled.category ? label(niche || category) : '';
      const name = variant.key !== 'now' ? text('v.' + variant.key) : text(signal ? 'route.' + signal : 'route.title');
      const context = [state.example && text('fast.demo'), (signal || variant.key !== 'now') && text('route.title'), type]
        .filter(Boolean).join(' · ') || text('intro.eyebrow');
      const caption = aiPending ? '<div class="gm-route-wait"><span role="status">' + icon('sparkle') + text('route.wait') +
          '</span>' + button('gm-text-button', text('plan.skip'), { skip: '' }) + '</div>' : (context ? '<p>' + context + '</p>' : '');
      return '<div class="gm-route-copy">' + caption +
        '<h2 tabindex="-1" id="gm-route-title">' + name + '</h2><span>' + text(risk ? 'route.hint' : 'route.switch') + '</span></div>' +
        '<div class="gm-route-result"><div><span>' + text('eco.leaking') + ' · ' + text('verdict.unit') +
        '</span><strong>' + amountText(comparison.economies.now.leaking) + '</strong></div>' +
        '<button type="button" class="button" data-gm-action="plan" aria-controls="gm-steps-title">' +
        text(ai ? 'plan.ai' : 'route.plan') + icon('arrow') + '</button></div>';
    }

    function planSteps() {
      const profile = profileOf(state.brief) || 'online';
      const action = state.brief.pains.includes('no_repeat') ? 'retain' : profile;
      const quiet = !state.comparison.economies.now.leads;
      const fallback = [
        text(quiet ? 'fast.first' : 'plan.' + profile),
        text(quiet || state.brief.pains.includes('no_numbers') ? 'fast.numbers' : 'plan.try.' + action),
        text('plan.test'),
      ];
      const focus = observation();
      if (!quiet) {
        if (focus === 'quote_followup') fallback.splice(0, 3, text('route.logQuote'), text('route.ask'), text('route.replies'));
        if (focus === 'cart_abandon') fallback.splice(0, 3, text('route.cartlog'), text('route.carttest'), text('route.cartmetric'));
        if (focus === 'missed_booking') fallback.splice(0, 3, text('plan.appointments'), text('plan.try.appointments'), text('route.noshows'));
        if (focus === 'counter_wait' && profile === 'food') fallback[2] = text('route.queue');
      }
      const values = salesValues();
      return fallback.map((step, index) => fill(state.ai?.reasons?.[index] || '', values).trim() || step);
    }

    function planHtml() {
      const { brief, comparison: { economies }, variant, example, ai, aiFailed } = state;
      const row = economies.now;
      const profile = profileOf(brief);
      const source = catalog.sources.find(item => item.id === brief.mainSource);
      const intake = catalog.intake.filter(item => brief.intake.includes(item.id));
      const channel = [label(source) || escape(brief.sourcesOther), intake.map(label).join(', ')].filter(Boolean).join(' → ');
      const inputs = factors(brief, row);
      const known = inputs.filter(field => field.entered).length;
      const calc = '<details class="gm-formula"><summary>' + text('plan.calculation') + '</summary><dl>' +
        inputs.map(({ title, display, entered, measured }) => '<div><dt>' + text(title) + '<small>' +
          text(example ? 'pdf.demo' : measured ? 'fast.locations' : entered ? 'fast.known' : 'fast.assumed') +
          '</small></dt><dd>' + display + '</dd></div>').join('') +
        '</dl><p>' + (brief.actual ? actualFormula(brief.actual) : text('plan.formula')) + '</p><p class="gm-equation">' +
        (brief.actual ? numbers.format(brief.actual.lost) + ' × ' + amountText((brief.actual.revenue - brief.actual.costs) /
          (brief.actual.leads - brief.actual.lost)) :
          [inputs[0], inputs[2], inputs[3], inputs[1], inputs[4]].map(field => field.display).join(' × ')) +
        ' ≈ ' + amountText(row.leaking) + '</p></details>';
      const total = brief.actual?.lost ?? 100;
      const n = Math.max(1, Math.round(total / 4));
      const recovered = brief.actual ? text('actual.return', { n: numbers.format(n), total: numbers.format(total) }) : text('fast.saved', { n });
      const projection = row.leaking > 0 ? '<div class="gm-sensitivity"><div><label for="gm-retained">' +
        recovered + '</label><output for="gm-retained">' + amountText(row.leaking * n / total) +
        '</output></div><input id="gm-retained" data-gm-retained type="range" min="0" max="' + total +
        '" step="' + (brief.actual ? 1 : 5) + '" value="' + n + '" style="--share:' + n / total * 100 +
        '%" aria-valuetext="' + (brief.actual ? recovered : n + '%') + '" aria-describedby="gm-effect">' +
        '<small id="gm-effect">' + text('fast.effect') + '</small></div>' :
        '<p class="gm-zero">' + text('fast.zero') + '</p>';
      function comparisonAdditions(key) {
        const previous = variants[variants.indexOf(key) - 1];
        const installed = new Set(state.variants[previous].nodes.map(node => node.block));
        return state.variants[key].nodes.filter(node => !installed.has(node.block))
          .slice(0, 3).map(node => label(catalog.byId[node.block])).join(' · ');
      }
      const options = ['base', 'boost', 'auto'].map(key => {
        const name = text('v.' + key);
        const estimate = economies[key];
        const added = comparisonAdditions(key);
        const description = ai?.pitch?.[key] ? fill(ai.pitch[key], salesValues()) : added || text('v.' + key + '.tagline');
        return '<button type="button" class="gm-path" data-gm-variant="' + key + '" ' + pressed(variant.key === key) + '>' +
          '<strong>' + name + icon('arrow') + '</strong><span>' + description + '</span><small>' + priceLabel(estimate) + '</small></button>';
      }).join('');
      const sourceKey = state.aiPending ? 'route.wait' : example ? 'verdict.example' : aiFailed === 'limit' ? 'fast.limit' :
        aiFailed ? 'plan.failed' : ai ? 'plan.ai' : 'plan.local';
      const headline = ai?.headline && fill(ai.headline, salesValues()).trim();
      const focus = observation();
      const steps = planSteps();
      const hasMessage = /[«“„]/u.test(steps[1]);
      const tip = focus && ai && row.leads > 0 && !hasMessage ?
        '<aside class="gm-action-example"><b>' + text('tip.title') + '</b>' + text('tip.' + focus) + '</aside>' : '';
      const columns = focus ? '<div class="gm-sheet"><button type="button" class="gm-text-button" data-gm-action="copy-columns" aria-live="polite">' +
        text('sheet.copy') + '</button><textarea hidden readonly rows="2" aria-label="' + text('sheet.copy') + '">' +
        text('sheet.' + focus).replaceAll(' · ', '\t') + '</textarea></div>' : '';
      return '<div class="gm-verdict-main"><h2 id="gm-result-title" tabindex="-1">' + text('plan.loss') + '</h2>' +
        '<p class="gm-verdict-sum"><strong>' + amountText(row.leaking) + '</strong> ' + text('verdict.unit') + '</p>' +
        flowFigure(text, row, !!profile, n => numbers.format(n)) +
        '<div class="gm-evidence">' + (brief.actual ? text('actual.gross') + ' · ' + amountText(row.profit) +
          ' · ' + numbers.format(brief.marginPct) + '%' : example ? text('pdf.demo') : text('fast.count', { n: known })) + '</div>' + calc + '</div>' +
        '<div class="gm-plan"><p class="gm-origin">' + (ai ? icon('sparkle') : '') + text(sourceKey) + '</p>' +
        '<h2 tabindex="-1" id="gm-steps-title">' + (headline || text('plan.title')) + '</h2>' + (channel ? '<p class="gm-channel">' + channel + '</p>' : '') +
        '<ol>' + steps.map((item, index) => '<li><div><strong>' +
          text(['route.measure', 'route.change', 'route.compare'][index]) + '</strong>' + item + (index === 0 ? columns : index === 1 ? tip : '') + '</div></li>').join('') + '</ol>' + projection +
        '<div class="gm-plan-actions">' + (example ? button('button', text('mode.demo.back'), { mode: 'restart' }) :
          '<button class="button" type="button" data-gm-action="edit-inputs">' + text('fast.changed') + '</button>') +
        button('gm-text-button', text('plan.map') + icon('arrow'), { 'back-to-map': '' }) + '</div></div>' +
        '<div class="gm-verdict-paths"><h2>' + text('plan.compare') + '</h2><p>' + text('plan.check') + '</p><div>' + options + '</div></div>';
    }

    function recommendationHtml(values) {
      const e = state.comparison.economies;
      if (state.variant.key !== 'boost' || e.boost.profit <= e.now.profit) return '';
      let reasons = [
        e.boost.payback && !e.boost.price.quote ? text('rec.r1', values) : text('rec.r1.quote', values),
        values.t1 && e.boost.profit > e.base.profit ? text(values.t2 ? 'rec.r2' : 'rec.r2.one', values) : '',
        values.upgrade ? text('rec.r3', values) : '',
        text('rec.r4', values),
      ];
      reasons = reasons.filter(Boolean).slice(0, 4);
      const toAuto = e.auto.profit > e.boost.profit ? '<p class="gm-rec-next">' + text('rec.auto', values) + '</p>' : '';
      return '<section class="gm-rec" aria-labelledby="gm-rec-title"><p class="gm-rec-kicker">' + icon('sparkle') +
        text('plan.estimate') + '</p><h3 id="gm-rec-title">' + text('rec.title') + '</h3>' +
        '<ul>' + reasons.map(item => '<li>' + icon('check') + '<span>' + item + '</span></li>').join('') + '</ul>' + toAuto +
        '<div class="gm-rec-actions">' + (state.variant.key === 'boost' ? '' : button('gm-secondary', text('rec.show'), { variant: 'boost' })) +
        (state.example ? '' : '<button type="button" class="button" data-gm-action="handoff">' + icon('telegram') + text('fast.discuss') + '</button>') +
        '</div></section>';
    }

    function objectionsHtml(values) {
      const items = state.ai?.objections?.length ? state.ai.objections.map(item => ({ q: fill(item.q, values), a: fill(item.a, values) }))
        : [1, 2, 3].map(n => ({ q: text('obj.' + n + '.q'), a: text('obj.' + n + '.a', values) }));
      return '<section class="gm-objections"><h3>' + text('obj.title') + '</h3>' + items.map(item =>
        '<details><summary>' + item.q + '</summary><p>' + item.a + '</p></details>').join('') + '</section>';
    }

    function nudgeHtml() {
      if (!state.comparison || state.phase !== 'map') return '';
      const order = ['now', 'base', 'boost', 'auto'];
      const next = order[order.indexOf(state.variant.key) + 1];
      if (!next) return '<p class="gm-nudge gm-nudge-top">' + icon('check') + text('nudge.top') + '</p>';
      const e = state.comparison.economies;
      const gap = e[next].profit - e[state.variant.key].profit;
      if (gap <= 0) return '';
      return button('gm-nudge', icon('trend') + '<span>' + text('nudge.next', { variant: t('v.' + next), money: shortMoney(gap) }) + '</span>' +
        '<span aria-hidden="true">→</span>', { variant: next });
    }

    function locationValue(field, value) {
      if (value == null) return text('cmp.noValue');
      if (['averageCheck', 'revenue', 'spend', 'costPerLead', 'costPerThousand'].includes(field)) return amountText(value);
      if (field === 'conversion') return numbers.format(value * 100) + '%';
      return numbers.format(value);
    }

    function locationStats(fields, data, complete = null) {
      return '<dl class="gm-location-stats">' + fields.map(field => '<div><dt>' + text('locations.' + field) +
        '</dt><dd>' + locationValue(field, data[field]) +
        (complete && data[field] != null && !complete[field] ? '<small>' + text('locations.partial') + '</small>' : '') +
        '</dd></div>').join('') + '</dl>';
    }

    function locationsReport() {
      const edit = !state.example && isEditable() ? button('gm-text-button', text('locations.edit'), { 'open-locations': '' }) : '';
      const data = gm.engine.locationSummary?.(state.brief?.locations);
      if (!data?.locations.length) return edit;
      const { locations, totals, complete, coverage } = data;
      return '<details class="gm-location-report" data-gm-p-location-report' + (openLocationReport ? ' open' : '') + '><summary>' +
        text('locations.titleCount', { count: locations.length }) + '</summary><div class="gm-location-report-body">' +
        locationStats(['visits', 'sales', 'conversion', 'revenue', 'spend', 'reach', 'leads', 'costPerLead', 'costPerThousand'], totals, { ...complete, costPerLead: true, costPerThousand: true }) +
        (coverage.revenue < locations.length ? '<p>' + text('locations.coverage', { count: coverage.revenue, total: locations.length }) + '</p>' : '') +
        '<p>' + text('locations.reportNote') + '</p>' + locations.map((location, index) =>
          '<section class="gm-location-result"><h3>' + escape(locationTitle(location, index)) + '</h3>' +
          locationStats(['visits', 'sales', 'averageCheck', 'conversion', 'revenue'], location) +
          (location.campaigns.length ? '<h4>' + text('locations.campaigns') + '</h4>' +
            locationStats(['spend', 'reach', 'leads', 'costPerLead', 'costPerThousand'], location, {
              ...location.campaignsComplete, costPerLead: true, costPerThousand: true,
            }) + location.campaigns.map((campaign, i) => {
              const channel = t('locations.channel.' + campaign.channel) || campaign.channel;
              const name = campaign.name?.trim();
              return '<div class="gm-location-campaign-result"><strong>' +
                escape(name || channel || t('locations.campaign', { n: i + 1 })) + '</strong>' +
                (name && channel ? '<p>' + escape(channel) + '</p>' : '') +
                locationStats(['spend', 'reach', 'leads', 'costPerLead', 'costPerThousand'], campaign) + '</div>';
            }).join('') : '') +
          '</section>').join('') + edit + '</div></details>';
    }

    function comparisonHtml() {
      const comparison = state.comparison;
      if (!comparison) return '';
      const { economies, differences } = comparison;
      const measuredVisits = !!profileOf(state.brief);
      const omitted = text('cmp.noValue');
      const metric = (id, value) => '<div><dt>' + text(id === 'yearProfit' ? 'fast.compare' : 'cmp.' + id) + '</dt><dd>' + value + '</dd></div>';
      const cards = ['base', 'boost', 'auto'].map(key => {
        const row = economies[key];
        return '<article class="gm-vcard" data-key="' + key + '"' + (state.variant.key === key ? ' data-active' : '') + '>' +
          '<div class="gm-vcard-head"><h3>' + text('v.' + key) + '</h3>' +
          '<span class="gm-vcard-growth">' + formatPct(row.growth) + '</span></div>' +
          '<p class="gm-vcard-revenue"><strong>' + amountText(row.revenue) + '</strong> <span>' + text('cmp.perMonth') + '</span></p>' +
          '<dl>' + metric('yearProfit', amountText(row.yearProfit)) + metric('price', priceLabel(row)) +
          metric('payback', paybackLabel(row)) +
          metric('launch', row.weeks.length ? text('cmp.weeks', { from: row.weeks[0], to: row.weeks[1] }) : omitted) +
          metric(measuredVisits ? 'leakVisits' : 'leakLeads', numbers.format(Math.round(row.projectedLostLeads))) +
          metric('hours', row.hours ? '−' + text('eco.hours', { n: numbers.format(row.hours) }) : omitted) + '</dl>' +
          button('gm-text-button', text('cmp.show'), { variant: key },
            'aria-label="' + text('cmp.show') + ': ' + text('v.' + key) + '"') + '</article>';
      }).join('');
      const top = Math.max(...variants.map(key => economies[key].revenue), 1);
      const bars = '<div class="gm-bars" role="img" aria-label="' + text('cmp.revenue') + '">' + variants.map(key =>
        '<div class="gm-bar" data-key="' + key + '"' + (state.variant.key === key ? ' data-active' : '') + '><span>' + text('v.' + key) +
        '</span><i style="--w:' + Math.max(3, Math.round(economies[key].revenue / top * 100)) + '%"></i><b>' + escape(shortMoney(economies[key].revenue)) +
        '</b></div>').join('') + '</div>';
      const table = bars + '<p class="gm-baseline">' + text(measuredVisits ? 'cmp.nowVisits' : 'cmp.now', { money: amountText(economies.now.revenue),
        leads: numbers.format(Math.round(economies.now.projectedLostLeads)) }) + '</p>' +
        '<div class="gm-vcards" aria-label="' + text('tab.compare') + '">' + cards + '</div>';
      const values = salesValues();
      const aiGaps = state.ai?.gaps?.length === 3 ? state.ai.gaps : null;
      const diff = '<section class="gm-differences"><h3>' + text('cmp.differences') + '</h3>' +
        differences.map((row, i) => {
          const aiGap = row.money <= 0 || measuredVisits && i === 0 ? null : aiGaps?.[i];
          return '<article class="gm-difference"><h4>' + (aiGap ? fill(aiGap.title, values) : escape(row.title)) + '</h4><strong>' +
            text('cmp.growth.month', { money: money(row.money) }) + '</strong><p>' + (aiGap ? fill(aiGap.text, values) : escape(row.text)) + '</p>' +
            (row.top?.length ? '<ul>' + row.top.map(item => '<li>' + label(catalog.byId[item.block]) + '</li>').join('') + '</ul>' : '') +
            '</article>';
        }).join('') + '</section>';
      const guarantees = config.guarantees?.length ? '<section class="gm-proof"><h3>' + text('cmp.guarantees') +
        '</h3><ul>' + config.guarantees.map(item => '<li>' + escape(local(item)) + '</li>').join('') + '</ul></section>' : '';
      const reviews = config.reviews?.length ? '<section class="gm-proof"><h3>' + text('cmp.reviews') + '</h3>' +
        [...config.reviews].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(item =>
          '<figure><blockquote>' + escape(local(item.text)) + '</blockquote><figcaption><a href="' +
          escape(item.url) + '" target="_blank" rel="noopener">' + escape(item.name) + '</a>' +
          (item.business ? ' · ' + escape(item.business) : '') + '</figcaption></figure>').join('') + '</section>' : '';
      const incomplete = economies.now.defaultsUsed.length && isEditable() && !state.example
        ? button('gm-text-button gm-defaults-note', text('brief.defaults'), { defaults: economies.now.defaultsUsed.includes('check') ? 2 : 3 }) : '';
      const oldOfflineMap = isEditable() && !state.example && !state.shared && profileOf(state.brief) &&
        !state.variants.now.nodes.some(node => node.block === 'ent_counter');
      const refreshScenario = oldOfflineMap
        ? button('gm-secondary', text('brief.recalc.local'), { recalc: '' }) : '';
      const pitch = state.ai?.pitch?.[state.variant.key];
      const headline = state.ai?.headline ? fill(state.ai.headline, values) : text('cmp.headline', values);
      return '<section class="gm-pane gm-compare-pane"><h2 tabindex="-1">' + text('tab.compare') + '</h2>' +
        '<p class="gm-headline">' + headline + '</p>' +
        '<p class="gm-variant-description">' + (pitch ? fill(pitch, values) : text('v.' + state.variant.key + '.tagline')) + '</p>' +
        (state.example ? button('button gm-own-map', text('mode.demo.back'), { mode: 'restart' }) : '') +
        (state.shared ? button('gm-secondary', text('act.saveShared'), { saveshared: '' }) : '') + refreshScenario +
        table.replace('<p class="gm-baseline">', recommendationHtml(values) + '<p class="gm-baseline">') +
        locationsReport() + incomplete + diff + objectionsHtml(values) + guarantees + reviews + '</section>';
    }

    function reportCopy() {
      const view = document.createElement('template');
      view.innerHTML = state?.comparison ? comparisonHtml() : '';
      const read = (parent, selector) => parent.querySelector(selector)?.textContent.trim() ?? '';
      return {
        headline: read(view.content, '.gm-headline'),
        reasons: state?.comparison ? planSteps().map(step => {
          const line = document.createElement('span');
          line.innerHTML = step;
          return line.textContent;
        }) : [],
        differences: [...view.content.querySelectorAll('.gm-difference')].map(article => ({
          title: read(article, 'h4'), text: read(article, 'p'),
        })),
      };
    }

    function settingInput(node, key) {
      const provider = catalog.providers[key];
      if (!provider) return '';
      const values = provider.options.filter(item => !item.locales || item.locales.includes(lang));
      const choice = node.settings?.[key] ?? provider.default?.[lang] ?? '';
      return provider.multiple
        ? '<fieldset class="gm-brief-field"><legend>' + label(provider) + '</legend><div class="gm-chip-list">' +
          values.map(option => button('gm-chip', label(option), { set: key, value: option.id },
            pressed(Array.isArray(choice) && choice.includes(option.id)) + (isEditable() ? '' : ' disabled'))).join('') +
          '</div></fieldset>'
        : '<label class="gm-setting-label">' + label(provider) + '<select data-gm-p-set="' + key + '"' +
          (isEditable() ? '' : ' disabled') + '>' + (!provider.default ? '<option value="">' + text('insp.provider.none') + '</option>' : '') +
          values.map(option => '<option value="' + option.id + '"' + (option.id === choice ? ' selected' : '') + '>' +
            label(option) + '</option>').join('') + '</select></label>';
    }

    function inspectorHtml() {
      const node = selected();
      if (!node) return '';
      const block = catalog.byId[node.block];
      const info = currentEconomy();
      const contribution = gm.engine.contribution(state.brief, state.variant, catalog).find(item => item.id === node.id);
      const connected = state.variant.edges.some(edge => edge.from === node.id || edge.to === node.id);
      const canUseSplit = list(node.settings?.paymentMethods).some(method => ['dolyami', 'split'].includes(method)) &&
        !state.variant.nodes.some(item => item.block === 'pay_split');
      const estimate = pricing[block.service]?.[info?.price.tier];
      const share = node.settings?.crmSystem === 'custom' ? 1 : block.share;
      const price = Array.isArray(estimate) ? t('eco.range', { min: money(estimate[0] * share), max: shortMoney(estimate[1] * share) }) :
        estimate ? money(estimate * share) : '';
      const effectMoney = contribution?.revenue > 0 ? text('insp.effect.money', { money: shortMoney(contribution.revenue) }) : '';
      const effectHours = block.fx.hours > 0 ? text('insp.effect.hours', {
        hours: numbers.format(block.fx.hours * (state.brief.hoursK || 1) * (connected ? 1 : .5)),
      }) : '';
      const targets = state.variant.nodes.filter(other => other.id !== node.id &&
        !state.variant.edges.some(edge => edge.from === node.id && edge.to === other.id));
      const targetOptions = () => '<option value="">' + text('insp.provider.none') + '</option>' + targets.map(item =>
        '<option value="' + escape(item.id) + '">' + label(catalog.byId[item.block]) + '</option>').join('');
      const outgoing = isEditable() && targets.length ? state.variant.edges.filter(edge => edge.from === node.id) : [];
      const replacements = catalog.blocks.filter(other =>
        other.stage === block.stage && other.id !== block.id && other.tier > 0);
      return '<section class="gm-pane gm-inspector"><div class="gm-inspector-heading">' + icon(block.icon) +
        '<h2 tabindex="-1">' + label(block) + '</h2></div>' +
        '<h3>' + text('insp.why') + '</h3><p>' + escape(node.note || local(block.benefit)) + '</p>' +
        (connected ? '' : '<p class="gm-field-note">' + text('canvas.orphan') + '</p>') +
        '<h3>' + text('insp.effect') + '</h3><p class="gm-inspector-effect">' +
        [effectMoney, effectHours].filter(Boolean).join('<br>') + (effectMoney || effectHours ? '' : effect(block) || text('insp.effect.none')) + '</p>' +
        (block.settingKeys?.length ? '<h3>' + text('insp.settings') + '</h3><div class="gm-settings">' +
          block.settingKeys.map(key => settingInput(node, key)).join('') + '</div>' : '') +
        (canUseSplit && isEditable() ? button('gm-secondary', text('insp.split'), { add: 'pay_split' }) : '') +
        '<h3>' + text('insp.built') + '</h3><p>' + (block.service
          ? text('insp.service.' + block.service) + '<br>' + (price ? text('insp.price', { price }) : text('insp.unpriced'))
          : text('insp.price.included')) + '</p>' +
        (isEditable() ? '<div class="gm-inspector-tools">' +
          (targets.length ? '<label>' + text('insp.connect') + '<select data-gm-p-connect>' + targetOptions() + '</select></label>' : '') +
          outgoing.map(edge => {
            const target = state.variant.nodes.find(item => item.id === edge.to);
            return target ? '<label>' + text('insp.reconnect', { name: local(catalog.byId[target.block]?.title) }) +
              '<select data-gm-p-reconnect="' + escape(edge.id) + '">' + targetOptions() + '</select></label>' : '';
          }).join('') +
          (replacements.length ? '<label>' + text('insp.replace') + '<select data-gm-p-replace><option value="">' +
            text('insp.provider.none') + '</option>' + replacements.map(item =>
              '<option value="' + item.id + '">' + label(item) + '</option>').join('') + '</select></label>' : '') +
          button('gm-secondary gm-danger', text('insp.remove'), { delete: node.id }) +
          '</div>' : '<p class="gm-field-note">' + text('insp.readOnly') + '</p>') + '</section>';
    }

    function tabsHtml(active) {
      const ids = [...(state.example ? [] : ['brief']), 'blocks', 'compare', ...(selected() ? ['block'] : [])];
      const buttons = ids.map(id => button('gm-tab', text('tab.' + id), { tab: id },
        'id="gm-tab-' + id + '" role="tab" aria-selected="' + (id === active) +
        '" aria-controls="gm-tab-panel" tabindex="' + (id === active ? 0 : -1) + '"')).join('');
      return '<div class="gm-panel-nav">' + button('gm-text-button gm-back-to-map', text('panel.backToMap'), { 'back-to-map': '' }) +
        '<div class="gm-tabs" role="tablist" aria-label="' + text('panel.tabs') + '">' + buttons + '</div></div>';
    }

    function renderEconomy() {
      const row = currentEconomy();
      if (!row || state.phase !== 'map') {
        economy.replaceChildren();
        economyKey = '';
        clearTimeout(announce);
        return;
      }
      const current = state.comparison.economies.now;
      const identity = JSON.stringify([row.key, row.revenue, row.growth, current.leaking, row.price, row.payback,
        region().currency, region().rate, economyOpen]);
      if (identity === economyKey) return;
      economyKey = identity;
      const canGrow = current.key !== row.key;
      const summary = text(row.payback && !row.price.quote ? 'eco.preview' : 'eco.preview.noPayback', {
        variant: t('v.' + row.key),
        growth: formatPct(row.growth),
        months: row.payback ? t('cmp.months', { n: numbers.format(row.payback) }).replace(/^≈\s*/, '') : '',
      });
      const was = canGrow ? '<small>' + text('eco.was', { money: money(current.revenue) }) + '</small>' : '';
      const stats = '<dl class="gm-economy-stats"><div><dt>' + text('eco.revenue') + '</dt><dd><span>' +
        amountText(row.revenue) + '</span>' + was + '</dd></div><div class="gm-growth"><dt>' + text('eco.growth') +
        '</dt><dd>' + formatPct(row.growth) + '</dd></div><div class="gm-loss"><dt>' +
        text('eco.leaking') + '</dt><dd>' +
        amountText(current.leaking) + '</dd></div><div><dt>' + text('eco.payback') + '</dt><dd>' +
        (canGrow ? paybackLabel(row) : text('cmp.noValue')) + '</dd></div><div><dt>' + text('eco.build') +
        '</dt><dd>' + (canGrow ? priceLabel(row) : text('cmp.noValue')) + '</dd></div></dl>';
      const body = '<div class="gm-economy-content" data-open="' + economyOpen + '">' + stats +
        nudgeHtml() + '<p class="gm-economy-footnote">' + text('eco.footnote') + '</p></div>';
      let visible = economy.querySelector('.gm-economy-visible');
      if (!visible) {
        economy.innerHTML = '<div class="gm-economy-visible"></div><p class="gm-sr" role="status" data-gm-p-announce></p>';
        visible = economy.querySelector('.gm-economy-visible');
      }
      const hidden = economy.querySelector('[data-gm-p-announce]');
      visible.innerHTML = button('gm-economy-toggle', summary + '<span aria-hidden="true">' + (economyOpen ? '▴' : '▾') + '</span>',
        { economy: '' }, 'aria-expanded="' + economyOpen + '"') + body;
      clearTimeout(announce);
      announce = setTimeout(() => {
        hidden.textContent = t('eco.announce', {
          variant: t('v.' + row.key), money: money(row.revenue), growth: numbers.format(Math.round(row.growth * 100)),
        });
        lastAnnouncement = Date.now();
      }, Math.max(120, 2000 - (Date.now() - lastAnnouncement)));
    }

    function snapshotFocus(mount) {
      const focus = document.activeElement;
      if (!focus || !mount.contains(focus)) return '';
      if (focus.id) return '#' + CSS.escape(focus.id);
      for (const key of ['data-gm-p-add', 'data-gm-p-example', 'data-gm-p-mode', 'data-gm-p-main',
        'data-gm-p-format', 'data-gm-p-step', 'data-gm-p-recalc', 'data-gm-p-additem', 'data-gm-p-business',
        'data-gm-p-variant', 'data-gm-p-set', 'data-gm-p-delete', 'data-gm-p-replace', 'data-gm-p-connect', 'data-gm-p-reconnect',
        'data-gm-p-location-presence', 'data-gm-p-add-campaign', 'data-gm-p-remove-campaign', 'data-gm-p-remove-location']) {
        if (focus.hasAttribute(key)) return '[' + key + '="' + CSS.escape(focus.getAttribute(key)) + '"]';
      }
      if (focus.hasAttribute('data-gm-p-field')) return '[data-gm-p-field="' +
        CSS.escape(focus.dataset.gmPField) + '"][data-gm-p-value="' + CSS.escape(focus.dataset.gmPValue) + '"]';
      return '';
    }

    function renderContent(force = false) {
      const tab = tabName();
      const focus = snapshotFocus(content);
      const scroll = content.querySelector('.gm-pane')?.scrollTop ?? 0;
      const openQuestions = new Set([...content.querySelectorAll('.gm-objections details[open] summary')].map(summary => summary.textContent));
      const needStep = state.phase === 'brief' || (state.phase === 'map' && tab === 'brief');
      if (needStep && !force) {
        const key = [state.phase, state.step, state.phase === 'brief' && state.aiPending, region().currency, region().rate].join();
        if (key === briefMountKey && content.querySelector('.gm-brief')) return;
        briefMountKey = key;
      }
      if (!needStep) briefMountKey = '';
      if (state.phase === 'brief') content.innerHTML = briefHtml();
      else if (state.phase === 'map') {
        const body = { brief: briefHtml, blocks: libraryHtml, compare: comparisonHtml, block: inspectorHtml }[tab]?.() ?? '';
        content.innerHTML = tabsHtml(tab) + '<div id="gm-tab-panel" class="gm-tab-panel" role="tabpanel" aria-labelledby="gm-tab-' +
          tab + '">' + body + '</div>';
      } else {
        content.replaceChildren();
      }
      content.toggleAttribute('data-enter', previous.phase !== state.phase || previous.tab !== tab || previous.step !== state.step);
      if (force || previous.phase === state.phase && previous.tab === tab && previous.step === state.step) {
        const pane = content.querySelector('.gm-pane');
        for (const summary of content.querySelectorAll('.gm-objections summary')) {
          if (openQuestions.has(summary.textContent)) summary.parentElement.open = true;
        }
        if (pane) pane.scrollTop = scroll;
        if (focus) content.querySelector(focus)?.focus({ preventScroll: true });
      }
    }

    function render(next) {
      if (next.phase !== 'brief' && next.phase !== 'map') {
        pendingItem = '';
        formatPick = categoryFilter = '';
        allCategories = false;
        locationChoice = '';
        openLocationRows.clear();
        openLocationReport = false;
      }
      state = next;
      editing = !!next.briefDirty;
      const moved = state.phase !== previous.phase;
      const tab = tabName();
      if (moved) {
        overlay.innerHTML = overlayHtml();
        if (['choose', 'resume'].includes(state.phase)) furthestStep = 1;
      } else if (state.phase === 'brief' || state.phase === 'choose' && !state.aiPending) {
        overlay.innerHTML = overlayHtml();
      }
      if (state.phase === 'brief' && state.step !== 7) furthestStep = Math.max(furthestStep, state.step || 1);
      const hadTabFocus = content.contains(document.activeElement) && document.activeElement.matches('[role="tab"]');
      renderContent();
      renderEconomy();
      if (previous.phase && moved && ['choose', 'resume'].includes(state.phase)) {
        overlay.querySelector('h2')?.focus({ preventScroll: true });
      } else if ((moved || previous.step !== state.step) && (state.phase === 'brief' || tab === 'brief')) {
        content.querySelector('h2')?.focus({ preventScroll: true });
      } else if (moved && state.phase === 'map') {
        content.querySelector('h2')?.focus({ preventScroll: true });
      } else if (state.phase === 'map' && previous.tab !== tab) {
        const selectedTab = content.querySelector('[aria-selected="true"]');
        if (tab !== 'block' || hadTabFocus) selectedTab?.focus({ preventScroll: true });
      }
      previous = { phase: state.phase, tab, step: state.step };
    }

    function changed(values, rerender = false) {
      const edited = draft();
      if (!Object.hasOwn(values, 'actual') && ['check', 'leads', 'dropPct', 'closePct', 'marginPct', 'locations'].some(k => k in values)) {
        delete edited.actual;
        actualCache.delete(edited);
      }
      Object.assign(edited, values);
      edited.filled ??= {};
      Object.entries(values).forEach(([field, value]) => {
        edited.filled[field] = Array.isArray(value) ? value.length > 0 : value !== '' && value !== null;
      });
      editing = true;
      const recalc = content.querySelector('[data-gm-p-recalc]');
      if (recalc) recalc.disabled = false;
      const error = content.querySelector('.gm-brief-error');
      if (error) error.hidden = true;
      content.querySelectorAll('[data-invalid]').forEach(node => node.removeAttribute('data-invalid'));
      if (state.phase === 'brief') overlay.innerHTML = overlayHtml();
      if (rerender) renderContent(true);
      else updateReview();
      emit('brief', { draft: edited });
    }

    function revealInvalidLocation(target) {
      const row = target.closest('.gm-location-card');
      if (row) row.open = true;
    }

    function locationFieldsValid(omit = null) {
      const target = [...content.querySelectorAll('.gm-locations :invalid')].find(input => !omit?.contains(input));
      if (!target) return true;
      revealInvalidLocation(target);
      target.reportValidity();
      return false;
    }

    function hasCampaignData(campaign) {
      return Boolean(campaign.name?.trim() || campaign.channel || campaignMeasures.some(key => campaign[key] != null));
    }

    function hasLocationData(location) {
      return Boolean(location.name?.trim() || locationMeasures.some(key => location[key] != null) || list(location.campaigns).some(hasCampaignData));
    }

    function replaceLocations(locations) {
      locationChoice = locations.length ? 'yes' : 'no';
      changed({ locations }, true);
    }

    function setLocationCount(count) {
      const old = list(draft().locations);
      const limit = gm.engine.locationLimits?.locations ?? 20;
      if (!Number.isInteger(count) || count < 0 || count > limit || !locationFieldsValid()) return false;
      if (count === old.length) {
        if (!count) {
          locationChoice = 'no';
          renderContent(true);
        }
        return true;
      }
      const removed = old.slice(count);
      if (removed.some(hasLocationData) && !window.confirm(t('locations.confirmPoints', { n: removed.length }))) return false;
      const locations = old.slice(0, count);
      while (locations.length < count) {
        const location = { id: crypto.randomUUID(), name: '', visits: null, sales: null, averageCheck: null, campaigns: [] };
        locations.push(location);
      }
      removed.forEach(location => openLocationRows.delete(location.id));
      replaceLocations(locations);
      return true;
    }

    function updateLocation(id, update, rerender) {
      const locations = list(draft().locations);
      const index = locations.findIndex(location => location.id === id);
      if (index < 0) return;
      changed({ locations: locations.map((location, i) => i === index ? { ...location, ...update(location) } : location) }, rerender);
    }

    function removeLocation(id, control) {
      const locations = list(draft().locations);
      const index = locations.findIndex(item => item.id === id);
      const location = locations[index];
      if (!location || !locationFieldsValid(control.closest('.gm-location-card'))) return;
      if (hasLocationData(location) && !window.confirm(t('locations.confirmPoint', { name: locationTitle(location, index) }))) return;
      openLocationRows.delete(id);
      replaceLocations(locations.filter(item => item.id !== id));
      content.querySelector('[data-gm-p-location-count], [data-gm-p-location-presence="yes"]')?.focus();
    }

    function addCampaign(id) {
      if (!locationFieldsValid()) return;
      const location = list(draft().locations).find(item => item.id === id);
      if (!location || location.campaigns.length >= (gm.engine.locationLimits?.campaigns ?? 8)) return;
      const campaign = { id: crypto.randomUUID(), channel: '', name: '', spend: null, reach: null, leads: null };
      openLocationRows.set(id, true);
      updateLocation(id, previous => ({ campaigns: [...previous.campaigns, campaign] }), true);
      content.querySelector('#' + CSS.escape('gm-location-' + id + '-' + campaign.id + '-channel'))?.focus();
    }

    function removeCampaign(id, control) {
      const row = control.closest('[data-gm-p-location]');
      const locationId = row?.dataset.gmPLocation;
      const location = list(draft().locations).find(item => item.id === locationId);
      const campaign = location?.campaigns.find(item => item.id === id);
      if (!campaign || !locationFieldsValid(control.closest('.gm-location-campaign'))) return;
      if (hasCampaignData(campaign) && !window.confirm(t('locations.confirmCampaign'))) return;
      updateLocation(locationId, previous => ({ campaigns: previous.campaigns.filter(item => item.id !== id) }), true);
      content.querySelector('[data-gm-p-add-campaign="' + CSS.escape(locationId) + '"]')?.focus();
    }

    function locationInputChanged(target) {
      const row = target.closest('[data-gm-p-location]');
      if (!row || !target.validity.valid) return;
      const { gmPLocationField, gmPCampaignField, gmPCampaign } = target.dataset;
      const field = gmPLocationField ?? gmPCampaignField;
      const monetary = field === 'averageCheck' || field === 'spend';
      const value = target.type === 'number' ? (target.value === '' ? null : target.valueAsNumber / (monetary ? region().rate || 1 : 1)) : target.value;
      if (gmPCampaignField) {
        updateLocation(row.dataset.gmPLocation, previous => ({ campaigns: previous.campaigns.map(campaign =>
          campaign.id === gmPCampaign ? { ...campaign, [field]: value } : campaign) }), false);
        if (field === 'channel') {
          const reach = target.closest('.gm-location-campaign').querySelector('[data-gm-p-campaign-field="reach"]');
          reach.closest('label').querySelector('span').textContent = t(value === 'influencer' ? 'locations.influencerReach' : 'locations.reach');
        }
      } else {
        updateLocation(row.dataset.gmPLocation, () => ({ [field]: value }), false);
        if (field === 'visits') row.querySelector('[data-gm-p-location-field="sales"]').max = value ?? 1e9;
        if (field === 'name') {
          const index = list(draft().locations).findIndex(location => location.id === row.dataset.gmPLocation);
          row.querySelector('summary').textContent = locationTitle({ name: value }, index);
        }
      }
    }

    function profileChanges(values, profile = profileOf({ ...draft(), ...values })) {
      if (profile === profileOf(draft())) return values;
      const choices = physicalChoices[profile];
      for (const [field, privateIds] of Object.entries(physicalOnly)) {
        const selected = values[field] ?? draft()[field];
        if (!selected?.length) continue;
        const allowed = [...(choices?.[field] ?? []), ...(field === 'intake' ? choices?.formats ?? [] : [])];
        const retained = selected.filter(id => !privateIds.has(id) || allowed.includes(id));
        if (retained.length !== selected.length) values[field] = retained;
      }
      return values;
    }

    function toggleList(field, id) {
      const old = draft()[field] ?? [];
      const newValues = old.includes(id) ? old.filter(value => value !== id) : [...old, id];
      if (field === 'pains' && newValues.length > 3) return;
      if (field === 'wishes' && id === 'advise' && newValues.includes('advise')) newValues.splice(0, newValues.length, 'advise');
      if (field === 'wishes' && id !== 'advise' && newValues.includes('advise')) newValues.splice(newValues.indexOf('advise'), 1);
      const main = field === 'sources'
        ? { mainSource: newValues.includes(draft().mainSource) ? draft().mainSource : newValues[0] ?? '' } : {};
      changed(profileChanges({ [field]: newValues, ...main }), true);
    }

    // How clients reach the business: offline (they come or you go to them), online, or both.
    // It is derived from the models list, so saved maps keep working; formatPick remembers an explicit choice.
    function formatOf(data) {
      const models = data.models ?? [];
      if (models.includes('in_person')) return models.includes('digital') ? 'mixed' : 'offline';
      return data.category && models.length ? 'online' : '';
    }
    const formatShown = data => formatPick || formatOf(data);
    function withFormat(models, format) {
      const rest = models.filter(model => model !== 'in_person');
      if (format === 'offline') return ['in_person', ...rest.filter(model => model !== 'digital')];
      if (format === 'online') return rest.length ? rest : ['services'];
      if (format === 'mixed') return ['in_person', ...(rest.includes('digital') ? rest : [...rest, 'digital'])];
      return models;
    }

    function setBusiness(category, niche, explicitModels) {
      const profile = nicheProfile({ category, niche });
      let models = explicitModels ?? (
        profile === 'food' ? ['in_person', 'goods'] :
        profile === 'appointments' ? ['in_person', 'services', 'booking'] :
        nicheProfile(draft()) ? [] : list(draft().models)
      );
      if (formatPick) models = withFormat(models, formatPick);
      changed(profileChanges({ category, niche, nicheCustom: '', models },
        profileOf({ category, niche, models, locations: draft().locations })), true);
    }

    function setChoice(field, id) {
      if (field === 'category') {
        categoryFilter = '';
        allCategories = false;
        if (draft().category === id) {
          renderContent(true);
          return;
        }
        setBusiness(id, '');
      } else if (field === 'niche') {
        setBusiness(draft().category, draft().niche === id ? '' : id);
      } else {
        const numeric = field === 'repeatBand' || field === 'revenueBand';
        const same = String(draft()[field] ?? (field === 'revenueBand' ? -1 : '')) === id;
        const value = same && !['size'].includes(field) ? (numeric ? null : '') : numeric ? (id === '-1' ? null : Number(id)) : id;
        changed({ [field]: value }, true);
      }
    }

    function addItem(item, focus = true) {
      const value = item.trim().slice(0, 100);
      const old = draft().items ?? [];
      if (!value || old.includes(value) || old.length >= 12) return;
      if (pendingItem.trim() === value) pendingItem = '';
      changed({ items: [...old, value] }, focus);
      if (focus) content.querySelector('[data-gm-p-input="items"]')?.focus({ preventScroll: true });
    }

    function stepValid(step) {
      const data = draft();
      if (step === 1) return formatShown(data) && data.category && (data.models?.length || nicheProfile(data));
      if (step === 3) return data.size;
      return step !== 4 || data.sources?.length || data.sourcesOther?.trim();
    }

    function formSubmit(event) {
      const type = event.target.dataset.gmPForm;
      if (!type) return;
      event.preventDefault();
      if (type === 'text') {
        const textarea = event.target.querySelector('textarea');
        if (textarea.value.trim()) emit('parse', { text: textarea.value });
        return;
      }
      if (type === 'quick') {
        if (draft().actual && gm.engine.actualFigures(draft().actual).error) return;
        emit('analyze', { draft: draft() });
        return;
      }
      const step = state.step || 1;
      if (!locationFieldsValid() || !validateSteps(step)) return;
      if (step === 2) addItem(content.querySelector('[data-gm-p-input="items"]')?.value ?? '', false);
      if (step === 6) emit('analyze', { draft: draft() });
      else emit('step', { step: step + 1 });
    }

    function validateSteps(through) {
      const step = [1, 3, 4].find(index => index <= through && !stepValid(index));
      if (!step) return true;
      if (state.step !== step) emit('step', { step });
      const error = content.querySelector('.gm-brief-error');
      error.textContent = t(step === 4 ? 'brief.source.one' : 'brief.required');
      error.hidden = false;
      const data = draft();
      const missing = step === 1 ? [!formatShown(data) && 'format', !data.category && 'category', !data.models?.length && 'models'] :
        step === 3 ? [!data.size && 'size'] : step === 4 ? ['sources'] : [];
      content.querySelectorAll('[data-invalid]').forEach(node => node.removeAttribute('data-invalid'));
      const targets = missing.filter(Boolean).map(id => content.querySelector('[data-field="' + id + '"]')).filter(Boolean);
      targets.forEach(node => node.setAttribute('data-invalid', ''));
      const first = targets[0];
      if (first) {
        first.append(error);
        first.scrollIntoView({ block: 'center', behavior: 'instant' });
        first.querySelector('button, input')?.focus({ preventScroll: true });
      } else error.scrollIntoView({ block: 'nearest' });
      return false;
    }

    function goToMap() {
      toolbar.closest('.gm-workbench').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
      toolbar.querySelector('[data-gm-variant][aria-pressed="true"]')?.focus({ preventScroll: true });
    }

    function showOnMobile() {
      if (!mobile.matches) return false;
      panel.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
      content.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
      return true;
    }

    function syncPanelToggle() {
      if (mobile.matches) panelToggle.removeAttribute('aria-expanded');
      else panelToggle.setAttribute('aria-expanded', String(!root.classList.contains('is-panel-collapsed')));
    }

    function updateTextCounter(textarea) {
      overlay.querySelector('output').textContent = t('auto.counter', { n: numbers.format(textarea.value.length) });
      overlay.querySelector('button[type="submit"]').disabled = !textarea.value.trim();
    }

    function click(event) {
      const control = event.target.closest('button');
      if (!control || !root.contains(control) || control.disabled) return;
      const data = control.dataset;
      const node = selected();
      if (data.gmPFigures) {
        if (control.getAttribute('aria-pressed') === 'true') return;
        const edited = draft();
        if (edited.actual) {
          actualCache.set(edited, edited.actual);
          changed({ actual: null }, true);
        } else {
          const actual = actualCache.get(edited) ?? { leads: edited.filled?.leads === false ? null : edited.leads };
          changed({ actual }, true);
        }
        content.querySelector('[data-gm-p-figures][aria-pressed="true"]')?.focus({ preventScroll: true });
        return;
      }
      if ('gmPBackToMap' in data) {
        goToMap();
        return;
      }
      if (data.gmPStep && draft().actual && gm.engine.actualFigures(draft().actual).error) {
        if (content.querySelector('.gm-brief')?.reportValidity()) content.querySelector('.gm-actual-status')?.scrollIntoView({ block: 'nearest' });
        return;
      }
      if ((data.gmPStep || 'gmPRecalc' in data) && !content.querySelector('.gm-brief')?.reportValidity()) return;
      if (!data.gmPRemoveLocation && !data.gmPRemoveCampaign && !locationFieldsValid()) return;
      if (data.gmPLocationPresence) {
        const yes = data.gmPLocationPresence === 'yes';
        if (setLocationCount(yes ? list(draft().locations).length || 1 : 0)) {
          content.querySelector(yes ? '[data-gm-p-location-count]' : '[data-gm-p-location-presence="no"]')?.focus();
        }
      } else if (data.gmPAddCampaign) addCampaign(data.gmPAddCampaign);
      else if (data.gmPRemoveCampaign) removeCampaign(data.gmPRemoveCampaign, control);
      else if (data.gmPRemoveLocation) removeLocation(data.gmPRemoveLocation, control);
      else if ('gmPOpenLocations' in data) {
        emit('tab', { tab: 'brief' });
        emit('step', { step: 3 });
        content.querySelector('#gm-locations-title')?.scrollIntoView({ block: 'nearest' });
        (content.querySelector('[data-gm-p-location-count]') ??
          content.querySelector('[data-gm-p-location-presence="yes"]'))?.focus({ preventScroll: true });
      } else if (data.gmPMode) emit('mode', { mode: data.gmPMode });
      else if ('gmPImport' in data) emit('import');
      else if ('gmPRestore' in data) emit('description', { restore: true });
      else if (data.gmPExample) {
        const text = gm.example(document.documentElement.lang, data.gmPExample)?.text
          ?? t('auto.example' + data.gmPExample + '.text');
        emit('description', { text, exampleId: data.gmPExample });
      } else if ('gmPSkip' in data) emit('skip');
      else if (data.gmPTab) emit('tab', { tab: data.gmPTab });
      else if ('gmPAllcats' in data) { allCategories = !allCategories; content.querySelector('[data-gm-p-category-options]').innerHTML = categoryOptions(); }
      else if (data.gmPFormat) {
        formatPick = data.gmPFormat;
        const models = withFormat(list(draft().models), formatPick);
        changed(profileChanges({ models }, profileOf({ ...draft(), models })), true);
      }
      else if (data.gmPStep) {
        const next = Number(data.gmPStep);
        if (next === 7 || next <= state.step || validateSteps(next - 1)) emit('step', { step: next });
      } else if ('gmPRecalc' in data) {
        if (validateSteps(6)) emit('analyze', { draft: draft() });
      }
      else if (data.gmPBusiness) {
        const business = quickBusinesses.find(item => item.id === data.gmPBusiness);
        if (business) {
          formatPick = 'offline';
          categoryFilter = '';
          setBusiness(business.category, business.niche, business.models);
        }
      } else if (data.gmPField) {
        if (data.gmPMulti) toggleList(data.gmPField, valueOf(control));
        else setChoice(data.gmPField, valueOf(control));
      } else if (data.gmPMain) changed({ mainSource: data.gmPMain }, true);
      else if (data.gmPAdditem) addItem(data.gmPAdditem);
      else if (data.gmPRemoveitem) changed({ items: draft().items.filter(item => item !== data.gmPRemoveitem) }, true);
      else if (data.gmPVariant) {
        emit('variant', { key: data.gmPVariant });
        if (mobile.matches) goToMap();
      }
      else if (data.gmPDefaults) {
        emit('tab', { tab: 'brief' });
        emit('step', { step: Number(data.gmPDefaults) });
      } else if ('gmPSaveshared' in data) emit('save-shared');
      else if (data.gmPAdd && isEditable()) emit('add', { block: data.gmPAdd });
      else if (data.gmPDelete && isEditable()) emit('delete', { ids: [data.gmPDelete] });
      else if (data.gmPSet && node && isEditable()) {
        const options = list(node.settings[data.gmPSet]);
        const id = valueOf(control);
        const values = options.includes(id) ? options.filter(value => value !== id) : [...options, id];
        emit('settings', { id: node.id, settings: { ...node.settings, [data.gmPSet]: values } });
      } else if ('gmPEconomy' in data) {
        economyOpen = !economyOpen;
        renderEconomy();
        economy.querySelector('[data-gm-p-economy]')?.focus({ preventScroll: true });
      }
    }

    function inputChanged(event) {
      const { target } = event;
      const { dataset, value } = target;
      if (dataset.gmActual) {
        const id = dataset.gmActual;
        const rate = ['revenue', 'costs'].includes(id) ? region().rate : 1;
        const actual = { ...draft().actual, [id]: value === '' ? null : target.valueAsNumber / rate };
        const { factors } = gm.engine.actualFigures(actual);
        changed({ actual, ...(factors ? { ...factors, currency: region().currency, includesRepeats: true } : {}) });
      } else if (target.id === 'gm-business-text') {
        overlay.querySelector('[data-gm-p-example][aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
        emit('description', { text: value });
        updateTextCounter(target);
      } else if (dataset.gmPLocationField || dataset.gmPCampaignField) {
        locationInputChanged(target);
      } else if ('gmPCategoryFilter' in dataset) {
        categoryFilter = value;
        content.querySelector('[data-gm-p-category-options]').innerHTML = categoryOptions();
      } else if ('gmPBlockFilter' in dataset) {
        blockFilter = value;
        content.querySelector('[data-gm-p-library-groups]').innerHTML = libraryGroups();
      } else if (dataset.gmPInput === 'revenueBand') {
        const index = Number(value);
        const label = revenueBand(index);
        target.setAttribute('aria-valuetext', label);
        content.querySelector('[data-gm-p-revenue-value]').textContent = label;
        changed({ revenueBand: index === -1 ? null : index });
      } else if (dataset.gmPInput === 'check') {
        const amount = target.validity.valid && target.valueAsNumber > 0 ? target.valueAsNumber : null;
        changed({ check: amount === null ? null : amount / region().rate, currency: region().currency });
      } else if (['leads', 'dropPct', 'closePct', 'marginPct'].includes(dataset.gmPInput)) {
        changed({ [dataset.gmPInput]: target.validity.valid && Number.isFinite(target.valueAsNumber) ? target.valueAsNumber : null });
      } else if (dataset.gmPInput === 'items') {
        pendingItem = value;
      } else if (dataset.gmPInput) {
        changed({ [dataset.gmPInput]: value });
      }
    }

    function key(event) {
      const { target, key } = event;
      if (key === 'Enter' && target.dataset.gmPInput === 'items') {
        event.preventDefault();
        addItem(target.value);
      } else if (target.dataset.gmPTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) {
        event.preventDefault();
        const tabs = [...content.querySelectorAll('[data-gm-p-tab]')];
        const current = tabs.indexOf(target);
        const index = key === 'Home' ? 0 : key === 'End' ? tabs.length - 1 :
          (current + (key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
        tabs[index]?.click();
      } else if (key === 'Enter' && 'gmPCategoryFilter' in target.dataset) {
        event.preventDefault();
        content.querySelector('[data-gm-p-category-options] button')?.click();
      }
    }

    root.addEventListener('click', click);
    root.addEventListener('submit', formSubmit);
    root.addEventListener('input', inputChanged);
    root.addEventListener('keydown', key);
    root.addEventListener('invalid', ({ target }) => revealInvalidLocation(target), true);
    root.addEventListener('change', ({ target }) => {
      if ('gmPLocationCount' in target.dataset) {
        if (!setLocationCount(Number(target.value))) target.value = String(list(draft().locations).length);
        return;
      }
      const node = selected();
      if (!node || !isEditable()) return;
      if ('gmPConnect' in target.dataset && target.value) emit('connect', { from: node.id, to: target.value });
      if (target.dataset.gmPReconnect && target.value) emit('reconnect', { id: target.dataset.gmPReconnect, to: target.value });
      if ('gmPReplace' in target.dataset && target.value) emit('replace', { id: node.id, block: target.value });
      if (target.matches('select[data-gm-p-set]')) {
        const settings = { ...node.settings, [target.dataset.gmPSet]: target.value };
        if (!target.value) delete settings[target.dataset.gmPSet];
        emit('settings', { id: node.id, settings });
      }
    });
    root.addEventListener('dragstart', event => {
      const control = event.target.closest('[data-gm-p-add][draggable]');
      if (!control || !isEditable() || !event.dataTransfer) return;
      event.dataTransfer.setData('application/x-devlarion-block', control.dataset.gmPAdd);
      event.dataTransfer.effectAllowed = 'copy';
    });
    root.addEventListener('toggle', ({ target }) => {
      if (!target.isConnected) return;
      const { gmPLocation, gmPGroup: group } = target.dataset;
      if (gmPLocation) openLocationRows.set(gmPLocation, target.open);
      if (target.hasAttribute('data-gm-p-location-report')) openLocationReport = target.open;
      if (group && !blockFilter.trim()) {
        if (target.open) openGroups.add(group);
        else openGroups.delete(group);
      }
    }, true);
    mobile.addEventListener('change', syncPanelToggle);
    syncPanelToggle();
    return { render, reportCopy, showOnMobile, planHtml, overviewHtml };
  }

  gm.renderChooser = renderChooser;
  gm.createPanel = createPanel;
})();
