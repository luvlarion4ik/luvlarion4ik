import { esc } from '../content/site.mjs';

export const publicLanguages = {
  en: { label: 'English', menuLabel: 'Site language', openGraph: 'en_GB' },
  es: { label: 'Español', menuLabel: 'Idioma del sitio', openGraph: 'es_ES' },
  de: { label: 'Deutsch', menuLabel: 'Sprache der Website', openGraph: 'de_DE' },
  fr: { label: 'Français', menuLabel: 'Langue du site', openGraph: 'fr_FR' },
};
const openGraphLocales = { ru: 'ru_RU', ...Object.fromEntries(Object.entries(publicLanguages).map(([code, language]) => [code, language.openGraph])) };
export function openGraphLocaleTags(lang) {
  return Object.entries(openGraphLocales).map(([code, locale]) =>
    `<meta property="og:locale${code === lang ? '' : ':alternate'}" content="${locale}">`).join('');
}

export const translatedLanguages = Object.keys(publicLanguages).filter(lang => lang !== 'en');

export function localizeExampleImages(html, lang, examples) {
  return html.replace(/\b(src|srcset|content)="([^"]+)"/g, (original, attribute, value) => {
    const localized = value.replace(/\/assets\/(work|products|brand|aurawatch\/media)\/([\w-]+\.(?:webp|svg|png|jpg))\b/g, (source, directory, file) => {
      return examples.has(directory + '/' + file) ? `/assets/${directory}/localized/${lang}/${file}` : source;
    });
    return localized === value ? original : `${attribute}="${localized}"`;
  });
}

export function publicUrl(bases, lang, route = '') {
  return lang === 'ru' ? bases.ru + route : bases.en + (lang === 'en' ? '' : lang + '/') + route;
}

export function localeAlternates(bases, route) {
  return ['en', 'es', 'de', 'fr', 'ru', 'x-default'].map(lang =>
    [lang, publicUrl(bases, lang === 'x-default' ? 'en' : lang, route)]);
}

export function languageMenu(bases, route, lang) {
  const links = Object.entries(publicLanguages).map(([code, { label }]) =>
    `<a data-language-link href="${esc(publicUrl(bases, code, route))}" lang="${code}" hreflang="${code}"${lang === code ? ' aria-current="page"' : ''}>${label}</a>`
  ).join('');
  const code = lang.toUpperCase();
  return `<details class="site-languages"><summary data-language-summary aria-label="${code} ${publicLanguages[lang].menuLabel}">${code}</summary><div>${links}</div></details>`;
}

export function demoLanguageUrl(base, lang) {
  const url = new URL(base);
  url.pathname = url.pathname.replace(/\/?$/, '/') + lang + '/';
  return url.href;
}

const entities = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…'
};
const preservedNames = new Set([
  'Devlarion', 'Orient Logic', 'Kitchen Showroom', 'AuraWatch',
  'Axenta', 'Cognivue', 'Larion Keyway', 'Telegram', 'GitHub', 'WhatsApp'
]);

function decodeHtml(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, entity) => {
    if (entity[0] !== '#') return entities[entity.toLowerCase()] ?? whole;
    const hex = entity[1].toLowerCase() === 'x';
    const value = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : whole;
  });
}

export function localeMessage(text) {
  const normalized = text.trim().replace(/\s+/gu, ' ');
  if (preservedNames.has(normalized) || !/[a-z]{2}/i.test(normalized) || /^[A-Z0-9._+\-]{2,14}$/.test(normalized)
    || /^(?:https?:\/\/|mailto:|\/assets\/|[^ ]+@[^ ]+\.[a-z]+$)/i.test(normalized)) return '';
  return normalized;
}

export function localeScript(words, messages) {
  const entries = Object.fromEntries([...new Set(messages.map(localeMessage).filter(Boolean))]
    .filter(key => Object.hasOwn(words, key)).map(key => [key, words[key]]));
  return `(() => {
    const messages = ${JSON.stringify(entries).replaceAll('<', '\\u003c')};
    const previous = globalThis.devlarionTranslate;
    globalThis.devlarionTranslate = text => {
      if (typeof text !== 'string') return text;
      const key = text.trim().replace(/\\s+/gu, ' ');
      return Object.hasOwn(messages, key) ? messages[key] : (previous?.(text) ?? text);
    };
  })();\n`;
}

