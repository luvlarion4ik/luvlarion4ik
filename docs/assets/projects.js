(() => {
  const toolbar = document.querySelector('[data-project-toolbar]');
  if (!toolbar) return;

  const projects = toolbar.closest('.projects');
  const grid = projects.querySelector('.projects-grid');
  const cards = [...grid.querySelectorAll('.project-card')];
  const count = toolbar.querySelector('[data-project-count]');
  const choices = {
    filter: [...toolbar.querySelectorAll('[data-project-filter-choice]')],
    layout: [...toolbar.querySelectorAll('[data-project-layout-choice]')],
  };
  const keys = { filter: 'projectFilterChoice', layout: 'projectLayoutChoice' };
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const storageKey = 'devlarion-projects-view';
  const state = { filter: 'all', layout: 'gallery' };
  let gridAnimation;
  motion.addEventListener('change', () => {
    if (motion.matches) return;
    gridAnimation?.cancel();
    for (const card of cards) {
      card.getAnimations().forEach(animation => animation.cancel());
      card.querySelector('.project-art').removeAttribute('data-pointer-active');
    }
  });

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    for (const control of Object.keys(choices)) {
      if (choices[control].some(button => button.dataset[keys[control]] === saved?.[control])) {
        state[control] = saved[control];
      }
    }
  } catch {
    // The gallery also works when storage is disabled.
  }

  function render() {
    projects.dataset.projectFilter = state.filter;
    projects.dataset.projectLayout = state.layout;

    let visible = 0;
    for (const card of cards) {
      card.hidden = state.filter !== 'all' && state.filter !== card.dataset.projectCategory;
      if (!card.hidden) visible++;
    }

    for (const control of Object.keys(choices)) {
      choices[control].forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset[keys[control]] === state[control]));
      });
    }
    count.value = String(visible);
  }

  for (const control of Object.keys(choices)) {
    for (const button of choices[control]) {
      button.addEventListener('click', () => {
        const value = button.dataset[keys[control]];
        if (state[control] === value) return;
        state[control] = value;
        render();

        gridAnimation?.cancel();
        if (motion.matches) {
          gridAnimation = grid.animate(
            [{ opacity: .65, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' },
          );
        }
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(state));
        } catch {
          // A storage error does not affect the current selection.
        }
      });
    }
  }

  for (const card of cards) {
    const body = card.querySelector('.project-card-body');
    const art = card.querySelector('.project-art');
    const preview = card.querySelector('.project-preview-control');
    if (preview) {
      preview.hidden = false;
      preview.addEventListener('click', () => {
        preview.setAttribute('aria-pressed', String(preview.getAttribute('aria-pressed') !== 'true'));
      });
    }

    const clearPointer = () => art.removeAttribute('data-pointer-active');
    body.addEventListener('pointermove', event => {
      if (!pointer.matches || event.pointerType === 'touch' || preview?.contains(event.target)) {
        clearPointer();
        return;
      }

      const rect = art.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) {
        clearPointer();
        return;
      }

      art.style.setProperty('--project-cursor-x', `${Math.max(3, Math.min(x + 13, rect.width - 47))}px`);
      art.style.setProperty('--project-cursor-y', `${Math.max(3, Math.min(y + 13, rect.height - 47))}px`);
      art.style.setProperty('--project-pan-x', `${(0.5 - x / rect.width) * 13}px`);
      art.style.setProperty('--project-pan-y', `${(0.5 - y / rect.height) * 9}px`);
      art.setAttribute('data-pointer-active', '');
    }, { passive: true });
    body.addEventListener('pointerleave', clearPointer);
  }

  if ('IntersectionObserver' in window && motion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (!motion.matches) continue;
        entry.target.animate(
          [{ opacity: .72, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
          { duration: 500, easing: 'cubic-bezier(.22, 1, .36, 1)' },
        );
      }
    }, { threshold: .22 });
    cards.slice(2).forEach(card => observer.observe(card));
  }

  render();
  toolbar.hidden = false;
})();
