// Load a silent loop only while it can be seen. The poster works without JS.
for (const stage of document.querySelectorAll('[data-studio-film]')) {
  const film = stage.querySelector('video');
  const control = stage.querySelector('button');
  if (!film?.canPlayType('video/mp4; codecs="avc1.42E01E"') || !control) continue;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const data = matchMedia('(prefers-reduced-data: reduce)');
  const connection = navigator.connection;
  let visible = false;
  let preference = stage.hasAttribute('data-manual-play') ? false : undefined;
  film.muted = true;
  control.hidden = false;

  function sync() {
    const enabled = preference ?? !(motion.matches || data.matches || connection?.saveData);
    if (!enabled || !visible || document.hidden) return film.pause();
    if (!film.hasAttribute('src')) film.src = film.dataset.src;
    film.play().catch(() => {
      if (film.paused) control.setAttribute('aria-pressed', 'false');
    });
  }

  control.addEventListener('click', () => {
    preference = film.paused;
    sync();
  });
  film.addEventListener('playing', () => control.setAttribute('aria-pressed', 'true'));
  film.addEventListener('pause', () => control.setAttribute('aria-pressed', 'false'));
  film.addEventListener('error', () => {
    control.hidden = true;
    film.removeAttribute('src');
    film.load();
  }, { once: true });
  for (const setting of [motion, data, connection]) {
    setting?.addEventListener('change', () => {
      if (preference) preference = undefined;
      sync();
    });
  }
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(film);
}
