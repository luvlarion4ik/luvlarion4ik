(() => {
  const reel = document.querySelector('[data-home-case-reel]');
  if (!reel) return;

  const slots = [...reel.querySelectorAll('[data-home-case-slot]')];
  const links = [...reel.querySelectorAll('.reel-index a')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  let frame = 0;
  let current = -1;
  let pin = 0;
  let stacked = false;

  function measure() {
    pin = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 76;
    const sizes = slots.map(slot => slot.offsetHeight);
    // Keep normal flow if enlarged type or a short viewport would trap text.
    stacked = !reduced.matches && innerWidth > 850 && Math.max(...sizes) + pin + 32 < innerHeight
      && Math.max(...sizes) - Math.min(...sizes) < 8;
    slots.forEach(slot => {
      slot.toggleAttribute('data-stack', stacked);
      if (!stacked && slot.hasAttribute('data-covered')) {
        slot.removeAttribute('data-covered');
        slot.querySelector('video')?.dispatchEvent(new Event('coveragechange'));
      }
    });
    schedule();
  }

  function draw() {
    frame = 0;
    const h = innerHeight;
    const bounds = reel.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= h) return;
    const rows = slots.map(slot => slot.getBoundingClientRect());
    let active = 0;
    rows.forEach((rect, i) => {
      if (rect.top <= h * .42) active = i;
      if (reduced.matches || rect.top > h + 24 || rect.bottom < -24) return;
      const slot = slots[i];
      const entry = clamp((h - rect.top) / (h * .72));
      const overlap = stacked && rows[i + 1] ? clamp((rect.bottom - rows[i + 1].top) / rect.height) : 0;
      slot.style.setProperty('--arrive', ease(entry).toFixed(4));
      slot.style.setProperty('--recede', ease(clamp(overlap / .72)).toFixed(4));
      const covered = overlap >= .72;
      if (slot.hasAttribute('data-covered') !== covered) {
        slot.toggleAttribute('data-covered', covered);
        slot.querySelector('video')?.dispatchEvent(new Event('coveragechange'));
      }
      if (slot.id === 'work-case-kitchens') {
        const drawn = ease(clamp((h * .91 - rect.top) / (h * .56)));
        slot.style.setProperty('--draw', (drawn * 100).toFixed(2) + '%');
      }
      if (slot.id === 'work-case-modular-houses') {
        const progress = stacked ? (rect.top - pin) / Math.max(1, h - pin) : rect.top / h;
        const outside = 1 - ease(clamp((progress - .21) / .46));
        slot.style.setProperty('--interior', (outside * 100).toFixed(2) + '%');
      }
    });
    if (active !== current) {
      links[current]?.removeAttribute('aria-current');
      links[active].setAttribute('aria-current', 'location');
      current = active;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  reel.setAttribute('data-home-case-reel-ready', '');
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  reduced.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    slots.forEach(slot => observer.observe(slot));
  }
  reel.addEventListener('focusin', event => {
    const slot = event.target.closest('[data-home-case-slot]');
    if (stacked && slot && event.target.matches(':focus-visible') && slot !== slots[current]) {
      // offsetTop on a sticky element includes its pinned displacement.
      slots.forEach(item => item.removeAttribute('data-stack'));
      slot.scrollIntoView({ block: 'start', behavior: 'instant' });
      measure();
    }
  });
  measure();

  const hash = location.hash;
  const anchor = document.getElementById(hash.slice(1));
  const direct = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  if (direct && anchor && (anchor === reel || slots.includes(anchor) || anchor.id === 'work-case-orient-logic')) {
    // A cold link can land before fonts and the rest of the homepage settle.
    // Once the visitor interacts, their position takes priority.
    const visit = new AbortController();
    for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown']) {
      window.addEventListener(event, () => visit.abort(), { passive: true, signal: visit.signal });
    }

    window.addEventListener('pageshow', async () => {
      await document.fonts?.ready;
      requestAnimationFrame(() => {
        if (visit.signal.aborted) return;
        visit.abort();
        if (location.hash !== hash) return;
        anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
        schedule();
      });
    }, { once: true, signal: visit.signal });
  }
})();
