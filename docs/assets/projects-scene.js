(() => {
  const scene = document.querySelector('[data-project-scene]');
  if (!scene) return;

  const stage = scene.querySelector('.project-scene-stage');
  const art = scene.querySelector('.project-scene-art');
  const sky = scene.querySelector('.project-scene-sky');
  const catalog = scene.nextElementSibling;
  const header = document.querySelector('header');
  const bottomBar = document.querySelector('.mobilebar');
  const macbook = scene.querySelector('[data-scene-macbook]');
  const screen = scene.querySelector('[data-scene-screen]');
  const screenImage = screen.querySelector('img');
  const props = [...art.querySelectorAll('[data-scene-prop]')].map(element => ({ element, offset: Number(element.dataset.sceneProp) }));
  const glint = art.querySelector('[data-scene-glint]');
  const path = art.querySelector('[data-scene-track]');
  const chapters = [...scene.querySelectorAll('[data-scene-chapter]')];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pathLength = path.getTotalLength();
  const points = Array.from({ length: 241 }, (_, i) => path.getPointAtLength(pathLength * i / 240));
  let visible = true;
  let live = false;
  let frame = 0;
  let resizeFrame = 0;
  let correctionFrame = 0;
  let lastTime = 0;
  let progress = 0;
  let chapter = 0;
  let scale = 0;
  let layout;
  let savedScroll = window.scrollY;

  function fitScreen() {
    // These projection coefficients map a case image to the 880px-wide photograph.
    const photoScale = macbook.offsetWidth / 880;
    if (!photoScale) return;
    screenImage.style.transform = `matrix3d(.654478,.073514,0,${-.000115338 / photoScale},.012997,.805808,0,${.000347968 / photoScale},0,0,1,0,0,0,0,1)`;
    screen.setAttribute('data-screen-ready', '');
  }

  function readScroll() {
    const y = window.scrollY;
    // Keep the position actually displayed, including early scrolls during font
    // or image layout. Ignore scrolls produced by resizing the old viewport.
    if (!correctionFrame && layout?.width === window.innerWidth && layout.height === window.innerHeight) {
      savedScroll = y;
    }
    return y;
  }

  function scrollProgress() {
    return Math.max(0, Math.min(1, (readScroll() - layout.start) / layout.travel));
  }

  function onTrack(turn) {
    const index = (turn % 1) * (points.length - 1);
    const i = Math.floor(index);
    const from = points[i];
    const to = points[i + 1];
    const fraction = index - i;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const x = (from.x + dx * fraction) * scale;
    const y = (from.y + dy * fraction) * scale;
    return { position: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`, dx, dy };
  }

  function paintChapter(value) {
    const time = value * chapters.length;
    const next = Math.min(chapters.length - 1, Math.floor(time));
    const beat = time - next;
    if (next !== chapter) {
      chapters[chapter].style.opacity = '0';
      chapters[chapter].getAnimations().forEach(animation => animation.cancel());
      chapter = next;
      // The old title has already left the stage. Ease in one title at a time,
      // including when a wheel notch skips over a chapter boundary.
      chapters[next].animate([{ opacity: .63 }, {}], { duration: 155, easing: 'ease-out' });
    }

    // Keep each word legible even when the visitor stops mid-transition.
    // Only the active word moves; neighbouring titles never share the frame.
    const enter = next > 0 ? Math.max(0, (.19 - beat) / .19) : 0;
    const exit = next < chapters.length - 1 ? Math.max(0, (beat - .81) / .19) : 0;
    const title = chapters[next];
    title.style.opacity = (1 - .27 * Math.max(enter, exit)).toFixed(3);
    title.style.transform = `translateY(${(6 * (enter - exit)).toFixed(2)}px)`;
  }

  function clearChapter() {
    for (const element of chapters) {
      element.getAnimations().forEach(animation => animation.cancel());
      element.style.removeProperty('opacity');
      element.style.removeProperty('transform');
    }
    chapter = 0;
  }

  function paint(value) {
    paintChapter(value);
    for (const { element, offset } of props) {
      const turn = offset + value * .62;
      const phase = turn * 2 * Math.PI;
      const depth = (1 - Math.sin(phase)) * .5;
      const size = .86 + .21 * depth;
      const roll = -5 + 16 * Math.sin(phase + .5);
      const yaw = -23 * Math.cos(phase);
      const pitch = 7 * Math.sin(phase);
      element.style.transform = `${onTrack(turn).position} translate(-50%,-50%) perspective(550px) rotateZ(${roll.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) scale(${size.toFixed(3)})`;
      // The layer changes at the sides of the ellipse, clear of the display.
      element.style.zIndex = depth > .52 ? '5' : '3';
    }
    const light = onTrack(.41 + value * .79);
    glint.style.transform = `${light.position} rotate(${Math.atan2(light.dy, light.dx).toFixed(3)}rad)`;
    const lift = Math.sin(value * Math.PI);
    const turn = Math.sin(value * Math.PI * 1.3);
    macbook.style.transform = `translate(-50%,-50%) translate3d(${(1.6 * value).toFixed(2)}%,${(-3 * lift).toFixed(2)}%,0) perspective(1000px) rotateY(${(16 * turn).toFixed(2)}deg) rotateX(${(-5 * lift).toFixed(2)}deg) rotateZ(${(-5 + value * 10).toFixed(2)}deg)`;
    sky.style.transform = `translate3d(${(-8 * value).toFixed(2)}px,${(-9 * value).toFixed(2)}px,0) scale(${(1.025 + .04 * value).toFixed(3)})`;
  }

  function tick(time) {
    frame = 0;
    if (!live || !visible || document.hidden) {
      lastTime = 0;
      return;
    }
    const target = scrollProgress();
    const delta = target - progress;
    if (Math.abs(delta) < .001) {
      if (progress !== target) paint(target);
      progress = target;
      lastTime = 0;
      return;
    }
    const elapsed = lastTime ? time - lastTime : 16;
    progress += delta * (1 - Math.exp(-elapsed / 28));
    paint(progress);
    lastTime = time;
    schedule();
  }

  function schedule() {
    if (!frame && live && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function rememberScroll() {
    readScroll();
    schedule();
  }

  function restoreScroll(target) {
    const restore = () => {
      if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: 'instant' });
    };
    savedScroll = target;
    cancelAnimationFrame(correctionFrame);
    restore();
    // WebKit can apply native anchoring after this layout pass. Reconcile once.
    correctionFrame = requestAnimationFrame(() => {
      restore();
      correctionFrame = 0;
      savedScroll = window.scrollY;
      schedule();
    });
  }

  function keepPosition(previous, next) {
    let target = savedScroll;
    if (savedScroll > previous.start) {
      const travelled = savedScroll - previous.start;
      target = travelled < previous.travel
        ? next.start + travelled / previous.travel * next.travel
        : savedScroll + next.catalogStart - previous.catalogStart;
    }
    restoreScroll(target);
  }

  function sync() {
    resizeFrame = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    const headerHeight = header?.offsetHeight || 0;
    const barHeight = bottomBar?.offsetHeight || 0;
    scene.style.setProperty('--scene-header', `${headerHeight}px`);
    scene.style.setProperty('--scene-bottom', `${barHeight}px`);
    const fits = stage.offsetHeight <= document.documentElement.clientHeight - headerHeight - barHeight + 1;
    live = motion.matches && fits;
    scene.toggleAttribute('data-project-scene-live', live);
    const previous = layout;
    layout = {
      start: scene.getBoundingClientRect().top + window.scrollY - headerHeight,
      travel: scene.offsetHeight - stage.offsetHeight,
      catalogStart: catalog.getBoundingClientRect().top + window.scrollY,
      width: window.innerWidth,
      height: window.innerHeight,
    };
    if (previous && (previous.travel !== layout.travel || Math.abs(previous.catalogStart - layout.catalogStart) > 1)) {
      keepPosition(previous, layout);
    }
    fitScreen();
    // The entrance scales and tilts the visual. Measure its layout width so
    // the orbit still lines up with its thread once the entrance settles.
    scale = art.offsetWidth / 1000;
    if (live) {
      progress = scrollProgress();
      paint(progress);
    } else {
      clearChapter();
      for (const element of [macbook, sky, glint, ...props.map(({ element }) => element)]) {
        element.style.removeProperty('transform');
        element.style.removeProperty('z-index');
      }
    }
  }

  function scheduleResize() {
    if (!resizeFrame) resizeFrame = requestAnimationFrame(sync);
  }

  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(scheduleResize);
    for (const element of [art, stage, header, bottomBar]) if (element) resize.observe(element);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && live) {
        progress = scrollProgress();
        paint(progress);
      }
    }).observe(stage);
  }
  window.addEventListener('scroll', rememberScroll, { passive: true });
  window.addEventListener('resize', scheduleResize, { passive: true });
  window.addEventListener('pageshow', scheduleResize);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', scheduleResize);

  const entry = catalog.querySelector('.project-catalog');
  if (location.hash === '#' + entry.id && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    // On a direct link the browser may aim at the catalogue before the runway
    // or fonts have settled. A visitor who has already interacted owns the scroll.
    const visit = new AbortController();
    for (const type of ['pointerdown', 'wheel', 'touchstart', 'keydown']) {
      window.addEventListener(type, () => visit.abort(), { passive: true, signal: visit.signal });
    }
    window.addEventListener('pageshow', () => document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (visit.signal.aborted || location.hash !== '#' + entry.id) return;
      visit.abort();
      sync();
      entry.scrollIntoView({ block: 'start', behavior: 'instant' });
      restoreScroll(window.scrollY);
    })), { once: true });
  }
  sync();
})();
