(() => {
  const form = document.querySelector('[data-estimate]');
  if (!form) return;

  const ru = form.dataset.lang === 'ru';
  const t = (russian, english) => ru ? russian : (window.devlarionTranslate?.(english) ?? english);
  const message = (russian, english, values) => t(russian, english)
    .replace(/\{(\w+)\}/g, (token, key) => values[key] ?? token);
  const locale = document.documentElement.lang || (ru ? 'ru-RU' : 'en-US');
  const steps = [...form.querySelectorAll('[data-step]')];
  const services = [...form.querySelectorAll('[name="service"]')];
  const options = [...form.querySelectorAll('[name="option"]')];
  const questions = form.querySelector('[data-questions]');
  const result = form.querySelector('[data-result]');
  const summary = form.querySelector('[data-summary]');
  const copyStatus = form.querySelector('[data-copy-status]');
  const back = form.querySelector('[data-back]');
  const selectionNeeded = form.querySelector('[data-selection-needed]');
  const { referral, timeline } = form.elements;
  const page = new URL(location.href);
  const initialCode = page.searchParams.get('ref') || page.searchParams.get('start')?.match(/^ref_(.+)$/)?.[1];
  if (initialCode) referral.value = initialCode.slice(0, referral.maxLength);

  const goal = name => document.dispatchEvent(new CustomEvent('bureau-goal', {detail: name}));
  const label = input => input.labels[0].textContent.trim();
  const checked = inputs => inputs.filter(input => input.checked);
  const tokens = value => (value || '').trim().split(/\s+/);
  const progress = form.querySelector('[data-progress]');
  const next = form.querySelector('[data-next]');
  let current = 0;
  let brief = '';
  let started = false;

  function applyOptionAvailability() {
    const ids = new Set(checked(services).map(input => input.value));
    const starter = form.querySelector('[name="tier"]:checked').value === 'small';
    for (const option of options) {
      // A basic CRM hand-off is included in the starter assistant.
      const eligible = option.dataset.eligible;
      const available = (!eligible || tokens(eligible).some(id => ids.has(id)
        && !(starter && id === 'assistant' && option.value === 'crm')))
        && !(option.value === 'design' && ids.has('design'));
      option.disabled = option.labels[0].hidden = !available;
      if (!available) option.checked = false;
    }
  }

  function focusStep(target) {
    target.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function showStep(index, focus = true) {
    form.dataset.direction = index < current ? 'back' : 'next';
    current = index;
    steps.forEach((step, n) => {
      step.disabled = step.hidden = n !== index;
    });
    form.querySelector('#quiz-progress').textContent = message('Шаг {step} из {total}', 'Step {step} of {total}', {
      step: index + 1, total: steps.length,
    });
    progress.value = index + 1;
    updateCount();
    back.hidden = index === 0;
    next.textContent = index === steps.length - 1
      ? t('Посмотреть оценку', 'See estimate') : t('Дальше', 'Continue');
    if (focus) focusStep(steps[index].querySelector('legend'));
  }

  function updateCount() {
    const count = current === 1 ? checked(services).length : 0;
    if (count) next.dataset.count = count;
    else delete next.dataset.count;
  }

  function inputRate(input, tier) {
    const value = input.getAttribute(`data-price-${tier}`);
    if (value === null) return null;
    const [min, max = min] = value.split(',').map(Number);
    return [min, max];
  }

  function formatRate(rate, tier, conversion) {
    const amount = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: conversion.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    const [low, high] = rate.map(rub => amount.format(rub * conversion.rate));
    const approx = conversion.currency === 'RUB' ? '' : '≈ ';
    if (tier === 'small') return message('от {amount}', 'from {amount}', { amount: approx + low });
    return approx + (low === high ? low : message('от {low} до {high}', '{low} to {high}', { low, high }));
  }

  function addLine(list, name, value, scope) {
    const row = document.createElement('div');
    const key = document.createElement('dt');
    key.textContent = name;
    if (scope) {
      const note = document.createElement('small');
      note.textContent = scope;
      key.append(note);
    }
    const description = document.createElement('dd');
    description.textContent = value;
    row.append(key, description);
    list.append(row);
  }

  function showResult(focus = true) {
    const tier = form.querySelector('[name="tier"]:checked').value;
    const serviceChoices = checked(services);
    const optionChoices = checked(options);
    const support = serviceChoices.find(input => input.value === 'support');
    const work = serviceChoices.filter(input => input !== support);
    const selected = [...work, ...optionChoices];
    const priced = selected.filter(input => inputRate(input, tier) !== null);
    const manual = selected.filter(input => !priced.includes(input));
    const moduleCount = work.filter(input => priced.includes(input)).length;
    const discount = moduleCount >= 3 ? 8 : moduleCount === 2 ? 5 : 0;
    const total = priced.reduce(([low, high], input) => {
      const [min, max] = inputRate(input, tier);
      return [low + min, high + max];
    }, [0, 0]).map(amount => Math.round(amount * (100 - discount) / 100));
    const [min] = total;
    const supportRate = support && inputRate(support, tier);
    const rub = {currency: 'RUB', rate: 1};
    const region = window.devlarionRegion ?? rub;
    const requestOnly = region.code === 'other';
    const converted = !requestOnly && region.currency !== 'RUB'
      && Number.isFinite(region.rate) && region.rate > 0;
    const active = converted ? region : rub;
    const quote = t('По запросу', 'On request');
    const quoteRate = rate => rate && !requestOnly ? formatRate(rate, tier, active) : quote;
    const headline = min ? formatRate(total, tier, active)
      : supportRate && !manual.length ? t('Ежемесячная поддержка', 'Monthly support')
        : t('Индивидуальная смета', 'Tailored quote');

    summary.textContent = requestOnly ? t('Запросите оценку для вашего региона', 'Request an estimate for your region') : headline;
    const currencyNote = form.querySelector('[data-currency-note]');
    currencyNote.hidden = !converted;
    if (converted) {
      const formattedDate = region.date ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, {
        timeZone: 'UTC', day: 'numeric', month: ru ? 'numeric' : 'short', year: 'numeric',
      }).format(new Date(region.date)) : '';
      const rateDate = formattedDate ? ' (' + formattedDate + ')' : '';
      currencyNote.textContent = message(
        'Ориентир в {currency} по данным {source}{date}. Валюту счёта согласуем в договоре.',
        'Approximate conversion to {currency} using {source}{date}. We agree on the billing currency in the contract.',
        { currency: region.currency, source: region.source, date: rateDate },
      );
    }

    const breakdown = form.querySelector('[data-breakdown]');
    breakdown.replaceChildren();
    for (const input of selected) {
      const rate = inputRate(input, tier);
      const scope = input.getAttribute(`data-scope-${tier}`);
      addLine(breakdown, label(input), quoteRate(rate), scope);
    }
    if (discount && !requestOnly) addLine(breakdown, t('Скидка за несколько услуг', 'Bundle discount on one-off work'), `−${discount}%`);
    if (support) addLine(breakdown, label(support), quoteRate(supportRate));

    const code = referral.value.trim();
    const guidance = [t(
      'Это ориентир. Итоговую смету согласуем после обсуждения задачи и зафиксируем в договоре.',
      'This is an estimate. We agree the final quote after discussing your brief and confirm it in the contract.'
    )];
    if (!requestOnly && manual.length && min) guidance.push(t('Остальные работы оценим после обсуждения задачи.', 'We’ll quote the remaining work after discussing your brief.'));
    if (serviceChoices.some(input => ['private-ai', 'fine-tuning', 'agents', 'assistant'].includes(input.value))) {
      guidance.push(t('Оборудование, аренду, вычислительные ресурсы, API и лицензии согласуем отдельно.',
        'Hardware, rental, compute resources, APIs and licences are quoted separately.'));
    }
    if (code) guidance.push(t('Реферальный код указан. Скидку подтвердим после оплаты первого этапа приглашённым клиентом.',
      'Referral code added. We confirm the discount after the referred client pays for their first stage.'));
    form.querySelector('[data-guidance]').textContent = guidance.join('\n');

    const briefRows = selected.map(input => `${label(input)} — ${quoteRate(inputRate(input, tier))}`);
    const source = ['utm_source', 'utm_medium', 'utm_campaign'].map(key => page.searchParams.get(key)?.slice(0, 64)).filter(Boolean);
    const profile = form.querySelector('[name="tier"]:checked').labels[0].querySelector('strong').textContent;
    brief = [
      t('Хочу обсудить проект с Devlarion.', 'I’d like to discuss a project with Devlarion.'),
      `${t('Масштаб проекта', 'Project size')} — ${profile}`,
      ...briefRows,
      !requestOnly && discount && `${t('Скидка за несколько услуг', 'Bundle discount')} — ${discount}%`,
      !requestOnly && min && `${t('Разовые работы', 'One-off work')} — ${formatRate(total, tier, active)}`,
      support && `${label(support)} — ${quoteRate(supportRate)}`,
      timeline.value && `${t('Желаемый срок', 'Target delivery')} — ${timeline.selectedOptions[0].textContent}`,
      converted && currencyNote.textContent,
      source.length && `${t('Источник', 'Source')} — ${source.join(' / ')}`,
      code && `${t('Реферальный код', 'Referral code')} — ${code}`,
      ...guidance
    ].filter(Boolean).join('\n');

    const telegram = new URL(form.dataset.telegram);
    telegram.searchParams.set('text', brief);
    const contact = form.querySelector('[data-brief]');
    contact.href = telegram.href;
    contact.textContent = requestOnly || !min && !supportRate
      ? t('Открыть запрос в Telegram', 'Open the request in Telegram')
      : t('Открыть расчёт в Telegram', 'Open the estimate in Telegram');

    const share = new URL('#quiz', page.origin + page.pathname);
    share.searchParams.set('service', serviceChoices.map(input => input.value).join(' '));
    share.searchParams.set('tier', tier);
    if (optionChoices.length) share.searchParams.set('options', optionChoices.map(input => input.value).join(' '));
    if (region.code) share.searchParams.set('currency', requestOnly ? 'other' : active.currency);
    share.searchParams.set('calculated', '1');
    const portalLink = form.querySelector('[data-portal]');
    if (portalLink && form.dataset.portalUrl) portalLink.hidden = false;
    if (timeline.value) share.searchParams.set('timeline', timeline.value);
    const shareButton = form.querySelector('[data-share]');
    shareButton.dataset.shareUrl = share.href;
    questions.hidden = true;
    result.hidden = false;
    if (focus) {
      focusStep(summary);
      goal('quiz_complete');
    }
  }

  function applySelection(serviceList, tier, optionList, focus = true) {
    const ids = new Set(tokens(serviceList));
    if (!services.some(input => ids.has(input.value))) return false;
    const targets = form.querySelectorAll('[name="tier"]');
    for (const target of targets) if (target.value === tier) target.checked = true;
    for (const input of services) input.checked = ids.has(input.value);
    applyOptionAvailability();
    const optionIds = new Set(tokens(optionList));
    for (const option of options) option.checked = !option.disabled && optionIds.has(option.value);
    copyStatus.textContent = '';
    result.hidden = selectionNeeded.hidden = true;
    questions.hidden = false;
    showStep(1, focus);
    return true;
  }

  // Don't play entrance effects when moving between controls with the keyboard.
  form.addEventListener('keydown', () => form.setAttribute('data-keyboard', ''));
  form.addEventListener('pointerdown', () => form.removeAttribute('data-keyboard'));
  form.addEventListener('change', () => {
    if (!started) goal('quiz_start');
    started = true;
    if (checked(services).length) selectionNeeded.hidden = true;
    updateCount();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (questions.hidden || !form.reportValidity()) return;
    if (current === 1 && !checked(services).length) {
      selectionNeeded.hidden = false;
      focusStep(services[0]);
      return;
    }
    if (current === 1) applyOptionAvailability();
    if (current < steps.length - 1) showStep(current + 1);
    else showResult();
  });
  back.addEventListener('click', () => showStep(current - 1));
  form.querySelector('[data-edit]').addEventListener('click', () => {
    result.hidden = true;
    copyStatus.textContent = '';
    questions.hidden = false;
    showStep(0);
  });
  form.querySelector('[data-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(brief);
      copyStatus.textContent = t('Расчёт скопирован.', 'Estimate copied.');
    } catch {
      copyStatus.textContent = brief;
      const range = document.createRange();
      range.selectNodeContents(copyStatus);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  });
  document.addEventListener('devlarion:regionchange', () => {
    if (!result.hidden) showResult(false);
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-estimate-services]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    applySelection(link.dataset.estimateServices, link.dataset.estimateTier, link.dataset.estimateOptions);
  });

  const requestedTimeline = page.searchParams.get('timeline');
  if ([...timeline.options].some(option => option.value === requestedTimeline)) timeline.value = requestedTimeline;
  showStep(0, false);
  form.hidden = false;
  if (applySelection(page.searchParams.get('service'), page.searchParams.get('tier'), page.searchParams.get('options'), false)
      && page.searchParams.get('calculated') === '1') {
    showResult(false);
  }
})();