const htmlParts = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[a-z][\w:-]*(?:[^"'<>]|"[^"]*"|'[^']*')*>|<![^>]*>|[^<]+|</gi;
const attributes = /([\w:-]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)')/g;
const textAttributes = new Set(['alt', 'title', 'aria-label', 'placeholder', 'data-title', 'data-label', 'data-description', 'data-tags', 'data-ready-label', 'data-quote-label', 'data-total-label', 'data-fixed-label']);
const copyFields = new Set(['name', 'title', 'description', 'text', 'label', 'caption', 'help', 'placeholder', 'summary', 'question', 'answer']);

export function localizePage(html, { bases, routes, route, lang, demos = [], words = {}, collect = undefined }) {
  const en = new URL(bases.en);
  let languageLabel = false;
  function translate(text) {
    const key = localeMessage(text);
    if (!key) return text;
    collect?.add(key);
    if (!Object.hasOwn(words, key)) return text;
    const head = text.match(/^\s*/u)[0];
    const tail = text.match(/\s*$/u)[0];
    return head + words[key] + tail;
  }

  function link(href) {
    if (!/^https?:\/\//i.test(href)) return href;
    const url = new URL(href);
    if (url.origin === 'https://t.me' && url.searchParams.has('text')) {
      const draft = url.searchParams.get('text');
      const projectIntro = 'Hello! I’d like to discuss a project.';
      const solution = draft.match(/^(I’d like to (?:ask about|discuss launching)) «(.+)» (\[sol_[a-z0-9_]+\])$/u);
      let localized;
      if (draft.startsWith(projectIntro + ' ') && draft.endsWith('.')) {
        const choices = draft.slice(projectIntro.length + 1, -1).split(' · ');
        localized = translate(projectIntro) + ' ' + choices.map(translate).join(' · ') + '.';
      } else if (solution) {
        localized = translate(solution[1]) + ' «' + translate(solution[2]) + '» ' + solution[3];
      } else {
        localized = translate(draft);
      }
      if (localized === draft) return href;
      url.searchParams.set('text', localized);
      return url.href;
    }
    if (url.origin !== en.origin || !url.pathname.startsWith(en.pathname)) return href;
    const route = url.pathname.slice(en.pathname.length);
    if (!routes.has(route)) return href;
    return publicUrl(bases, lang, route) + url.search + url.hash;
  }

  function data(value, field = '', isSchema = false) {
    if (Array.isArray(value)) return value.map(item => data(item, field, isSchema));
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, data(item, key, isSchema)]));
    }
    if (typeof value !== 'string') return value;
    if (field === 'inLanguage' && value === 'en') return lang;
    if (field === 'url' || field === 'item' || (isSchema && field === '@id')) return link(value);
    return copyFields.has(field) ? translate(value) : value;
  }

  return html.replace(openGraphLocaleTags('en'), openGraphLocaleTags(lang)).replace(languageMenu(bases, route, 'en'), languageMenu(bases, route, lang)).replace(htmlParts, token => {
    if (!token.startsWith('<')) {
      if (languageLabel) return token;
      const decoded = decodeHtml(token);
      const translated = translate(decoded);
      return translated === decoded ? token : esc(translated);
    }

    if (/^<(script|style)\b/i.test(token)) {
      if (!/^<script\b[^>]*\btype=["']application\/(?:ld\+)?json["']/i.test(token)) return token;
      const end = token.indexOf('>');
      const schema = token.slice(0, end).includes('application/ld+json');
      const value = JSON.parse(token.slice(end + 1, token.lastIndexOf('</script')));
      if (token.slice(0, end).includes('data-start-config')) value.lang = lang;
      return token.slice(0, end + 1) + JSON.stringify(data(value, '', schema)).replaceAll('<', '\\u003c') + '</script>';
    }
    if (/^<html\s/i.test(token)) return token.replace(/lang="en"/, 'lang="' + lang + '"');
    if (/^<\/a\b/i.test(token)) languageLabel = false;
    if (/^<!|^<\//.test(token)) return token;
    if (/^<summary\s+data-language-summary\b/i.test(token)) return token;
    if (/^<a\b[^>]*\bdata-language-link\b/i.test(token)) languageLabel = true;

    const metaCopy = /^<meta\b/i.test(token) && /(?:name="description"|property="og:(?:title|description|image:alt)")/.test(token);
    const metaUrl = /^<meta\b/i.test(token) && /property="og:url"/.test(token);
    const metaLocale = /^<meta\b/i.test(token) && /property="og:locale"/.test(token);
    const preventLink = /\bhreflang=|\brel="alternate"|\bdata-language-link\b/.test(token);
    const demo = /^<a\b/i.test(token) && demos.find(base => token.includes(`href="${esc(demoLanguageUrl(base, 'en'))}"`));

    return token.replace(attributes, (original, name, separator, double, single) => {
      const value = decodeHtml(double ?? single);
      if (route === 'shop/' && ['data-labels', 'data-chips', 'data-opts', 'data-configs'].includes(name)) {
        const fields = JSON.parse(value);
        const translateAll = obj => {
          for (const key of Object.keys(obj)) obj[key] = key === 'lang' ? lang : translate(obj[key]);
        };
        if (name === 'data-opts') {
          fields.base = translate(fields.base);
          if (fields.notes) translateAll(fields.notes);
          for (const group of fields.groups) for (const option of group.values) option.label = translate(option.label);
        } else if (name === 'data-configs') {
          for (const item of fields) {
            item.title = translate(item.title);
            if (item.market) item.market = translate(item.market);
          }
        } else translateAll(fields);
        return name + separator + '"' + esc(JSON.stringify(fields)) + '"';
      }
      const rendered = demo && name === 'href' ? demoLanguageUrl(demo, lang)
        : demo && name === 'hreflang' ? lang
        : name === 'content' && metaLocale ? publicLanguages[lang].openGraph
        : ((name === 'href' && !preventLink) || (name === 'content' && metaUrl)) ? link(value)
        : ((name === 'content' && metaCopy) || textAttributes.has(name) || /^data-scope-(small|medium|large)$/.test(name)) ? translate(value)
        : value;
      if (rendered === value) return original;
      const quote = double === undefined ? "'" : '"';
      return name + separator + quote + esc(rendered) + quote;
    });
  });
}
