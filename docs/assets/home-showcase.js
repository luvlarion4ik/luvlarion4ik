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
  let position = 0;
  let direction = 1;
  let coarseWheel = 0;
  let settling = 0;
  let stepStart = 0;
  let stepFrom = 0;
  let stepDuration = 1;
  let previous = -1;
  let lastRingAlpha = -1;
  let lastReveal = -1;
  let drawnFrame = -1;
  let drawnImage;
  let media;
  let scene;
  let sceneRequest;
  let sceneFailed = false;
  let inView = !('IntersectionObserver' in window);

  function tileAt(state, frame, detail) {
    const image = detail ? state.pages.get(Math.floor(frame / pageSize)) : state.overview;
    const columns = detail ? 4 : 16;
    const index = detail ? frame % pageSize : frame;
    const width = image.naturalWidth / columns;
    const height = image.naturalHeight / (detail ? 4 : 15);
    return {
      image, x: index % columns * width, y: Math.floor(index / columns) * height,
      width, height, key: detail ? frame : frame + frameCount,
    };
  }

  async function cacheTiles(state, tiles) {
    state.cropping = true;
    try {
      await Promise.all(tiles.map(async tile => {
        const bitmap = await createImageBitmap(tile.image, tile.x, tile.y, tile.width, tile.height);
        if (state !== media) { bitmap.close(); return; }
        state.tiles.set(tile.key, bitmap);
      }));
      while (state.tiles.size > 6) {
        const oldest = state.tiles.keys().next().value;
        state.tiles.get(oldest).close();
        state.tiles.delete(oldest);
      }
    } catch {
      state.cropTiles = false;
    } finally {
      state.cropping = false;
      if (media === state) paint();
    }
  }

  function drawTile(state, tile) {
    const bitmap = state.tiles.get(tile.key);
    if (bitmap) context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    else context.drawImage(tile.image, tile.x, tile.y, tile.width, tile.height, 0, 0, canvas.width, canvas.height);
  }

  function showFrame(surface, quality) {
    surface.dataset.frame = String(Math.round(position));
    surface.dataset.pose = position.toFixed(5);
    surface.dataset.quality = quality;
    if (surface.hidden) surface.hidden = false;
  }

  function releaseScene() {
    sceneRequest?.abort();
    sceneRequest = undefined;
    scene?.renderer.dispose();
    if (scene?.surface.isConnected) scene.surface.replaceWith(canvas);
    scene = undefined;
    drawnFrame = -1;
    canvas.hidden = true;
  }

  function fallBack() {
    sceneFailed = true;
    releaseScene();
    paint();
    prepareSheets();
  }

  async function loadScene() {
    const request = new AbortController();
    sceneRequest = request;
    const surface = document.createElement('canvas');
    surface.hidden = true;
    try {
      const { createRibbonRenderer } = await import(art.dataset.renderer);
      if (request.signal.aborted) return;
      const renderer = await createRibbonRenderer(surface, art.dataset.scene, request.signal);
      if (request.signal.aborted) { renderer.dispose(); return; }
      scene = { surface, renderer, size: null };
      surface.addEventListener('webglcontextlost', fallBack, { once: true, signal: request.signal });
      drawnFrame = -1;
      paint();
      // The scene contains the full turn. Release the decoded preview once
      // the GPU is ready; the browser can reuse it if the context is lost.
      if (scene && media) {
        media.overview = null;
        media.pages.clear();
        for (const tile of media.tiles.values()) tile.close();
        media.tiles.clear();
        drawnImage = undefined;
      }
    } catch {
      if (!request.signal.aborted) fallBack();
    }
  }

  function paint() {
    if (!media || !inView || art.hidden || document.hidden) return;
    if (position === 0) {
      const surface = scene?.surface.isConnected ? scene.surface : canvas;
      if (!surface.hidden) surface.hidden = true;
      drawnFrame = -1;
      return;
    }
    if (scene) {
      if (drawnFrame === position && scene.size === media.size) return;
      let rendered = false;
      try { rendered = scene.renderer.draw(position, media.size === 'compact'); }
      catch { /* A lost or disabled GPU can also throw during a draw. */ }
      if (!rendered) { fallBack(); return; }
      if (!scene.surface.isConnected) canvas.replaceWith(scene.surface);
      drawnFrame = position;
      scene.size = media.size;
      showFrame(scene.surface, 'geometry');
      return;
    }
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    const detail = media.pages.has(Math.floor(lower / pageSize)) && media.pages.has(Math.floor(upper / pageSize));
    if (!detail && !media.overview) return;
    const first = tileAt(media, lower, detail);
    if (drawnFrame === position && drawnImage === first.image) return;
    const second = lower === upper ? first : tileAt(media, upper, detail);
    if (media.cropTiles) {
      const missing = (first === second ? [first] : [first, second]).filter(tile => !media.tiles.has(tile.key));
      if (missing.length) {
        if (!media.cropping) cacheTiles(media, missing);
        return;
      }
    }
    drawTile(media, first);
    if (first !== second) {
      context.globalAlpha = position - lower;
      drawTile(media, second);
      context.globalAlpha = 1;
    }
    drawnFrame = position;
    drawnImage = first.image;
    showFrame(canvas, detail ? 'detail' : 'overview');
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
      if (media !== state || scene) return;
      if (overview) {
        state.overview = image;
      } else {
        if (state.pages.size >= 3) {
          const center = target / pageSize;
          const discard = [...state.pages.keys()].sort((a, b) => Math.abs(b - center) - Math.abs(a - center))[0];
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

  // Most browsers can draw the ring from its 3D data alone. They skip the
  // 300 KB preview sheet and start the scene at once, instead of waiting for it.
  let canDrawScene;
  function sceneSupported() {
    if (canDrawScene === undefined) {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        canDrawScene = Boolean(gl);
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch { canDrawScene = false; }
    }
    return canDrawScene;
  }

  function prepareSheets() {
    if (!media || !inView || art.hidden || document.hidden || scene) return;
    const hasScene = !sceneFailed && art.dataset.renderer && art.dataset.scene;
    if (hasScene && sceneSupported()) {
      if (!sceneRequest) loadScene();
      return;
    }
    if (!media.overview && !media.pending.has(-1) && !media.failed.has(-1)) loadSheet(media, -1);
    if (hasScene) {
      if (!sceneRequest && (media.overview || media.failed.has(-1))) loadScene();
      return;
    }
    // Keep only one detailed request in flight. Jumps skip the intervening pages.
    if (media.loadingDetail) return;
    if (!target && !media.overview && !media.failed.has(-1)) return;
    const current = Math.floor(target / pageSize);
    const nearby = [current, current + direction, current - direction];
    const page = nearby.find(index => index >= 0 && index < media.urls.length && !media.pages.has(index) && !media.failed.has(index));
    if (page !== undefined) loadSheet(media, page);
  }

  function selectMedia() {
    const connection = navigator.connection;
    const saveData = dataSaver.matches || connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType);
    const size = !context || reduced.matches || saveData || cover.hasAttribute('data-logo3d') ? undefined : compact.matches ? 'compact' : 'wide';
    if (size === media?.size) return;
    if (media) {
      for (const image of media.pending.values()) image.removeAttribute('src');
      for (const bitmap of media.tiles.values()) bitmap.close();
    }
    media = undefined;
    drawnImage = undefined;
    drawnFrame = -1;
    canvas.hidden = true;
    if (!size) { releaseScene(); return; }
    const small = size === 'compact';
    canvas.width = small ? 640 : 960;
    canvas.height = 640;
    media = {
      size, overviewUrl: small ? art.dataset.overviewCompact : art.dataset.overviewWide,
      urls: (small ? art.dataset.framesCompact : art.dataset.framesWide).split(' '),
      overview: null, pages: new Map(), pending: new Map(), failed: new Set(),
      // WebKit uploads a whole source sheet on its first direct blit. Chromium crops it on the GPU.
      loadingDetail: false, cropping: false, tiles: new Map(), cropTiles: navigator.vendor === 'Apple Computer, Inc.' && typeof createImageBitmap === 'function',
    };
    paint();
    prepareSheets();
  }

  function stopSettling() {
    cancelAnimationFrame(settling);
    settling = 0;
    position = target;
  }

  function sampleStep(time) {
    const phase = clamp((time - stepStart) / stepDuration);
    return phase === 1 ? target : stepFrom + (target - stepFrom) * smooth(phase);
  }

  function advanceStep(time) {
    // A delayed first paint still gets a midpoint instead of skipping the turn.
    if (position === stepFrom) stepStart = Math.max(stepStart, time - stepDuration / 2);
    position = sampleStep(time);
    paint();
    settling = position === target ? 0 : requestAnimationFrame(advanceStep);
  }

  // A trackpad or touch gesture already supplies intermediate positions. Only
  // a coarse wheel impulse needs a short path between two native scroll events.
  function moveTo(next, deltaY) {
    if (next === target && settling) return;
    const change = next - target;
    const now = performance.now();
    // Sample the old path before retargeting. A stream of wheel events can
    // otherwise restart it before the browser gets a chance to paint.
    const continuing = settling && Math.sign(change) === direction;
    const from = continuing ? sampleStep(now) : position;
    if (change) direction = Math.sign(change);
    target = next;
    // Consume a wheel notch on the corresponding scroll. Under load Firefox
    // can deliver the scroll several frames after the wheel event.
    const stepped = Math.sign(deltaY) === coarseWheel && Math.abs(deltaY) >= 28;
    if (deltaY) coarseWheel = 0;
    if (!stepped || Math.abs(deltaY) > innerHeight / 2 || !next || !inView || art.hidden || !media) {
      stopSettling();
      paint();
      return;
    }
    const interval = now - stepStart;
    stepDuration = settling && interval < 52
      ? Math.max(20, interval * 1.25)
      : Math.min(105, 70 + Math.abs(deltaY) * .25);
    stepFrom = from;
    stepStart = now;
    if (!continuing) {
      // Give a fresh notch an immediate, sub-frame response.
      stepFrom += Math.sign(next - from) * Math.min(.65, Math.abs(next - from) * .08);
      position = stepFrom;
      paint();
    }
    if (!settling) settling = requestAnimationFrame(advanceStep);
  }

  function draw() {
    const progress = travel ? clamp((window.scrollY - start) / travel) : 0;
    if (progress === previous) return;
    const deltaY = previous < 0 ? 0 : (progress - previous) * travel;
    previous = progress;
    const next = clamp(progress / turnEnd) * (frameCount - 1);
    // Bring a solid screen through the centre of the orbit. Fade the orbit
    // behind it before introducing the caption, including on reverse scroll.
    const reveal = clamp((progress - .765) / .145);
    const ringAlpha = 1 - smooth(clamp(reveal / .8));
    if (art.hidden !== (ringAlpha === 0)) art.hidden = ringAlpha === 0;
    cover.toggleAttribute('data-orbit-gone', art.hidden);
    if (ringAlpha !== lastRingAlpha) {
      panel.style.setProperty('--studio-art-alpha', ringAlpha.toFixed(3));
      lastRingAlpha = ringAlpha;
    }
    if (reveal !== lastReveal) {
      const open = smooth(reveal);
      panel.style.setProperty('--studio-case-alpha', smooth(clamp(reveal / .28)).toFixed(3));
      panel.style.setProperty('--studio-credit-alpha', smooth(clamp((reveal - .7) / .3)).toFixed(3));
      panel.style.setProperty('--studio-case-offset', ((1 - open) * 1.5).toFixed(2) + 'rem');
      panel.style.setProperty('--studio-case-tilt', ((open - 1) * 8).toFixed(2) + 'deg');
      panel.style.setProperty('--studio-case-scale', (.48 + open * .52).toFixed(3));
      link.hidden = reveal === 0;
      link.inert = reveal < .5;
      lastReveal = reveal;
    }
    cover.dataset.studioProgress = progress.toFixed(4);
    cover.dispatchEvent(new CustomEvent('studio-progress', { detail: progress }));
    moveTo(next, deltaY);
    prepareSheets();
  }

  function measure() {
    const headerHeight = header?.offsetHeight || 0;
    cover.style.setProperty('--studio-top', headerHeight + 'px');
    // Never pin controls below the bottom of a short or zoomed viewport.
    cover.toggleAttribute('data-studio-static', panel.offsetHeight + headerHeight > innerHeight + 1);
    const style = getComputedStyle(panel);
    const pinned = style.position === 'sticky';
    const top = pinned ? parseFloat(style.top) : (header?.offsetHeight ?? 0);
    start = Math.max(0, window.scrollY + cover.getBoundingClientRect().top - top);
    travel = pinned ? Math.max(0, cover.offsetHeight - panel.offsetHeight) : 0;
    cover.dataset.studioStart = String(Math.round(start));
    cover.dataset.studioTravel = String(Math.round(travel));
    if (!travel && previous === 0) return;
    previous = -1;
    draw();
  }

  function resume() {
    if (document.hidden || !inView) stopSettling();
    paint();
    prepareSheets();
  }

  // When the 3D logo is not available, the old ring takes over again.
  cover.addEventListener('logo3d-off', selectMedia);
  cover.setAttribute('data-studio-scroll-ready', '');
  compact.addEventListener('change', selectMedia);
  dataSaver.addEventListener('change', selectMedia);
  navigator.connection?.addEventListener('change', selectMedia);
  reduced.addEventListener('change', () => { selectMedia(); measure(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      resume();
    }).observe(panel);
  }
  window.addEventListener('online', () => { media?.failed.clear(); resume(); });
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('wheel', event => {
    coarseWheel = !event.ctrlKey && (event.deltaMode || Math.abs(event.deltaY) >= 36) ? Math.sign(event.deltaY) : 0;
  }, { passive: true });
  for (const type of ['pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(type, () => { coarseWheel = 0; }, { passive: true });
  }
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
