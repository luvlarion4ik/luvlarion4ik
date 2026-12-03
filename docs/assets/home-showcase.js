(() => {
  const cover = document.querySelector('[data-studio-cover]');
  if (!cover) return;
  const panel = cover.querySelector('.studio-cover-panel');
  const link = cover.querySelector('.studio-cover-case');
  const video = cover.querySelector('video');
  const toggle = cover.querySelector('.studio-cover-toggle');
  const pauseLabel = toggle.querySelector('[data-ring-pause]');
  const playLabel = toggle.querySelector('[data-ring-play]');
  const compact = matchMedia('(max-width: 700px), (max-width: 950px) and (orientation: portrait)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = matchMedia('(prefers-reduced-data: reduce)');
  const clamp = value => Math.min(1, Math.max(0, value));
  let travel = 0;
  let start = 0;
  let frame = 0;
  let previous = -1;
  let inView = !('IntersectionObserver' in window);
  let ringVisible = true;
  let userChoice;
  let failed = false;
  const poster = cover.querySelector('picture img');
  let posterReady = poster.complete;

  function updatePlayback() {
    const connection = navigator.connection;
    const slowNetwork = connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType);
    const wantsMotion = userChoice ?? !(reduced.matches || dataSaver.matches || slowNetwork);
    toggle.hidden = !ringVisible || failed || !video.canPlayType('video/mp4');
    toggle.toggleAttribute('data-paused', !wantsMotion);
    pauseLabel.hidden = !wantsMotion;
    playLabel.hidden = wantsMotion;
    if (toggle.hidden || !wantsMotion || !posterReady || !inView || document.hidden) {
      video.pause();
      return;
    }

    const source = compact.matches ? video.dataset.compact : video.dataset.wide;
    if (video.getAttribute('src') !== source) {
      video.removeAttribute('data-ready');
      video.src = source;
    }
    if (!video.paused) return;
    video.play()?.catch(error => {
      if (error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') userChoice = false;
      else failed = true;
      updatePlayback();
    });
  }
  video.addEventListener('playing', () => video.setAttribute('data-ready', ''));
  if (!posterReady) {
    const startAfterPoster = () => {
      posterReady = true;
      updatePlayback();
    };
    poster.addEventListener('load', startAfterPoster, { once: true });
    poster.addEventListener('error', startAfterPoster, { once: true });
  }
  video.addEventListener('error', () => {
    failed = true;
    video.removeAttribute('data-ready');
    updatePlayback();
  });
  toggle.addEventListener('click', () => {
    userChoice = toggle.hasAttribute('data-paused');
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  compact.addEventListener('change', updatePlayback);
  function respectPreferences() {
    userChoice = undefined;
    updatePlayback();
  }
  reduced.addEventListener('change', respectPreferences);
  dataSaver.addEventListener('change', respectPreferences);
  navigator.connection?.addEventListener('change', respectPreferences);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    }).observe(panel);
  }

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
    if (ringVisible !== (reveal < .48)) {
      ringVisible = reveal < .48;
      updatePlayback();
    }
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
  reduced.addEventListener('change', measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(cover);
    observer.observe(panel);
    observer.observe(document.querySelector('.sheet > header'));
  }
  measure();
  updatePlayback();
})();
