/* Extrude the exact same cut-out as the header mark. Scroll controls its pose. */
(() => {
  const cover = document.querySelector('[data-studio-cover]');
  const orbit = cover?.querySelector('[data-studio-orbit]');
  if (!orbit) return;

  const mark = new URL('brand/mark.svg', document.currentScript.src);
  const mask = `url("${mark}") center / contain no-repeat`;
  if (!CSS.supports('mask', mask) && !CSS.supports('-webkit-mask', mask)) return;

  const logo = document.createElement('div');
  logo.className = 'studio-orbit-logo';
  logo.setAttribute('aria-hidden', 'true');
  logo.style.webkitMask = mask;
  logo.style.mask = mask;

  const body = document.createElement('div');
  body.className = 'studio-logo-body';
  // Reuse the official silhouette for every cross-section of the copper edge.
  for (let layer = 10; layer > 0; layer--) {
    const slice = document.createElement('span');
    slice.style.webkitMask = mask;
    slice.style.mask = mask;
    slice.style.transform = `translateZ(calc(var(--logo-size) * ${-layer * .011}))`;
    body.append(slice);
  }
  body.append(logo);

  function place() {
    if (!orbit.geometry) return;
    const { cx, cy, rx, ry } = orbit.geometry;
    orbit.style.setProperty('--logo-x', cx + 'px');
    orbit.style.setProperty('--logo-y', cy + 'px');
    orbit.style.setProperty('--logo-size', Math.min(rx * .84, ry * 1.06) + 'px');
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function illuminate() {
    const progress = Number(cover.dataset.studioProgress) || 0;
    const phase = reduced.matches ? 0 : Math.min(1, progress / .74);
    const angle = phase * 2 * Math.PI;
    const light = 50 - 80 * Math.cos(angle);
    const yaw = 23 * Math.cos(angle);
    const pitch = -9 + 12 * Math.sin(angle);
    body.style.transform = reduced.matches ? '' :
      `translate(-50%, -50%) perspective(780px) rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg)`;
    logo.style.setProperty('--logo-light', light.toFixed(2) + '%');
  }

  cover.setAttribute('data-logo3d', '');
  orbit.addEventListener('orbit-measure', place);
  cover.addEventListener('studio-progress', illuminate);
  reduced.addEventListener('change', illuminate);
  place();
  illuminate();
  orbit.prepend(body);
})();
