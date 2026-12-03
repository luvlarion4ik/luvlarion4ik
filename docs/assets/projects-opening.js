(() => {
  const scope = document.querySelector('[data-project-intro]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!scope || !motion.matches || location.hash || navigation?.type === 'back_forward') return;

  const mode = scope.dataset.projectIntro;
  const previous = document.referrer ? new URL(document.referrer) : null;
  const fromPortfolio = previous?.origin === location.origin &&
    /\/(?:projects|work\/[^/]+|aurawatch)\/?$/.test(previous.pathname);
  if (mode === 'gallery' && fromPortfolio) return;

  const header = scope.querySelector('[data-project-intro-header]');
  if (!header) return;

  const events = new AbortController();
  const staged = [];
  let observer;
  let timer;

  function finish() {
    observer?.disconnect();
    clearTimeout(timer);
    events.abort();
    delete scope.dataset.projectOpening;
    for (const element of staged) delete element.dataset.projectOpeningCover;
  }

  function start() {
    observer?.disconnect();
    const firstPaint = performance.getEntriesByName('first-contentful-paint')[0];
    const readableSince = firstPaint?.startTime ?? navigation?.responseEnd;
    const tooLate = readableSince !== undefined && performance.now() - readableSince > (firstPaint ? 240 : 520);
    if (events.signal.aborted || !motion.matches || document.hidden || tooLate) {
      finish();
      return;
    }

    if (mode === 'gallery' && scope.dataset.projectLayout !== 'list') {
      const firstCards = [...scope.querySelectorAll('.project-card:not([hidden])')].slice(0, 2);
      for (const [index, card] of firstCards.entries()) {
        card.dataset.projectOpeningCover = String(index + 1);
        staged.push(card);
      }
    } else if (mode === 'case' && !fromPortfolio) {
      const cover = scope.querySelector('[data-project-cover]');
      if (cover) {
        cover.dataset.projectOpeningCover = '1';
        staged.push(cover);
      }
    }

    scope.dataset.projectOpening = mode === 'case' && fromPortfolio ? 'case-shared' : mode;
    timer = setTimeout(finish, 960);
  }

  for (const name of ['pointerdown', 'keydown', 'focusin', 'wheel', 'pagehide']) {
    window.addEventListener(name, finish, { capture: true, passive: true, signal: events.signal });
  }
  motion.addEventListener('change', finish, { signal: events.signal });

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= .22)) start();
    }, { threshold: .22 });
    observer.observe(header);
  } else {
    start();
  }
})();
