const ru = document.documentElement.lang === 'ru';
const studioText = (russian, english) => ru ? russian : (window.devlarionTranslate?.(english) ?? english);
const dialog = document.querySelector('#commands');
const menu = document.querySelector('[data-menu]');
let menuOpener;
let menuDestination;
function openMenu(trigger, pointer = false) {
  menuOpener = trigger;
  menuDestination = null;
  dialog.toggleAttribute('data-pointer', pointer);
  dialog.querySelector('.commands-more')?.removeAttribute('open');
  dialog.showModal();
  dialog.querySelector('.commands-scroll').scrollTop = 0;
  menu?.setAttribute('aria-expanded', 'true');
}
dialog.addEventListener('close', () => {
  menu?.setAttribute('aria-expanded', 'false');
  if (menuDestination) {
    if (!menuDestination.hasAttribute('tabindex')) menuDestination.tabIndex = -1;
    menuDestination.focus({ preventScroll: true });
    return;
  }
  if (!document.querySelector('#theme-choices:not([hidden])') && !document.querySelector('dialog[open]')) {
    menuOpener?.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (dialog.open) dialog.close(); else openMenu(document.activeElement);
  }
});
dialog.querySelector('nav').addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const destination = new URL(link.href);
  if (destination.origin === location.origin && destination.pathname === location.pathname
    && destination.search === location.search && destination.hash) {
    menuDestination = document.getElementById(destination.hash.slice(1));
  }
  dialog.close();
});
menu?.addEventListener('click', event => openMenu(menu, event.detail > 0));
const languageMenu = document.querySelector('.site-languages');
if (languageMenu) {
  languageMenu.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !languageMenu.open) return;
    event.preventDefault();
    languageMenu.open = false;
    languageMenu.querySelector('summary').focus();
  });
  const closeOutside = event => {
    if (languageMenu.open && !languageMenu.contains(event.target)) languageMenu.open = false;
  };
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('pointerdown', closeOutside);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const watch=document.querySelector('[data-watch]');
if(watch){
  const scenes = [
    studioText('Какие следующие шаги?', 'What are the next steps?'),
    studioText('Согласовать объём и срок.', 'Agree on scope and timing.'),
    studioText('Подготовить прототип.', 'Prepare a prototype.'),
  ];
  let current=0;
  setInterval(()=>{if(!document.hidden && !reduced.matches && !watch.closest('.watch').matches(':hover')) watch.textContent=scenes[++current%scenes.length];},3600);
}
const settings=window.devLarionSettings || {};
if (/^https:\/\/t\.me\/[A-Za-z0-9_]+\/?$/.test(settings.channel)){
  for(const slot of document.querySelectorAll('[data-channel]')){
    const a=document.createElement('a');
    a.href=settings.channel;
    a.textContent=studioText('Telegram-канал', 'Telegram channel');
    a.dataset.goal='channel';
    slot.replaceWith(a);
  }
}
const counter=settings.privacyOperator?.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.privacyEmail) ? settings.metrika : '';
if (/^[1-9]\d+$/.test(counter)) {
  document.querySelector('[data-preferences]').hidden=false;
  const policyText=document.querySelector('[data-analytics-policy]');
  if(policyText){
    policyText.textContent=studioText('С вашего согласия Яндекс Метрика использует cookies для оценки источников и нажатий. Вебвизор записывает взаимодействия со страницей. Поля калькулятора скрыты от записи. Вы можете изменить решение в настройках аналитики внизу страницы.', 'With your consent, Yandex Metrica uses cookies to measure traffic sources and clicks. Webvisor records page interactions. The estimator fields are masked. You can change your choice using Analytics preferences in the footer.');
    const contact=document.createElement('a');
    contact.textContent=settings.privacyEmail;contact.href='mailto:'+settings.privacyEmail;
    document.querySelector('[data-operator]').append(studioText('Оператор', 'Operator') + ' — ' + settings.privacyOperator + ' · ',contact);
  }
  const choiceKey='devlarion-analytics';
  function load(){
    window.ym=window.ym || function(){(window.ym.a=window.ym.a || []).push(arguments);};
    window.ym.l=Date.now();
    const script=document.createElement('script');script.async=true;script.src='https://mc.yandex.ru/metrika/tag.js';document.head.append(script);
    window.ym(Number(counter),'init',{webvisor:true,clickmap:true,trackLinks:true,accurateTrackBounce:true});
    const goal=name=>window.ym(Number(counter),'reachGoal',name);
    document.addEventListener('click',event=>{const a=event.target.closest('[data-goal],[data-brief]');if(a)goal(a.dataset.goal || 'telegram');});
    document.addEventListener('bureau-goal',event=>goal(event.detail));
  }
  let saved;try{saved=localStorage.getItem(choiceKey);}catch{}
  if(saved==='yes')load();
  function promptConsent(){
    document.querySelector('[data-consent]')?.remove();
    const box=document.createElement('div');box.dataset.consent='';box.className='notice';box.setAttribute('role','region');
    box.textContent=studioText('Разрешить Яндекс Метрику и запись сеанса Вебвизором?', 'Allow Yandex Metrica analytics and Webvisor session recording?') + ' ';
    const policy=document.createElement('a');policy.href=document.body.dataset.privacyUrl;policy.textContent=studioText('Подробнее', 'Privacy');box.append(policy);
    for(const [value,label] of [['yes',studioText('Разрешить', 'Allow')],['no',studioText('Отклонить', 'Decline')]]){
      const button=document.createElement('button');button.textContent=label;button.onclick=()=>{try{localStorage.setItem(choiceKey,value);}catch{}box.remove();if(value==='yes' && saved!=='yes')load();if(value==='no' && saved==='yes')location.reload();saved=value;};box.append(button);
    }document.body.append(box);
  }
  if(!saved)promptConsent();
  document.querySelector('[data-preferences]')?.addEventListener('click',promptConsent);
}
document.querySelector('.select-theme')?.addEventListener('click',()=>{
  dialog.close();
  document.querySelector('#theme').click();
});
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('seen');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.service-grid article,.lab article,.case,.steps li').forEach(el=>observer.observe(el));
  const iconObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('icon-seen');
      iconObserver.unobserve(target);
    }
  }, { threshold: .35 });
  document.querySelectorAll('.service-mark, [data-company-panel] summary > span, [data-solution] > span')
    .forEach(icon => iconObserver.observe(icon));
}
