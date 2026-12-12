(() => {
  'use strict';

  const gm = (typeof window === 'undefined' ? globalThis : window);
  const api = gm.DevlarionGM ??= {};
  const keys = ['now', 'base', 'boost', 'auto'];
  const flowStages = ['traffic', 'entry', 'capture', 'process', 'pay', 'deliver', 'retain'];
  const tiers = ['small', 'medium', 'large'];
  const bounds = [[0, 60], [8, 13], [14, 21], [20, 30]];
  const growthCeiling = [0, .45, 1.2, 2.4];
  const trafficCeiling = [1, 1.25, 1.6, 2.2];
  const midpoints = [150000, 650000, 3000000, 12000000, 30000000];
  const sizeData = {
    solo: [.35, 600, .5, 0], team: [1, 700, 1, 0],
    mid: [3, 900, 2.2, 1], large: [9, 1100, 4, 2],
  };
  const string = (value, max = 120) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const present = value => Array.isArray(value) ? value.length > 0 : value != null && value !== '';
  const intersects = (a = [], b = []) => a.some(value => b.includes(value));
  const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
  const idOf = value => typeof value === 'string' ? value : value.id;
  const unique = values => [...new Set(values)];
  const indexed = records => Object.fromEntries(records.map(row => [row.id, row]));
  const blocksById = catalog => catalog.byId ?? indexed(catalog.blocks);
  const categoriesById = catalog => catalog.categoryById ?? indexed(catalog.categories);

  function list(value, allowed, max = Infinity) {
    const ids = allowed.map(idOf);
    return Array.isArray(value) ? unique(value.filter(item => ids.includes(item))).slice(0, max) : [];
  }

  const locationLimits = Object.freeze({ locations: 20, campaigns: 8 });
  const maxLocationMetric = 1000000000;
  const locationCount = value => Number.isInteger(value) && value >= 0 && value <= maxLocationMetric ? value : null;
  const locationMoney = value => Number.isFinite(value) && value >= 0 && value <= maxLocationMetric ? value : null;
  const safeAmount = value => Number.isFinite(value) && value <= Number.MAX_SAFE_INTEGER ? value : null;
  const sumKnown = values => {
    const known = values.filter(value => value !== null);
    return known.length ? safeAmount(known.reduce((sum, value) => sum + value, 0)) : null;
  };
  const campaignMetrics = ['spend', 'reach', 'leads'];

  function locationRows(value, limit, defaultId, clean) {
    if (!Array.isArray(value)) return [];
    const used = new Set();
    return value.slice(0, limit).filter(record).map((item, index) => {
      const id = safeId(item.id) && !used.has(item.id) ? item.id : defaultId + (index + 1);
      let uniqueId = id;
      while (used.has(uniqueId)) uniqueId += '_';
      used.add(uniqueId);
      return clean(item, uniqueId);
    });
  }

  function normalizeLocations(value) {
    return locationRows(value, locationLimits.locations, 'location-', (location, id) => {
      const visits = locationCount(location.visits);
      const sales = locationCount(location.sales);
      return {
        id,
        name: string(location.name, 100),
        visits,
        sales: visits !== null && sales !== null && sales > visits ? null : sales,
        averageCheck: locationMoney(location.averageCheck),
        campaigns: locationRows(location.campaigns, locationLimits.campaigns, 'campaign-', (campaign, campaignId) => {
          const channel = string(campaign.channel, 40).toLowerCase();
          return {
            id: campaignId,
            channel: /^[a-z][a-z0-9_-]{0,39}$/.test(channel) ? channel : '',
            name: string(campaign.name, 100),
            spend: locationMoney(campaign.spend),
            reach: locationCount(campaign.reach),
            leads: locationCount(campaign.leads),
          };
        }),
      };
    });
  }

  function locationSummary(value) {
    const locations = normalizeLocations(value).map(location => {
      const { visits, sales, averageCheck } = location;
      const campaigns = location.campaigns.map(campaign => ({
        ...campaign,
        costPerLead: campaign.spend !== null && campaign.leads > 0 ? campaign.spend / campaign.leads : null,
        costPerThousand: campaign.spend !== null && campaign.reach > 0 ? campaign.spend / campaign.reach * 1000 : null,
      }));
      const adMetrics = Object.fromEntries(campaignMetrics.map(key => [key, sumKnown(campaigns.map(campaign => campaign[key]))]));
      const campaignsComplete = Object.fromEntries(campaignMetrics.map(key => [key, campaigns.length > 0 && campaigns.every(campaign => campaign[key] !== null)]));
      return {
        ...location, ...adMetrics, campaigns, campaignsComplete,
        conversion: visits > 0 && sales !== null ? sales / visits : null,
        revenue: sales === 0 ? 0 : sales !== null && averageCheck !== null ? safeAmount(sales * averageCheck) : null,
        costPerLead: campaignsComplete.spend && campaignsComplete.leads && adMetrics.leads > 0 ? adMetrics.spend / adMetrics.leads : null,
        costPerThousand: campaignsComplete.spend && campaignsComplete.reach && adMetrics.reach > 0 ? adMetrics.spend / adMetrics.reach * 1000 : null,
      };
    });
    const additive = ['visits', 'sales', 'revenue', ...campaignMetrics];
    const totals = Object.fromEntries(additive.map(key => [key, sumKnown(locations.map(location => location[key]))]));
    const coverage = Object.fromEntries(additive.map(key => [key, locations.filter(location => location[key] !== null).length]));
    const complete = Object.fromEntries(additive.map(key => [key, totals[key] !== null && locations.every(location =>
      campaignMetrics.includes(key) ? location.campaignsComplete[key] : location[key] !== null)]));
    const measured = locations.filter(location => location.revenue !== null);
    const measuredSales = sumKnown(measured.map(location => location.sales));
    coverage.averageCheck = locations.filter(location => location.averageCheck !== null).length;
    totals.averageCheck = measuredSales > 0 && totals.revenue !== null ? totals.revenue / measuredSales : null;
    complete.averageCheck = complete.revenue && complete.sales && totals.sales > 0 && totals.averageCheck !== null;
    const measuredConversion = locations.filter(location => location.sales !== null && location.visits !== null);
    const measuredVisits = sumKnown(measuredConversion.map(location => location.visits));
    coverage.conversion = measuredConversion.length;
    totals.conversion = measuredVisits > 0 ? sumKnown(measuredConversion.map(location => location.sales)) / measuredVisits : null;
    complete.conversion = complete.visits && complete.sales && totals.conversion !== null;
    totals.costPerLead = complete.spend && complete.leads && totals.leads > 0 ? totals.spend / totals.leads : null;
    totals.costPerThousand = complete.spend && complete.reach && totals.reach > 0 ? totals.spend / totals.reach * 1000 : null;
    return { locations, totals, coverage, complete };
  }

  function profileFor(brief = {}) {
    const onsite = brief.models?.includes('in_person') || brief.intake?.includes('counter') || brief.locations?.length > 0;
    if (brief.category === 'food' && (['coffee', 'cafe'].includes(brief.niche) || onsite)) return 'food';
    if ((brief.category === 'beauty' && brief.niche && (onsite || !brief.models?.length)) ||
        (onsite && (brief.models?.includes('booking') || brief.intake?.includes('appointments')))) return 'appointments';
    return onsite ? 'location' : '';
  }

  // Keep the observed bottleneck as a fixed code. Never retain the customer's story.
  const signals = {
    counter_wait: /(?:у (?:стойки|кассы) очередь|(?:сто[яи]т|уходят|теряем|ждут|длинн[а-я]*|утром)[^.!?]{0,20}очеред|очеред[ьи] (?:у|перед|к|за) (?:касс|стойк)|queue (?:at|before)|wait in line)/u,
    quote_followup: /(?:после (?:смет|расчет|кп|коммерческого предложени)[^.!?]{0,60}(?:молч|теря|пропад|забы|не отвеч|нет ответ|нет связ)|(?:забывают|не успева[ею]т) перезвонить|(?:go quiet|stop replying|no reply) after (?:the |a )?(?:quote|estimate))/u,
    missed_booking: /(?:неявк[аиу]|не приходят (?:на|по|к)|запис[а-я]*[^.!?]{0,50}не приход|пропускают (?:визит|запис)|no[- ]shows?|missed appointments?)/u,
    cart_abandon: /(?:(?:броса|оставля|забыва)[а-я]* (?:товар[ы]? в )?корзин|(?:уходят|бросают) (?:при оформлении|на этапе оплаты)|abandon(?:ed)? (?:the )?cart|cart abandonment)/u,
    slow_first_reply: /(?:долго (?:отвеча|ждут ответа)|не успева[а-я]* ответить|slow (?:first )?(?:reply|response))/u,
  };

  const businessSignals = values => list(values, Object.keys(signals), 3);

  // One month, one paid outcome per processed enquiry. Never infer a ticket
  // from an empty period or count all non-buyers as unanswered enquiries.
  function actualFigures(values) {
    const { leads, lost, paid, revenue, costs } = values ?? {};
    const actual = { leads, lost, paid, revenue, costs };
    if ([leads, lost, paid].some(n => n != null && (!Number.isSafeInteger(n) || n < 0 || n > 1e9)) ||
        [revenue, costs].some(n => n != null && (!Number.isFinite(n) || n < 0 || n > Number.MAX_SAFE_INTEGER))) {
      return { error: 'invalid' };
    }
    if (leads != null && lost > leads) return { error: 'lostHigh' };
    if (leads != null && lost != null && paid > leads - lost) return { error: 'paidHigh' };
    if (paid === 0 || revenue === 0 || leads === 0) return { error: 'empty' };
    if (revenue != null && costs > revenue) return { error: 'negative' };
    if (Object.values(actual).some(n => n == null)) return { error: 'missing' };
    const factors = {
      leads, check: revenue / paid, dropPct: lost / leads * 100,
      closePct: paid / (leads - lost) * 100, marginPct: (revenue - costs) / revenue * 100,
    };
    return { actual, factors };
  }

  function normalizeBrief(raw = {}, catalog = api.catalog) {
    const source = record(raw) ? raw : {};
    const locations = normalizeLocations(source.locations);
    const { actual, factors } = locations.length || !source.actual ? {} : actualFigures(source.actual);
    const input = actual ? { ...source, ...factors } : source;
    const categories = categoriesById(catalog);
    const category = Object.hasOwn(categories, input.category) ? categories[input.category] : categories.other;
    const size = Object.hasOwn(sizeData, input.size) ? input.size : 'team';
    const [sizeFactor, hourRate, hoursK] = sizeData[size];
    const percent = value => Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
    const marginPct = percent(input.marginPct);
    const dropPct = percent(input.dropPct);
    const closePct = percent(input.closePct);
    const conv = closePct === null ? category.conv : closePct / 100;
    const check = Number.isFinite(input.check) && input.check > 0 ? Math.min(input.check, Number.MAX_SAFE_INTEGER) : category.check;
    const revenueBand = Number.isInteger(input.revenueBand) && input.revenueBand >= 0 && input.revenueBand <= 4
      ? input.revenueBand : null;
    const repeatBand = Number.isInteger(input.repeatBand) && input.repeatBand >= 0 && input.repeatBand <= 2
      ? input.repeatBand : null;
    const estimates = revenueBand === null ? category.leads * sizeFactor : midpoints[revenueBand] / (check * (conv || category.conv));
    const leads = Number.isFinite(input.leads) && input.leads >= 0
      ? clamp(Math.round(input.leads), 0, Number.MAX_SAFE_INTEGER)
      : clamp(Math.round(estimates), 10, Number.MAX_SAFE_INTEGER);
    const intakeRecords = indexed(catalog.intake);
    const intake = list(
      Array.isArray(input.intake) ? input.intake.map(id => Object.hasOwn(intakeRecords, id) ? intakeRecords[id].parseAs ?? id : id) : [],
      catalog.intake.filter(row => !row.parseAs),
    );
    const models = list(input.models, catalog.models);
    const sources = list(input.sources, catalog.sources);
    let locationFacts;
    if (locations.length) {
      const { locations: measured, totals, complete } = locationSummary(locations);
      const estimates = complete.sales ? measured.map(location => location.revenue ?? safeAmount(location.sales * check)) : [];
      const revenue = estimates.every(value => value !== null) ? sumKnown(estimates) : null;
      locationFacts = {
        visits: complete.visits ? totals.visits : null,
        sales: complete.sales ? totals.sales : null,
        conversion: complete.conversion ? totals.conversion : null,
        averageCheck: complete.averageCheck ? totals.averageCheck : null,
        revenue, measuredRevenue: complete.revenue ? totals.revenue : null,
      };
    }
    const brief = {
      name: string(input.name, 60),
      category: category.id,
      niche: category.niches.some(item => item.id === input.niche) ? input.niche : '',
      nicheCustom: category.id === 'other' ? string(input.nicheCustom, 100) : '',
      models: models.length ? models : [...category.models],
      items: Array.isArray(input.items) ? unique(input.items.map(item => string(item, 100)).filter(Boolean)).slice(0, 12) : [],
      check, marginPct, dropPct, closePct,
      cycle: ['day', 'week', 'month', 'long'].includes(input.cycle) ? input.cycle : category.cycle,
      size,
      revenueBand,
      leads,
      repeatBand,
      sources,
      mainSource: sources.includes(input.mainSource) ? input.mainSource : sources[0] ?? '',
      sourcesOther: string(input.sourcesOther, 120),
      intake,
      payment: list(input.payment, catalog.payment),
      pains: list(input.pains, catalog.pains, 3),
      ...(input.signals?.length ? { signals: businessSignals(input.signals) } : {}),
      wishes: list(input.wishes, catalog.wishes),
      timing: ['asap', 'soon', 'browsing'].includes(input.timing) ? input.timing : null,
      currency: /^[A-Z]{3}$/.test(input.currency) ? input.currency : 'RUB',
      ...(locations.length ? { locations } : {}),
    };
    const filled = Object.fromEntries(Object.keys(brief).map(field => [
      field, typeof input.filled?.[field] === 'boolean' ? input.filled[field] : present(input[field]),
    ]));
    filled.category &&= Object.hasOwn(categories, input.category);
    filled.niche &&= !!brief.niche;
    filled.models &&= models.length > 0;
    filled.size &&= Object.hasOwn(sizeData, input.size);
    filled.check &&= Number.isFinite(input.check) && input.check > 0;
    filled.leads &&= Number.isFinite(input.leads) && input.leads >= 0;
    filled.revenueBand &&= revenueBand !== null;
    filled.repeatBand &&= repeatBand !== null;
    if (actual) for (const key of Object.keys(factors)) filled[key] = true;
    const leak0 = dropPct !== null ? dropPct / 100 : intake.length ? Math.max(.12, Math.min(...intake.map(id => intakeRecords[id].leak))) : .25;
    return {
      ...brief, ...(actual ? { actual } : {}),
      ...(!locations.length && (actual || input.includesRepeats === true) ? { includesRepeats: true } : {}),
      filled, conv, margin: marginPct === null ? category.margin : marginPct / 100, repeat0: [.08, .33, .5][repeatBand] ?? category.repeat,
      leak0, hourRate, hoursK, ...(locationFacts ? { locationFacts } : {}),
    };
  }

  function layout(variant, catalog = api.catalog, { force = false } = {}) {
    if (variant.edited && !force) return variant;
    const blocks = blocksById(catalog);
    const columns = Object.fromEntries([...flowStages, 'insight'].map(stage => [stage, []]));
    for (const node of variant.nodes) columns[blocks[node.block].stage].push(node);
    const order = new Map(catalog.blocks.map((block, index) => [block.id, index]));
    Object.values(columns).forEach(nodes => nodes.sort((a, b) => order.get(a.block) - order.get(b.block)));
    const step = nodes => nodes.length > 6 ? 72 : 96;
    const height = nodes => nodes.length ? (nodes.length - 1) * step(nodes) + (nodes.length > 6 ? 56 : 72) : 0;
    const tallest = Math.max(...flowStages.map(stage => height(columns[stage])));
    const coordinates = new Map();
    flowStages.forEach((stage, lane) => {
      const nodes = columns[stage];
      nodes.forEach((node, row) => coordinates.set(node.id, {
        x: 80 + lane * 280,
        y: Math.round((tallest - height(nodes)) / 2) + row * step(nodes),
      }));
    });
    const center = 80 + 3.5 * 280;
    columns.insight.forEach((node, i, list) => coordinates.set(node.id, {
      x: center + (i - (list.length - 1) / 2) * 240, y: -140,
    }));
    return { ...variant, nodes: variant.nodes.map(node => ({ ...node, ...coordinates.get(node.id) })) };
  }

  function makeVariant(key, ids, catalog) {
    const order = [...flowStages, 'insight'];
    const wanted = new Set(ids);
    const nodes = order.flatMap(stage => catalog.blocks
      .filter(block => block.stage === stage && wanted.has(block.id)))
      .map((block, index) => ({ id: 'n' + (index + 1), block: block.id, x: 0, y: 0, settings: {}, note: '' }));
    return { key, edited: false, nodes, edges: [] };
  }

  function connect(variant, catalog, leak, profile = '', risk = 'entry') {
    const blocks = blocksById(catalog);
    const lanes = Object.fromEntries([...flowStages, 'insight'].map(stage => [stage, []]));
    for (const node of variant.nodes) lanes[blocks[node.block].stage].push(node);
    const nodesByBlock = Object.fromEntries(variant.nodes.map(node => [node.block, node]));
    const edges = [];
    const seen = new Set();
    function add(from, to, kind = 'flow') {
      if (!from || !to || from.id === to.id) return;
      const pair = from.id + '>' + to.id;
      if (seen.has(pair)) return;
      seen.add(pair);
      const edge = { id: 'e' + (edges.length + 1), from: from.id, to: to.id, kind };
      if (variant.key === 'now' && blocks[from.block].stage === risk) edge.leak = leak;
      edges.push(edge);
    }
    for (const [index, stage] of flowStages.entries()) {
      const nextStage = flowStages.slice(index + 1).find(id => lanes[id]?.length);
      for (const node of lanes[stage] ?? []) {
        const block = blocks[node.block];
        if (stage === 'retain') {
          if (block.fx.t > 0 || block.id === 'ret_referral' || (profile && block.fx.repeat > 0)) {
            add(node, nodesByBlock.ent_counter ?? lanes.entry?.[0], 'loop');
          }
          continue;
        }
        const preferred = (block.next ?? []).map(id => nodesByBlock[id]).filter(Boolean);
        if (profile) {
          const location = nodesByBlock.ent_counter;
          const publicPage = nodesByBlock.ent_point_menu ?? nodesByBlock.ent_point_profile;
          const target = stage === 'traffic'
            ? (block.id === 'src_offline' ? location : publicPage) ?? location
            : preferred[0];
          add(node, target ?? lanes[nextStage]?.[0]);
          if (node.block === 'ent_point_menu') add(node, nodesByBlock.cap_counter_pairing);
          if (node.block === 'cap_booking') add(node, nodesByBlock.del_remind);
          if (node.block === 'proc_booking_schedule') add(node, nodesByBlock.del_waitlist);
          if (node.block === 'pay_point_sbp') {
            add(node, nodesByBlock.del_counter);
            add(node, nodesByBlock.del_pickup);
            add(node, nodesByBlock.del_courier_local);
          }
          continue;
        }
        if (variant.key === 'now') {
          for (const target of lanes[nextStage] ?? []) add(node, target);
          continue;
        }
        if (stage === 'pay') {
          preferred.filter(target => blocks[target.block].stage === 'pay').forEach(target => add(node, target));
          add(node, lanes[nextStage]?.[0]);
        } else if (node.block === 'ent_tgbot') {
          add(node, preferred[0] ?? lanes[nextStage]?.[0]);
        } else {
          for (const target of (preferred.length ? preferred : (lanes[nextStage] ?? [])).slice(0, 3)) add(node, target);
        }
      }
    }
    for (const node of lanes.insight ?? []) {
      const targets = profile ? (blocks[node.block].next ?? []).map(id => nodesByBlock[id]).filter(Boolean) : [];
      if (targets.length) {
        add(node, targets[0], 'data');
        add(node, targets.find(target => blocks[target.block].stage === 'pay') ?? lanes.pay[0], 'data');
      } else {
        add(node, nodesByBlock.proc_crm ?? lanes.process[0], 'data');
        add(node, lanes.pay[0], 'data');
      }
    }
    return { ...variant, edges };
  }

  function buildNow(raw, catalog = api.catalog) {
    const brief = normalizeBrief(raw, catalog);
    const intake = catalog.intake.filter(row => brief.intake.includes(row.id)).flatMap(row => row.blocks);
    const payment = catalog.payment.filter(row => brief.payment.includes(row.id)).flatMap(row => row.blocks);
    const blocks = blocksById(catalog);
    const profile = profileFor(brief);
    if (profile) {
      const appointment = profile === 'appointments';
      const capture = appointment ? 'cap_appointment_manual' : profile === 'food' ? 'cap_counter_order' : 'cap_walkin';
      const ids = [
        ...(brief.sources.length ? brief.sources : ['src_offline']),
        'ent_counter', capture, 'proc_point_till',
        ...(payment.length ? payment : ['pay_cash']),
        appointment ? 'del_visit' : 'del_counter',
        ...intake,
      ];
      return layout(connect(makeVariant('now', ids, catalog), catalog, Math.min(brief.leak0, 1 - (brief.locationFacts?.conversion ?? 0)),
        profile, appointment && brief.pains.includes('no_shows') ? 'capture' : 'entry'), catalog);
    }
    const ids = [
      ...(brief.sources.length ? brief.sources : ['src_word']),
      ...(!intake.some(block => blocks[block].stage === 'entry') ? ['ent_dm'] : []),
      ...intake,
      ...(payment.length ? payment : [intersects(brief.models, ['digital', 'subscription']) ? 'pay_link' : 'pay_cash']),
    ];
    const afterContact = brief.signals?.some(id => id === 'quote_followup' || id === 'cart_abandon');
    const risk = afterContact && ids.some(id => blocks[id]?.stage === 'process') ? 'process' : 'entry';
    return layout(connect(makeVariant('now', ids, catalog), catalog, brief.leak0, '', risk), catalog);
  }

  function applicable(block, brief) {
    const when = block.when ?? {};
    if (block.id === 'proc_kp' && brief.category === 'repair' && brief.niche === 'furniture') return true;
    return (!when.profiles || when.profiles.includes(profileFor(brief))) &&
      (!when.intake || intersects(when.intake, brief.intake)) &&
      (!when.models || intersects(when.models, brief.models)) &&
      (!when.categories || when.categories.includes(brief.category)) &&
      (!when.sizes || when.sizes.includes(brief.size)) &&
      (!when.cycle || when.cycle.includes(brief.cycle)) &&
      (!when.pains || intersects(when.pains, brief.pains)) &&
      (!when.wishes || intersects(when.wishes, brief.wishes)) &&
      (!when.minCheck || brief.check >= when.minCheck);
  }

  function effectiveTier(block, brief) {
    return Math.max(1, block.tier - Number(intersects(block.when?.wishes, brief.wishes)));
  }

  function wishesFor(brief) {
    const byWish = {
      site: brief.models.includes('goods') ? 'ent_shop' : 'ent_site',
      bot: 'ent_tgbot', mini: 'ent_tgmini', app: 'ent_app', portal: 'del_portal',
      crm: 'proc_crm', ai: 'cap_ai', payments: 'pay_acq', broadcast: 'ret_broadcast',
    };
    return brief.wishes.filter(wish => Object.hasOwn(byWish, wish)).map(wish => byWish[wish]);
  }

  function entryFor(brief, level, sources, blocks) {
    const { models, pains, size, wishes } = brief;
    const entry = [models.includes('goods') ? 'ent_shop' : applicable(blocks.ent_site, brief) ? 'ent_site' : 'ent_landing'];
    if (intersects(models, ['booking', 'digital']) || pains.includes('slow_reply')) entry.push('ent_tgbot');
    if (level >= 2 && intersects(models, ['booking', 'goods', 'digital'])) entry.push('ent_tgmini');
    if (level >= 2 && models.includes('goods') && sources.includes('src_mp')) entry.push('ent_mpcard');
    if (level === 3) entry.push(['mid', 'large'].includes(size) || wishes.includes('app') ? 'ent_app' : 'ent_pwa', 'ent_maxbot');
    return entry;
  }

  function trimAndFill(brief, catalog, level, selected, protectedIds, candidates, profile = '') {
    const [min, max] = bounds[level];
    const blocks = blocksById(catalog);
    const project = ids => connect(makeVariant(keys[level], ids, catalog), catalog, brief.leak0, profile);
    const getProfit = ids => projection(brief, project(ids), catalog).profit;
    let ids = [...selected];
    while (ids.length > max) {
      const choices = ids.filter(id => !protectedIds.has(id));
      if (!choices.length) break;
      // This is equivalent to removing the smallest leave-one-out contribution for this graph.
      const drop = choices.reduce((best, id) => {
        const without = getProfit(ids.filter(current => current !== id));
        return without > best.profit ? { id, profit: without } : best;
      }, { id: null, profit: -Infinity });
      ids = ids.filter(id => id !== drop.id);
    }
    while (ids.length < min) {
      const choices = candidates.filter(block => block.tier > 0 && !ids.includes(block.id) &&
        !ids.some(id => blocks[id].replaces?.includes(block.id)) &&
        !block.replaces?.some(id => ids.includes(id)));
      if (!choices.length) break;
      const best = choices.reduce((result, block) => {
        const profit = getProfit([...ids, block.id]);
        return profit > result.profit ? { id: block.id, profit } : result;
      }, { id: null, profit: -Infinity });
      ids.push(best.id);
    }
    return project(ids);
  }

  const localPlans = {
    food: [
      ['ent_counter', 'ent_point_menu', 'cap_counter_order', 'proc_point_pos', 'pay_point_sbp', 'del_counter', 'ret_review', 'ins_point_sales'],
      ['proc_point_stock', 'ret_point_loyalty', 'ins_point_peak', 'ret_nps'],
      ['proc_point_shifts', 'cap_counter_pairing', 'ret_referral', 'ret_reactivate', 'ins_point_repeat', 'ins_unit'],
    ],
    appointments: [
      ['ent_counter', 'ent_point_profile', 'cap_booking', 'proc_booking_schedule', 'pay_point_sbp', 'del_remind', 'del_visit', 'ret_review', 'ins_booking_attendance'],
      ['proc_crm', 'ret_rebook', 'ret_nps', 'ins_point_peak'],
      ['proc_point_shifts', 'del_waitlist', 'ret_referral', 'ret_reactivate', 'ins_point_repeat', 'ins_unit'],
    ],
    location: [
      ['ent_counter', 'ent_point_profile', 'cap_walkin', 'proc_point_pos', 'pay_point_sbp', 'del_counter', 'ret_review', 'ins_point_sales'],
      ['proc_point_stock', 'ret_point_loyalty', 'ins_point_peak', 'ret_nps'],
      ['proc_point_shifts', 'ret_referral', 'ret_reactivate', 'ins_point_repeat', 'ins_unit'],
    ],
  };

  function localPlan(brief, catalog, level, profile) {
    const foundation = localPlans[profile][0];
    const selected = localPlans[profile].slice(0, level).flat();
    const sources = brief.sources.length ? brief.sources : ['src_offline'];
    const appointment = profile === 'appointments';
    const line = brief.pains.includes('queues') || brief.wishes.includes('counter_flow');
    const wantsRepeat = brief.pains.includes('no_repeat') || brief.wishes.includes('loyalty');
    const wantsTraffic = brief.pains.includes('few_walkins') || brief.wishes.includes('more_visits');
    const channels = [];
    if (brief.intake.includes('pickup') && !appointment) {
      channels.push('del_pickup');
      if (level >= 2) channels.push('cap_pickup_order');
    }
    if (brief.intake.includes('local_delivery') && !appointment) channels.push('del_courier_local');
    if (appointment && level >= 2 && brief.pains.includes('no_shows')) channels.push('pay_prepay');
    if (line && !appointment) channels.push('del_counter_ready');
    if (wantsRepeat) channels.push(appointment ? 'ret_rebook' : 'ret_point_loyalty');
    if (brief.wishes.includes('crm')) channels.push('proc_crm');
    if (brief.wishes.includes('payments')) channels.push('pay_acq');
    if (brief.wishes.includes('broadcast')) channels.push('ret_broadcast');
    if (brief.wishes.includes('bot')) channels.push('ent_tgbot');
    if (brief.wishes.includes('mini') && level >= 2) channels.push('ent_tgmini');
    if (brief.wishes.includes('app') && level >= 3) channels.push('ent_app');
    if (brief.wishes.includes('ai') && level >= 2) channels.push('cap_ai');
    if (brief.models.includes('b2b') && brief.payment.includes('invoice')) channels.push('pay_invoice');
    if (brief.sources.includes('src_site')) channels.push('ins_metrika');
    const payment = catalog.payment.filter(row => brief.payment.includes(row.id)).flatMap(row => row.blocks);
    const recommended = ['src_maps'];
    if (wantsTraffic || level >= 2) recommended.push('src_local_partners');
    if (wantsTraffic && level >= 2) recommended.push('src_direct');
    if (level >= 3 && (wantsTraffic || brief.sources.includes('src_vk'))) recommended.push('src_vkads');
    const required = unique([...sources, ...foundation, ...payment, ...channels]);
    return { required, candidates: unique([...required, ...selected, ...recommended]) };
  }

  function assembleLocal(brief, catalog, level, previous, profile) {
    const blocks = blocksById(catalog);
    const { required, candidates } = localPlan(brief, catalog, level, profile);
    const earlier = previous?.nodes.map(node => node.block) ?? [];
    const selected = new Set([...earlier, ...candidates]);
    const protectedIds = new Set([...earlier, ...required].slice(0, bounds[level][1]));
    return trimAndFill(brief, catalog, level, selected, protectedIds, candidates.map(id => blocks[id]), profile);
  }

  function assemble(brief, catalog, level, previous) {
    const profile = profileFor(brief);
    if (profile) return assembleLocal(brief, catalog, level, previous, profile);
    const blocks = blocksById(catalog);
    const set = new Set(previous?.nodes.map(node => node.block) ?? []);
    const protectedIds = new Set(set);
    const add = (id, protect = false) => {
      set.add(id);
      if (protect) protectedIds.add(id);
    };
    const currentSources = brief.sources.length ? brief.sources : ['src_word'];
    const possibleSources = catalog.sources.filter(block =>
      block.tier > 0 && block.id !== 'src_insta' && !currentSources.includes(block.id) && applicable(block, brief));
    const recommended = possibleSources.sort((a, b) => b.fx.t - a.fx.t).slice(0, [0, 0, 2, 4][level]).map(idOf);
    const sources = [...currentSources, ...recommended];
    currentSources.forEach(id => add(id, true));
    recommended.forEach(id => add(id));
    entryFor(brief, level, sources, blocks).forEach(id => add(id, true));

    const candidates = catalog.blocks.filter(block => block.tier >= 1 &&
      !['entry', 'traffic'].includes(block.stage) && applicable(block, brief) &&
      (block.id !== 'proc_crm' || brief.size !== 'solo' || level >= 2));
    for (const block of candidates) {
      if (effectiveTier(block, brief) <= level) add(block.id);
    }
    for (const id of wishesFor(brief)) {
      if (id === 'ent_app' ? level >= 2 : effectiveTier(blocks[id], brief) <= level + 1) add(id, true);
    }
    if (brief.size === 'solo' && level === 1) {
      set.delete('proc_crm');
      add('proc_table', true);
      add('proc_notify', true);
    } else if (brief.size === 'solo') {
      add('proc_crm');
    }
    for (const id of [...set]) {
      if (!set.has(id)) continue;
      for (const replaced of blocks[id].replaces ?? []) {
        if (id === 'cap_ai' && replaced === 'cap_form') continue;
        set.delete(replaced);
        protectedIds.delete(replaced);
      }
    }
    const stageHas = stage => [...set].some(id => blocks[id].stage === stage);
    const ensure = (stage, fallback, preferred = fallback) => {
      const candidate = set.has(preferred) ? preferred : [...set].find(id => blocks[id].stage === stage);
      add(candidate ?? fallback, true);
    };
    ensure('capture', brief.models.includes('booking') ? 'cap_booking' : 'cap_form');
    ensure('process', 'proc_notify', level > 1 ? 'proc_crm' : 'proc_notify');
    ensure('pay', 'pay_link');
    ensure('retain', 'ret_review');
    ensure('insight', 'ins_metrika');
    const deliver = brief.models.includes('booking') ? 'del_remind' : brief.models.includes('digital') ? 'del_access' : 'del_status';
    if (level >= 2 || stageHas('deliver')) ensure('deliver', deliver);
    if (level >= 2 && set.has('proc_kp') && brief.niche === 'furniture') protectedIds.add('proc_kp');
    if (level >= 2 && set.has('cap_quiz') && brief.niche === 'furniture') protectedIds.add('cap_quiz');
    return trimAndFill(brief, catalog, level, set, protectedIds, candidates);
  }

  function buildVariant(raw, catalog = api.catalog, level = 1) {
    if (!Number.isInteger(level) || level < 1 || level > 3) throw new RangeError('variant');
    const brief = normalizeBrief(raw, catalog);
    let variant;
    for (let i = 1; i <= level; i += 1) variant = assemble(brief, catalog, i, variant);
    return layout(variant, catalog);
  }

  function buildAll(raw, catalog = api.catalog) {
    const brief = normalizeBrief(raw, catalog);
    const now = buildNow(brief, catalog);
    const base = assemble(brief, catalog, 1);
    const boost = assemble(brief, catalog, 2, base);
    const auto = layout(assemble(brief, catalog, 3, boost), catalog);
    const positions = new Map(auto.nodes.map(node => [node.block, { x: node.x, y: node.y }]));
    const align = variant => {
      const placed = layout(variant, catalog);
      const missing = placed.nodes.filter(node => !positions.has(node.block));
      const stageOf = node => blocksById(catalog)[node.block].stage;
      const affected = new Set(missing.map(stageOf));
      return { ...placed, nodes: placed.nodes.map(node => affected.has(stageOf(node)) ? node : { ...node, ...positions.get(node.block) }) };
    };
    return { now: align(now), base: align(base), boost: align(boost), auto };
  }

  function projection(brief, variant, catalog) {
    const level = keys.indexOf(variant.key);
    const nodes = level === 0 ? [] : variant.nodes;
    const blocks = blocksById(catalog);
    const connected = new Set(variant.edges.flatMap(edge => [edge.from, edge.to]));
    const counts = new Map();
    let trafficGain = 1;
    let lossFactor = 1;
    let convGain = 1;
    let checkGain = 1;
    let repeatGain = 0;
    let saved = 0;
    for (const node of nodes) {
      const block = blocks[node.block];
      const fx = block.fx;
      const duplicate = counts.has(node.block);
      counts.set(node.block, true);
      const multiplier = (duplicate ? .3 : 1) *
        (connected.has(node.id) || ['traffic', 'insight'].includes(block.stage) ? 1 : .5);
      const channels = node.settings?.broadcastChannels;
      const repeatBonus = Array.isArray(channels) && block.settings === 'broadcastChannels'
        ? Math.min(Math.max(0, unique(channels).length - 1) * .02, .06) : 0;
      trafficGain *= 1 + (fx.t ?? 0) * multiplier;
      lossFactor *= 1 - (fx.leak ?? 0) * multiplier;
      convGain *= 1 + (fx.conv ?? 0) * multiplier;
      checkGain *= 1 + (fx.check ?? 0) * multiplier;
      repeatGain += ((fx.repeat ?? 0) + repeatBonus) * multiplier;
      saved += (fx.hours ?? 0) * multiplier;
    }
    const { visits = null, sales = null, conversion = null, revenue: baseline = null } = brief.locationFacts ?? {};
    const traffic = Math.min(trafficGain, trafficCeiling[level]);
    const leads = (visits ?? Math.max(brief.leads, sales ?? 0)) * traffic;
    const baselineLeak = conversion === null ? brief.leak0 : Math.min(brief.leak0, 1 - conversion);
    const leak = level === 0 ? baselineLeak : Math.max(Math.min(.03, baselineLeak), baselineLeak * lossFactor);
    const retention = baselineLeak === 1 ? 1 : (1 - leak) / (1 - baselineLeak);
    const conv = conversion === null ? Math.min(brief.conv * convGain, brief.conv * 2.2, Math.max(.85, brief.conv))
      : Math.min(1, conversion * Math.min(convGain, 2.2) * retention);
    const ticket = Math.min(checkGain, 1.4);
    const check = (sales > 0 && baseline !== null ? baseline / sales : brief.check) * ticket;
    const rep = Math.min(brief.repeat0 + repeatGain, .6);
    // Paid sales already contain past conversion, lost visits and repeat customers.
    // Apply relative scenario improvements to the observed or partly estimated turnover.
    const conversionGain = conversion === null ? (brief.conv ? conv / brief.conv : 1) * retention
      : conversion > 0 ? conv / conversion : 1;
    const observed = baseline ?? brief.actual?.revenue ??
      (brief.includesRepeats ? brief.leads * (1 - brief.leak0) * brief.conv * brief.check : null);
    const revenue = observed === null ? leads * (1 - leak) * conv * check / (1 - rep)
      : level === 0 ? observed : observed * traffic * conversionGain * ticket * (1 - brief.repeat0) / (1 - rep);
    // Per-block time estimates describe processing real enquiries. A recorded zero
    // must not turn a non-existent flow into savings or a positive ROI.
    const hours = leads > 0 ? saved * brief.hoursK : 0;
    return { leads, leak, conv, check, rep, revenue, hours, profit: revenue * brief.margin + hours * brief.hourRate };
  }

  function pricing(brief, variant, catalog, rates) {
    const level = keys.indexOf(variant.key);
    const blocks = blocksById(catalog);
    const tier = tiers[Math.min(2, sizeData[brief.size][3] + Number(level === 3 && brief.size !== 'solo'))];
    const services = new Map();
    const add = (id, share, tierName = tier) => {
      if (!id) return;
      const row = services.get(id) ?? { share: 0, tier: tierName };
      row.share = Math.min(1, row.share + share);
      services.set(id, row);
    };
    for (const node of level ? variant.nodes : []) {
      const block = blocks[node.block];
      const settings = node.settings ?? {};
      const bespokeCrm = /^(custom|own|своя)/i.test(settings.crmSystem ?? '');
      add(block.service, block.settings === 'crmSystem' && bespokeCrm ? 1 : block.share ?? 0);
      if (block.settings === 'aiModel' && /^(private|local|self|on-prem|на ваших)/i.test(settings.aiModel ?? '')) add('private-ai', 1, 'medium');
      if (block.settings === 'bookingSystem' && /^(custom|own|своя)/i.test(settings.bookingSystem ?? '')) add('mini', .5);
    }
    let min = 0;
    let max = 0;
    const quoteServices = [];
    for (const [service, row] of services) {
      const rate = rates?.[service]?.[row.tier];
      if (rate == null) {
        quoteServices.push(service);
        continue;
      }
      const [low, high] = Array.isArray(rate) ? rate : [rate, rate];
      min += low * row.share;
      max += high * row.share;
    }
    const bundle = services.size >= 4;
    const factor = bundle ? .9 : 1;
    return {
      min: Math.floor(min * factor / 5000) * 5000,
      max: Math.ceil(max * factor / 5000) * 5000,
      quote: quoteServices.length > 0, bundle, quoteServices, tier,
    };
  }

  // Revenue a business can absorb. Services and bookings are limited by people's hours, so a solo
  // specialist cannot triple; goods and digital products scale. Growth approaches the ceiling softly,
  // so each business gets its own figure instead of every brief landing on the same cap.
  const capacityBySize = { solo: .4, team: 1, mid: 1.8, large: 2.4 };
  function capacityFor(brief) {
    const scalable = intersects(brief.models, ['goods', 'digital', 'subscription']);
    if (scalable && !profileFor(brief)) return Infinity;
    return capacityBySize[brief.size] * (scalable ? 1.3 : 1);
  }
  function growthFor(brief, level, raw) {
    const ceiling = Math.min(growthCeiling[level], capacityFor(brief) * [0, .4, .7, 1][level]);
    const soft = raw > 0 ? ceiling * (1 - Math.exp(-raw / ceiling)) : raw;
    return clamp(soft, 0, ceiling);
  }

  function economy(raw, variant, catalog = api.catalog, ctx = {}) {
    const brief = normalizeBrief(raw, catalog);
    const level = keys.indexOf(variant.key);
    const projected = projection(brief, variant, catalog);
    const now = level === 0 ? projected : ctx.now ?? projection(brief, { key: 'now', nodes: [], edges: [] }, catalog);
    const growth = level === 0 || now.revenue === 0 ? 0 : growthFor(brief, level, projected.revenue / now.revenue - 1);
    const revenue = level === 0 ? projected.revenue : now.revenue * (1 + growth);
    const profit = revenue * brief.margin + projected.hours * brief.hourRate;
    const extraProfit = profit - now.profit;
    const price = pricing(brief, variant, catalog, ctx.pricing ?? ctx.estimator);
    const months = (price.min + price.max) / 2 / extraProfit;
    const priced = !price.quote && price.max > 0;
    const salesGain = (revenue - now.revenue) * brief.margin;
    const payback = priced && salesGain > 0 && months <= 24 ? Math.max(1, Math.ceil(months * 2) / 2) : null;
    const weeks = [[], [2, 4], [4, 8], [8, 16]][level].map(week => week * (brief.size === 'large' ? 1.5 : 1));
    const lostLeads = brief.actual?.lost ?? now.leads * now.leak;
    const leaking = lostLeads * now.conv * now.check * brief.margin;
    const losingNow = level === 0 ? leaking : ((ctx.auto?.revenue ?? revenue) - now.revenue) * brief.margin;
    return {
      key: variant.key, ...projected, revenue, profit, growth, yearProfit: extraProfit * 12, losingNow, leaking,
      lostLeads, projectedLostLeads: projected.leads * projected.leak,
      price, weeks, payback, defaultsUsed: ['check', 'leads', 'repeatBand'].filter(field =>
        !brief.filled[field] && (field !== 'check' || brief.locationFacts?.averageCheck == null) &&
        (field !== 'leads' || brief.locationFacts?.visits == null)),
    };
  }

  function contribution(raw, variant, catalog = api.catalog) {
    const brief = normalizeBrief(raw, catalog);
    const before = projection(brief, variant, catalog);
    return variant.nodes.map(node => {
      const after = projection(brief, {
        ...variant, nodes: variant.nodes.filter(item => item.id !== node.id),
        edges: variant.edges.filter(edge => edge.from !== node.id && edge.to !== node.id),
      }, catalog);
      return { id: node.id, block: node.block, money: before.profit - after.profit, revenue: before.revenue - after.revenue };
    });
  }

  function uplift(raw, variant, candidateIds, catalog = api.catalog) {
    const brief = normalizeBrief(raw, catalog);
    const key = variant.key === 'now' ? 'base' : variant.key;
    const nodes = variant.key === 'now' ? [] : variant.nodes;
    const before = projection(brief, { ...variant, key, nodes }, catalog);
    const blocks = blocksById(catalog);
    const oldNodes = new Map();
    for (const node of variant.nodes) {
      if (!oldNodes.has(node.block)) oldNodes.set(node.block, node);
    }
    const usedIds = new Set(variant.nodes.map(node => node.id));
    let newId = 'candidate';
    while (usedIds.has(newId)) newId += '_';
    return unique(candidateIds).filter(id => Object.hasOwn(blocks, id) && !oldNodes.has(id)).map(block => {
      const generated = connect(makeVariant(key, [...oldNodes.keys(), block], catalog), catalog, brief.leak0);
      const candidate = generated.nodes.find(node => node.block === block);
      const ids = new Map(generated.nodes.map(node => [node.id, node.id === candidate.id ? newId : oldNodes.get(node.block)?.id]));
      const newEdges = generated.edges.filter(edge => edge.from === candidate.id || edge.to === candidate.id)
        .map(edge => ({ ...edge, from: ids.get(edge.from), to: ids.get(edge.to) }));
      const after = projection(brief, {
        ...variant, key, nodes: [...nodes, { ...candidate, id: newId }], edges: [...variant.edges, ...newEdges],
      }, catalog);
      return { block, money: after.profit - before.profit, revenue: after.revenue - before.revenue };
    }).sort((a, b) => b.money - a.money);
  }

  function compare(raw, variants, catalog = api.catalog, ctx = {}) {
    const brief = normalizeBrief(raw, catalog);
    const now = economy(brief, variants.now, catalog, ctx);
    const auto = economy(brief, variants.auto, catalog, { ...ctx, now });
    const economies = { now };
    for (const key of ['base', 'boost', 'auto']) {
      economies[key] = economy(brief, variants[key], catalog, { ...ctx, now, auto });
    }
    const lang = ctx.lang === 'en' ? 'en' : 'ru';
    const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format;
    const money = ctx.money ?? new Intl.NumberFormat(lang, { currency: 'RUB', style: 'currency', maximumFractionDigits: 0 }).format;
    const titleOf = id => {
      const title = blocksById(catalog)[id].title[lang];
      return lang === 'ru' ? title.replace(/^[А-ЯЁ](?=[а-яё])/, first => first.toLowerCase()) : api.local?.({ en: title }, lang) ?? title;
    };
    const differences = keys.slice(0, -1).map((from, index) => {
      const to = keys[index + 1];
      const first = economies[from];
      const next = economies[to];
      const previous = new Set(variants[from].nodes.map(node => node.block));
      const additions = unique(variants[to].nodes.map(node => node.block)).filter(id => !previous.has(id));
      const top = uplift(brief, variants[from], additions, catalog).slice(0, 3);
      const blockTitles = top.map(item => titleOf(item.block));
      // Use the same monthly gain as the comparison cards and AI placeholders.
      const gap = next.profit - first.profit;
      const value = index === 0 ? now.leaking : gap;
      const values = {
        nowRevenue: money(now.revenue), lostLeads: number(now.lostLeads), moneyLost: money(now.leaking), gap: money(gap),
        gapYear: money(gap * 12), hoursGap: number(Math.max(0, next.hours - first.hours)),
        top1: blockTitles[0] ?? '', top2: blockTitles[1] ?? '', top3: blockTitles[2] ?? '',
      };
      const { title, text } = differenceText(index, lang, values, gap, now, blockTitles, !!profileFor(brief));
      return { from, to, title, text, money: value, top, values };
    });
    return { economies, differences };
  }

  function differenceText(index, lang, v, gap, now, titles, measuredVisits) {
    const keysByPair = [
      ['diff.now.title', 'diff.now.body'],
      ['diff.base.title', 'diff.base.body'],
      ['diff.boost.title', 'diff.boost.body'],
    ];
    const [titleKey, bodyKey] = keysByPair[index];
    const localized = api.copy?.[lang];
    const translated = key => api.local?.({ [lang]: localized?.[key] }, lang) || localized?.[key];
    const variant = lang === 'ru' ? ['Оставить как есть', 'Остановиться на «Фундаменте»', 'Не включать «Автопилот»']
      : ['Leave things as they are', 'Stop at Foundation', 'Skip Autopilot'];
    const title = translated(titleKey) ?? variant[index];
    const quote = value => lang === 'ru' ? '„' + value + '“' : '“' + value + '”';
    const names = titles.map(quote).join(', ');
    if (index === 0 && measuredVisits && api.t) return { title, text: api.t('cmp.nowVisits', lang, { money: v.nowRevenue, leads: v.lostLeads }) };
    if (index === 0 && measuredVisits) {
      const text = lang === 'ru'
        ? 'По модели, около ' + v.lostLeads + ' посещений в месяц могут закончиться без покупки. Оценка недополученной прибыли — ' + v.moneyLost + ' в месяц.'
        : 'The model estimates that about ' + v.lostLeads + ' visits each month could end without a purchase, with ' + v.moneyLost + ' in potential lost profit.';
      return { title, text };
    }
    if (index === 2 && gap < .03 * now.revenue) {
      return { title, text: translated('diff.boost.small') ?? (lang === 'ru'
        ? 'Для вашего масштаба «Ускорения» хватает с запасом. К «Автопилоту» можно вернуться, когда поток обращений вырастет.'
        : 'Momentum covers your current scale. Revisit Autopilot as your enquiry volume grows.') };
    }
    if (localized?.[bodyKey] && titles.length >= (index === 0 ? 3 : index === 1 ? 2 : 1)) {
      return { title, text: translated(bodyKey).replace(/\{(\w+)\}/g, (_, field) => v[field] ?? '') };
    }
    const sentence = lang === 'ru' ? [
      'Каждый месяц ≈ ' + v.lostLeads + ' заявок уходят без ответа. Это ≈ ' + v.moneyLost + ' недополученной прибыли.',
      '«Ускорение» добавляет ≈ ' + v.gap + ' прибыли в месяц, то есть ' + v.gapYear + ' за год.',
      'Разница с «Ускорением» ≈ ' + v.gap + ' в месяц. Освобождается ещё ≈ ' + v.hoursGap + ' часов вашего времени.',
    ] : [
      'Around ' + v.lostLeads + ' enquiries go unanswered each month. That is about ' + v.moneyLost + ' in lost profit.',
      'Momentum adds around ' + v.gap + ' in monthly profit, or ' + v.gapYear + ' a year.',
      'Autopilot adds around ' + v.gap + ' a month compared with Momentum. It also frees up about ' + v.hoursGap + ' of your hours.',
    ];
    return { title, text: sentence[index] + (names ? (lang === 'ru' ? ' Основные блоки: ' : ' Main blocks: ') + names + '.' : '') };
  }

  const digits = '[−-]?(?:\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d{1,3}(?:(?:\\.\\d{3}){2,}|(?:\\.\\d{3})+,\\d+)|\\d+(?:[ \\u202f\\u00a0]\\d{3})*(?:[.,]\\d+)?)(?!\\d)';
  const units = 'тыс[а-я]*|т\\.р\\.?|млн|[кk]|thousand|million|m';
  const quantifier = '(?:около|примерно|порядка|about|around|approximately|~)?\\s*';
  const amount = '(' + digits + ')(?:\\s*(' + units + ')(?![a-zа-я]))?';
  const commaGroups = /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/;
  const dotGroups = /^-?\d{1,3}(?:(?:\.\d{3}){2,}|(?:\.\d{3})+,\d+)$/;
  function readAmount(value, unit = '') {
    const clean = value.replace(/\s+/g, '').replace('−', '-');
    const normalized = commaGroups.test(clean) ? clean.replaceAll(',', '')
      : (dotGroups.test(clean) ? clean.replaceAll('.', '') : clean).replace(',', '.');
    const numeric = Number(normalized);
    const million = /^(млн|million|m)$/.test(unit);
    return numeric * (million ? 1000000 : unit ? 1000 : 1);
  }

  function parseText(value, catalog = api.catalog, lang = 'ru') {
    const original = string(value, 2000);
    const text = original.toLocaleLowerCase(lang).replaceAll('ё', 'е').replace(/[\u00a0\u202f]/g, ' ');
    const brief = {};
    const matches = keywords => (keywords ?? []).filter(keyword =>
      text.includes(keyword.toLocaleLowerCase(lang).replaceAll('ё', 'е')));
    let score = 0;
    for (const category of catalog.categories) {
      for (const niche of category.niches) {
        const current = matches(niche.keywords).length;
        if (current <= score) continue;
        brief.category = category.id;
        brief.niche = niche.id;
        score = current;
      }
    }
    const modelPatterns = {
      booking: /запис|при[её]м|сеанс|barber|salon|appointment|book(?:ing)?\b/,
      goods: /товар|магазин|доставк|склад|\bshop|\bproducts?\b|\bretail\b|\bwarehouse/,
      digital: /курс|онлайн[- ]школ|вебинар|гайд|подписчик.{0,120}оплат|\b(?:courses?|webinars?|digital products?)\b/,
      subscription: /абонемент|подписк|ежемесячн[а-я]* (?:оплат|платеж|тариф)|subscription|membership/,
      b2b: /(?:^|[^а-я])ооо(?:[^а-я]|$)|компани|юрлиц|тендер|\bb2b\b|corporate clients|tenders?/,
      services: /услуг|\bservices?\b/,
      in_person: /в нашей точке|у стойки|на месте в магазине|в торговой точке|оффлайн-точк|офлайн-точк|in our store|at the counter|at our location|physical location/,
    };
    const models = Object.keys(modelPatterns).filter(model => modelPatterns[model].test(text));
    if (brief.category === 'beauty' && brief.niche && models.includes('booking') && !models.includes('in_person')) models.push('in_person');
    if (models.length || brief.category) brief.models = models.length ? models : [...categoriesById(catalog)[brief.category].models];
    const names = original.slice(0, 100).match(/«([^»]{1,60})»|“([^”]{1,60})”|"([^"]{1,60})"/);
    if (names) brief.name = names[1] ?? names[2] ?? names[3];
    const checkLabel = '(?:средн[а-я]*\\s+(?:чек|заказ)|чек|цена|стоимост[а-я]*|average (?:order|ticket|check)|order value|price|jobs? start at)';
    const currencies = { '£': 'GBP', '$': 'USD', '€': 'EUR', '₽': 'RUB', '₸': 'KZT' };
    const currencyToken = '([£$€₽₸]|(?:aed|aud|byn|cad|chf|cny|eur|gbp|inr|jpy|kzt|rub|try|usd|uzs)(?![a-z]))';
    const separator = '\\s*(?:[:=—–]|-\\s)?\\s*' + quantifier;
    const moneyValue = currencyToken + '?\\s*' + amount + '(?:\\s*' + currencyToken + ')?';
    const currencyOf = match => {
      const token = match[1] ?? match[4];
      return currencies[token] ?? token?.toUpperCase();
    };
    // A lower bound on customer volume ("от 20 заявок") is not a ticket price.
    const check = text.match(new RegExp(checkLabel + separator + '(?:(?:от|from)\\s*)?' + moneyValue, 'u'))
      ?? text.match(new RegExp('(?:^|\\s)от\\s+' + moneyValue + '(?:\\.?\\s*руб|(?<=[£$€₽₸]))', 'u'));
    if (check) {
      const price = readAmount(check[2], check[3]);
      const currency = currencyOf(check);
      if (Number.isFinite(price) && price > 0) {
        brief.check = price;
        if (currency) brief.currency = currency;
      }
    }
    const revenue = text.match(new RegExp('(?:оборот[а-я]*|выручк[а-я]*|turnover|(?:monthly )?revenue)' + separator + moneyValue, 'u'));
    // Revenue bands use roubles; foreign turnover cannot be bucketed without a rate.
    const monthlyRevenue = revenue && (currencyOf(revenue) ?? brief.currency ?? 'RUB') === 'RUB'
      ? readAmount(revenue[2], revenue[3]) : NaN;
    if (Number.isFinite(monthlyRevenue) && monthlyRevenue >= 0) brief.revenueBand = [300000, 1000000, 5000000, 20000000, Infinity]
      .findIndex(limit => monthlyRevenue < limit);

    // Keep percentages separate from prices, discounts and counts. Accept only
    // rates explicitly attached to a recognised step in the funnel.
    const rates = {
      dropPct: 'теряем|теряется|теряются|потер[ияь]|потери до заказа|без ответа(?: остается| остаются)?|drop[ -]?off(?: rate)?|lost',
      closePct: 'конверсия(?: в (?:продажу|оплату|покупку))?|покупают(?: из оставшихся)?|закрываем|close rate|conversion(?: rate)?|buy',
      marginPct: 'маржа|маржинальность|(?:profit )?margin',
    };
    const rate = '(\\d+(?:[.,]\\d+)?)\\s*(?:%|процент(?:а|ов)?|percent)';
    for (const [field, label] of Object.entries(rates)) {
      const key = '(?:' + label + ')(?![a-zа-я])';
      const match = text.match(new RegExp('(?<![a-zа-я])' + key + separator + rate, 'u'))
        ?? text.match(new RegExp('(?<![\\d.,−-])' + rate + '\\s+(?:(?:заявок|обращений|лидов|leads?)\\s+)?' + key, 'u'));
      if (match) {
        const value = Number(match[1].replace(',', '.'));
        if (value <= 100) brief[field] = value;
      }
    }
    const flowWords = 'клиент[а-я]*|заяв[а-я]*|заказ[а-я]*|стриж[а-я]*|запис[а-я]*|обращ[а-я]*|визит[а-я]*|посещени[а-я]*|гост[а-я]*|заход[а-я]*|лид(?:а|ов|ы)?|clients?|enquir(?:y|ies)|leads?|customers?|orders?|bookings?|haircuts?|cuts?|visits?|guests?|walk-ins?';
    const period = '(?:в|за) месяц|(?:в|за) день|ежедневно|ежемесячно|per month|a month|monthly|per day|a day|daily';
    const flow = '(?:' + flowWords + ')(?![a-zа-я])';
    const range = '(' + digits + ')(?:\\s*(?:[-–—]|до|to)\\s*(' + digits + '))?';
    const measure = range + '(?:\\s*(' + units + ')(?![a-zа-я])\\.?)?';
    const beforePeriod = text.match(new RegExp(measure + '\\s+' + flow + '\\s+(' + period + ')', 'u'));
    const afterPeriod = text.match(new RegExp('(' + period + ')' + separator + measure + '\\s+' + flow, 'u'))
      ?? text.match(new RegExp(flow + '\\s+(' + period + ')' + separator + measure, 'u'));
    const volume = beforePeriod ?? (afterPeriod && [afterPeriod[0], ...afterPeriod.slice(2), afterPeriod[1]])
      ?? text.match(new RegExp(measure + '\\s+' + flow, 'u'))
      ?? text.match(new RegExp('(?:^|[,;:.]\\s+)' + quantifier + measure + '\\s+(' + period + ')(?![a-zа-я])', 'u'));
    if (volume) {
      const lower = readAmount(volume[1], volume[3]);
      const upper = volume[2] ? readAmount(volume[2], volume[3]) : lower;
      if (Number.isFinite(lower) && Number.isFinite(upper) && lower >= 0 && upper >= 0) {
        const daily = /день|ежедневно|day|daily/.test(volume[4] ?? '');
        brief.leads = (lower + upper) / 2 * (daily ? 26 : 1);
        // Pair "lost 12 of 80 enquiries" only with its own total.
        const fraction = text.match(/(?:^|\s)(?:теряем|теряется|теряются|потеряли|lost)\s+(\d+(?: \d{3})*)\s+(?:из|of)\s+(\d+(?: \d{3})*)\s+(?:заявок|обращений|лидов|leads?)(?![а-яa-z])/u);
        if (brief.dropPct == null && fraction && lower === upper && lower > 0 && readAmount(fraction[2]) === lower) {
          const count = readAmount(fraction[1]);
          if (count <= lower) brief.dropPct = count * 100 / lower;
        }
        // Only pair an explicit loss count with an unambiguous monthly total.
        if (brief.dropPct == null && !daily && volume[4] && lower === upper && lower > 0) {
          const lost = text.match(/(?:^|\s)(\d+(?: \d{3})*)\s+(?:(?:заявок|обращений|лидов)\s+)?(?:без ответа|теряем)(?![а-я])/u)
            ?? text.match(/(?:^|\s)теряем\s+(\d+(?: \d{3})*)\s+(?:заявок|обращений|лидов)(?![а-я])/u);
          if (lost) {
            const count = readAmount(lost[1]);
            if (count <= lower) brief.dropPct = count * 100 / lower;
          }
        }
      }
    }
    const employees = text.match(/(\d+)\s*(?:мастер[а-я]*|сотрудник[а-я]*|человек|менеджер[а-я]*|employees?|staff|barbers?|people|managers?)(?![a-zа-я])/u);
    if (employees) brief.size = Number(employees[1]) === 1 ? 'solo' : Number(employees[1]) <= 10 ? 'team' : Number(employees[1]) <= 50 ? 'mid' : 'large';
    for (const field of ['sources', 'intake', 'payment', 'pains', 'wishes']) {
      const records = catalog[field].filter(row => matches(row.keywords).length);
      const values = unique(records.map(row => row.parseAs ?? row.id)).slice(0, field === 'pains' ? 3 : Infinity);
      if (values.length) brief[field] = values;
    }
    if (/(?:^|\s)(?:из|через|с|via|from|through)\s+(?:телеграм(?:а)?|telegram|тг)(?![a-zа-я])/u.test(text)) {
      brief.sources = unique([...(brief.sources ?? []), 'src_tg']);
    }
    const observed = Object.keys(signals).filter(id => signals[id].test(text));
    if (observed.length) {
      brief.signals = observed;
      const issues = { counter_wait: 'queues', missed_booking: 'no_shows', slow_first_reply: 'slow_reply', quote_followup: 'lose_leads', cart_abandon: 'lose_leads' };
      brief.pains = unique([...observed.map(id => issues[id]), ...(brief.pains || [])]).slice(0, 3);
    }
    const profile = profileFor(brief);
    if (profile) {
      const defaults = profile === 'appointments' ? ['services', 'booking'] : profile === 'food' ? ['goods'] : [];
      brief.models = unique([...(brief.models ?? []), 'in_person', ...defaults]);
    }
    if (brief.sources) brief.mainSource = brief.sources[0];
    return { brief, detected: Object.keys(brief) };
  }

  const safeId = value => typeof value === 'string' && /^[\w-]{1,100}$/.test(value);
  const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
  function migrate(doc, catalog = api.catalog) {
    if (!record(doc) || doc.format !== 'devlarion.growthmap') throw new Error('invalid');
    if (Number.isInteger(doc.version) && doc.version > 1) throw new Error('newer');
    if ((doc.version !== undefined && doc.version !== 1) || !safeId(doc.id) || !record(doc.brief) ||
      !keys.includes(doc.active) || !record(doc.variants) || !['ru', 'en'].includes(doc.lang) ||
      !['manual', 'text', 'ai'].includes(doc.source) || !validDate(doc.createdAt) || !validDate(doc.updatedAt)) {
      throw new Error('invalid');
    }
    const blocks = blocksById(catalog);
    const variants = Object.fromEntries(keys.map(key => {
      const variant = doc.variants[key];
      if (!record(variant) || variant.key !== key || !Array.isArray(variant.nodes) || !Array.isArray(variant.edges) ||
        typeof variant.edited !== 'boolean' || variant.nodes.length > 60 || variant.edges.length > 120) throw new Error('invalid');
      const nodeIds = new Set();
      const nodes = variant.nodes.filter(node => {
        if (!record(node) || !safeId(node.id) || typeof node.block !== 'string' ||
          !Number.isFinite(node.x) || !Number.isFinite(node.y) || nodeIds.has(node.id) ||
          !record(node.settings) || typeof node.note !== 'string') throw new Error('invalid');
        nodeIds.add(node.id);
        return Object.hasOwn(blocks, node.block);
      });
      const kept = new Set(nodes.map(node => node.id));
      const edgeIds = new Set();
      const edges = variant.edges.filter(edge => {
        if (!record(edge) || !safeId(edge.id) || !nodeIds.has(edge.from) || !nodeIds.has(edge.to) ||
          edge.from === edge.to || !['flow', 'loop', 'data'].includes(edge.kind) || edgeIds.has(edge.id)) throw new Error('invalid');
        edgeIds.add(edge.id);
        return kept.has(edge.from) && kept.has(edge.to);
      });
      return [key, { ...variant, nodes, edges }];
    }));
    const ai = sanitizeAi(doc.ai, catalog);
    const brief = Object.hasOwn(doc.brief, 'locations') ? { ...doc.brief, locations: normalizeLocations(doc.brief.locations) } : doc.brief;
    if (brief.actual != null) {
      const { actual } = actualFigures(brief.actual);
      if (!actual || brief.locations?.length) throw new Error('invalid');
      return { ...doc, version: 1, brief: normalizeBrief(brief, catalog), variants, ai };
    }
    return { ...doc, ...(doc.version === undefined ? {} : { version: 1 }), brief, variants, ...(ai ? { ai } : { ai: undefined }) };
  }


  // Variants assembled from explicit block lists (used when the AI adjusts the generated plan).
  // Later levels always contain earlier ones; blocks that exist only in "now" are never touched.
  function rebuild(raw, current, sets, catalog = api.catalog) {
    const blocks = blocksById(catalog);
    const brief = normalizeBrief(raw, catalog);
    const profile = profileFor(brief);
    const idsFor = (key, level) => {
      if (!profile) return (sets[key] ?? []).filter(id => Object.hasOwn(blocks, id) && blocks[id].tier > 0);
      // Suggestions can extend an in-person plan, but should not erase its core or reintroduce unrelated channels.
      const allowed = new Set(localPlan(brief, catalog, level, profile).candidates);
      const original = current[key].nodes.map(node => node.block).filter(id => allowed.has(id));
      return unique([...original, ...(sets[key] ?? []).filter(id => allowed.has(id))]);
    };
    const bounded = (ids, level) => profile ? unique(ids).slice(0, bounds[level][1]) : unique(ids);
    const base = bounded(idsFor('base', 1), 1);
    const boost = bounded([...base, ...idsFor('boost', 2)], 2);
    const auto = bounded([...boost, ...idsFor('auto', 3)], 3);
    const lists = { base, boost, auto };
    const auto3 = layout(connect(makeVariant('auto', auto, catalog), catalog, brief.leak0, profile), catalog);
    const positions = new Map(auto3.nodes.map(node => [node.block, { x: node.x, y: node.y }]));
    const stageOf = node => blocks[node.block].stage;
    const align = variant => {
      const placed = layout(variant, catalog);
      const affected = new Set(placed.nodes.filter(node => !positions.has(node.block)).map(stageOf));
      return { ...placed, nodes: placed.nodes.map(node => affected.has(stageOf(node)) ? node : { ...node, ...positions.get(node.block) }) };
    };
    return {
      now: current.now,
      base: align(connect(makeVariant('base', lists.base, catalog), catalog, brief.leak0, profile)),
      boost: align(connect(makeVariant('boost', lists.boost, catalog), catalog, brief.leak0, profile)),
      auto: auto3,
    };
  }

  // Match server/growth-map/prompts.mjs, including when reopening an older map.
  const aiPlaceholder = /\{(?:lose|lose_year|leads_lost|upgrade|t[12]|gap\.(?:base_boost|boost_auto)|(?:rev|gain|year|payback|price|weeks|growth)\.(?:base|boost|auto))\}/g;
  const aiName = /(?<![\p{L}\p{N}])(?:2гис|2gis|1[сc]|битрикс24|bitrix24|b2b|b2c|d2c|n8n)(?![\p{L}\p{N}])/giu;
  function aiText(value, max) {
    if (typeof value !== 'string') return '';
    const text = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
    // Drop the whole statement if its figures do not come from the calculator.
    const plain = text.replace(aiPlaceholder, ' ').replace(aiName, '');
    return /[\p{N}\p{Sc}{}]/u.test(plain) ? '' : text;
  }
  function publicRecord(record, catalog = api.catalog) {
    const brief = normalizeBrief(record.brief, catalog);
    delete brief.actual;
    brief.name = brief.nicheCustom = brief.sourcesOther = '';
    brief.items = [];
    for (const field of ['name', 'nicheCustom', 'sourcesOther', 'items']) brief.filled[field] = false;
    if (brief.locations) {
      const channels = ['search', 'maps', 'social', 'influencer', 'offline', 'other'];
      brief.locations = brief.locations.map((location, i) => ({
        id: 'location-' + (i + 1), name: '', visits: location.visits, sales: location.sales, averageCheck: location.averageCheck,
        campaigns: location.campaigns.map((campaign, j) => ({
          id: 'campaign-' + (j + 1), name: '', channel: channels.includes(campaign.channel) ? campaign.channel : '',
          spend: campaign.spend, reach: campaign.reach, leads: campaign.leads,
        })),
      }));
    }
    const variants = Object.fromEntries(keys.map(key => {
      const variant = record.variants[key];
      const nodeIds = new Map(variant.nodes.map((node, i) => [node.id, 'n' + (i + 1)]));
      const nodes = variant.nodes.map(({ id, block, x, y, settings }) => {
        const choices = {};
        for (const field of catalog.byId[block]?.settingKeys ?? []) {
          const provider = catalog.providers[field];
          const ids = provider.options.map(option => option.id);
          const value = settings[field];
          if (provider.multiple && Array.isArray(value)) choices[field] = unique(value.filter(id => ids.includes(id)));
          if (!provider.multiple && ids.includes(value)) choices[field] = value;
        }
        return { id: nodeIds.get(id), block, x, y, settings: choices, note: '' };
      });
      const edges = variant.edges.map(({ from, to, kind }, i) => ({
        id: 'edge-' + (i + 1), from: nodeIds.get(from), to: nodeIds.get(to), kind,
      }));
      return [key, { key, edited: variant.edited, nodes, edges }];
    }));
    return {
      format: record.format, version: 1, id: 'shared-map',
      createdAt: record.createdAt, updatedAt: record.updatedAt, lang: record.lang, source: record.source,
      brief, variants, active: record.active,
    };
  }

  function sanitizeAi(ai, catalog = api.catalog) {
    if (!record(ai)) return undefined;
    const blocks = blocksById(catalog);
    const pitch = {}, notes = {};
    for (const key of ['base', 'boost', 'auto']) pitch[key] = aiText(ai.pitch?.[key], 320);
    for (const [id, note] of Object.entries(record(ai.notes) ? ai.notes : {})) {
      if (Object.hasOwn(blocks, id)) notes[id] = aiText(note, 180);
    }
    const gaps = (Array.isArray(ai.gaps) ? ai.gaps : []).slice(0, 3).map(gap => ({
      title: aiText(gap?.title, 80), text: aiText(gap?.text, 360),
    })).filter(gap => gap.title && gap.text);
    const objections = (Array.isArray(ai.objections) ? ai.objections : []).slice(0, 3).map(item => ({
      q: aiText(item?.q, 90), a: aiText(item?.a, 340),
    })).filter(item => item.q && item.a);
    const reasons = (Array.isArray(ai.reasons) ? ai.reasons : []).slice(0, 4).map(item => aiText(item, 200)).filter(Boolean);
    return { headline: aiText(ai.headline, 140), pitch, notes, gaps, objections, reasons };
  }

  const demoBrief = Object.freeze({
    name: '', category: 'food', niche: 'coffee', size: 'team', models: ['goods'], check: 450,
    sources: ['src_maps', 'src_insta'], mainSource: 'src_maps', payment: ['terminal'], pains: ['no_repeat'],
  });

  api.engine = Object.freeze({
    businessSignals, profileFor, actualFigures, normalizeBrief, normalizeLocations, locationSummary, locationLimits, buildNow, buildVariant, buildAll, economy, compare,
    layout, contribution, uplift, parseText, migrate, demoBrief, rebuild, sanitizeAi, publicRecord,
    buildDemo: (catalog = api.catalog) => buildAll(demoBrief, catalog),
  });
})();
