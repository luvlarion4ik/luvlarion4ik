(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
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

  const resolvedTheme = () => choice === 'auto' ? (system.matches ? 'midnight' : 'copper') : choice;

  function apply() {
    const theme = resolvedTheme();
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    updateBotLinks(theme);
    updateThemeImages(theme);
  }
  apply();
  if (system.addEventListener) system.addEventListener('change', apply);
  else system.addListener?.(apply);

  addEventListener('DOMContentLoaded', () => {
    updateBotLinks(root.dataset.theme);
    updateThemeImages(root.dataset.theme);
    const picker = document.querySelector('.theme-picker');
    if (!picker) return;
    const button = picker.querySelector('button');
    const options = picker.querySelector('#theme-choices');
    const radio = 'input[name="theme-choice"]';
    const hasCoverVideo = Boolean(document.querySelector('[data-studio-cover] video'));
    let navigatingRadios = false;
    let openingScrollX, openingScrollY;
    let openingFocusFrame = 0;
    let transition;
    picker.querySelector('input[value="' + choice + '"]').checked = true;
    picker.hidden = false;

    function toggle(open, moveFocus = false) {
      cancelAnimationFrame(openingFocusFrame);
      openingFocusFrame = 0;
      options.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (!open) navigatingRadios = false;
      if (moveFocus) {
        const target = open ? options.querySelector('input:checked') ?? options.querySelector(radio) : button;
        target.focus({ preventScroll: true });
      }
      if (open) {
        openingScrollX = scrollX;
        openingScrollY = scrollY;
        if (moveFocus) {
          // WebKit can adjust the scroll position after moving focus out of a dialog.
          openingFocusFrame = requestAnimationFrame(() => {
            openingFocusFrame = requestAnimationFrame(() => {
              openingFocusFrame = 0;
              openingScrollX = scrollX;
              openingScrollY = scrollY;
            });
          });
        }
      }
    }

    button.addEventListener('click', event => {
      const open = options.hidden;
      toggle(open, open ? event.detail === 0 : options.contains(document.activeElement));
    });

    options.addEventListener('keydown', event => {
      if (!event.target.matches(radio)) return;
      // Native arrow navigation selects the next radio by dispatching a click.
      navigatingRadios = event.key.startsWith('Arrow');
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) event.target.click();
    });
    options.addEventListener('keyup', () => { navigatingRadios = false; });
    options.addEventListener('click', event => {
      if (event.target.matches(radio) && !navigatingRadios) toggle(false, true);
    });

    options.addEventListener('change', event => {
      const next = event.target.value;
      if (!event.target.matches(radio) || !themes.includes(next) || choice === next) return;
      choice = next;
      try { localStorage.setItem(key, choice); } catch {}
      if (transition) {
        transition.skipTransition();
        apply();
      } else if (root.dataset.theme !== resolvedTheme() && !hasCoverVideo && document.startViewTransition && !reducedMotion.matches) {
        root.classList.add('theme-vt');
        transition = document.startViewTransition(apply);
        transition.ready.catch(() => {});
        transition.finished.catch(() => {}).finally(() => {
          transition = null;
          root.classList.remove('theme-vt');
        });
      } else apply();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !options.hidden) {
        event.preventDefault();
        toggle(false, true);
      }
    });
    document.addEventListener('focusin', event => {
      if (!options.hidden && !picker.contains(event.target)) toggle(false);
    });
    document.addEventListener('pointerdown', event => {
      navigatingRadios = false;
      if (!picker.contains(event.target) && !options.hidden) toggle(false);
    });
    const dismissOnScroll = () => {
      if (!options.hidden) toggle(false, options.contains(document.activeElement));
    };
    addEventListener('wheel', dismissOnScroll, { passive: true });
    addEventListener('scroll', () => {
      if (!openingFocusFrame && (scrollX !== openingScrollX || scrollY !== openingScrollY)) dismissOnScroll();
    }, { passive: true });
  });
})();
