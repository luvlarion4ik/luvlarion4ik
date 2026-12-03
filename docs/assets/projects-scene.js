(() => {
  const scene = document.querySelector('[data-project-scene]');
  if (!scene) return;

  const stage = scene.querySelector('.project-scene-stage');
  const catalog = scene.nextElementSibling;
  const macbook = scene.querySelector('[data-scene-macbook]');
  const screen = scene.querySelector('[data-scene-screen]');
  const screenImage = screen.querySelector('img');
  const props = [...scene.querySelectorAll('[data-scene-prop]')].map(element => ({ element, offset: Number(element.dataset.sceneProp) }));
  const glint = scene.querySelector('[data-scene-glint]');
  const sky = scene.querySelector('.project-scene-sky');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 31rem)');
  const mobile = matchMedia('(max-width: 780px) and (max-aspect-ratio: 1/1)');
  let visible = true;
  let frame = 0;
  let lastTime = 0;
  let progress = 0;
  let geometry;

  function fitScreen() {
    // The perspective coefficients are measured on the 880px-wide photograph.
    const scale = macbook.offsetWidth / 880;
    if (!scale) return;
    screenImage.style.transform = `matrix3d(.654478,.073514,0,${-.000115338 / scale},.012997,.805808,0,${.000347968 / scale},0,0,1,0,0,0,0,1)`;
    screen.setAttribute('data-screen-ready', '');
  }

  function measure() {
    const track = scene.querySelector(`[data-scene-track="${mobile.matches ? 'narrow' : 'wide'}"]`);
    const length = track.getTotalLength();
    const scaleX = stage.clientWidth / 1440;
    const scaleY = stage.clientHeight / 820;
    const points = Array.from({ length: 181 }, (_, index) => {
      const point = track.getPointAtLength(length * index / 180);
      return { x: point.x * scaleX, y: point.y * scaleY };
    });
    geometry = {
      points,
      height: stage.clientHeight,
      travel: Math.max(1, scene.offsetHeight - stage.offsetHeight),
      header: parseFloat(getComputedStyle(stage).top) || 0,
    };
  }

  function scrollProgress(bounds) {
    return Math.max(0, Math.min(1, (geometry.header - bounds.top) / geometry.travel));
  }

  function placeOnTrack(element, turn, isGlint = false) {
    const points = geometry.points;
    const position = (turn % 1) * (points.length - 1);
    const first = Math.floor(position);
    const fraction = position - first;
    const start = points[first];
    const end = points[first + 1];
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const x = start.x + deltaX * fraction;
    const y = start.y + deltaY * fraction;
    const rotation = isGlint ? Math.atan2(deltaY, deltaX) : Math.sin(turn * Math.PI * 2) * .21;
    const depth = .79 + .29 * y / geometry.height;
    const centre = isGlint ? '' : ` translate(-50%,-50%) scale(${depth.toFixed(3)})`;
    element.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${centre} rotate(${rotation.toFixed(3)}rad)`;
  }

  function paint(value) {
    for (const { element, offset } of props) placeOnTrack(element, offset + value * .48);
    placeOnTrack(glint, .45 + value * .68, true);

    const lift = Math.sin(value * Math.PI * .83);
    const turn = Math.sin(value * Math.PI * 1.18);
    macbook.style.transform = `translate(-50%,-50%) translate3d(${(value * 18).toFixed(2)}px,${(-30 * lift).toFixed(2)}px,0) perspective(1000px) rotateY(${(15 * turn).toFixed(2)}deg) rotateX(${(-5 * lift).toFixed(2)}deg) rotateZ(${(-5 + value * 9).toFixed(2)}deg)`;
    sky.style.transform = `translate3d(${(-8 * value).toFixed(2)}px,${(-9 * value).toFixed(2)}px,0) scale(${(1.025 + .045 * value).toFixed(3)})`;
  }

  function tick(time) {
    frame = 0;
    if (!motion.matches || !visible || document.hidden) {
      lastTime = 0;
      return;
    }
    const target = scrollProgress(scene.getBoundingClientRect());
    const delta = target - progress;
    const elapsed = lastTime ? time - lastTime : 16;
    if (Math.abs(delta) < .001) {
      if (progress !== target) paint(target);
      progress = target;
      lastTime = 0;
      return;
    }
    progress += delta * (1 - Math.exp(-elapsed / 54));
    paint(progress);
    lastTime = time;
    schedule();
  }

  function schedule() {
    if (!frame && motion.matches && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    fitScreen();
    const changingMode = scene.hasAttribute('data-project-scene-live') !== motion.matches;
    const catalogTop = changingMode && catalog && stage.getBoundingClientRect().top < 0
      ? catalog.getBoundingClientRect().top
      : null;
    scene.toggleAttribute('data-project-scene-live', motion.matches);
    if (catalogTop !== null && catalogTop < window.innerHeight) {
      const shift = catalog.getBoundingClientRect().top - catalogTop;
      if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
    }
    if (!motion.matches) {
      for (const element of [macbook, sky, glint, ...props.map(({ element }) => element)]) {
        element.style.removeProperty('transform');
      }
      return;
    }
    measure();
    progress = scrollProgress(scene.getBoundingClientRect());
    paint(progress);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(stage);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', sync);
  sync();
})();
