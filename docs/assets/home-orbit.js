/* Opening scene of the homepage: five product cards travel around the copper ring
   while the visitor scrolls. The ring itself is drawn by home-showcase.js; this file
   only reads its position, so the scene never waits for the 3D data to arrive. */
(() => {
  const cover = document.querySelector('[data-studio-cover]');
  const orbit = cover?.querySelector('[data-studio-orbit]');
  if (!orbit) return;

  const art = cover.querySelector('.studio-cover-art');
  const copy = cover.querySelector('.studio-cover-copy');
  const cards = [...orbit.querySelectorAll('[data-orbit-card]')];
  const names = [...cover.querySelectorAll('[data-orbit-name]')];
  const caption = cover.querySelector('[data-orbit-line-text]');
  const tagLine = cover.querySelector('[data-orbit-tags]');
  const bar = cover.querySelector('[data-orbit-bar]');
  const svg = orbit.querySelector('[data-orbit-thread]');
  const dash = svg.querySelector('[data-orbit-line="dash"]');
  const main = svg.querySelector('[data-orbit-line="main"]');
  const glint = svg.querySelector('[data-orbit-glint]');
  // The captions are plain attributes, so the language builds translate them like any other text.
  const lines = names.map(name => name.dataset.description || '');
  const tagSets = names.map(name => name.dataset.tags || '');

  const goButtons = [...cover.querySelectorAll('[data-orbit-go]')];

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const compact = matchMedia('(max-width: 700px), (max-width: 950px) and (orientation: portrait)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const TAU = Math.PI * 2;
  const TURN_END = .74; // the ring finishes turning here, see home-showcase.js
  const TILT = -.2;
  const count = cards.length;
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);

  let geometry = null;
  let target = 0;
  let shown = 0;
  let active = -1;
  let frame = 0;
  let last = 0;
  let visible = true;
  let gone = false;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function measure() {
    const box = orbit.getBoundingClientRect();
    const surface = [art.querySelector('canvas:not([hidden])'), art.querySelector('img')]
      .find(element => element && element.getBoundingClientRect().width > 0);
    if (!box.width || !surface) return geometry;
    const ring = surface.getBoundingClientRect();
    const wide = !compact.matches;
    // The ring sits at a fixed place inside both pictures, measured from the artwork.
    const cx = ring.left - box.left + ring.width * (wide ? .653 : .48);
    const cy = ring.top - box.top + ring.height * .45;
    const half = ring.width * (wide ? .21 : .315);
    const cardWidth = cards[0].offsetWidth || 130;
    let rx = half * (wide ? 1.55 : 1.34);
    // Keep the whole orbit, including the card width, inside the scene.
    rx = Math.min(rx, cx - cardWidth * .5 - 6, box.width - cx - cardWidth * .5 - 6);
    rx = Math.max(rx, cardWidth * .6);
    let ry = rx * (wide ? .46 : .66);
    const roomY = Math.min(cy, box.height - cy) - (cards[0].offsetHeight || 90) * .45;
    ry = Math.max(Math.min(ry, roomY), 24);
    const copyBox = copy.getBoundingClientRect();
    geometry = {
      cx, cy, rx, ry, cardWidth, width: box.width, height: box.height,
      // On the smallest phones the ring is small, so the cards shrink with it.
      unit: wide ? 1 : Math.min(1, Math.max(.66, ring.width / 340)),
      // Cards fade out before they would cross the headline.
      copyRight: wide ? copyBox.right - box.left : -1e9,
    };
    orbit.geometry = geometry;
    orbit.dispatchEvent(new CustomEvent('orbit-measure'));
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', box.height);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const turn = `rotate(${(TILT * 180 / Math.PI).toFixed(2)} ${cx.toFixed(1)} ${cy.toFixed(1)})`;
    for (const [line, scale] of [[main, 1], [dash, 1.12]]) {
      line.setAttribute('cx', cx.toFixed(1));
      line.setAttribute('cy', cy.toFixed(1));
      line.setAttribute('rx', (rx * scale).toFixed(1));
      line.setAttribute('ry', (ry * scale).toFixed(1));
      line.setAttribute('transform', turn);
      line.setAttribute('pathLength', '1');
    }
    return geometry;
  }

  function place(angle) {
    const { cx, cy, rx, ry } = geometry;
    const cos = Math.cos(TILT), sin = Math.sin(TILT);
    const x0 = rx * Math.cos(angle), y0 = ry * Math.sin(angle);
    return { x: cx + x0 * cos - y0 * sin, y: cy + x0 * sin + y0 * cos };
  }

  function paint(time) {
    if (!geometry) return;
    const q = shown;
    const step = TAU / count;
    const bob = motion.matches ? time : 0;
    for (let i = 0; i < count; i++) {
      // Card 0 starts in front; scrolling carries card 4 to the front by the end.
      const angle = Math.PI / 2 + (i - q * (count - 1)) * step;
      const depth = (1 + Math.sin(angle)) / 2;
      const spot = place(angle);
      const px = pointer.x * (4 + 10 * depth);
      const py = pointer.y * (3 + 7 * depth);
      const x = spot.x + px;
      const y = spot.y + py + Math.sin(bob * .0014 + i * 1.7) * 3.2;
      const scale = ((compact.matches ? .62 : .64) + (compact.matches ? .38 : .36) * depth) * geometry.unit;
      let opacity = .46 + .54 * Math.pow(depth, .85);
      // Nine cards are too many for a small screen, so the ones at the back stay out of sight there.
      if (compact.matches) opacity *= smooth(clamp((depth - .4) / .4));
      const left = x - geometry.cardWidth * scale * .5;
      opacity *= smooth(clamp((left - geometry.copyRight) / (geometry.cardWidth * .55)));
      const yaw = -Math.cos(angle) * 9;
      const roll = Math.cos(angle) * 1.5;
      const card = cards[i];
      card.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) perspective(720px) rotateY(${yaw.toFixed(1)}deg) rotateX(-1deg) rotateZ(${roll.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(1 + Math.round(depth * 10));
      if (depth > .86) card.setAttribute('data-front', ''); else card.removeAttribute('data-front');
    }
    const light = place(Math.PI / 2 - q * TAU * 1.15 - .6);
    glint.setAttribute('cx', light.x.toFixed(1));
    glint.setAttribute('cy', light.y.toFixed(1));
    const index = Math.min(count - 1, Math.max(0, Math.round(q * (count - 1))));
    if (index !== active) {
      active = index;
      names.forEach((name, i) => {
        name.classList.toggle('is-active', i === index);
        name.firstElementChild?.toggleAttribute('aria-current', i === index);
      });
      if (tagLine) tagLine.textContent = tagSets[index];
      if (caption && lines[index]) {
        caption.textContent = lines[index];
        if (motion.matches && caption.animate) {
          caption.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
        }
      }
    }
    if (bar) bar.style.transform = `scaleX(${clamp(q).toFixed(3)})`;
  }

  function tick(time) {
    frame = 0;
    if (!visible || document.hidden || gone) { last = 0; return; }
    const settled = shown === target && Math.abs(pointer.tx - pointer.x) < .002 && Math.abs(pointer.ty - pointer.y) < .002;
    // At rest only the gentle float remains, and half the frame rate is enough for it.
    if (settled && last && time - last < 30) { schedule(); return; }
    const elapsed = last ? Math.min(64, time - last) : 16;
    last = time;
    const ease = 1 - Math.exp(-elapsed / 110);
    shown += (target - shown) * ease;
    if (Math.abs(target - shown) < .0004) shown = target;
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    paint(time);
    // The cards keep a slight float, so a running scene redraws every frame.
    if (motion.matches) schedule();
  }

  function schedule() {
    if (!frame && visible && !document.hidden && !gone) frame = requestAnimationFrame(tick);
  }

  function refresh() {
    measure();
    paint(performance.now());
    schedule();
  }

  cover.addEventListener('studio-progress', ({ detail }) => {
    const progress = Number(detail) || 0;
    target = clamp(progress / TURN_END);
    const done = progress >= TURN_END;
    if (done !== gone) {
      gone = done;
      cover.toggleAttribute('data-orbit-gone', done);
      if (!done) { last = 0; schedule(); }
    }
    if (!motion.matches) {
      shown = target;
      paint(0);
    } else {
      schedule();
    }
  });

  // The chapter names double as a table of contents: each one scrolls the scene to its card.
  goButtons.forEach(button => button.addEventListener('click', () => {
    const start = Number(cover.dataset.studioStart), travel = Number(cover.dataset.studioTravel);
    if (!travel) return;
    const index = Number(button.dataset.orbitGo);
    const progress = index / Math.max(1, count - 1) * TURN_END;
    scrollTo({ top: start + progress * travel + 1, behavior: motion.matches ? 'smooth' : 'auto' });
  }));

  if (finePointer.matches && motion.matches) {
    cover.addEventListener('pointermove', event => {
      const box = cover.getBoundingClientRect();
      pointer.tx = ((event.clientX - box.left) / box.width - .5) * 2;
      pointer.ty = ((event.clientY - box.top) / Math.max(1, Math.min(box.height, innerHeight)) - .5) * 2;
    }, { passive: true });
    cover.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { last = 0; schedule(); }
    }).observe(cover.querySelector('.studio-cover-panel'));
  }
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(orbit);
  addEventListener('resize', refresh, { passive: true });
  addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { last = 0; schedule(); });
  compact.addEventListener('change', refresh);
  motion.addEventListener('change', refresh);
  // The poster is replaced by the 3D canvas in the same place; follow that swap.
  new MutationObserver(refresh).observe(art, { attributes: true, childList: true, subtree: true, attributeFilter: ['hidden'] });

  measure();
  // The opening may already be scrolled, for example after a reload.
  const initial = Number(cover.dataset.studioProgress) || 0;
  target = shown = clamp(initial / TURN_END);
  gone = initial >= TURN_END;
  cover.toggleAttribute('data-orbit-gone', gone);
  if (geometry) {
    paint(performance.now());
    cover.setAttribute('data-orbit-ready', '');
    // Draw the thread once the first frame is on screen.
    requestAnimationFrame(() => requestAnimationFrame(() => orbit.setAttribute('data-orbit-drawn', '')));
    schedule();
  }
  // Fonts and images can move the copy after the first measurement.
  document.fonts?.ready.then(refresh);
  addEventListener('load', refresh, { once: true });
})();
