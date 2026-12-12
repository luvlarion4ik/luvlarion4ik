const featuredOffers = document.querySelector('[data-featured-offers]');

if (featuredOffers) {
  const list = featuredOffers.querySelector('.offer-tabs');
  const tabs = [...list.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

  function selectOffer(index, updateUrl = false) {
    tabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[tabIndex].hidden = !selected;
    });
    if (updateUrl) history.replaceState(null, '', tabs[index].hash);
  }

  function selectLinkedOffer() {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    if (index < 0) return false;
    selectOffer(index);
    featuredOffers.scrollIntoView();
    return true;
  }

  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;

    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectOffer(index, true);
    });
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      const destination = {
        ArrowLeft: index === 0 ? last : index - 1,
        ArrowRight: index === last ? 0 : index + 1,
        Home: 0,
        End: last,
        ' ': index,
      }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      selectOffer(destination, true);
      tabs[destination].focus();
    });
  });

  list.setAttribute('role', 'tablist');
  featuredOffers.dataset.offersEnhanced = 'true';
  if (!selectLinkedOffer()) selectOffer(0);
  window.addEventListener('hashchange', selectLinkedOffer);
}

const companySolutions = document.querySelector('[data-company-solutions]');

if (companySolutions) {
  const desktop = matchMedia('(min-width: 1024px)');
  const tabList = companySolutions.querySelector('[role="tablist"]');
  const tabs = [...tabList.querySelectorAll('[role="tab"]')];
  const panels = [...companySolutions.querySelectorAll('[data-company-panel]')];
  const summaries = panels.map(panel => panel.querySelector('summary'));
  const ids = new Set(panels.map(panel => panel.dataset.companyPanel));

  function readHash() {
    const match = location.hash.match(/^#(?:solutions=|solution-)([a-z-]+)$/);
    return match && ids.has(match[1]) ? match[1] : null;
  }

  let current = readHash();

  function updateHash(id) {
    const url = new URL(location.href);
    url.hash = id ? `solutions=${id}` : 'companies';
    history.replaceState(null, '', url);
  }

  function render() {
    const active = current || (desktop.matches ? panels[0].dataset.companyPanel : null);
    tabList.hidden = !desktop.matches;
    panels.forEach((panel, index) => {
      const selected = panel.dataset.companyPanel === active;
      const content = panel.querySelector('.solution-content');
      const tab = tabs[index];

      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = desktop.matches && !selected;
      panel.open = desktop.matches || selected;
      summaries[index].hidden = desktop.matches;
      panel.querySelector('.solution-desktop-title').hidden = !desktop.matches;

      if (desktop.matches) {
        content.setAttribute('role', 'tabpanel');
        content.setAttribute('aria-labelledby', tab.id);
        content.tabIndex = 0;
      } else {
        content.removeAttribute('role');
        content.removeAttribute('aria-labelledby');
        content.removeAttribute('tabindex');
      }
    });
  }

  function select(id, write = true) {
    current = id;
    if (write) updateHash(id);
    render();
  }

  function moveToDeepLink() {
    const id = readHash();
    select(id, false);
    if (id) {
      const target = desktop.matches ? companySolutions : panels.find(panel => panel.dataset.companyPanel === id);
      target.scrollIntoView();
    }
  }

  function focusTab(index) {
    const tab = tabs[index];
    select(tab.dataset.solution);
    tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.dataset.solution));
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      const destination = {
        ArrowUp: index > 0 ? index - 1 : last,
        ArrowDown: index === last ? 0 : index + 1,
        Home: 0,
        End: last,
      }[event.key];
      if (destination !== undefined) {
        event.preventDefault();
        focusTab(destination);
      }
    });
  });

  summaries.forEach((summary, index) => {
    const id = panels[index].dataset.companyPanel;
    summary.addEventListener('click', event => {
      event.preventDefault();
      const opening = !panels[index].open;
      select(opening ? id : null);
      if (opening) summary.scrollIntoView({ block: 'nearest' });
    });
  });

  companySolutions.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const panel = event.target.closest('[data-company-panel]');
    if (!panel || !panel.open) return;

    event.preventDefault();
    const index = panels.indexOf(panel);
    if (desktop.matches) tabs[index].focus();
    else {
      select(null);
      summaries[index].focus();
    }
  });

  desktop.addEventListener('change', render);
  window.addEventListener('hashchange', () => {
    if (readHash()) moveToDeepLink();
    else if (location.hash === '#companies') select(null, false);
  });
  companySolutions.dataset.enhanced = 'true';
  moveToDeepLink();
}

const segmentCards = [...document.querySelectorAll('[data-segment]')];

if (segmentCards.length) {
  const key = 'devlarion-segment';
  function showLastSegment() {
    let last;
    try { last = localStorage.getItem(key); } catch {}
    for (const card of segmentCards) {
      card.querySelector('.segment-visited').hidden = card.dataset.segment !== last;
    }
  }
  showLastSegment();
  window.addEventListener('pageshow', showLastSegment);
  for (const card of segmentCards) {
    card.addEventListener('click', () => {
      try { localStorage.setItem(key, card.dataset.segment); } catch {}
      showLastSegment();
    });
  }
}

function redirectLegacySegment() {
  const id = location.hash.slice(1);
  if (!id) return;
  const route = document.getElementById(id)?.dataset.legacySegment;
  if (!route) return;
  const target = new URL(route, location.href);
  target.search = location.search;
  location.replace(target);
}

redirectLegacySegment();
window.addEventListener('hashchange', redirectLegacySegment);

