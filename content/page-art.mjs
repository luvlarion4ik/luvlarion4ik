import { esc } from './site.mjs';

const matchingCases = {
  'self-employed/': 'kitchens',
  'business/': 'orient-logic',
  'enterprise/': 'orient-logic',
  'why-website/': 'kitchens',
};

// Different profiles share the same copper material and scroll response.
const scenes = {
  'ai-assistant/': 'voice', 'telegram-bot/': 'plane', 'edtech/': 'pages', 'fintech/': 'stack',
  'ml/': 'weave', 'vision/': 'iris', 'documents/': 'pages', 'geo/': 'globe',
  'bundle/': 'stack', 'seo/': 'iris', 'outsourcing/': 'weave', 'support/': 'voice',
  'import/': 'globe', 'industries/clinics/': 'voice', 'industries/finance/': 'stack',
  'industries/legal/': 'pages', 'industries/contact-centers/': 'voice', 'industries/operations/': 'weave',
};

export function motionArt(route) {
  const shape = scenes[route];
  return shape ? `<div aria-hidden="true" class="page-art kinetic-plate kinetic-${shape}"><canvas data-kinetic="${shape}"></canvas></div>` : '';
}

export function pageArt(lang, route, { asset, home, work }) {
  if (route === 'private-ai/') return '<div class="page-art theme-art" aria-hidden="true"></div>';
  const caseId = matchingCases[route];
  if (!caseId) return motionArt(route);
  const project = work.find(({ id }) => id === caseId);
  if (!project || project.concept) return '';

  const [width, height] = project.size;
  const label = lang === 'ru' ? 'Читать кейс' : 'Read the case study';
  return `<figure class="page-art case-preview">
    <a href="${home}work/${esc(project.id)}/">
      <img src="${asset}${esc(project.image)}" alt="${esc(project.alt)}" width="${width}" height="${height}" fetchpriority="high">
      <span class="case-preview-caption"><strong>${esc(project.name)}</strong><span>${label}</span></span>
    </a>
  </figure>`;
}
