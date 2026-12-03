(() => {
  const reel = document.querySelector('[data-home-case-reel]');
  if (!reel) return;

  const slots = [...reel.querySelectorAll('[data-home-case-slot]')];
  const links = [...reel.querySelectorAll('.home-case-reel-nav a')];
  const count = reel.querySelector('[data-home-case-current]');
  let frame = 0;
  let current = -1;

  function draw() {
    frame = 0;
    const height = window.innerHeight;
    const bounds = reel.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= height) return;

    const readingLine = height * .42;
    let active = 0;
    for (let index = 1; index < slots.length; index += 1) {
      if (slots[index].getBoundingClientRect().top > readingLine) break;
      active = index;
    }

    if (active === current) return;
    links[current]?.removeAttribute('aria-current');
    links[active].setAttribute('aria-current', 'location');
    count.textContent = String(active + 1).padStart(2, '0');
    current = active;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  reel.setAttribute('data-home-case-reel-ready', '');
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  document.fonts?.ready.then(schedule);
  schedule();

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
