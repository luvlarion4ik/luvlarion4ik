/* Product screens follow the opening scene. The logo and the fallback ribbon
   share the same orbit, with the poster as a ruler for the fallback only. */
(() => {
  const cover = document.querySelector('[data-studio-cover]');
  const orbit = cover?.querySelector('[data-studio-orbit]');
  if (!orbit) return;

  const art = cover.querySelector('.studio-cover-art');
  const copy = cover.querySelector('.studio-cover-copy');
  const cards = [...orbit.querySelectorAll('[data-orbit-card]')];
  const names = [...cover.querySelectorAll('[data-orbit-name]')];
  const caption = cover.querySelector('[data-orbit-line-text]');
  const caseLink = cover.querySelector('.studio-cover-case');
  const bar = cover.querySelector('[data-orbit-bar]');
  const svg = orbit.querySelector('[data-orbit-thread]');
  const contours = svg.querySelector('[data-orbit-contours]');
  const number = cover.querySelector('[data-orbit-number]');
  const dash = svg.querySelector('[data-orbit-line="dash"]');
  const main = svg.querySelector('[data-orbit-line="main"]');
  const glint = svg.querySelector('[data-orbit-glint]');
  // The captions are plain attributes, so the language builds translate them like any other text.
  const lines = names.map(name => name.dataset.description || '');
  lines.push(caseLink.dataset.description);

  const goButtons = [...cover.querySelectorAll('[data-orbit-go]')];
  goButtons.forEach((button, index) => button.setAttribute('aria-description', lines[index]));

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
  let captionAnimation;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function measure() {
    const box = orbit.getBoundingClientRect();
    const surface = [art.querySelector('canvas:not([hidden])'), art.querySelector('img')]
      .find(element => element && element.getBoundingClientRect().width > 0);
    if (!box.width || !box.height) return geometry;
    const wide = !compact.matches;
    const logo = cover.hasAttribute('data-logo3d');
    const copyBox = copy.getBoundingClientRect();
    const cardWidth = cards[0].offsetWidth || 130;
    const cardHeight = Math.max(...cards.map(card => card.offsetHeight));
    // The fallback ribbon is off-centre in its poster. The live mark can use
    // the whole free column, even on a wide display with a narrow viewport.
    if (!logo && !surface) return geometry;
    const ring = surface?.getBoundingClientRect();
    const copyRight = wide ? copyBox.right - box.left : 0;
    const cx = logo ? (box.width + copyRight) / 2 : ring.left - box.left + ring.width * (wide ? .653 : .48);
    const cy = logo ? box.height * .47 : ring.top - box.top + ring.height * .45;
    const roomX = Math.min(cx - (logo ? copyRight : 0), box.width - cx);
    const roomY = Math.min(cy, box.height - cy);
    const unit = Math.min(1, roomX / (cardWidth * 2.25), roomY / (cardHeight * 1.65));
    const rx = Math.max(1, Math.min(roomX - cardWidth * unit * .48 - 7, roomY * 1.4));
    const ry = Math.max(1, Math.min(roomY - cardHeight * unit * .55 - 8, rx * (wide ? .78 : 1.08)));
    geometry = { cx, cy, rx, ry, cardWidth, unit, copyRight, width: box.width, height: box.height };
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

  function paint() {
    if (!geometry) return;
    const q = shown;
    const step = TAU / count;
    for (let i = 0; i < count; i++) {
      // Each chapter aligns one screen with the front of the orbit.
      const angle = Math.PI / 2 + (i - q * (count - 1)) * step;
      const depth = (1 + Math.sin(angle)) / 2;
      const spot = place(angle);
      const px = pointer.x * (4 + 10 * depth);
      const py = pointer.y * (3 + 7 * depth);
      const x = spot.x + px;
      const y = spot.y + py;
      const scale = ((compact.matches ? .62 : .64) + (compact.matches ? .38 : .36) * depth) * geometry.unit;
      let opacity = .46 + .54 * Math.pow(depth, .85);
      // Keep neighbouring screens apart on small orbits.
      const narrow = compact.matches || geometry.rx < 170;
      opacity *= narrow ? smooth(clamp((depth - .42) / .55)) : .73 + .27 * smooth(clamp((depth - .15) / .65));
      const left = x - geometry.cardWidth * scale * .5;
      opacity *= smooth(clamp((left - geometry.copyRight) / (geometry.cardWidth * .55)));
      const yaw = -Math.cos(angle) * 9;
      const roll = Math.cos(angle) * 1.5;
      const card = cards[i];
      card.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) perspective(720px) rotateY(${yaw.toFixed(1)}deg) rotateX(-1deg) rotateZ(${roll.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(1 + Math.round(depth * 10));
      card.toggleAttribute('data-front', depth > .94);
    }
    // Tilt the outer filaments as a single sheet, leaving the central line
    // and its glint precisely on the path through the product screens.
    const { cx, cy, rx, ry } = geometry;
    const twist = motion.matches ? Math.sin(q * TAU) : 0;
    contours?.setAttribute('transform', `translate(${cx} ${cy}) rotate(${(TILT * 180 / Math.PI + twist * 12).toFixed(2)}) scale(${rx} ${ry})`);
    const light = place(Math.PI / 2 - q * TAU * 1.15 - .6);
    glint.style.transform = `translate(${light.x.toFixed(1)}px, ${light.y.toFixed(1)}px)`;
    const index = !caseLink.inert ? count : Math.round(q * (count - 1));
    if (index !== active) {
      active = index;
      if (number) number.textContent = String(Math.min(index + 1, count)).padStart(2, '0');
      names.forEach((name, i) => {
        name.classList.toggle('is-active', i === index);
        if (i === index) goButtons[i].setAttribute('aria-current', 'true');
        else goButtons[i].removeAttribute('aria-current');
      });
      const currentButton = goButtons[index];
      if (currentButton && compact.matches) {
        const list = currentButton.closest('ol');
        const left = currentButton.offsetLeft + (currentButton.offsetWidth - list.clientWidth) / 2;
        list.scrollTo({ left, behavior: motion.matches ? 'smooth' : 'instant' });
      }
      if (caption && lines[index]) {
        caption.textContent = lines[index];
        captionAnimation?.cancel();
        if (motion.matches && caption.animate && !compact.matches) {
          captionAnimation = caption.animate([{ opacity: .7, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
        }
      }
    }
    if (bar) bar.style.transform = `scaleX(${((1 + clamp(q) * (count - 1)) / count).toFixed(3)})`;
  }

  function tick(time) {
    frame = 0;
    if (!visible || document.hidden || gone) { last = 0; return; }
    const elapsed = last ? Math.min(64, time - last) : 16;
    last = time;
    const ease = 1 - Math.exp(-elapsed / 32);
    shown += (target - shown) * ease;
    if (Math.abs(target - shown) < .0004) shown = target;
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    paint();
    const moving = shown !== target || Math.abs(pointer.tx - pointer.x) > .002 || Math.abs(pointer.ty - pointer.y) > .002;
    if (motion.matches && moving) schedule();
    else last = 0;
  }

  function schedule() {
    if (!frame && motion.matches && visible && !document.hidden && !gone) frame = requestAnimationFrame(tick);
  }

  function refresh() {
    measure();
    paint();
    schedule();
  }

  cover.addEventListener('studio-progress', ({ detail }) => {
    const progress = Number(detail) || 0;
    target = clamp(progress / TURN_END);
    const done = art.hidden;
    if (done !== gone) {
      gone = done;
      last = 0;
      shown = target;
      paint();
    }
    if (!motion.matches || !Number(cover.dataset.studioTravel)) {
      shown = target;
      paint();
    } else {
      schedule();
    }
  });

  // The chapter names double as a table of contents: each one scrolls the scene to its card.
  goButtons.forEach(button => button.addEventListener('click', () => {
    const start = Number(cover.dataset.studioStart), travel = Number(cover.dataset.studioTravel);
    const index = Number(button.dataset.orbitGo);
    const progress = index / Math.max(1, count - 1) * TURN_END;
    if (!travel) {
      cover.dispatchEvent(new CustomEvent('studio-progress', { detail: progress }));
      return;
    }
    scrollTo({ top: index ? start + progress * travel : 0, behavior: 'smooth' });
  }));

  if (finePointer.matches) {
    cover.addEventListener('pointermove', event => {
      if (!motion.matches || gone) return;
      const box = orbit.getBoundingClientRect();
      pointer.tx = ((event.clientX - box.left) / box.width - .5) * 2;
      pointer.ty = ((event.clientY - box.top) / Math.max(1, Math.min(box.height, innerHeight)) - .5) * 2;
      schedule();
    }, { passive: true });
    cover.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; schedule(); });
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
  motion.addEventListener('change', () => {
    pointer.x = pointer.y = pointer.tx = pointer.ty = 0;
    shown = target;
    captionAnimation?.cancel();
    refresh();
  });
  cover.addEventListener('logo3d-off', refresh);
  // The poster is replaced by the 3D canvas in the same place; follow that swap.
  new MutationObserver(refresh).observe(art, { attributes: true, childList: true, subtree: true, attributeFilter: ['hidden'] });

  measure();
  // The opening may already be scrolled, for example after a reload.
  const initial = Number(cover.dataset.studioProgress) || 0;
  target = shown = clamp(initial / TURN_END);
  gone = art.hidden;
  if (geometry) {
    paint();
    cover.setAttribute('data-orbit-ready', '');
    // Draw the thread once the first frame is on screen.
    requestAnimationFrame(() => requestAnimationFrame(() => orbit.setAttribute('data-orbit-drawn', '')));
    schedule();
  }
  // Fonts and images can move the copy after the first measurement.
  document.fonts?.ready.then(refresh);
  addEventListener('load', refresh, { once: true });
})();
