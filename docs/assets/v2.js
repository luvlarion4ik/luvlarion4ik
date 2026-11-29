/* Devlarion v2 interactions and motion.
   Static state works without JS. With prefers-reduced-motion everything below that only
   animates is skipped; tabs, slivers and forms still work. Only transform/opacity animate. */
(() => {
  const D = document, R = D.documentElement;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => reduceMQ.matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const ready = fn => D.readyState === 'loading' ? addEventListener('DOMContentLoaded', fn) : fn();
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* one rAF loop for every scroll/pointer-driven effect */
  const tasks = new Set();
  let queued = false;
  const frame = () => { queued = false; tasks.forEach(fn => fn()); };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);

  ready(() => {
    /* ---------- stagger groups → reveal ---------- */
    const groups = ['.svc', '.product-list', '.sys-nodes', '.foot-grid', '#faq', '.tl', '.offer-grid', '.service-grid', '.solution-grid'];
    groups.forEach(sel => $$(sel).forEach(g => {
      [...g.children].filter(c => !c.matches('h2,script')).forEach((c, i) => {
        c.classList.add('reveal'); c.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms');
      });
    }));
    const items = $$('.reveal');
    if (reduce() || !('IntersectionObserver' in window)) items.forEach(e => e.classList.add('in'));
    else {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(e => io.observe(e));
    }

    /* ---------- fit a word to its container width ---------- */
    const fit = (box, word, prop, max) => {
      if (!box || !word) return;
      const run = () => {
        box.style.setProperty(prop, '100px');
        const w = word.scrollWidth;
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
    fit(giant, giant && $('span', giant), '--fs', 340);

    /* footer wordmark: letters rise when the footer comes into view */
    const fw = $('.foot-word');
    if (fw) {
      const word = fw.firstElementChild;
      if (!reduce()) {
        word.innerHTML = [...word.textContent].map((ch, i) => `<i style="--i:${i}">${ch}</i>`).join('');
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fw.classList.add('in'); io.disconnect(); } }, { threshold: .35 });
        io.observe(fw);
      }
      fit(fw, word, '--wfs', 520);
    }

    /* ---------- hero: parallax depth + pointer tilt ---------- */
    const hero = $('.hero2');
    if (hero && !reduce()) {
      const stage = $('.hero-stage', hero), browser = $('.hero-browser', hero), chips = $$('.chip', hero);
      const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
      tasks.add(() => {
        const y = Math.min(scrollY, innerHeight * 1.2);
        if (giant) { giant.style.translate = `0 ${(y * .18).toFixed(1)}px`; giant.style.opacity = (1 - y / (innerHeight * 1.3)).toFixed(3); }
        if (stage) stage.style.translate = `0 ${(y * -.05).toFixed(1)}px`;
        chips.forEach((c, i) => { c.style.translate = `0 ${(y * (i ? -.16 : -.11)).toFixed(1)}px`; });
      });
      if (browser && fine.matches) {
        hero.addEventListener('pointermove', e => {
          const r = hero.getBoundingClientRect();
          tilt.tx = ((e.clientX - r.left) / r.width - .5) * 2;
          tilt.ty = ((e.clientY - r.top) / r.height - .5) * 2;
          request();
        });
        hero.addEventListener('pointerleave', () => { tilt.tx = 0; tilt.ty = 0; request(); });
        tasks.add(() => {
          tilt.x = lerp(tilt.x, tilt.tx, .12); tilt.y = lerp(tilt.y, tilt.ty, .12);
          browser.style.setProperty('--ry', (tilt.x * 3).toFixed(2) + 'deg');
          browser.style.setProperty('--rx', (tilt.y * -2.2).toFixed(2) + 'deg');
          if (Math.abs(tilt.x - tilt.tx) > .002 || Math.abs(tilt.y - tilt.ty) > .002) request();
        });
      }
      request();
    }

    /* ---------- manifesto: words light up as you read ---------- */
    const mani = $('.mani p');
    if (mani && !reduce()) {
      const walk = node => {
        [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) {
            const frag = D.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(part => {
              if (!part) return;
              if (/^\s+$/.test(part)) frag.append(part);
              else { const s = D.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s); }
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName === 'B') walk(n);
          else if (n.nodeType === 1) n.classList.add('w');
        });
      };
      walk(mani);
      const words = $$('.w', mani);
      mani.classList.add('lit-ready');
      let last = -1;
      tasks.add(() => {
        const r = mani.getBoundingClientRect(), vh = innerHeight;
        const p = clamp((vh * .82 - r.top) / (r.height + vh * .25));
        const n = Math.round(p * words.length);
        if (n === last) return;
        last = n;
        words.forEach((w, i) => w.classList.toggle('on', i < n));
      });
      request();
    }

    /* ---------- work slivers ---------- */
    const sl = $$('.sl'), count = $('#slcount');
    if (sl.length) {
      let at = Math.max(0, sl.findIndex(s => s.classList.contains('on')));
      const show = i => {
        at = (i + sl.length) % sl.length;
        sl.forEach((s, k) => { s.classList.toggle('on', k === at); s.setAttribute('aria-current', String(k === at)); });
        if (count) {
          count.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(sl.length).padStart(2, '0');
          count.classList.remove('tick'); void count.offsetWidth; count.classList.add('tick');
        }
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

    /* ---------- tabs: system map + process timeline ---------- */
    const tabs = (buttons, panels, onChange) => {
      if (!buttons.length) return null;
      let cur = 0;
      const set = (i, user) => {
        cur = i;
        buttons.forEach((b, k) => {
          b.classList.toggle('on', k === i); b.classList.toggle('done', k < i);
          b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1;
        });
        panels.forEach((p, k) => { p.hidden = k !== i; });
        onChange?.(i, user);
      };
      buttons.forEach((b, k) => {
        b.addEventListener('click', () => set(k, true));
        b.addEventListener('keydown', e => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          const n = (cur + d + buttons.length) % buttons.length; set(n, true); buttons[n].focus();
        });
      });
      set(0);
      return { set, get: () => cur, size: buttons.length };
    };

    /* system map: accent line runs from the first node to the active one */
    const sysList = $('.sys-nodes'), sysNodes = $$('.sys-node');
    tabs(sysNodes, $$('.sys-panel'), i => {
      if (!sysList) return;
      const first = sysNodes[0].getBoundingClientRect(), cur = sysNodes[i].getBoundingClientRect(), box = sysList.getBoundingClientRect();
      sysList.style.setProperty('--sys-top', (first.top - box.top + first.height / 2).toFixed(0) + 'px');
      sysList.style.setProperty('--sys-h', (cur.top - first.top).toFixed(0) + 'px');
    });
    addEventListener('resize', () => { const on = sysNodes.findIndex(n => n.classList.contains('on')); if (on >= 0) sysNodes[on].click(); });

    /* process: big number rolls, timeline auto-advances while visible until the visitor picks a step */
    const big = $('.tl-big'), tl = $('.tl'), tlBody = $('.tl-body');
    let auto = null, stopped = false;
    const STEP = 5200;
    const timeline = tabs($$('.tl-step'), $$('.tl-panel'), (i, user) => {
      if (big) { big.textContent = String(i + 1).padStart(2, '0'); big.classList.remove('roll'); void big.offsetWidth; big.classList.add('roll'); }
      if (user) stop();
    });
    function stop() { stopped = true; clearInterval(auto); auto = null; tl?.classList.remove('auto'); }
    if (timeline && tl && !reduce() && 'IntersectionObserver' in window) {
      tl.style.setProperty('--tl-dur', STEP + 'ms');
      const start = () => {
        if (stopped || auto) return;
        tl.classList.add('auto');
        auto = setInterval(() => {
          timeline.set((timeline.get() + 1) % timeline.size);
          tl.classList.remove('auto'); void tl.offsetWidth; tl.classList.add('auto');
        }, STEP);
      };
      const pause = () => { clearInterval(auto); auto = null; tl.classList.remove('auto'); };
      new IntersectionObserver(([e]) => e.isIntersecting ? start() : pause(), { threshold: .45 }).observe(tlBody || tl);
      [tl, tlBody].forEach(el => el?.addEventListener('pointerenter', pause));
      [tl, tlBody].forEach(el => el?.addEventListener('pointerleave', () => { if (!stopped) start(); }));
    }

    /* ---------- header: compact on scroll, hides on the way down, returns on the way up ---------- */
    const header = $('header'), bar = $('header .bar');
    if (bar) {
      let lastY = scrollY;
      tasks.add(() => {
        const y = scrollY, dy = y - lastY;
        bar.classList.toggle('scrolled', y > 30);
        if (!reduce() && Math.abs(dy) > 6) {
          const hide = dy > 0 && y > 480 && !header.contains(D.activeElement) && !$('#theme-choices:not([hidden])') && !$('.region-control details[open]');
          header.classList.toggle('away', hide);
        }
        if (Math.abs(dy) > 6) lastY = y;
      });
      request();
    }

    /* header logo says hello after each navigation (the homepage draws it with `intro`) */
    const logo = $('header devlarion-logo');
    if (logo && !logo.hasAttribute('intro') && !reduce()) customElements.whenDefined('devlarion-logo').then(() => setTimeout(() => logo.play?.(), 450));

    /* menu sheet: stagger links each time it opens */
    const sheet = $('dialog#commands');
    if (sheet) {
      $$('nav > *', sheet).forEach((el, i) => el.style.setProperty('--i', i));
      new MutationObserver(() => sheet.classList.toggle('opening', sheet.open)).observe(sheet, { attributes: true, attributeFilter: ['open'] });
    }

    /* ---------- pointer details: magnetic buttons, glow on cards ---------- */
    if (fine.matches && !reduce()) {
      $$('.button, .round, .sl-cap .go').forEach(b => {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          const x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
          b.style.translate = `${(x * 6).toFixed(1)}px ${(y * 5).toFixed(1)}px`;
        });
        b.addEventListener('pointerleave', () => { b.style.translate = ''; });
      });
      $$('.product-list article, .svc-row, .sys-info, .book-form').forEach(c => {
        c.classList.add('glow');
        c.addEventListener('pointermove', e => {
          const r = c.getBoundingClientRect();
          c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          c.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
      });
    }

    /* ---------- theme change: circular reveal from the theme button ---------- */
    D.addEventListener('pointerdown', e => {
      const b = e.target.closest?.('#theme-choices label, .select-theme');
      if (!b) return;
      const r = ($('#theme') || b).getBoundingClientRect();
      R.style.setProperty('--tx', (r.left + r.width / 2) + 'px');
      R.style.setProperty('--ty', (r.top + r.height / 2) + 'px');
    }, true);

    /* ---------- brief form → Telegram draft (no backend: the visitor sends the message) ---------- */
    $$('form[data-tg-form]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const text = new FormData(f).get('brief')?.toString().trim();
      const url = f.dataset.tgForm + (text ? '?text=' + encodeURIComponent(text) : '');
      open(url, '_blank', 'noopener');
    }));
  });
})();
