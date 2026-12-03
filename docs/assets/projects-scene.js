(() => {
  const scene = document.querySelector('[data-project-scene]');
  if (!scene) return;

  const stage = scene.querySelector('.project-scene-stage');
  const orbit = scene.querySelector('[data-scene-orbit]');
  const props = [...orbit.querySelectorAll('[data-scene-prop]')].map(element => ({ element, angle: Number(element.dataset.sceneProp) }));
  const choices = scene.querySelector('[data-scene-choices]');
  const buttons = [...choices.querySelectorAll('button')];
  const panels = [...scene.querySelectorAll('[data-scene-panel]')];
  const glint = scene.querySelector('[data-scene-glint]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 31rem)');
  const mobile = matchMedia('(max-width: 780px)');
  let visible = true;
  let index = 0;
  let frame = 0;
  let lastTime = 0;
  let progress = 0;
  let geometry;

  function select(next) {
    if (next === index) return;
    const hadFocus = panels[index].contains(document.activeElement);
    panels[index].removeAttribute('data-active');
    panels[index].inert = true;
    panels[index].hidden = !motion.matches;
    buttons[index].setAttribute('aria-pressed', 'false');
    index = next;
    panels[index].hidden = false;
    panels[index].inert = false;
    panels[index].setAttribute('data-active', '');
    buttons[index].setAttribute('aria-pressed', 'true');
    if (hadFocus) buttons[index].focus({ preventScroll: true });
  }

  function measure() {
    const track = scene.querySelector(`[data-scene-track="${mobile.matches ? 'narrow' : 'wide'}"]`);
    const length = track.getTotalLength();
    const scaleX = stage.clientWidth / 1440;
    const scaleY = stage.clientHeight / 820;
    const points = Array.from({ length: 121 }, (_, position) => {
      const point = track.getPointAtLength(length * (.07 + position * .0073));
      return { x: point.x * scaleX, y: point.y * scaleY };
    });
    geometry = {
      points,
      width: orbit.clientWidth,
      height: orbit.clientHeight,
      travel: Math.max(1, scene.offsetHeight - stage.offsetHeight),
      header: parseFloat(getComputedStyle(stage).top) || 0,
    };
  }

  function scrollProgress(bounds) {
    return Math.max(0, Math.min(1, (geometry.header - bounds.top) / geometry.travel));
  }

  function paint(value) {
    const { points, width, height } = geometry;
    for (const { element, angle } of props) {
      const a = angle + value * 3.35;
      const depth = Math.sin(a);
      const x = width * (.5 + .47 * Math.cos(a));
      const y = height * (.5 + .445 * depth);
      const rotation = Math.cos(a) * -13;
      const scale = 1 + .14 * depth;
      element.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${rotation.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    }

    const position = value * (points.length - 2);
    const first = Math.floor(position);
    const fraction = position - first;
    const start = points[first];
    const end = points[first + 1];
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const x = start.x + deltaX * fraction;
    const y = start.y + deltaY * fraction;
    glint.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${Math.atan2(deltaY, deltaX).toFixed(3)}rad)`;
    select(Math.min(panels.length - 1, Math.floor(value * panels.length)));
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
    scene.toggleAttribute('data-project-scene-live', motion.matches);
    panels.forEach((panel, position) => { panel.hidden = !motion.matches && position !== index; });
    if (!motion.matches) {
      props.forEach(({ element }) => element.style.removeProperty('transform'));
      return;
    }
    measure();
    progress = scrollProgress(scene.getBoundingClientRect());
    paint(progress);
  }

  for (const [position, button] of buttons.entries()) {
    button.addEventListener('click', () => {
      if (!motion.matches) {
        select(position);
        return;
      }
      const top = window.scrollY + scene.getBoundingClientRect().top - geometry.header;
      const target = position === 0 ? 0 : (position + .24) / panels.length;
      window.scrollTo({ top: Math.max(0, top + target * geometry.travel), behavior: 'instant' });
      progress = scrollProgress(scene.getBoundingClientRect());
      paint(progress);
      schedule();
    });
  }
  choices.hidden = false;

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
