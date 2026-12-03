(() => {
  const cover = document.querySelector('[data-studio-cover]');
  if (!cover) return;
  const panel = cover.querySelector('.studio-cover-panel');
  const header = document.querySelector('.sheet > header');
  const art = cover.querySelector('.studio-cover-art');
  const link = cover.querySelector('.studio-cover-case');
  const video = art.querySelector('video');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  if (context) video.after(canvas);
  const compact = matchMedia('(max-width: 700px), (max-width: 950px) and (orientation: portrait)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = matchMedia('(prefers-reduced-data: reduce)');
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);
  const framesPerSecond = 30;
  const turnEnd = .74;
  let travel = 0;
  let start = 0;
  let scheduled = 0;
  let previous = -1;
  let turn = 0;
  let requestedFrame = -1;
  let source = '';
  let inView = !('IntersectionObserver' in window);

  function seekPose() {
    if (!source || art.hidden || !inView || document.hidden || video.error) return;
    if (!video.hasAttribute('src')) {
      video.preload = 'auto';
      video.src = source;
      return;
    }
    if (video.seeking || !Number.isFinite(video.duration) || video.duration <= 0) return;

    // Seek within the selected frame. Keep at most one decode in flight when the wheel reverses.
    const lastFrame = Math.max(0, Math.round(video.duration * framesPerSecond) - 1);
    const frame = Math.round(turn * lastFrame);
    if (frame === requestedFrame) return;
    requestedFrame = frame;
    const time = frame === 0 ? 0 : (frame + .5) / framesPerSecond;
    if (video.currentTime !== time) video.currentTime = time;
  }

  function decoded() {
    if (video.seeking || video.getAttribute('src') !== source || !context || video.error) return;
    const showFrame = requestedFrame > 0 && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0;
    if (showFrame) {
      // Paint the decoded pose into the page so screen sharing captures the same frame.
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      context.drawImage(video, 0, 0);
    }
    video.toggleAttribute('data-ready', showFrame);
    seekPose();
  }

  function selectMedia() {
    const connection = navigator.connection;
    const saveData = dataSaver.matches || connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType);
    const next = !context || reduced.matches || saveData || !video.canPlayType('video/mp4')
      ? '' : (compact.matches ? video.dataset.compact : video.dataset.wide);
    if (next === source) return;
    source = next;
    requestedFrame = -1;
    video.removeAttribute('data-ready');
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    seekPose();
  }

  function draw() {
    scheduled = 0;
    const progress = travel ? clamp((window.scrollY - start) / travel) : 0;
    if (progress === previous) return;
    previous = progress;
    turn = clamp(progress / turnEnd);
    const ringAlpha = 1 - smooth(clamp((progress - .61) / (turnEnd - .61)));
    const caseAlpha = smooth(clamp((progress - turnEnd) / .20));
    panel.style.setProperty('--studio-art-alpha', ringAlpha.toFixed(3));
    panel.style.setProperty('--studio-case-alpha', caseAlpha.toFixed(3));
    panel.style.setProperty('--studio-case-offset', ((1 - caseAlpha) * 1.5).toFixed(2) + 'rem');
    panel.style.setProperty('--studio-case-tilt', ((caseAlpha - 1) * 8).toFixed(2) + 'deg');
    panel.style.setProperty('--studio-case-scale', (.94 + caseAlpha * .06).toFixed(3));
    art.hidden = progress >= turnEnd;
    link.hidden = caseAlpha === 0;
    link.inert = caseAlpha < .5;
    seekPose();
  }

  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(draw);
  }

  function measure() {
    const style = getComputedStyle(panel);
    const pinned = style.position === 'sticky';
    const top = pinned ? parseFloat(style.top) : (header?.offsetHeight ?? 0);
    start = Math.max(0, window.scrollY + cover.getBoundingClientRect().top - top);
    travel = reduced.matches ? 0 : pinned ? Math.max(0, cover.offsetHeight - panel.offsetHeight) : panel.offsetHeight;
    previous = -1;
    schedule();
  }

  cover.setAttribute('data-studio-scroll-ready', '');
  video.addEventListener('loadedmetadata', seekPose);
  video.addEventListener('loadeddata', decoded);
  video.addEventListener('seeked', decoded);
  video.addEventListener('error', () => video.removeAttribute('data-ready'));
  document.addEventListener('visibilitychange', seekPose);
  compact.addEventListener('change', selectMedia);
  dataSaver.addEventListener('change', selectMedia);
  navigator.connection?.addEventListener('change', selectMedia);
  reduced.addEventListener('change', () => {
    measure();
    selectMedia();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      seekPose();
    }).observe(panel);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('pageshow', measure);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(cover);
    observer.observe(panel);
    if (header) observer.observe(header);
  }
  measure();
  selectMedia();
})();
