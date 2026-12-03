(() => {
  const cover = document.querySelector('[data-studio-cover]');
  if (!cover) return;
  const panel = cover.querySelector('.studio-cover-panel');
  const link = cover.querySelector('.studio-cover-case');
  const clamp = value => Math.min(1, Math.max(0, value));
  let travel = 0;
  let start = 0;
  let frame = 0;
  let previous = -1;

  function draw() {
    frame = 0;
    const progress = travel ? clamp((window.scrollY - start) / travel) : 0;
    if (progress === previous) return;
    previous = progress;
    const reveal = clamp((progress - .23) / .55);
    const eased = reveal * reveal * (3 - 2 * reveal);
    panel.style.setProperty('--studio-art-alpha', (1 - eased).toFixed(3));
    panel.style.setProperty('--studio-art-shift', (eased * 11).toFixed(2) + '%');
    panel.style.setProperty('--studio-art-zoom', (1 + eased * .08).toFixed(3));
    panel.style.setProperty('--studio-case-alpha', eased.toFixed(3));
    panel.style.setProperty('--studio-case-offset', ((1 - eased) * 1.5).toFixed(2) + 'rem');
    panel.style.setProperty('--studio-case-tilt', ((eased - 1) * 8).toFixed(2) + 'deg');
    panel.style.setProperty('--studio-case-scale', (.94 + eased * .06).toFixed(3));
    link.hidden = reveal === 0;
    link.inert = reveal < .7;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function measure() {
    const top = parseFloat(getComputedStyle(panel).top);
    travel = Number.isFinite(top) ? Math.max(0, cover.offsetHeight - panel.offsetHeight) : 0;
    start = window.scrollY + cover.getBoundingClientRect().top - (Number.isFinite(top) ? top : 0);
    previous = -1;
    schedule();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('pageshow', measure);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(cover);
    observer.observe(panel);
    observer.observe(document.querySelector('.sheet > header'));
  }
  measure();
})();
