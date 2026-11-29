(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'devlarion-theme';
  const themes = ['auto', 'copper', 'sky', 'midnight'];
  let choice = 'auto';
  try {
    const saved = localStorage.getItem(key);
    if (themes.includes(saved)) choice = saved;
  } catch {}

  function apply() {
    document.documentElement.dataset.theme = choice === 'auto' ? (system.matches ? 'midnight' : 'copper') : choice;
  }
  apply();
  if (system.addEventListener) system.addEventListener('change', apply);
  else system.addListener?.(apply);

  addEventListener('DOMContentLoaded', () => {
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
        document.startViewTransition(apply).finished.finally(() => document.documentElement.classList.remove('theme-vt'));
      } else apply();
    });
    options.querySelector('[data-site-version="classic"]').addEventListener('click', () => {
      toggle(false);
      button.focus();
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
