(() => {
  const scene = document.querySelector('[data-project-scene]');
  if (!scene) return;

  const stage = scene.querySelector('.project-scene-stage');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 31rem)');
  let visible = true;
  let frame = 0;
  let previous = -1;
  let pointer = null;
  let pointerMoved = false;

  function render() {
    frame = 0;
    const bounds = scene.getBoundingClientRect();
    const viewport = stage.getBoundingClientRect();
    if (pointerMoved) {
      const x = pointer ? (pointer.x - viewport.left) / viewport.width * 2 - 1 : 0;
      const y = pointer ? (pointer.y - viewport.top) / viewport.height * 2 - 1 : 0;
      scene.style.setProperty('--scene-pointer-x', x.toFixed(3));
      scene.style.setProperty('--scene-pointer-y', y.toFixed(3));
      pointerMoved = false;
    }
    const travel = bounds.height - viewport.height;
    const progress = travel > 0 ? Math.min(1, Math.max(0, (viewport.top - bounds.top) / travel)) : 0;
    const value = Math.round(progress * 1000) / 1000;
    if (previous === value) return;
    previous = value;
    // The props have a short lead-in while the thread keeps drawing to the end of the scene.
    const flight = value * value * (3 - 2 * value);
    scene.style.setProperty('--scene-p', flight);
    scene.style.setProperty('--scene-draw', .3 + .7 * value);
  }

  function schedule() {
    if (!frame && motion.matches && visible && !document.hidden) {
      frame = requestAnimationFrame(render);
    }
  }

  function sync() {
    scene.toggleAttribute('data-project-scene-live', motion.matches);
    scene.toggleAttribute('data-project-scene-visible', motion.matches && visible && !document.hidden);
    if (!motion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = -1;
      scene.style.removeProperty('--scene-p');
      scene.style.removeProperty('--scene-draw');
      scene.style.removeProperty('--scene-pointer-x');
      scene.style.removeProperty('--scene-pointer-y');
      pointer = null;
      pointerMoved = false;
    }
    schedule();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(stage);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  stage.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    pointer = { x: event.clientX, y: event.clientY };
    pointerMoved = true;
    schedule();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => {
    if (!pointer) return;
    pointer = null;
    pointerMoved = true;
    schedule();
  }, { passive: true });
  sync();
})();
