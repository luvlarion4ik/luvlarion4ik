(() => {
  const form = document.querySelector('[data-package-builder]');
  if (!form) return;

  const options = [...form.querySelectorAll('input[name="addons"]')];
  const basePrice = Number(form.dataset.basePrice);
  const subtotal = form.querySelector('[data-package-subtotal]');
  const totalLabel = form.querySelector('[data-total-label]');
  const quoteNote = form.querySelector('[data-package-quote]');
  const submit = form.querySelector('[data-package-submit]');
  const locale = document.documentElement.lang === 'ru' ? 'ru-RU' : 'en-US';
  const draftKey = 'devlarion-ready-package';

  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey));
    if (Array.isArray(draft)) options.forEach(option => { option.checked = draft.includes(option.value); });
  } catch { /* A disabled or unavailable store never blocks configuring the package. */ }

  function update() {
    const selected = new Set(options.filter(option => option.checked).map(option => option.value));
    let fixed = basePrice;
    let requiresQuote = false;

    for (const option of options) {
      const covered = option.dataset.includedWith && selected.has(option.dataset.includedWith);
      if (option.dataset.includedWith) {
        const row = option.closest('label');
        row.querySelector('[data-option-price]').hidden = covered;
        row.querySelector('[data-option-included]').hidden = !covered;
      }
      if (!selected.has(option.value) || covered) continue;
      if (option.hasAttribute('data-price')) fixed += Number(option.dataset.price);
      else requiresQuote = true;
    }

    const { currency = 'RUB', rate = 1 } = window.devlarionRegion || {};
    const display = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(fixed * rate);
    subtotal.textContent = currency === 'RUB' ? display : '≈ ' + display;
    totalLabel.textContent = requiresQuote ? form.dataset.fixedLabel : form.dataset.totalLabel;
    quoteNote.hidden = !requiresQuote;
    submit.textContent = requiresQuote ? form.dataset.quoteLabel : form.dataset.readyLabel;
  }

  form.addEventListener('change', () => {
    try { sessionStorage.setItem(draftKey, JSON.stringify(options.filter(option => option.checked).map(option => option.value))); }
    catch { /* The browser still submits the checked options through the native form. */ }
    update();
  });
  document.addEventListener('devlarion:regionchange', update);
  window.addEventListener('pageshow', update);
  update();
})();
