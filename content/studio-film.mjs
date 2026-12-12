const films = {
  'website/': { id: 'web', ru: 'Сайт Orient Logic на ноутбуке и телефоне', en: 'Orient Logic on desktop and mobile' },
  '': { id: 'keys', ru: 'Анимация клавиатуры', en: 'Keyboard animation' },
  'compute/': { id: 'compute-loop', ru: 'Видеообзор оборудования', en: 'Hardware video overview' },
  'private-ai/': { id: 'chip', ru: 'Анимация процессора', en: 'Processor animation' },
};

export const hasStudioFilm = route => Object.hasOwn(films, route);

export function filmControl(label, className = 'film-toggle') {
  return `<button type="button" class="${className}" hidden aria-pressed="false" aria-label="${label}">
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="play" d="M7 4L20 12L7 20Z"/><path class="pause" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>
  </button>`;
}

export function renderStudioFilm(lang, route, asset) {
  const film = films[route];
  if (!film) return '';
  const overview = route === 'compute/';
  const src = `${asset}${overview ? 'video' : 'films'}/${film.id}`;
  const poster = film.id === 'keys' ? asset + 'products/showcase-keyway.svg' : src + (overview ? '.jpg' : '.webp');
  const compact = overview || ['web', 'chip'].includes(film.id) ? ` data-compact-src="${src}-sm.mp4"` : '';
  return `<div class="studio-film" data-studio-film>
    <video preload="none" data-src="${src}.mp4"${compact} poster="${poster}"
      width="${overview ? 1280 : 1104}" height="${overview ? 720 : 760}" muted playsinline loop aria-hidden="true"></video>
    ${filmControl(film[lang])}
  </div>`;
}
