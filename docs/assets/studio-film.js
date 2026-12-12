// Load each silent loop only when the viewer reaches it. Keep the poster without JS.
for (const stage of document.querySelectorAll('[data-studio-film], [data-reel-film]')) {
  const film = stage.querySelector('video');
  const control = stage.querySelector('button');
  if (!film?.canPlayType('video/mp4; codecs="avc1.42E01E"') || !control) continue;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const data = matchMedia('(prefers-reduced-data: reduce)');
  const connection = navigator.connection;
  let visible = false;
  let preference;
  film.muted = true;
  control.hidden = false;

  function sync() {
    const enabled = preference ?? !(motion.matches || data.matches || connection?.saveData);
    if (!enabled || !visible || film.closest('[data-covered]') || document.hidden || document.querySelector('dialog:modal')) {
      film.pause();
      return;
    }
    if (!film.hasAttribute('src')) {
      const compact = film.dataset.compactSrc && matchMedia('(max-width: 860px)').matches;
      film.src = compact ? film.dataset.compactSrc : film.dataset.src;
    }
    if (!film.paused) return;
    film.play().catch(error => {
      if (error.name === 'NotAllowedError') preference = false;
      if (film.paused) control.setAttribute('aria-pressed', 'false');
    });
  }

  film.addEventListener('coveragechange', sync);
  control.addEventListener('click', () => {
    preference = film.paused;
    sync();
  });
  film.addEventListener('playing', () => {
    film.setAttribute('data-has-frame', '');
    control.setAttribute('aria-pressed', 'true');
  });
  film.addEventListener('pause', () => control.setAttribute('aria-pressed', 'false'));
  film.addEventListener('error', () => {
    // Restore the poster and allow an explicit retry after a transient failure.
    preference = false;
    control.setAttribute('aria-pressed', 'false');
    film.removeAttribute('data-has-frame');
    film.removeAttribute('src');
    film.load();
  });
  for (const setting of [motion, data, connection]) {
    setting?.addEventListener('change', () => {
      if (preference) preference = undefined;
      sync();
    });
  }
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('toggle', event => {
    if (event.target instanceof HTMLDialogElement) sync();
  }, true);
  document.addEventListener('close', sync, true);
  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    sync();
  }, { threshold: [0, .01] }).observe(film);
}
