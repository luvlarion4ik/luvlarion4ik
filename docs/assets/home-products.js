(() => {
  const track = document.getElementById('studio-products');
  if (!track || track.children.length < 2) return;
  const previous = document.querySelector('[data-product-prev]');
  const next = document.querySelector('[data-product-next]');
  const items = [...track.children];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  track.setAttribute('data-carousel', '');
  previous.parentElement.hidden = false;
  function refresh() {
    previous.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollWidth - track.scrollLeft - track.clientWidth < 2;
  }
  function move(direction, event) {
    const step = items[1].offsetLeft - items[0].offsetLeft;
    const index = Math.round(track.scrollLeft / step);
    track.scrollTo({
      left: (index + direction) * step,
      behavior: reduced.matches || event.detail === 0 ? 'instant' : 'smooth',
    });
  }
  previous.addEventListener('click', event => move(-1, event));
  next.addEventListener('click', event => move(1, event));
  track.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('resize', refresh, { passive: true });
  window.addEventListener('pageshow', refresh);
  refresh();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute('data-offstage', !entry.isIntersecting);
      }
    });
    items.forEach(item => observer.observe(item));

    // An expanded example should not add empty space below the next product.
    const panels = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) target.querySelector('details[open]')?.removeAttribute('open');
      }
    }, { root: track });
    items.filter(item => item.querySelector('details')).forEach(item => panels.observe(item));
  }
})();
