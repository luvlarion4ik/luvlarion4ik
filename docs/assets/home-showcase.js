(() => {
  const cover = document.querySelector('[data-studio-cover]');
  if (!cover) return;
  const panel = cover.querySelector('.studio-cover-panel');
  const header = document.querySelector('.sheet > header');
  const art = cover.querySelector('.studio-cover-art');
  const link = cover.querySelector('.studio-cover-case');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  canvas.hidden = true;
  if (context) art.append(canvas);

  const compact = matchMedia('(max-width: 700px), (max-width: 950px) and (orientation: portrait)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = matchMedia('(prefers-reduced-data: reduce)');
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);
  const frameCount = 240;
  const pageSize = 16;
  const turnEnd = .74;
  let travel = 0;
  let start = 0;
  let target = 0;
  let direction = 1;
  let previous = -1;
  let lastRingAlpha = -1;
  let lastCaseAlpha = -1;
  let drawnFrame = -1;
  let drawnImage;
  let media;
  let inView = !('IntersectionObserver' in window);

  let cropping = false;

  async function paint() {
    if (!media || !inView || art.hidden || document.hidden) return;
    if (target === 0) {
      if (!canvas.hidden) canvas.hidden = true;
      drawnFrame = -1;
      return;
    }
    const state = media;
    const frame = target;
    const detail = state.pages.get(Math.floor(frame / pageSize));
    const image = detail || state.overview;
    if (!image || cropping || (frame === drawnFrame && image === drawnImage)) return;
    const columns = detail ? 4 : 16;
    const index = detail ? frame % pageSize : frame;
    const width = image.naturalWidth / columns;
    const height = image.naturalHeight / (detail ? 4 : 15);
    const x = index % columns * width;
    const y = Math.floor(index / columns) * height;

    // Upload just this tile. Uploading the whole sheet can stall WebKit for several refreshes.
    let tile;
    cropping = true;
    try {
      if (state.cropTiles) {
        try {
          tile = await createImageBitmap(image, x, y, width, height);
        } catch {
          state.cropTiles = false;
        }
      }
      if (media === state && target === frame && inView && !art.hidden && !document.hidden) {
        if (tile) context.drawImage(tile, 0, 0, canvas.width, canvas.height);
        else context.drawImage(image, x, y, width, height, 0, 0, canvas.width, canvas.height);
        drawnFrame = frame;
        drawnImage = image;
        canvas.dataset.frame = String(frame);
        canvas.dataset.quality = detail ? 'detail' : 'overview';
        if (canvas.hidden) canvas.hidden = false;
      }
    } finally {
      tile?.close();
      cropping = false;
    }
    if (media !== state || target !== frame || (!detail && state.pages.has(Math.floor(frame / pageSize)))) paint();
  }

  // The overview holds every angle. A detailed sheet sharpens the same pose,
  // so a delayed response can never replay an old scroll position.
  async function loadSheet(state, page) {
    const overview = page === -1;
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = overview ? 'high' : 'auto';
    state.pending.set(page, image);
    if (!overview) state.loadingDetail = true;
    image.src = overview ? state.overviewUrl : state.urls[page];
    try {
      await image.decode();
      if (media !== state) return;
      if (overview) {
        state.overview = image;
      } else {
        const current = Math.floor(target / pageSize);
        if (state.pages.size >= 2) {
          const discard = [...state.pages.keys()].find(key => key !== current);
          state.pages.delete(discard);
        }
        state.pages.set(page, image);
      }
    } catch {
      state.failed.add(page);
    } finally {
      state.pending.delete(page);
      if (!overview) state.loadingDetail = false;
      if (media === state) {
        paint();
        prepareSheets();
      }
    }
  }

  function prepareSheets() {
    if (!media || !inView || art.hidden || document.hidden) return;
    if (!media.overview && !media.pending.has(-1) && !media.failed.has(-1)) loadSheet(media, -1);
    // Keep only one detailed request in flight. Jumps skip the intervening pages.
    if (media.loadingDetail) return;
    if (!target && !media.overview && !media.failed.has(-1)) return;
    const current = Math.floor(target / pageSize);
    if (!target && media.pages.has(current)) return;
    const page = media.pages.has(current) ? current + direction : current;
    if (page < 0 || page >= media.urls.length || media.pages.has(page) || media.failed.has(page)) return;
    loadSheet(media, page);
  }

  function selectMedia() {
    const connection = navigator.connection;
    const saveData = dataSaver.matches || connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType);
    const size = !context || reduced.matches || saveData ? undefined : compact.matches ? 'compact' : 'wide';
    if (size === media?.size) return;
    if (media) for (const image of media.pending.values()) image.removeAttribute('src');
    media = undefined;
    drawnImage = undefined;
    drawnFrame = -1;
    canvas.hidden = true;
    if (!size) return;
    const small = size === 'compact';
    canvas.width = small ? 640 : 960;
    canvas.height = 640;
    media = {
      size, overviewUrl: small ? art.dataset.overviewCompact : art.dataset.overviewWide,
      urls: (small ? art.dataset.framesCompact : art.dataset.framesWide).split(' '),
      overview: null, pages: new Map(), pending: new Map(), failed: new Set(),
      // WebKit uploads a whole source sheet on its first direct blit. Chromium crops it on the GPU.
      loadingDetail: false, cropTiles: navigator.vendor === 'Apple Computer, Inc.' && typeof createImageBitmap === 'function',
    };
    prepareSheets();
  }

  function draw() {
    const progress = travel ? clamp((window.scrollY - start) / travel) : 0;
    if (progress === previous) return;
    previous = progress;
    const frame = Math.round(clamp(progress / turnEnd) * (frameCount - 1));
    if (frame !== target) direction = Math.sign(frame - target);
    target = frame;
    const ringAlpha = 1 - smooth(clamp((progress - .61) / (turnEnd - .61)));
    const caseAlpha = smooth(clamp((progress - turnEnd) / .20));
    if (art.hidden !== (progress >= turnEnd)) art.hidden = progress >= turnEnd;
    if (ringAlpha !== lastRingAlpha) {
      panel.style.setProperty('--studio-art-alpha', ringAlpha.toFixed(3));
      lastRingAlpha = ringAlpha;
    }
    if (caseAlpha !== lastCaseAlpha) {
      panel.style.setProperty('--studio-case-alpha', caseAlpha.toFixed(3));
      panel.style.setProperty('--studio-case-offset', ((1 - caseAlpha) * 1.5).toFixed(2) + 'rem');
      panel.style.setProperty('--studio-case-tilt', ((caseAlpha - 1) * 8).toFixed(2) + 'deg');
      panel.style.setProperty('--studio-case-scale', (.94 + caseAlpha * .06).toFixed(3));
      link.hidden = caseAlpha === 0;
      link.inert = caseAlpha < .5;
      lastCaseAlpha = caseAlpha;
    }
    paint();
    prepareSheets();
  }

  function measure() {
    const style = getComputedStyle(panel);
    const pinned = style.position === 'sticky';
    const top = pinned ? parseFloat(style.top) : (header?.offsetHeight ?? 0);
    start = Math.max(0, window.scrollY + cover.getBoundingClientRect().top - top);
    travel = reduced.matches ? 0 : pinned ? Math.max(0, cover.offsetHeight - panel.offsetHeight) : panel.offsetHeight;
    previous = -1;
    draw();
  }

  function resume() {
    paint();
    prepareSheets();
  }

  cover.setAttribute('data-studio-scroll-ready', '');
  compact.addEventListener('change', selectMedia);
  dataSaver.addEventListener('change', selectMedia);
  navigator.connection?.addEventListener('change', selectMedia);
  reduced.addEventListener('change', () => { selectMedia(); measure(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) resume();
    }).observe(panel);
  }
  window.addEventListener('online', () => { media?.failed.clear(); resume(); });
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('scroll', draw, { passive: true });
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
