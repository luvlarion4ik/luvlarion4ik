import { esc } from './site.mjs';
import { solutionPathAvailability, solutionPaths, solutionsMeta } from './solutions.mjs';

export function renderHomeSolutions({ lang, home }) {
  const ru = lang === 'ru';
  return `<section class="section wrap home-solutions" id="solution-paths" aria-labelledby="solution-paths-title">
    <div class="home-solutions-heading">
      <h2 id="solution-paths-title">${ru ? 'Что нужно настроить?' : 'What do you need to set up?'}</h2>
      <a class="link" href="${esc(home + 'solutions/')}">${solutionsMeta[lang].title}</a>
    </div>
    <ul class="home-solutions-list">
      ${solutionPaths.map(path => `<li>
        <a href="${esc(home + 'solutions/#ready-' + path.id)}">
          <div class="home-solutions-summary">
            <h3>${esc(path[lang].title)}</h3>
            <p>${esc(path[lang].summary)}</p>
          </div>
          <span class="home-solutions-availability">${solutionPathAvailability(path, lang)}</span>
          <span class="home-solutions-arrow" aria-hidden="true">→</span>
        </a>
      </li>`).join('')}
    </ul>
  </section>`;
}
