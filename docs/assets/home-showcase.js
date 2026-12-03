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
  const smooth = value => value * value * (3 - 2 * value);
  let travel = 0;
  let start = 0;
  let frame = 0;
  let previous = -1;
  let inView = !('IntersectionObserver' in window);
  let ringVisible = true;
  let userChoice;
  let failed = false;
  const variant = () => compact.matches ? video.dataset.compact : video.dataset.wide;
  let source = variant();
  let resumeAt = 0;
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

    if (video.getAttribute('src') !== source) {
      video.src = source;
    }
    if (!video.paused) return;
    const requested = source;
    video.play()?.catch(error => {
      if (requested !== source || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') userChoice = false;
      else failed = true;
      updatePlayback();
    });
  }
  function showFrame() {
    if (!video.paused && !video.seeking && video.getAttribute('src') === source) {
      video.setAttribute('data-ready', '');
    }
  }
  video.addEventListener('playing', showFrame);
  video.addEventListener('seeked', showFrame);
  video.addEventListener('loadedmetadata', () => {
    if (video.getAttribute('src') === source && resumeAt && video.duration > 0) {
      video.currentTime = resumeAt % video.duration;
      resumeAt = 0;
    }
  });
  if (!posterReady) {
    const startAfterPoster = () => {
      posterReady = true;
      updatePlayback();
    };
    poster.addEventListener('load', startAfterPoster, { once: true });
    poster.addEventListener('error', startAfterPoster, { once: true });
  }
  video.addEventListener('error', () => {
    if (video.getAttribute('src') !== source) return;
    failed = true;
    video.removeAttribute('data-ready');
    updatePlayback();
  });
  toggle.addEventListener('click', () => {
    userChoice = toggle.hasAttribute('data-paused');
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  compact.addEventListener('change', () => {
    source = variant();
    failed = false;
    if (video.hasAttribute('src')) {
      if (video.readyState >= video.HAVE_METADATA) resumeAt = video.currentTime;
      video.pause();
      video.removeAttribute('data-ready');
      video.removeAttribute('src');
      video.load();
    }
    updatePlayback();
  });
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
    // Both subjects occupy the same space. Finish the fade to the set before the case enters.
    const ringAlpha = 1 - smooth(clamp((progress - .23) / .22));
    const caseAlpha = smooth(clamp((progress - .45) / .33));
    panel.style.setProperty('--studio-art-alpha', ringAlpha.toFixed(3));
    panel.style.setProperty('--studio-case-alpha', caseAlpha.toFixed(3));
    panel.style.setProperty('--studio-case-offset', ((1 - caseAlpha) * 1.5).toFixed(2) + 'rem');
    panel.style.setProperty('--studio-case-tilt', ((caseAlpha - 1) * 8).toFixed(2) + 'deg');
    panel.style.setProperty('--studio-case-scale', (.94 + caseAlpha * .06).toFixed(3));
    link.hidden = caseAlpha === 0;
    link.inert = caseAlpha < .5;
    if (ringVisible !== (ringAlpha > 0)) {
      ringVisible = ringAlpha > 0;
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
