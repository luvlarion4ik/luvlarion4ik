/* Devlarion v2 interactions. The page works without JS; this layer adds tabs, the case slivers,
   header behaviour and a few quiet transitions. Nothing here runs just for decoration. */
(() => {
  const D = document;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = fn => D.readyState === 'loading' ? addEventListener('DOMContentLoaded', fn) : fn();

  ready(() => {
    /* reveal sections once, with a short stagger inside lists */
    ['.svc', '.product-list', '.foot-grid', '#faq', '.offer-grid', '.service-grid', '.solution-grid'].forEach(sel => $$(sel).forEach(g => {
      [...g.children].filter(c => !c.matches('h2,script')).forEach((c, i) => {
        c.classList.add('reveal'); c.style.setProperty('--d', Math.min(i, 6) * 60 + 'ms');
      });
    }));
    const items = $$('.reveal');
    if (reduce() || !('IntersectionObserver' in window)) items.forEach(e => e.classList.add('in'));
    else {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: .1, rootMargin: '0px 0px -5% 0px' });
      items.forEach(e => io.observe(e));
    }

    /* fit a word to its container width */
    const fit = (box, word, prop, max, after) => {
      if (!box || !word) return;
      const run = () => {
        box.style.setProperty(prop, '100px');
        const w = word.scrollWidth;
        if (!w) return;
        const size = Math.min(max, 100 * (box.clientWidth - 4) / w);
        box.style.setProperty(prop, size.toFixed(1) + 'px');
        after?.(size);
      };
      run();
      D.fonts?.ready?.then(run);
      addEventListener('resize', run);
    };
    const giant = $('.giant');
    fit(giant, giant && $('span', giant), '--fs', 320, size => $('.hero-stage')?.style.setProperty('--fs-live', size.toFixed(1) + 'px'));

    const fw = $('.foot-word');
    if (fw) {
      const word = fw.firstElementChild;
      if (!reduce() && 'IntersectionObserver' in window) {
        word.innerHTML = [...word.textContent].map((ch, i) => `<i style="--i:${i}">${ch}</i>`).join('');
        fw.classList.add('ready');
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fw.classList.add('in'); io.disconnect(); } }, { threshold: .3 });
        io.observe(fw);
      }
      fit(fw, word, '--wfs', 520);
    }

    /* case slivers */
    const sl = $$('.sl'), count = $('#slcount');
    if (sl.length) {
      let at = Math.max(0, sl.findIndex(s => s.classList.contains('on')));
      const show = i => {
        at = (i + sl.length) % sl.length;
        sl.forEach((s, k) => { s.classList.toggle('on', k === at); s.setAttribute('aria-current', String(k === at)); });
        if (count) count.textContent = (at + 1) + ' из ' + sl.length;
        if (count && D.documentElement.lang === 'en') count.textContent = (at + 1) + ' of ' + sl.length;
      };
      const hover = matchMedia('(hover:hover) and (min-width:761px)');
      sl.forEach((s, k) => {
        s.addEventListener('mouseenter', () => { if (hover.matches) show(k); });
        s.addEventListener('focus', () => show(k));
        s.addEventListener('click', e => { if (!s.classList.contains('on')) { e.preventDefault(); show(k); } });
        s.addEventListener('keydown', e => {
          const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (d) { e.preventDefault(); sl[(k + d + sl.length) % sl.length].focus(); }
        });
      });
      $('#slprev')?.addEventListener('click', () => show(at - 1));
      $('#slnext')?.addEventListener('click', () => show(at + 1));
      show(at);
    }

    /* tabs: system map + process timeline */
    const tabs = (buttons, panels, onChange) => {
      if (!buttons.length) return;
      let cur = 0;
      const set = i => {
        cur = i;
        buttons.forEach((b, k) => {
          b.classList.toggle('on', k === i); b.classList.toggle('done', k < i);
          b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1;
        });
        panels.forEach((p, k) => { p.hidden = k !== i; });
        onChange?.(i);
      };
      buttons.forEach((b, k) => {
        b.addEventListener('click', () => set(k));
        b.addEventListener('keydown', e => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          const n = (cur + d + buttons.length) % buttons.length; set(n); buttons[n].focus();
        });
      });
      set(0);
    };
    const sysList = $('.sys-nodes'), sysNodes = $$('.sys-node');
    const sysLine = i => {
      if (!sysList || !sysNodes[i]) return;
      const first = sysNodes[0].getBoundingClientRect(), cur = sysNodes[i].getBoundingClientRect(), box = sysList.getBoundingClientRect();
      sysList.style.setProperty('--sys-top', (first.top - box.top + first.height / 2).toFixed(0) + 'px');
      sysList.style.setProperty('--sys-h', (cur.top - first.top).toFixed(0) + 'px');
    };
    tabs(sysNodes, $$('.sys-panel'), sysLine);
    addEventListener('resize', () => sysLine(Math.max(0, sysNodes.findIndex(n => n.classList.contains('on')))));
    tabs($$('.tl-step'), $$('.tl-panel'));

    /* header: shadow once the page moves, steps aside on the way down, comes back on the way up */
    const header = $('header'), bar = $('header .bar');
    if (bar) {
      let lastY = scrollY, queued = false;
      const update = () => {
        queued = false;
        const y = scrollY, dy = y - lastY;
        bar.classList.toggle('scrolled', y > 20);
        if (Math.abs(dy) < 8) return;
        const busy = header.contains(D.activeElement) || $('#theme-choices:not([hidden])') || $('.region-control details[open]');
        header.classList.toggle('away', !reduce() && dy > 0 && y > 520 && !busy);
        lastY = y;
      };
      addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
      update();
    }

    /* header logo plays its short animation after navigating to an inner page */
    const logo = $('header devlarion-logo');
    if (logo && !logo.hasAttribute('intro') && !reduce()) customElements.whenDefined('devlarion-logo').then(() => setTimeout(() => logo.play?.(), 400));

    const sheet = $('dialog#commands');
    if (sheet) new MutationObserver(() => sheet.classList.toggle('opening', sheet.open)).observe(sheet, { attributes: true, attributeFilter: ['open'] });

    /* brief form → Telegram draft (no backend: the visitor sends the message) */
    $$('form[data-tg-form]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const text = new FormData(f).get('brief')?.toString().trim();
      open(f.dataset.tgForm + (text ? '?text=' + encodeURIComponent(text) : ''), '_blank', 'noopener');
    }));
  });
})();
