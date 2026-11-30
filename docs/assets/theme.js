(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'devlarion-theme';
  const themes = ['auto', 'copper', 'sky', 'midnight'];
  const botUrl = 'https://t.me/devlarion_ai';
  const botEntry = /^((?:menu|map)_(?:ru|en))(?:_(?:copper|sky|midnight))?$/;
  let choice = 'auto';
  try {
    const saved = localStorage.getItem(key);
    if (themes.includes(saved)) choice = saved;
  } catch {}

  function updateBotLinks(theme) {
    for (const link of document.querySelectorAll(`a[href^="${botUrl}"]`)) {
      const url = new URL(link.href);
      if (url.origin + url.pathname !== botUrl) continue;
      const starts = url.searchParams.getAll('start');
      if (starts.length !== 1) continue;
      const entry = botEntry.exec(starts[0]);
      if (!entry) continue;
      const start = entry[1] + '_' + theme;
      if (start === starts[0]) continue;
      url.searchParams.set('start', start);
      link.href = url.href;
    }
  }

  function updateThemeImages(theme) {
    for (const image of document.querySelectorAll('img[data-theme-image]')) {
      const src = `${image.dataset.themeImage}-${theme}.webp`;
      if (image.getAttribute('src') !== src) image.src = src;
    }
  }

  function apply() {
    const theme = choice === 'auto' ? (system.matches ? 'midnight' : 'copper') : choice;
    document.documentElement.dataset.theme = theme;
    updateBotLinks(theme);
    updateThemeImages(theme);
  }
  apply();
  if (system.addEventListener) system.addEventListener('change', apply);
  else system.addListener?.(apply);

  addEventListener('DOMContentLoaded', () => {
    updateBotLinks(document.documentElement.dataset.theme);
    updateThemeImages(document.documentElement.dataset.theme);
    const picker = document.querySelector('.theme-picker');
    if (!picker) return;
    const button = picker.querySelector('button');
    const options = picker.querySelector('#theme-choices');
    picker.querySelector('input[value="' + choice + '"]').checked = true;
    picker.hidden = false;

    function toggle(open, moveFocus = false) {
      options.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open && moveFocus) (picker.querySelector('input:checked') || picker.querySelector('input')).focus();
    }

    button.addEventListener('click', event => toggle(options.hidden, event.detail === 0));
    options.addEventListener('change', event => {
      if (event.target.name !== 'theme-choice') return;
      choice = event.target.value;
      try { localStorage.setItem(key, choice); } catch {}
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !still) {
        document.documentElement.classList.add('theme-vt');
        const transition = document.startViewTransition(apply);
        transition.ready.catch(() => {});
        transition.finished.catch(() => {}).finally(() => document.documentElement.classList.remove('theme-vt'));
      } else apply();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !options.hidden) {
        toggle(false);
        button.focus();
      }
    });
    document.addEventListener('focusin', event => {
      if (!options.hidden && !picker.contains(event.target)) toggle(false);
    });
    document.addEventListener('pointerdown', event => {
      if (!picker.contains(event.target) && !options.hidden) toggle(false);
    });
  });
})();
