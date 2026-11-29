(() => {
  const key = 'devlarion-style';

  function save(value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  if (new URLSearchParams(location.search).has('classic')) save('classic');

  document.addEventListener('click', event => {
    const value = event.target.closest('[data-site-version]')?.dataset.siteVersion;
    if (value === 'classic' || value === 'motion') save(value);
  });
})();
