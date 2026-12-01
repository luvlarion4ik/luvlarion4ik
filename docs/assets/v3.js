/* Homepage v3 behaviour: fit the giant wordmarks, case slivers, process timeline, brief form.
   Everything degrades to a readable static page without JS. */
(() => {
  const D = document;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = fn => D.readyState === 'loading' ? addEventListener('DOMContentLoaded', fn) : fn();

  ready(() => {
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
      run(); D.fonts?.ready?.then(run); addEventListener('resize', run);
    };
    const giant = $('.giant');
    if (giant && !reduce()) {
      const gw = $('span', giant);
      if (gw) { gw.innerHTML = [...gw.textContent].map((ch, i) => `<i style="--i:${i}">${ch}</i>`).join(''); gw.classList.add('letters'); }
    }
    fit(giant, giant && $('span', giant), '--fs', Math.min(320, Math.max(170, innerHeight * .36)),size => $('.hero-stage')?.style.setProperty('--fs-live', size.toFixed(1) + 'px'));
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

    const sl = $$('.sl'), count = $('#slcount');
    if (sl.length) {
      let at = 0;
      const show = i => {
        at = (i + sl.length) % sl.length;
        sl.forEach((s, k) => { s.classList.toggle('on', k === at); s.setAttribute('aria-current', String(k === at)); });
        if (count) count.textContent = (at + 1) + (D.documentElement.lang === 'en' ? ' of ' : ' из ') + sl.length;
      };
      const hover = matchMedia('(hover:hover) and (min-width:761px)');
      sl.forEach((s, k) => {
        // Hover intent: the panel only opens if the pointer rests on it, so sweeping the mouse across the row does not flicker.
        let intent = 0;
        s.addEventListener('mouseenter', () => { if (hover.matches) { clearTimeout(intent); intent = setTimeout(() => show(k), 160); } });
        s.addEventListener('mouseleave', () => clearTimeout(intent));
        s.addEventListener('focus', () => show(k));
        s.addEventListener('click', e => { if (!s.classList.contains('on')) { e.preventDefault(); show(k); } });
      });
      $('#slprev')?.addEventListener('click', () => show(at - 1));
      $('#slnext')?.addEventListener('click', () => show(at + 1));
    }

    const steps = $$('.tl-step'), panels = $$('.tl-panel');
    const set = i => {
      steps.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => { p.hidden = k !== i; });
    };
    steps.forEach((b, k) => {
      b.addEventListener('click', () => set(k));
      b.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return; e.preventDefault();
        const n = (steps.findIndex(x => x.classList.contains('on')) + d + steps.length) % steps.length; set(n); steps[n].focus();
      });
    });
    if (steps.length) set(0);

    /* Breathing: content rises in as it enters the screen, the hero drifts a little on scroll,
       loss figures count up once. Skipped entirely with prefers-reduced-motion. */
    if (!reduce() && 'IntersectionObserver' in window) {
      const groups = [
        ['main .sec-head, main .section > h2', 0],
        ['.pk-copy, .pk-builder, .gmt-copy, .book > *, .tl, .tl-body, .sys, .st-hero-copy, .st-package-art', 90],
        ['.svc-row, .sl, .gmt-examples li, .product-list article, .st-plan, .st-steps li, .shop-item, #faq details, .foot-grid > div, .sys-nodes li', 70],
      ];
      const seen = new Set();
      groups.forEach(([selector, step]) => $$(selector).forEach(el => {
        if (seen.has(el) || el.closest('.hero2')) return;
        seen.add(el);
        const siblings = el.parentElement ? [...el.parentElement.children].filter(c => c.matches(selector)) : [el];
        el.classList.add('breathe');
        el.style.setProperty('--bd', Math.min(siblings.indexOf(el), 6) * step + 'ms');
      }));
      const io = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
      seen.forEach(el => io.observe(el));

      const counters = $$('.gmt-examples b');
      const countIO = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        const el = entry.target, text = el.textContent, target = Number(text.replace(/\D/g, ''));
        if (!target) return;
        const start = performance.now(), fmt = new Intl.NumberFormat(D.documentElement.lang);
        const tick = now => {
          const k = Math.min(1, (now - start) / 1100), eased = 1 - Math.pow(1 - k, 3);
          el.textContent = text.replace(/[\d\s  ]{3,}/, fmt.format(Math.round(target * eased / 1000) * 1000) + ' ');
          if (k < 1) requestAnimationFrame(tick); else el.textContent = text;
        };
        requestAnimationFrame(tick);
      }), { threshold: .6 });
      counters.forEach(el => countIO.observe(el));

      const stage = $('.hero-stage'), word = $('.giant span');
      if (stage || word) {
        let queued = false;
        const move = () => {
          queued = false;
          const y = Math.min(scrollY, innerHeight);
          if (word) word.style.translate = `0 ${(y * .12).toFixed(1)}px`;
          if (stage) stage.style.translate = `0 ${(y * -.04).toFixed(1)}px`;
        };
        addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
      }
    }

    const cd = $('.case-detail[data-cv]');
    if (cd) {
      const set = v => { cd.dataset.cv = v; $$('.cd-vars button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); };
      const want = new URLSearchParams(location.search).get('v');
      if (want) {
        const bar = D.createElement('div');
        bar.className = 'cd-vars';
        bar.innerHTML = [['1', 'A · Журнал'], ['2', 'B · Витрина'], ['3', 'C · Сцена']].map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('');
        bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) set(b.dataset.v); });
        D.body.append(bar);
        set(['1', '2', '3'].includes(want) ? want : '1');
      }
    }

    /* images: mark as loaded so the shimmer stops and the picture fades in */
    $$('img[loading=lazy]').forEach(img => {
      const done = () => img.classList.add('is-loaded');
      if (img.complete) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
    });

    /* once-per-visit loader: the Devlarion mark draws itself, then the page is revealed */
    try {
      if (!reduce() && !sessionStorage.getItem('dl-intro') && $('.hero2')) {
        sessionStorage.setItem('dl-intro', '1');
        const pl = D.createElement('div');
        pl.className = 'pl';
        pl.setAttribute('aria-hidden', 'true');
        pl.innerHTML = '<svg viewBox="6 4 54 56"><path d="M8 6h20c18 0 30 10 30 26S46 58 28 58H8V6ZM20 16h9v23h13v9H20V16Z" fill-rule="evenodd"/></svg>';
        D.body.append(pl);
        const t0 = performance.now();
        const hide = () => setTimeout(() => { pl.classList.add('fill'); setTimeout(() => { pl.classList.add('out'); setTimeout(() => pl.remove(), 600); }, 250); }, Math.max(0, 900 - (performance.now() - t0)));
        if (D.readyState === 'complete') hide(); else addEventListener('load', hide, { once: true });
        setTimeout(() => pl.remove(), 4000);
      }
    } catch { /* no loader without storage */ }

    /* reading progress hairline at the top */
    const bar = D.createElement('div');
    bar.className = 'read-bar';
    bar.setAttribute('aria-hidden', 'true');
    D.body.append(bar);
    let barQueued = false;
    const barMove = () => {
      barQueued = false;
      const h = D.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0).toFixed(4) + ')';
    };
    addEventListener('scroll', () => { if (!barQueued) { barQueued = true; requestAnimationFrame(barMove); } }, { passive: true });
    barMove();

    $$('form[data-brief-form]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const text = new FormData(f).get('brief')?.toString().trim();
      open(f.dataset.briefForm + (text ? '?text=' + encodeURIComponent(text) : ''), '_blank', 'noopener');
    }));
  });
})();
