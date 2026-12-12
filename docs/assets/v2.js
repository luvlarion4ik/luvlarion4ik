/* Local project explainer, system tabs and Telegram brief. */
(() => {
  const D = document;
  const $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const ready = fn => D.readyState === 'loading' ? addEventListener('DOMContentLoaded', fn) : fn();

  ready(() => {
    const arrivalKey = 'devlarion-arrival';
    try {
      const arrival = JSON.parse(sessionStorage.getItem(arrivalKey) || 'null');
      sessionStorage.removeItem(arrivalKey);
      if (arrival?.path === location.pathname && Date.now() - arrival.at < 4000) {
        $('main')?.classList.add('route-entry');
      }
    } catch { /* Navigation works with storage disabled. */ }

    D.addEventListener('click', event => {
      const anchor = event.target.closest('a[href]');
      if (!anchor || event.defaultPrevented || event.detail === 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || anchor.target || anchor.hasAttribute('download')) return;
      const target = new URL(anchor.href);
      if (target.origin !== location.origin || target.pathname === location.pathname) return;
      try { sessionStorage.setItem(arrivalKey, JSON.stringify({ path:target.pathname, at:Date.now() })); }
      catch { /* The destination still opens. */ }
    });

    const caseFigure = $('[data-case-explainer]');
    if (caseFigure) {
      const trigger = $('[data-case-path]', caseFigure);
      const path = $('#hero-project-path', caseFigure);
      const screenshot = $('img', caseFigure);
      trigger.hidden = false;
      trigger.addEventListener('click', event => {
        const open = trigger.getAttribute('aria-pressed') !== 'true';
        trigger.setAttribute('aria-pressed', String(open));
        caseFigure.classList.toggle('motion-instant', event.detail === 0);
        caseFigure.classList.toggle('show-path', open);
        screenshot.setAttribute('aria-hidden', String(open));
        path.setAttribute('aria-hidden', String(!open));
        path.inert = !open;
      });
      const depth = $('.studio-project-depth', caseFigure);
      const pointerDepth = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
      caseFigure.addEventListener('pointermove', event => {
        if (!pointerDepth.matches || event.pointerType !== 'mouse' || caseFigure.classList.contains('show-path')) return;
        const bounds = caseFigure.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        depth.style.transform = 'perspective(1100px) rotateX(' + (-y * 3).toFixed(2) + 'deg) rotateY(' + (x * 4).toFixed(2) + 'deg)';
      });
      function resetDepth() { depth.style.removeProperty('transform'); }
      caseFigure.addEventListener('pointerleave', resetDepth);
      trigger.addEventListener('click', resetDepth);
      pointerDepth.addEventListener('change', resetDepth);
    }

    const buttons = $$('.sys-node'), panels = $$('.sys-panel'), track = $('.sys-track');
    if (buttons.length && track) {
      let active = 0;
      const fill = $('span', track);
      function measureTrack() {
        const list = $('.sys-steps').getBoundingClientRect();
        const centers = buttons.map(button => {
          const rect = button.getBoundingClientRect();
          return rect.top - list.top + rect.height / 2;
        });
        const length = centers.at(-1) - centers[0];
        track.style.top = centers[0] + 'px';
        track.style.height = length + 'px';
        fill.style.transform = 'scaleY(' + (length ? (centers[active] - centers[0]) / length : 0) + ')';
      }
      function select(index, animate) {
        active = index;
        track.classList.toggle('motion-instant', !animate);
        buttons.forEach((button, i) => {
          button.classList.toggle('on', i === index);
          button.setAttribute('aria-selected', String(i === index));
          button.tabIndex = i === index ? 0 : -1;
          panels[i].hidden = i !== index;
        });
        measureTrack();
      }
      buttons.forEach((button, index) => {
        button.addEventListener('click', event => select(index, event.detail > 0));
        button.addEventListener('keydown', event => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (!step && !['Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (active + step + buttons.length) % buttons.length;
          select(next, false);
          buttons[next].focus();
        });
      });
      select(0, false);
      if ('ResizeObserver' in window) new ResizeObserver(measureTrack).observe($('.sys-steps'));
    }

    const form = $('form[data-tg-form]');
    if (form && form.elements.namedItem('topic')) {
      const topic = form.elements.namedItem('topic');
      const brief = form.elements.namedItem('brief');
      const locale = document.documentElement.lang;
      const requestedTopic = new URLSearchParams(location.search).get('project');
      if ([...topic.options].some(option => option.value === requestedTopic)) topic.value = requestedTopic;
      const updateHint = () => {
        const partnership = topic.value === 'partnership';
        for (const hint of form.querySelectorAll('[data-standard-hint], [data-partnership-hint]')) {
          hint.hidden = hint.hasAttribute('data-partnership-hint') !== partnership;
        }
      };
      topic.addEventListener('change', updateHint);
      updateHint();
      form.hidden = false;
      brief.addEventListener('input', () => brief.setCustomValidity(''));
      form.addEventListener('submit', event => {
        event.preventDefault();
        const message = brief.value.trim();
        if (message.length < 12) {
          brief.setCustomValidity(locale === 'ru' ? 'Добавьте хотя бы 12 символов.' : 'Enter at least 12 characters.');
          brief.reportValidity();
          return;
        }
        const target = new URL(form.dataset.tgForm);
        target.searchParams.set('text', topic.selectedOptions[0].textContent + ':\n' + message);
        open(target, '_blank', 'noopener');
      });
    }
  });
})();