const servicesMenu = document.querySelector('.bar .services-nav');
if (servicesMenu) {
  const tabs = [...servicesMenu.querySelectorAll('[role=tab]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const toggle = servicesMenu.querySelector('summary');
  const current = tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
  let preview;
  function show(index) {
    clearTimeout(preview);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
  }
  show(current);
  servicesMenu.querySelector('[role=tablist]').hidden = false;
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || servicesMenu.querySelector('[role=tabpanel] :focus')) return;
      preview = setTimeout(() => show(index), 100);
    });
    tab.addEventListener('pointerleave', () => clearTimeout(preview));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowDown: (index + 1) % tabs.length, ArrowUp: (index + tabs.length - 1) % tabs.length,
        Home: 0, End: tabs.length - 1,
      }[event.key];
      if (next !== undefined) {
        event.preventDefault();
        show(next);
        tabs[next].focus();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        show(index);
        panels[index].querySelector('a').focus();
      }
    });
    panels[index].addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        tabs[index].focus();
      }
    });
  });
  servicesMenu.addEventListener('toggle', () => {
    if (!servicesMenu.open) show(current);
  });
  servicesMenu.addEventListener('click', event => {
    if (event.target.closest('a')) servicesMenu.open = false;
  });
  document.addEventListener('pointerdown', event => {
    if (!servicesMenu.contains(event.target)) servicesMenu.open = false;
  });
  servicesMenu.addEventListener('focusout', event => {
    if (event.relatedTarget && !servicesMenu.contains(event.relatedTarget)) servicesMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && servicesMenu.open) {
      servicesMenu.open = false;
      toggle.focus();
    }
  });
}

// Animate an intentional disclosure, never search results or restored deep links.
document.addEventListener('click', event => {
  const summary = event.target.closest('.svc-branch summary, .audience-section summary');
  if (!summary || !event.detail || summary.parentElement.open || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  requestAnimationFrame(() => {
    if (!summary.parentElement.open) return;
    summary.nextElementSibling?.animate([{ opacity: .4, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }],
      { duration: 180, easing: 'cubic-bezier(.23,1,.32,1)' });
  });
});

const serviceDirectory = document.querySelector('[data-svc]');
if (serviceDirectory) {
  const input = serviceDirectory.querySelector('[data-svc-search]');
  const empty = serviceDirectory.querySelector('[data-svc-none]');
  const clear = serviceDirectory.querySelector('[data-svc-clear]');
  const results = serviceDirectory.querySelector('[data-svc-results]');
  const normalize = value => value.normalize('NFD').toLowerCase().replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const aliases = {
    website: 'сайт сайты разработка лендинг редизайн интернет магазин landing page ecommerce e commerce',
    'telegram-bot': 'телеграм телеграмм тг tg чатбот чат бот chatbot',
    'private-ai': 'нейросеть нейросети локальный искусственный интеллект llm on premise',
    'ai-assistant': 'нейросеть нейросети чатбот чат бот chatbot copilot',
    hardware: 'видеокарты видеокарта серверы nvidia graphics card grafikkarte carte graphique tarjeta grafica',
    compute: 'аренда видеокарты память vram nvidia',
    seo: 'сео поисковое продвижение',
  };
  const groups = [...serviceDirectory.querySelectorAll('.svc-branch')].map(branch => ({
    branch,
    details: branch.querySelector('details'),
    count: branch.querySelector('summary em'),
    name: normalize(branch.querySelector('.svc-name').textContent),
    items: [...branch.querySelectorAll('.svc-leaves li')].map(item => {
      const link = item.querySelector('a');
      const route = link.pathname.split('/').at(-2);
      const text = normalize([...link.children].map(el => el.textContent).join(' ') + ' ' + (aliases[route] || ''));
      return { item, link, text };
    }),
  }));

  let filtering = false;
  let singleMatch;
  function filterDirectory() {
    const query = normalize(input.value);
    const words = query.split(' ');
    let total = 0;
    for (const group of groups) {
      if (!filtering) group.wasOpen = group.details.open;
      let matches = 0;
      for (const { item, link, text } of group.items) {
        item.hidden = !group.name.includes(query) && !words.every(word => text.includes(word));
        if (!item.hidden) {
          matches++;
          singleMatch = link;
        }
      }
      group.branch.hidden = !matches;
      group.details.open = query ? !!matches : group.wasOpen;
      group.count.textContent = matches;
      total += matches;
    }
    filtering = !!query;
    if (!filtering || total !== 1) singleMatch = null;
    clear.hidden = !input.value;
    results.hidden = !filtering || !total;
    results.querySelector('b').textContent = total;
    empty.hidden = !!total;
  }
  function clearSearch() {
    input.value = '';
    filterDirectory();
    input.focus({ preventScroll: true });
  }
  input.addEventListener('input', filterDirectory);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      clearSearch();
    } else if (event.key === 'Enter' && singleMatch) {
      event.preventDefault();
      singleMatch.click();
    }
  });
  clear.addEventListener('click', clearSearch);
  input.closest('.svc-search').hidden = false;
  if (input.value) filterDirectory();

  function revealGroup() {
    const group = groups.find(({ branch }) => '#' + branch.id === location.hash);
    if (!group) return;
    if (input.value) {
      input.value = '';
      filterDirectory();
    }
    for (const other of groups) other.details.open = other === group;
    group.details.querySelector('summary').focus({ preventScroll: true });
    group.branch.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  window.addEventListener('hashchange', revealGroup);
  document.querySelectorAll('.services-guides a').forEach(link => {
    link.addEventListener('click', () => {
      if (link.hash && link.hash === location.hash) revealGroup();
    });
  });
  revealGroup();
}
