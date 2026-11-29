/* Devlarion v2 interactions. Everything works without JS in its static state; this layer only enhances.
   Motion polish (parallax, FLIP, scroll choreography) is a separate pass on top of these hooks. */
(() => {
  const D = document, R = D.documentElement;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = fn => D.readyState === 'loading' ? addEventListener('DOMContentLoaded', fn) : fn();

  ready(() => {
    /* reveal on scroll */
    const items = $$('.reveal');
    if (reduce || !('IntersectionObserver' in window)) items.forEach(e => e.classList.add('in'));
    else {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(e => io.observe(e));
    }

    /* fit a word to its container width */
    const fit = (box, word, prop, max) => {
      if (!box || !word) return;
      const run = () => {
        box.style.setProperty(prop, '100px');
        const w = word.getBoundingClientRect().width;
        if (!w) return;
        const size = Math.min(max, 100 * (box.clientWidth - 4) / w);
        box.style.setProperty(prop, size.toFixed(1) + 'px');
        if (prop === '--fs') $('.hero-stage')?.style.setProperty('--fs-live', size.toFixed(1) + 'px');
      };
      run();
      D.fonts?.ready?.then(run);
      addEventListener('resize', run);
    };
    const giant = $('.giant');
    fit(giant, $('span', giant || D), '--fs', 340);
    const fw = $('.foot-word');
    fit(fw, fw && fw.firstElementChild, '--wfs', 520);

    /* work slivers */
    const sl = $$('.sl'), count = $('#slcount');
    if (sl.length) {
      let at = Math.max(0, sl.findIndex(s => s.classList.contains('on')));
      const show = i => {
        at = (i + sl.length) % sl.length;
        sl.forEach((s, k) => { s.classList.toggle('on', k === at); s.setAttribute('aria-expanded', String(k === at)); });
        if (count) count.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(sl.length).padStart(2, '0');
      };
      const hover = matchMedia('(hover:hover) and (min-width:761px)');
      sl.forEach((s, k) => {
        s.addEventListener('mouseenter', () => { if (hover.matches) show(k); });
        s.addEventListener('focus', () => show(k));
        s.addEventListener('click', e => { if (!s.classList.contains('on')) { e.preventDefault(); show(k); } });
      });
      $('#slprev')?.addEventListener('click', () => show(at - 1));
      $('#slnext')?.addEventListener('click', () => show(at + 1));
      show(at);
    }

    /* tabs: system map + process timeline share one pattern */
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
    tabs($$('.sys-node'), $$('.sys-panel'));
    const big = $('.tl-big');
    tabs($$('.tl-step'), $$('.tl-panel'), i => { if (big) big.textContent = String(i + 1).padStart(2, '0'); });

    /* header state */
    const hd = $('header .bar');
    if (hd) {
      const on = () => hd.classList.toggle('scrolled', scrollY > 30);
      addEventListener('scroll', on, { passive: true }); on();
    }

    /* brief form → Telegram draft (no backend: the visitor sends the message) */
    $$('form[data-tg-form]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const text = new FormData(f).get('brief')?.toString().trim();
      const url = f.dataset.tgForm + (text ? '?text=' + encodeURIComponent(text) : '');
      open(url, '_blank', 'noopener');
    }));
  });
})();
