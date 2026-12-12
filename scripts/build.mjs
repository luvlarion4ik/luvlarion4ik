import { hasStudioFilm, renderStudioFilm } from "../content/studio-film.mjs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { access, mkdir, readFile, writeFile, readdir, cp } from "node:fs/promises";
import { identity as id, copy, homeCopy, siteBase, languageBases, portalBotLink } from "../content/profile.mjs";
import { renderStudioOffers } from "../content/studio-offers.mjs";
import { renderHomeSolutions } from "../content/home-solutions.mjs";
import { renderHome, renderHomeV3 } from "../content/home.mjs";
import { renderStartPage, startMeta, plans as startPlans } from "../content/start.mjs";
import { seoTeaser, seoRoutes, growthMapSeoMeta, renderGrowthMapSeoPage, growthMapSeoFaq } from "../content/growth-map-seo.mjs";
import { cases, products, contacts } from "../content/work.mjs";
import { projectsCatalogId, projectsDescription, projectsTitle, renderProjects } from "../content/projects.mjs";
import { renderOrientFlow } from "../content/orient-flow.mjs";
import { estimator, serviceRate, startingPrice, starterPackages, renderQuiz, packageStartingPrice } from "../content/pricing.mjs";
import { offerPages, renderOfferPage, renderReadySolutions, solutionsMeta } from "../content/solutions.mjs";
import { site, esc, formatStartingPrice, regionControl, renderCaseFilter, renderCaseDetails, renderCurators, renderProductDetails, renderReferral, renderLegal } from "../content/site.mjs";
import { segments, topics, pageFAQ, renderSegmentPage, renderTopicPage } from "../content/segments.mjs";
import { enterprisePages, renderEnterprisePage, renderServiceMenu } from "../content/enterprise.mjs";
import { hardware } from "../content/shop.mjs";
import { shopModelPath } from "../content/shop-visuals.mjs";
import { auraCopy, auraCover, renderAuraCase } from "../content/aurawatch.mjs";
import { auraExampleImages } from "../content/aurawatch-media.mjs";
import { renderPortalPage, portalState } from "../content/portal.mjs";
import { growthMapAssets, growthMapEnglishMessages, growthMapText, renderGrowthMapPage } from "../content/growth-map.mjs";
import { validateSite, validateSearchOutput } from "./validate-site.mjs";
import { demoLanguageUrl, languageMenu, openGraphLocaleTags, localeAlternates, localeMessage, localeScript, localizeExampleImages, localizePage, publicLanguages, publicUrl, translatedLanguages } from "./site-languages.mjs";

await validateSite(site);
const root=new URL("../",import.meta.url), files={}, icons={};
const preview = process.argv.includes("--preview");
const dist = preview && process.env.DEVLARION_PREVIEW_DIR
  ? pathToFileURL(process.env.DEVLARION_PREVIEW_DIR + "/")
  : new URL("dist/",root);
for(const f of await readdir(new URL("docs/assets/icons/",root))) icons[f.slice(0,-4)]=await readFile(new URL("docs/assets/icons/"+f,root),"utf8");
const bases=languageBases(), asset="/assets/", brand=asset+"brand/";
const siteIcons = [
  `<link rel="icon" type="image/vnd.microsoft.icon" sizes="16x16 32x32 48x48" href="${brand}favicon.ico">`,
  `<link rel="icon" type="image/png" sizes="32x32" href="${brand}favicon-32.png">`,
  `<link rel="icon" type="image/png" sizes="48x48" href="${brand}favicon-48.png">`,
  `<link rel="icon" type="image/svg+xml" sizes="any" href="${brand}favicon.svg">`,
  `<link rel="apple-touch-icon" sizes="180x180" href="${brand}apple-touch-icon.png">`,
  `<link rel="manifest" href="${brand}site.webmanifest">`,
].join("");
const siteRoots = Object.values(bases).map(value => new URL(value));
const link = (label, url, style = "link", goal = "", hrefLang = "") => {
  const target = new URL(url, siteRoots[0]);
  const external = !siteRoots.some(root => target.origin === root.origin);
  return `<a class="${style}" href="${esc(url)}"${goal ? ` data-goal="${esc(goal)}"` : ""}${hrefLang ? ` hreflang="${esc(hrefLang)}"` : ""}>${esc(label)}${external ? ` ${icons.diagonal}` : ""}</a>`;
};
const ribbonSheets = Object.fromEntries(["wide", "compact"].map(size => [
  size, Array.from({length: 15}, (_, page) => `ribbon/${size}-${String(page).padStart(2, "0")}.webp`),
]));
const versionedAssets = await Promise.all([
  "video/compute-loop.mp4", "video/compute-loop-sm.mp4", "video/compute-loop.jpg",
  "offer-details.css", "studio-film.css", "studio-film.js", "films/chip-sm.mp4", "films/web-sm.mp4", "films/web.mp4", "films/web.webp", "films/keys.mp4", "films/keys.webp", "films/chip.mp4", "films/chip.webp",
  "theme.js", "start.js", "package-builder.js", "v2.js", "v3.js", "v2.css", "brand/fonts.css", "studio.js", "currency.js", "commercial.js", "devlarion-logo.js", "solutions.js", "quiz.js", "payback.js", "portal.js", "shop.js", "shop.css", "shop/copper.webp", "shop/copper.mp4", "viewer3d.js",
  "brand/favicon.ico", "brand/favicon.svg", "brand/favicon-32.png", "brand/favicon-48.png", "brand/apple-touch-icon.png",
  "brand/logo-horizontal-copper-light.svg", "brand/logo-horizontal-copper.svg", "brand/og-ru.png", "brand/og-en.png",
  "products/city-integration.svg", "products/cognivue-attention.svg", "products/axenta-tutor.svg", "growth-map/growth-flow.svg",
  "aurawatch/gallery.js", "aurawatch/orb.js",
  "home-showcase.js", "home-logo3d.js", "home-orbit.js", "home-case-reel.js", "home-solutions.css", "ribbon/ribbon-renderer.js", "ribbon/copper-scene.bin",
  "home-copper-loop.webp", "home-copper-loop-small.webp", "ribbon/overview-wide.webp", "ribbon/overview-compact.webp", ...ribbonSheets.wide, ...ribbonSheets.compact, "studio-offers.css", "case-next.css",
  "projects.js", "projects-scene.js", "projects-opening.js", "project-transition.css", "orient-flow.css",
  "project-scene-sky.webp", "project-scene-sky-small.webp",
  "project-scene-airpods-pro.webp", "project-scene-dji-mic.webp", "project-scene-dgx-spark.webp",
  "project-scene-rtx.webp", "project-scene-macbook.webp",
  "exchange-rates.json", "compute.css", "growth-map/growth-map.css", "growth-map/gm-locations.css", ...growthMapAssets,
].map(async name => {
  const bytes = await readFile(new URL("docs/assets/" + name, root));
  return [name, createHash("sha256").update(bytes).digest("hex").slice(0, 10)];
}));
const assetVersions = new Map(versionedAssets);
const ribbonUrls = Object.fromEntries(Object.entries(ribbonSheets).map(([size, names]) => [
  size, names.map(name => asset + name + "?v=" + assetVersions.get(name)).join(" "),
]));
// Discover the correct poster while the first screen is being parsed.
const ribbonPreload = `<script data-ribbon-preload data-wide="${asset}ribbon/overview-wide.webp" data-compact="${asset}ribbon/overview-compact.webp" data-poster-wide="${asset}home-copper-loop.webp" data-poster-compact="${asset}home-copper-loop-small.webp">(() => {
  const net = navigator.connection;
  if ((location.hash && location.hash !== '#top') || matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)').matches ||
      net?.saveData || ['slow-2g', '2g'].includes(net?.effectiveType)) return;
  const urls = document.currentScript.dataset;
  const compact = matchMedia('(max-width: 700px), (max-width: 950px) and (orientation: portrait)').matches;
  // Only the poster is on the critical path. The 3D data and the fallback sheets
  // load afterwards, so they never compete with the first paint.
  const hint = document.createElement('link');
  hint.rel = 'preload';
  hint.as = 'image';
  hint.fetchPriority = 'high';
  hint.href = compact ? urls.posterCompact : urls.posterWide;
  document.head.append(hint);
})();</script>`;
const growthMapPricing = Object.fromEntries(Object.entries(estimator).map(([id, tiers]) => [
  id, Object.fromEntries(Object.keys(tiers).map(tier => [tier, serviceRate(id, tier, site.pricing)]))
]));
const growthMapRates = JSON.parse(await readFile(new URL("docs/assets/exchange-rates.json",root),"utf8")).rates;
const readAsset = name => readFile(new URL("docs/assets/"+name,root),"utf8");
const hardwareImages = new Set(hardware.map(item => {
  const path = shopModelPath(item.id);
  if (!path) throw new Error("Missing catalogue render for " + item.id);
  return path;
}));
await Promise.all([...hardwareImages].map(path => access(new URL("docs/assets/" + path, root))));
const themeScript = await readAsset("theme.js");
const styleGroups = {
  common: [],
  home: ["quiz.css","home.css","cases.css"],
  case: ["home.css","cases.css"],
  projects: ["projects.css"],
  aurawatch: ["home.css", "cases.css", "aurawatch/case.css", "aurawatch/media.css", "aurawatch/orb.css"],
  picker: ["home.css"],
  portal: ["portal.css"],
};
const commonStyles = await Promise.all(["brand/fonts.css","portfolio.css","commercial.css","solutions.css"].map(readAsset));
commonStyles[0] = commonStyles[0].replaceAll("url(fonts/","url(brand/fonts/");
const finalStyles = await Promise.all(["brand-logo.css","v2.css","commands.css"].map(readAsset));
const homeStyles = await Promise.all(["package-builder.css", "home-showcase.css", "home-orbit.css", "home-case-reel.css"].map(readAsset));
// Dependency-free CSS squeeze: drops comments and layout whitespace, leaves strings and url() untouched.
const minifyCss = css => css.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\([^)]*\))/).map((part, i) => i % 2 ? part : part
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ")
  .replace(/ ?([{};,>]) ?/g, "$1").replace(/;}/g, "}")).join("").trim();
const styleLinks = Object.fromEntries(await Promise.all(Object.entries(styleGroups).map(async ([group,extras]) => {
  const payload = minifyCss([...commonStyles,...await Promise.all(extras.map(readAsset)),...finalStyles, ...(group === "home" ? homeStyles : [])].join("\n"));
  const name = "page-" + group + ".css";
  const version = createHash("sha256").update(payload).digest("hex").slice(0,10);
  files["docs/assets/"+name] = payload;
  return [group,`<link rel="stylesheet" href="${asset}${name}?v=${version}">`];
})));
const caseRoute = project => "work/" + project.id + "/";
const projectsRoute = "projects/";
const demoSites = cases.en.filter(project => project.concept).map(project => project.href);
const localizedExamples = new Set([
  ...cases.en.flatMap(project => [project.image, project.mobile, project.gallery?.image, project.image.replace(".webp", "-share.jpg")].filter(Boolean)),
  "work/orient-compact.webp", "products/city-integration.svg", "products/cognivue-attention.svg", "products/axenta-tutor.svg",
  "brand/og.png", ...auraExampleImages,
]);
const audiencePages = [...segments,...topics,...enterprisePages];
const routes = ["", "start/", ...seoRoutes, "links/", projectsRoute, "aurawatch/", "privacy/", "licenses/", "solutions/", "cabinet/", "growth-map/", ...Object.keys(offerPages), ...audiencePages.map(page=>page.route), ...cases.ru.map(caseRoute)];
const url=(l,r="")=>bases[l]+r;
const htmlAlternates = route => localeAlternates(bases, route).map(([locale, href]) =>
  `<link rel="alternate" hreflang="${locale}" href="${esc(href)}">`
).join("");
const noindexRoutes = new Set(["404.html", "cabinet/"]);
const organizationId = url("ru", "#org");
const founderId = url("ru", "#founder");
const organization = {
  "@type": "Organization", "@id": organizationId, name: id.brand, url: url("ru"),
  logo: url("ru", "assets/brand/icon-512.png"), founder: {"@id": founderId},
  contactPoint: {"@type": "ContactPoint", contactType: "sales", url: id.telegram, availableLanguage: ["ru", "en"]}
};
const founder = {
  "@type": "Person", "@id": founderId, name: id.founder.ru, alternateName: id.founder.en,
  sameAs: [id.telegram, id.github, id.threads]
};
const pic=(file,alt,size)=>`<img loading="lazy" width="${size[0]}" height="${size[1]}" src="${asset+file}" alt="${esc(alt)}">`;
for(const lang of ["ru","en"]){
 const base=bases[lang];
 const ru=lang==="ru", other=ru?"en":"ru", t=copy[lang], l=(a,b)=>ru?a:b, home=url(lang), person=id.founder[lang];
 const tg = link(t.cta, id.telegram, "button", "telegram");
 const betaLabel = l("Подать заявку в бету", "Apply for private beta");
 const betaUrl = id.telegram + "?text=" + encodeURIComponent(l("Хочу участвовать в закрытой бете AuraWatch.", "I'd like to join the AuraWatch closed beta."));
 const beta = link(betaLabel, betaUrl, "button", "beta");
 const work = cases[lang].map(project => {
   const override = site.caseOverrides[project.id]?.[lang];
   return override ? { ...project, ...override } : project;
 });
 const lab = products[lang];
 const socials = [
   ["Telegram", id.telegram, "telegram", "telegram"],
   [l("Почта", "Email"), "mailto:" + contacts.email, "mail", "mail"],
   ["Threads", id.threads, "threads", "threads"],
   ["GitHub", id.github, "github", "github"],
 ];
 const channelSlot='<span data-channel hidden></span>';
 const social = `<div class="social social--icons">${channelSlot}${socials.map(([label, href, goal, icon]) =>
   `<a class="social-icon" href="${esc(href)}" aria-label="${label}" title="${label}" data-goal="${goal}"><span aria-hidden="true">${icons[icon]}</span></a>`
 ).join("")}</div>`;
 const shareLabel = l("Поделиться", "Share");
 const shareButton = (anchor = "", classes = "share-control", icon = false) => `<button type="button" class="${classes}" data-share data-share-anchor="${esc(anchor)}" ${icon ? `aria-label="${shareLabel}" title="${shareLabel}"` : ""}>${icon ? icons.share : shareLabel}</button>`;
 const shareDialog = `<dialog id="share-options" class="share-actions" aria-labelledby="share-title">
   <form method="dialog"><button aria-label="${l("Закрыть", "Close")}">×</button></form>
   <h2 id="share-title">${shareLabel}</h2>
   <button type="button" class="share-copy" data-share-copy>${l("Скопировать ссылку", "Copy link")}</button>
   <div class="actions"><a data-share-telegram>Telegram</a><a data-share-vk>VK</a><a data-share-email>${l("Почта", "Email")}</a></div>
   <label hidden>${l("Ссылка", "Link")}<input readonly data-share-field></label>
   <p role="status" data-share-status></p>
 </dialog>`;
 const contactTitle = l("Контакты", "Contacts");
 const contactUrl = home + "links/";
 const projectsLabel = l("Проекты", "Projects");
 const projectsUrl = home + projectsRoute;
 const navRest = route => [
   ["start/", l("Сайт и бот за 12 990 ₽", "Website + bot")],
   ["growth-map/", l("Карта роста", "Growth Map")],
   [projectsRoute, projectsLabel],
   ["shop/", l("Магазин", "Shop")],
 ].map(([target, label]) => `<a href="${home}${target}"${route === target ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("");
 const homeLabel = l("Devlarion — главная", "Devlarion — home");
 const headerLogo = `<a class="wordmark" href="${home}" aria-label="${homeLabel}">
   <devlarion-logo variant="full" height="33" aria-hidden="true"></devlarion-logo>
   <img class="wordmark-fallback" src="${brand}logo-horizontal-copper-light.svg" alt="" width="235" height="52">
 </a>`;
 const footerLogo = `<a class="dl-footer-mark" href="${home}" aria-label="${homeLabel}">
   <devlarion-logo variant="mark" height="48" view aria-hidden="true"></devlarion-logo>
   <img src="${brand}mark.svg" alt="" width="50" height="52">
   <span class="dl-footer-word" aria-hidden="true">${Array.from("evlarion", (letter, index) => `<span style="--i:${index}">${letter}</span>`).join("")}</span>
 </a>`;
 const studioSite=siteBase(process.env.DEVLARION_STUDIO_URL || "https://studio.devlarion.ru/");
 const studioLang = new URL(studioSite).hostname === "studio.devlarion.ru" ? "ru" : "";
 const studioLabel = l("Конструктор «Сборка»", studioLang === "ru" ? "Sborka site builder (Russian)" : "Sborka site builder");
 const studioLink = link(studioLabel, studioSite, "link", "studio", studioLang);
 const botLink = portalBotLink(lang);
 const botLabel = l("Бот Devlarion","Devlarion bot");
 const primaryCommands = [
   [home + "services/", l("Все услуги", "All services")],
   [projectsUrl, projectsLabel],
   [home + "shop/", l("Магазин", "Shop")],
   [home + "growth-map/", l("Карта роста", "Growth Map")],
 ];
 const commandLinks = [
   [home + "solutions/", solutionsMeta[lang].title],
   [home + "private-ai/", l("Корпоративный ИИ", "Enterprise AI")],
   [home + "cabinet/", l("Кабинет", "Client portal")],
   [home + "#quiz", t.estimate],
 ];
 const commands = alternate => `<dialog id="commands" aria-labelledby="commands-title">
   <div class="commands-head">
     <h2 id="commands-title">${l("Меню", "Menu")}</h2>
     <form method="dialog"><button type="submit" aria-label="${l("Закрыть", "Close")}">×</button></form>
   </div>
   <nav class="commands-nav" aria-label="${l("Разделы сайта", "Site sections")}">
     <div class="commands-scroll">
       <ul class="commands-main">
         ${primaryCommands.map(([href,label]) => `<li><a href="${esc(href)}">${esc(label)}<span aria-hidden="true">→</span></a></li>`).join("")}
       </ul>
       <ul class="commands-priority" aria-label="${l("Запуск проекта", "Start a project")}">
         <li><a href="${home}start/#order" data-goal="start_menu"><span><strong>${l("Сайт и Telegram-бот", "Website and Telegram bot")}</strong><small>${l("Собрать заказ", "Build your order")}</small></span><b aria-hidden="true">→</b></a></li>
         <li><a href="${home}enterprise/" data-goal="enterprise_menu"><span><strong>${l("Проект для компании", "Enterprise project")}</strong><small>${l("ИИ, интеграции и инфраструктура", "AI, integrations and infrastructure")}</small></span><b aria-hidden="true">→</b></a></li>
       </ul>
       <details class="commands-more">
       <summary>${l("Другие разделы", "More sections")}</summary>
       <ul class="commands-links">
         ${commandLinks.map(([href,label]) => `<li>${link(label,href,"commands-link")}</li>`).join("")}
         <li><a class="commands-link" href="${botLink}" data-goal="bot">${botLabel}</a></li>
         <li>${link(studioLabel, studioSite, "commands-link", "studio", studioLang)}</li>
       </ul>
       </details>
     </div>
     <div class="commands-foot">
       <div class="commands-settings" role="group" aria-label="${l("Язык и настройки", "Language and preferences")}">
         <a href="${alternate}" hreflang="${other}" lang="${other}">${ru ? "English" : "Русский"}</a>
         <button type="button" class="select-theme">${l("Тема", "Theme")}</button>
         ${shareButton("", "commands-share")}
       </div>
       ${link(t.cta,contactUrl,"button commands-contact","contact_open")}
     </div>
   </nav>
 </dialog>`;
 const themeNames=l(["Авто","Медь","Небо","Тёмная"],["Auto","Copper","Sky","Midnight"]);
 const themeLabel=l("Цветовая тема","Colour theme");
 const themes=`<div class="theme-picker" hidden>
   <button type="button" id="theme" aria-label="${themeLabel}" title="${themeLabel}" aria-expanded="false" aria-controls="theme-choices">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><g class="theme-sun"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"></path></g><path class="theme-moon" d="M20.5 14A8.8 8.8 0 0 1 10 3.5 8.8 8.8 0 1 0 20.5 14Z"></path></svg>
   </button>
   <div id="theme-choices" hidden><fieldset><legend>${themeLabel}</legend>${["auto","copper","sky","midnight"].map((v,i)=>`<label><input type="radio" name="theme-choice" value="${v}"><span>${themeNames[i]}</span></label>`).join("")}</fieldset></div>
 </div>`;
 const mapLabel = growthMapText(lang, "intro.eyebrow");
 const footLinks=[[l("Услуги","Services"),home+"services/"],[projectsLabel,projectsUrl],[l("Процесс","Process"),home+"#process"],[l("Рассчитать проект","Estimate"),home+"#quiz"]];
 const foot = route => `<footer class="foot"><div class="wrap"><div class="foot-grid">
   <div>${headerLogo}<p>${t.intro}</p></div>
   <div><h2>${l("Разделы","Sections")}</h2><ul>${footLinks.map(([a,b])=>`<li><a href="${b}">${a}</a></li>`).join("")}</ul></div>
   <div><h2>${l("Сервисы","Services")}</h2><ul><li><a href="${home}start/">${l("Готовый сайт с ботом","Ready website and bot")}</a></li><li><a href="${home}growth-map/">${esc(mapLabel)}</a></li><li><a href="${home}shop/">${l("Магазин","Shop")}</a></li><li><a href="${home}cabinet/">${l("Кабинет","Client portal")}</a></li><li>${studioLink}</li></ul></div>
   <div><h2>${l("Связь","Contact")}</h2><ul><li><a href="${id.telegram}" data-goal="telegram">${l("Илья в Telegram", "Ilia on Telegram")}</a></li><li><a href="${botLink}" data-goal="bot">${botLabel}</a></li><li><a href="${id.threads}" data-goal="threads">Threads</a></li><li><a href="mailto:${contacts.email}" data-goal="mail">${contacts.email}</a></li></ul>${social}</div>
  </div>
  <div class="foot-word" aria-hidden="true"><span>Devlarion</span></div>
  <div class="foot-fine"><span>© 2026 Devlarion · ${renderLegal(lang)}</span><span><a href="${home}privacy/">${l("Конфиденциальность","Privacy")}</a> · <a href="${home}licenses/">${l("Лицензии","Licences")}</a> · <a href="${url(other,route)}">${ru?"English · devlarion.com":"Русский · devlarion.ru"}</a></span>
   <span><button hidden data-preferences>${l("Настройки аналитики","Analytics preferences")}</button> ${shareButton()}</span></div></div></footer>`;
 const mobileBar=route=>["","start/","links/","growth-map/","cabinet/","shop/","404.html"].includes(route)?"":`<aside class="mobilebar" aria-label="${l("Контакты","Contacts")}">${route==="aurawatch/"?beta:tg}</aside>`;
 const section=(key,title,content,cls="")=>`<section id="${key}" class="section wrap ${cls}"><h2>${title}</h2>${content}</section>`;
 const aura = auraCopy[lang];
 const caseAssets = asset;
 const portalConfig = process.env.DEVLARION_PORTAL_URL ? { ...site.portal, url: process.env.DEVLARION_PORTAL_URL } : site.portal;
 const portalIntro=l("Заявка, смета, версии работы, счета и поддержка в личном кабинете Devlarion.","Your request, estimate, work versions, invoices and support in the Devlarion client portal.");
 const productPreviews = {
   city: {
     file: "city-integration.svg",
     title: l("Интеграция городской услуги", "Connecting a public service"),
     caption: l("Пример обмена данными с государственной платформой.", "An example of sharing data with a public-sector platform."),
   },
   cognivue: {
     file: "cognivue-attention.svg",
     title: l("Пример карты внимания", "Example attention map"),
     caption: l("Видно, какие элементы макета замечают первыми.", "See which parts of a design attract attention first."),
   },
   axenta: {
     file: "axenta-tutor.svg",
     title: l("Разбор задания по фото", "Working through a photographed problem"),
     caption: l("От записи в тетради к решению уравнения по шагам.", "From a handwritten problem to a step-by-step solution."),
     alt: l("Уравнение 2x + 4 = 10. После двух шагов x = 3.", "The equation 2x + 4 = 10. The two-step solution gives x = 3."),
   },
 };
 const renderProductPreview = key => {
   const preview = productPreviews[key];
   if (!preview) return "";
   return `<figure class="product-preview product-preview--${key}">
     <img src="${asset}products/${preview.file}" width="480" height="300" alt="${esc(preview.alt ?? "")}" loading="lazy" decoding="async">
     <figcaption><strong>${preview.title}</strong><span>${preview.caption}</span></figcaption>
   </figure>`;
 };
 const productCards = lab.map(product => `<article class="${product.preview ? "product-card" : "product-lead"}">
   ${product.name === 'Larion Keyway' ? renderStudioFilm(lang, '', asset) : ''}
   <div class="product-copy"><small>${esc(product.status)}</small><h3>${esc(product.name)}</h3><p>${esc(product.summary)}</p></div>
   ${renderProductPreview(product.preview)}
   ${renderProductDetails(lang,product.details)}
   ${product.links.length ? `<div class="product-links">${product.links.map(item => link(item.label,item.href)).join("")}</div>` : ""}
 </article>`).join("");
 const parts = renderHome({ lang, icons, asset, home, work, caseRoute });
 const demoBadge = project => project.concept ? `<small class="demo-badge">${l("Демо-данные","Demo data")}</small>` : "";
 const caseCover = (project, href) => `<a class="case-cover editorial-cover" href="${esc(href)}" aria-label="${esc(project.name)}">
   ${pic(project.image, project.alt, project.size)}
 </a>`;
 const caseTerms = project => `<dl>
   <dt>${l("Задача","Brief")}</dt><dd>${esc(project.task)}</dd>
   <dt>${l("Решение","Build")}</dt><dd>${esc(project.solution)}</dd>
 </dl>`;
 const renderCases = items => items.map(project => {
   const people = (project.curators ?? []).map(curator => curator.person).join(" ");
   const details = home + caseRoute(project);
   const featured = project.id === "orient-logic" || project.id === "kitchens";
   const reverse = project.id === "kitchens";
   return `<article class="case exhibit${featured ? " exhibit-featured" : ""}${reverse ? " exhibit-reverse" : ""}" id="${esc(project.id)}" data-case-people="${esc(people)}">
     ${project.id === "orient-logic" ? parts.project : caseCover(project,details)}
     <div class="exhibit-copy"><div><small>${esc(project.type)}</small> ${demoBadge(project)}</div>
       <h3>${esc(project.name)}</h3><p>${esc(project.result)}</p>
       ${project.demoNote ? `<p class="demo-note">${esc(project.demoNote)}</p>` : ""}
       <details><summary>${l("Задача и решение","Project details")}</summary>${caseTerms(project)}</details>
       ${renderCaseDetails(lang,project)}${renderCurators(lang,project)}
       <div class="exhibit-foot">${link(project.concept ? l("Открыть демо","Open demo") : l("Читать кейс","Read case study"),details)}${shareButton(project.id)}</div>
     </div></article>`;
 }).join("");
 const caseHTML = renderCaseFilter(lang,work) + [
   [l("Клиентские проекты", "Client projects"), work.filter(project => !project.concept)],
   [l("Демонстрационные проекты", "Demo projects"), work.filter(project => project.concept)]
 ].map(([title, items]) => `<div data-case-group><h3 class="work-subheading">${title}</h3><div class="work-gallery">${renderCases(items)}</div></div>`).join("");

 const casePages = Object.fromEntries(work.map(project => {
   const gallery = project.gallery;
   const supportingShot = gallery ? `<figure class="case-gallery-frame">${pic(gallery.image,gallery.alt,gallery.size)}<figcaption>${l("Галерея и переход в MAX","Gallery and MAX entry point")}</figcaption></figure>` : "";
   const idx = work.indexOf(project), next = work[(idx + 1) % work.length];
   const stackList = Object.values(project.stack ?? {}).flat().slice(0, 6);
   return [caseRoute(project), `<article class="wrap sub case-detail" data-cv="3" data-project-intro="case">
     <nav class="cd-back" aria-label="${l("Навигация","Navigation")}"><a href="${projectsUrl}#${projectsCatalogId}">${l("← Все проекты","← All projects")}</a><span>${idx + 1} / ${work.length}</span></nav>
     <div class="cd-head" data-project-intro-header>
       <div class="cd-kicker"><small>${esc(project.type)}</small> ${demoBadge(project)}</div>
       <h1>${esc(project.name)}</h1><p class="intro">${esc(project.result)}</p>
       ${project.demoNote ? `<p class="demo-note">${esc(project.demoNote)}</p>` : ""}
       <div class="actions">${link(project.concept
         ? l("Открыть сайт демо", "Open demo website")
         : l("Открыть сайт проекта", project.hrefLang === "ru" ? "Open the project website (Russian)" : "Open the project website"),
         !ru && project.concept ? demoLanguageUrl(project.href, lang) : project.href,
         "button", "", !ru && project.concept ? lang : project.hrefLang)}${shareButton()}</div>
     </div>
     <figure class="case-device-pair editorial-cover" data-project-cover="${esc(project.id)}">
      ${pic(project.image, project.alt, project.size)}
      ${pic(project.mobile, l("Версия интерфейса для телефона", "Mobile interface"), [390, 844])}
     </figure>
     <section class="cd-story">
       <div><h2>${l("Задача","Brief")}</h2><p>${esc(project.task)}</p></div>
       <div><h2>${l("Решение","Build")}</h2><p>${esc(project.solution)}</p></div>
       ${stackList.length ? `<ul class="cd-stack" aria-label="${l("Технологии","Stack")}">${stackList.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
     </section>
     ${project.id === "orient-logic" ? renderOrientFlow(lang, asset) : ""}
     ${renderCaseDetails(lang,project)}${supportingShot}
     <div class="actions">
       ${link(offerPages["website/"][lang].title, home + "website/", "link", "case_website")}
       ${project.id === "kitchens" ? link(offerPages["telegram-bot/"][lang].title, home + "telegram-bot/", "link", "case_bot") : ""}
       ${project.id === "orient-logic" ? link(offerPages["ai-assistant/"][lang].title, home + "ai-assistant/", "link", "case_assistant") : ""}
     </div>
     <a class="cd-next cd-next-preview" href="${home}${caseRoute(next)}">
       <div class="cd-next-image"><img src="${asset}${esc(next.gallery?.image ?? next.image)}" width="${next.size[0]}" height="${next.size[1]}" alt="" loading="lazy" decoding="async"></div>
       <div class="cd-next-copy"><small>${l("Следующий проект","Next project")}</small><strong>${esc(next.name)}</strong></div><i aria-hidden="true">↗</i>
     </a>
   </article>`];
 }));

 const packages = starterPackages(lang,site.pricing);
 const front = homeCopy[lang];
 const segmentPicker = `<div class="segment-picker" aria-label="${esc(front.audience)}">${segments.map(segment => {
   const { label, card } = segment[lang];
   const rubles = packageStartingPrice(segment.starting, site.pricing);
   const prefix = segment.route === "enterprise/" ? l("пилот от","pilot from") : l("от","from");
   return `<a class="segment-card" href="${home}${segment.route}" data-segment="${segment.route.slice(0,-1)}">
     <span class="service-mark" aria-hidden="true">${icons[segment.icon]}</span>
     <div>
       <small class="segment-visited" hidden>${front.visited}</small>
       <strong class="segment-label">${esc(label)}</strong>
       <p>${esc(card)}</p>
       ${rubles === null ? "" : `<span class="segment-price" data-region-price-row>${prefix} <span data-region-price="${rubles}">${formatStartingPrice(rubles,lang)}</span></span>`}
       <span class="segment-action">${front.segmentAction} <span aria-hidden="true">→</span></span>
     </div>
   </a>`;
 }).join("")}</div>`;
 const processSection = section("process", t.process, `<p class="intro" id="about">${l("Работаем по договору с ИП.", "We work under a contract with a sole proprietor.")}</p><ol class="steps">${t.steps.map(([title, text]) =>
   `<li><h3>${title}</h3><p>${text}</p></li>`
 ).join("")}</ol>`);
 const briefTopics = [
   ["custom", l("Разработка на заказ", "Custom development")],
   ["enterprise", l("Корпоративный ИИ и интеграции", "Enterprise AI and integrations")],
   ["equipment", l("Оборудование и мощности", "Equipment and compute")],
   ["partnership", l("Процент от прибыли", "Profit sharing")],
   ["other", l("Другая задача", "Something else")],
 ];
 const contactPage = `<div class="contact-page">
   <div class="wrap contact-hero studio-contact-grid">
     <div>
       <h1>${l("Обсудим ваш проект", "Let’s discuss your project")}</h1>
       <p class="intro">${l("Илья Ларионов ведёт первый разговор о проекте. Расскажите, что хотите запустить или изменить.", "Ilia Larionov handles the first project conversation. Tell him what you want to launch or improve.")}</p>
       <div class="contact-channels">
         ${channelSlot}
         ${socials.map(([label, href, goal, icon]) => `<a class="contact-channel" href="${esc(href)}" data-goal="${goal}">
           ${icons[icon]}<span>${esc(goal === "telegram" ? l("Написать Илье", "Message Ilia") : label)}</span>${icons.diagonal}
         </a>`).join("")}
         <a class="contact-channel" href="${botLink}" data-goal="bot">${icons.bot}<span>${botLabel}</span>${icons.diagonal}</a>
       </div>
       <div class="actions contact-shortcuts">
         ${link(l("Выбрать готовый пакет", "Choose a ready package"), home + "start/")}
         ${link(t.estimate, home + "#quiz")}
       </div>
     </div>
     <section id="brief" class="contact-brief ym-hide-content" aria-labelledby="brief-title">
       <h2 id="brief-title">${l("Короткий бриф", "Project brief")}</h2>
       <form data-tg-form="${esc(id.telegram)}" hidden>
         <label for="contact-topic">${l("Тип проекта", "Project type")}</label>
         <select id="contact-topic" name="topic">${briefTopics.map(([key, label]) => `<option value="${key}">${esc(label)}</option>`).join("")}</select>
         <label for="contact-brief">${l("Что должно измениться", "What do you want to change?")}</label>
         <textarea id="contact-brief" name="brief" rows="5" required minlength="12" maxlength="1200" aria-describedby="contact-hint"></textarea>
         <p id="contact-hint" aria-live="polite">
           <span data-standard-hint>${l("Укажите, как устроен процесс сейчас и какой результат нужен.", "Describe how the process works today and the outcome you need.")}</span>
           <span data-partnership-hint hidden>${l("Какой процесс хотите улучшить и как оцените результат? Для начала достаточно примера без финансовых данных.", "Which process would you improve and how would you measure success? An example without financial details is enough for now.")}</span>
         </p>
         <button class="button" type="submit" data-goal="project_brief">${l("Открыть черновик в Telegram", "Open draft in Telegram")}</button>
         <p>${l("Вы проверите текст перед отправкой.", "Review the message before sending it.")}</p>
       </form>
       <noscript>${tg}</noscript>
     </section>
   </div>
   ${processSection}
   ${section("contact-links", l("Услуги и работы", "Services and work"), `<div class="actions">
     ${link(t.cases, home + "#work", "ghost")}
     ${segments.map(page => link(page[lang].label, home + page.route, "ghost")).join("")}
   </div>`)}
 </div>`;
 const paths = [
   ["small-business", "services/", l("Разработка на заказ", "Custom development"), l("Сайты, приложения и интеграции для ваших процессов. Состав и бюджет согласуем после обсуждения задачи.", "Websites, apps and integrations built around your workflow. We agree the scope and budget after discussing the project.")],
   ["ready", "start/", l("Готовые решения", "Ready packages"), l("Сайт и Telegram-бот с фиксированным составом от " + formatStartingPrice(startPlans[0].price, lang) + ".", "A website and Telegram bot with a defined scope, from " + formatStartingPrice(startPlans[0].price, lang) + ".")],
   ["companies", "private-ai/", l("Корпоративный ИИ", "Enterprise AI"), l("Пилоты, работа с документами и модели в контуре компании.", "Pilots, document workflows and models deployed in your own environment.")],
   ["equipment", "shop/", l("Оборудование и мощности", "Equipment and compute"), l("Серверы, рабочие станции и аренда GPU. Подберём конфигурацию под нагрузку.", "Servers, workstations and GPU rental sized for your workload.")],
 ];
 const directions = `<div id="services" class="commercial-paths">${section("service-directions", l("Чем мы занимаемся", "What we do"), `
   <ul class="commercial-path-list">${paths.map(([key, route, label, description]) => `
     <li id="${key}"><a href="${home}${route}"><strong>${esc(label)}</strong><span>${esc(description)}</span><b aria-hidden="true">↗</b></a></li>`).join("")}</ul>
   <nav class="commercial-resources" aria-label="${l("Инструменты и услуги", "Tools and services")}">
     ${link(t.estimate, "#quiz")}
     ${link(l("Карта роста", "Growth Map"), home + "growth-map/")}
     ${studioLink}
     ${link(l("Отраслевые сценарии", "Industry workflows"), home + "scenarios/")}
   </nav>`)}</div>`;
 const buyingPaths = `<nav class="wrap buying-paths" aria-label="${l("Варианты запуска", "Ways to start")}">
   <a class="buying-path-visual buying-path-ready" href="${home}start/#plans" data-goal="start_home"><span><strong>${l("Сравнить тарифы", "Compare packages")}</strong>
     <small>${l("Состав и примеры оформления", "What’s included and design examples")}</small></span><span aria-hidden="true">→</span></a>
   <a class="buying-path-visual" href="${home}enterprise/" data-goal="enterprise_home"><span><strong>${l("Проект для компании", "Enterprise projects")}</strong>
     <small>${l("Пилот, интеграции и развёртывание на ваших серверах", "Pilots, integrations and deployment on your servers")}</small></span><span aria-hidden="true">→</span></a>
 </nav>`;
 const v3 = renderHomeV3({ lang, asset, home, work, caseRoute, ribbonUrls, steps: t.steps, teaser: seoTeaser(lang), botLink: "https://t.me/devlarion_ai?start=map_" + lang });
 const homeHTML = `${v3.hero}
 ${v3.workSec}
 ${renderStudioOffers(lang, { home, tg: id.telegram, title: l("Форматы и цены", "Formats and pricing") })}
 ${v3.pack}
 ${directions}
 ${section("products", t.products, `<div class="lab product-list"><article class="product-lead">
   <a class="aura-cover" href="${home}aurawatch/" tabindex="-1" aria-hidden="true"><img src="${asset}aurawatch/media/cover.jpg" width="1200" height="630" alt="" loading="lazy" decoding="async"></a>
   <div class="product-copy"><small>watchOS / iOS</small><h3>AuraWatch</h3><p>${esc(aura.card)}</p></div>
   <div class="product-links">${link(l("Читать кейс","Read the case study"),home+"aurawatch/","link")}</div>
 </article>${productCards}</div>`)}
 ${renderHomeSolutions({ lang, home })}
 ${parts.sys}
 ${v3.timeline}
 ${v3.gm}
 ${v3.bot}
 ${section("quiz", t.estimate, renderQuiz(lang,id.telegram,site.pricing,portalConfig)+renderReferral(lang,id.telegram))}
 ${section("faq", t.faq, t.faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join(""))}
 <section id="contact" class="book"><div><h2>${l("Расскажите о задаче", "Tell us about the task")}</h2><p>${t.close}</p>${social}</div>
   <form class="book-form" data-brief-form action="${esc(id.telegram)}" method="get" target="_blank" rel="noopener"><label>${l("Что нужно сделать", "What needs doing")}<textarea name="text" required placeholder="${l("Например: заявки приходят в WhatsApp и теряются, хочу бота и таблицу", "For example: enquiries arrive in WhatsApp and get lost, I want a bot and a spreadsheet")}"></textarea></label>
     <button class="button" type="submit" data-goal="telegram">${l("Продолжить в Telegram", "Continue in Telegram")}</button>
     <p>${l("Откроется Telegram с этим текстом. Отправляете вы сами. Илья отвечает в течение рабочего дня.", "Telegram opens with this text. You send it yourself. Ilia replies within a working day.")}</p></form></section>`;
 const privacy=l("Конфиденциальность","Privacy");
 const hosting = l("Сайт размещён на сервере Devlarion в России.", "Devlarion hosts this site on its own server.");
 const privacyText=l(["На этом сайте","Калькулятор обрабатывает ответы в вашем браузере. Настройки темы и валюты сохраняются в браузере. При необходимости браузер запрашивает справочные курсы у Frankfurter. "+hosting+" Для доставки страниц хостинг обрабатывает технические сведения о соединении.","Переход в Telegram","Бриф и расчёт открывают Telegram с черновиком. В бриф попадают только выбранный тип проекта и введённый текст. В расчёт могут попасть выбранные услуги, регион и реферальный код. Вы решаете, отправлять ли сообщение.","Аналитика","Счётчик Яндекс Метрики и запись сеансов отключены. По вопросам обработки данных напишите основателю."],["On this site","The estimator processes answers in your browser. Theme and currency preferences are saved in your browser. When needed, your browser requests reference rates from Frankfurter. "+hosting+" The host processes technical connection information to serve the pages.","Opening Telegram","The brief and estimator open a Telegram draft. A brief contains the project type and text you enter. An estimate can contain selected services, region and any referral code. You decide whether to send it.","Analytics","Yandex Metrica and session recording are disabled. Contact the founder with questions about data handling."]);
 privacyText.push(l("Карта роста", "Growth Map"), l(
   "Карта роста хранит бриф и схемы в вашем браузере. Если вы включите ИИ-разбор, Devlarion передаёт сервису CLODEX ответы брифа без названия и контактов и рассчитанные показатели. Показатели точек и кампаний передаются без их названий. Если вы отдельно разрешите ИИ разобрать текстовое описание, сервис получит введённый текст целиком. Уберите из него имена и контакты перед отправкой.",
   "The Growth Map stores your brief and maps in your browser. If you opt in to AI review, Devlarion sends brief answers without the business name or contact details and calculated figures to CLODEX. Location and campaign figures are sent without their names. If you separately opt in to AI parsing, the service receives your full text. Remove names and contact details before sending."
 ));
 privacyText.push(l("Оформление заказа", "Placing an order"), l(
   "При оформлении заказа Devlarion получает ваше имя, название компании, контакт для связи, электронную почту, примечание и выбранные услуги. Мы сохраняем заказ, чтобы подготовить смету, организовать оплату и связаться с вами. Студия может получить уведомление о заказе в Telegram. При онлайн-оплате платёжному сервису передаются номер и сумма заказа, а при оформлении чека также электронная почта. По вопросам о ваших данных напишите студии по ссылке ниже.",
   "When you place an order, Devlarion receives your name, business name, contact details, email address, notes and selected services. We store the order to prepare a quote, arrange payment and follow up with you. The studio can receive an order notification in Telegram. For online payment, the payment provider receives the order reference and amount. If a receipt is issued, the provider also receives your email address. You can contact the studio about your data using the email link below."
 ));
 const auBody = renderAuraCase(lang, {
   asset: caseAssets, beta, contact: link(t.cta,id.telegram,"link","telegram"), share: shareButton(),
   back: `<nav class="cd-back" aria-label="${l("Навигация","Navigation")}"><a href="${projectsUrl}#${projectsCatalogId}">${l("← Все проекты","← All projects")}</a></nav>`,
 });
 const licencePage = `<div class="wrap sub"><h1>${l("Лицензии","Licences")}</h1>
   <p>${l("© 2026 Devlarion. Все права на оригинальные материалы и дизайн защищены.","© 2026 Devlarion. All rights reserved for original materials and design.")}</p>
   <h2>${l("Компоненты сайта","Site components")}</h2>
   <ul>
     <li>${link("Onest · SIL OFL 1.1",brand+"fonts/onest-OFL.txt")}</li>
     <li>${link("Animateicons · MIT",asset+"licenses/animateicons.txt")}</li>
     <li>${link("Simple Icons · CC0",asset+"licenses/simple-icons.txt")}</li>
   </ul><p>${l("Названия и знаки сторонних сервисов принадлежат их владельцам.","Third-party names and marks belong to their owners.")}</p>
 </div>`;
 const audienceContext={sales:site.sales,asset,home,tg:id.telegram,icons,pricing:site.pricing,work,segmentPicker,llmsUrl:base+"llms.txt"};
 const otherPages={
  [projectsRoute]:renderProjects(lang,home,asset),
  "start/":renderStartPage(lang,{home,tg:id.telegram,studio:studioSite}),...Object.fromEntries(seoRoutes.map(route=>[route,renderGrowthMapSeoPage(lang,route,{home})])),"growth-map/":renderGrowthMapPage(lang,{home,tg:id.telegram,icons,estimator:growthMapPricing,growthMap:{...site.growthMap,endpoint:String(site.growthMap.endpoint||"").replace(/^https:\/\/devlarion\.ru/,base.replace(/\/$/,""))},region:regionControl(lang,asset),exchangeRates:growthMapRates,logo:brand+"logo-horizontal-copper.svg"}),"cabinet/":renderPortalPage(lang,{home,tg:id.telegram,icons,portal:portalConfig,referral:site.referral,studio:studioSite,alternate:url(other,"cabinet/")}),"licenses/":licencePage,"solutions/":renderReadySolutions(lang,id.telegram,site.ready,home),...casePages,...Object.fromEntries(segments.map(page=>[page.route,renderSegmentPage(lang,page.route,audienceContext)])),...Object.fromEntries(topics.map(page=>[page.route,renderTopicPage(lang,page.route,audienceContext)])),...Object.fromEntries(enterprisePages.map(page=>[page.route,renderEnterprisePage(lang,page.route,audienceContext)])),...Object.fromEntries(Object.keys(offerPages).map(route=>[route,renderOfferPage(lang,route,home,site.pricing,asset)])),"links/":contactPage,"aurawatch/":auBody,"privacy/":`<div class="wrap sub"><h1>${privacy}</h1>${privacyText.flatMap((heading,i)=>i%2?[]:`<h2>${heading}</h2><p ${i===4?"data-analytics-policy":""}>${privacyText[i+1]}</p>`).join("")}<div data-operator></div>${link(l("Написать по вопросам данных","Email us about your data"),"mailto:"+contacts.email)}</div>`};
 for(const route of [...routes,"404.html"]){
 const caseProject = work.find(project => caseRoute(project) === route);
 const audience = audiencePages.find(page=>page.route===route);
 const offer = offerPages[route]?.[lang] ?? audience?.[lang] ?? (route==="start/"?startMeta[lang]:route==="solutions/"?solutionsMeta[lang]:growthMapSeoMeta(lang,route) ?? undefined);
 const isMap = route === "growth-map/";
 const isAura = route === "aurawatch/";
 const isProjects = route === projectsRoute;
 const usesPortfolioMotion = !route || isProjects || isAura || Boolean(caseProject);
 // A destination must opt in before its first render, even on a cold stylesheet cache.
 const portfolioNavigationStyle = usesPortfolioMotion ? '<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>' : "";
 const portfolioAssets = [
   ...(route === "shop/" || hasStudioFilm(route) ? [`<link rel="stylesheet" href="${asset}studio-film.css">`, `<script defer src="${asset}studio-film.js"></script>`] : []),
   ...(!route || route === "services/" || route === "start/" || segments.includes(audience) || offerPages[route]?.partnership ? [`<link rel="stylesheet" href="${asset}studio-offers.css">`] : []),
   ...(!route || route === "solutions/" ? [`<link rel="stylesheet" href="${asset}home-solutions.css">`] : []),
   ...(!route ? [`<script defer src="${asset}home-logo3d.js"></script>`, `<script defer src="${asset}home-showcase.js"></script>`, `<script defer src="${asset}home-orbit.js"></script>`, `<script defer src="${asset}home-case-reel.js"></script>`] : []),
   ...(caseProject ? [`<link rel="stylesheet" href="${asset}case-next.css">`] : []),
   ...(usesPortfolioMotion ? [`<link rel="stylesheet" href="${asset}project-transition.css" data-portfolio-routes="${[projectsRoute, "aurawatch/", ...work.map(caseRoute)].join(" ")}">`] : []),
   ...(caseProject?.id === "orient-logic" ? [`<link rel="stylesheet" href="${asset}orient-flow.css">`] : []),
   ...(isProjects ? [`<script defer src="${asset}projects.js"></script>`, `<script defer src="${asset}projects-scene.js"></script>`] : []),
   ...(usesPortfolioMotion ? [`<script defer src="${asset}projects-opening.js"></script>`] : []),
 ].join("");
 const noindex = noindexRoutes.has(route);
 const styleGroup = !route ? "home" : isProjects ? "projects" : isAura ? "aurawatch" : caseProject || route === "links/" ? "case" :
   route === "why-website/" ? "picker" : route === "cabinet/" ? "portal" : "common";
 const pageStyle = { "website/": "offer-details.css", "telegram-bot/": "offer-details.css", "ai-assistant/": "offer-details.css", "shop/": "shop.css", "compute/": "compute.css", "hardware/": "compute.css" }[route];
 const routeStyles = pageStyle ? `<link rel="stylesheet" href="${asset}${pageStyle}">` : "";
 const mapAssets = isMap ? `<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="${asset}growth-map/growth-map.css"><link rel="stylesheet" href="${asset}growth-map/gm-locations.css">${growthMapAssets.map(src => `<script defer src="${asset}${src}"></script>`).join("")}` : "";
 const description = isProjects ? projectsDescription(lang) : isMap ? growthMapText(lang, "meta.description")
   : caseProject?.result ?? offer?.description ?? (route==="cabinet/"?portalIntro:isAura?aura.description:route==="links/"?t.close:route==="404.html"?l("Страница не найдена.","Page not found."):route==="privacy/"?l("Как Devlarion обрабатывает данные, настройки браузера и ответы Карты роста.","How Devlarion handles data, browser preferences and Growth Map answers."):route==="licenses/"?l("Лицензии шрифтов, иконок и других компонентов Devlarion.","Licences for fonts, icons and other Devlarion components."):t.intro);
 const dest=url(lang,route),title=isProjects?projectsTitle(lang)+" — Devlarion":isMap?growthMapText(lang, "meta.title"):(caseProject?.name ?? offer?.title ?? (route==="licenses/"?l("Лицензии","Licences"):route==="cabinet/"?l("Личный кабинет","Client portal"):isAura?"AuraWatch · "+aura.subtitle:route==="privacy/"?privacy:route==="404.html"?"404":route==="links/"?contactTitle:t.title.replace(/<br\s*\/?>/gi," ")))+" — Devlarion";
 const social = isAura ? { path: auraCover, type: "image/jpeg", size: [1200, 630], alt: aura.imageAlt }
   : caseProject ? { path: caseProject.image.replace(".webp", "-share.jpg"), type: "image/jpeg", size: [1200, 630], alt: caseProject.name }
   : isProjects ? { path: "work/orient-share.jpg", type: "image/jpeg", size: [1200, 630], alt: "Orient Logic" }
   : route === "start/" ? { path: "start/site-bot-share.jpg", type: "image/jpeg", size: [1200, 630], alt: l("Сайт и Telegram-бот", "Website and Telegram bot") }
   : { path: "brand/" + (ru ? "og-ru.png" : "og.png"), type: "image/png", size: [1200, 630], alt: t.title + " — Devlarion" };
 const socialImage = base + "assets/" + social.path;
 const auraScripts = isAura ? `<script defer src="${asset}aurawatch/gallery.js"></script><script defer src="${asset}aurawatch/orb.js"></script>` : "";
 const alternate=url(other,route);
 const audienceSchema = audience ? (() => {
   const price = packageStartingPrice(audience.starting, site.pricing);
   return [
     {
       "@type":"Service",
       name:audience[lang].title,
       description:audience[lang].description,
       url:dest,
       provider:{"@id": organizationId},
       ...(price === null ? {} : {offers:{"@type":"Offer",price,priceCurrency:"RUB",url:dest}}),
     },
     {
       "@type":"FAQPage",
       mainEntity:pageFAQ(lang,audience,audienceContext).map(([question,answer])=>({
         "@type":"Question", name:question, acceptedAnswer:{"@type":"Answer",text:answer},
       })),
     },
     {
       "@type":"BreadcrumbList",
       itemListElement:[
         {"@type":"ListItem",position:1,name:l("Главная","Home"),item:home},
         {"@type":"ListItem",position:2,name:audience[lang].label,item:dest},
       ],
     },
   ];
 })() : [];
 const service = offerPages[route];
 if (service) {
   const price = startingPrice(service.service, service.tier, site.pricing);
   audienceSchema.push({
     "@type": "Service", "@id": dest + "#service", name: offer.title, description, url: dest,
     provider: {"@id": organizationId},
     ...(price === null ? {} : {offers: {
       "@type": "Offer", url: dest,
       priceSpecification: {"@type": "PriceSpecification", minPrice: price, priceCurrency: "RUB"}
     }})
   });
 }
 const websiteId = home + "#website";
 const app = isAura
   ? {"@type": "SoftwareApplication", name: "AuraWatch", url: dest, operatingSystem: "iOS, watchOS"}
   : isMap
     ? {"@type": "WebApplication", name: growthMapText(lang, "intro.eyebrow"), url: dest, applicationCategory: "BusinessApplication", offers: {"@type": "Offer", price: 0, priceCurrency: "RUB"}}
     : null;
 const webpage = {
   "@type": "WebPage", "@id": dest + "#webpage", url: dest, name: title, description,
   inLanguage: lang, isPartOf: {"@id": websiteId},
   ...(app ? {mainEntity: app} : service ? {mainEntity: {"@id": dest + "#service"}} : {})
 };
 const breadcrumb = route && !audience ? [{
   "@type": "BreadcrumbList", itemListElement: [
     {"@type": "ListItem", position: 1, name: l("Главная", "Home"), item: home},
     {"@type": "ListItem", position: 2, name: title.replace(/ — .*$/, ""), item: dest}
   ]
 }] : [];
 const faq = !route ? t.faqs : seoRoutes.includes(route) ? growthMapSeoFaq(lang, route) : service?.[lang].faq ?? [];
 const productsSchema = route === "start/" ? startPlans.filter(plan => plan.price).map(plan => ({
   "@type": "Product", name: id.brand + " · " + plan[lang].name, description: plan[lang].items.join(". "),
   brand: {"@type": "Brand", name: id.brand},
   offers: {"@type": "Offer", price: plan.price, priceCurrency: "RUB", availability: "https://schema.org/InStock", url: dest}
 })) : [];
 const schema = {
   "@context": "https://schema.org",
   "@graph": [
     organization, founder,
     {"@type": "WebSite", "@id": websiteId, name: id.brand, url: home, inLanguage: lang, publisher: {"@id": organizationId}},
     webpage, ...breadcrumb, ...audienceSchema, ...productsSchema,
     ...(faq.length ? [{
       "@type": "FAQPage",
       mainEntity: faq.map(([q, a]) => ({"@type": "Question", name: q, acceptedAnswer: {"@type": "Answer", text: a}}))
     }] : [])
   ]
 };
 const searchMetadata = noindex ? '<meta name="robots" content="noindex, follow">' :
   `<link rel="canonical" href="${esc(dest)}">${htmlAlternates(route)}<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`;
 files["dist/"+lang+"/"+route+(route.endsWith(".html")?"":"index.html")]=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">${portfolioNavigationStyle}<meta name="viewport" content="width=device-width,initial-scale=1">${route ? "" : ribbonPreload}<title>${esc(title)}</title><meta name="description" content="${esc(description)}">${searchMetadata}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${dest}">${openGraphLocaleTags(lang)}<meta property="og:image" content="${socialImage}"><meta property="og:image:type" content="${social.type}"><meta property="og:image:width" content="${social.size[0]}"><meta property="og:image:height" content="${social.size[1]}"><meta property="og:image:alt" content="${esc(social.alt)}"><meta name="twitter:card" content="summary_large_image">${siteIcons}<script>document.documentElement.classList.add("js");${themeScript}</script>${(ru?["cyrillic","latin"]:["latin"]).map(subset=>`<link rel="preload" href="${brand}fonts/onest-${subset}.woff2" as="font" type="font/woff2" crossorigin>`).join("")}${styleLinks[styleGroup]}${routeStyles}${mapAssets}${portfolioAssets}<script defer src="${asset}settings.js"></script><script defer src="${asset}studio.js"></script><script defer src="${asset}devlarion-logo.js"></script><script defer src="${asset}currency.js"></script><script defer src="${asset}commercial.js"></script><script defer src="${asset}solutions.js"></script>${audience?.paybackPackages?`<script defer src="${asset}payback.js"></script>`:""}${(route==="shop/"||route==="compute/"||route==="hardware/")?`<script defer src="${asset}shop.js"></script>`:""}${["compute/","shop/","hardware/"].includes(route)?`<script defer src="${asset}viewer3d.js"></script>`:""}${!route?`<script defer src="${asset}quiz.js"></script><script defer src="${asset}package-builder.js"></script>`:""}${route==="cabinet/"?`<script defer src="${asset}portal.js"></script>`:""}<script defer src="${asset}v2.js"></script><script defer src="${asset}v3.js"></script>${route==="start/"?`<script defer src="${asset}start.js"></script>`:""}${auraScripts}</head><body ${!route?'class="hero-page"':""} data-privacy-url="${home}privacy/"><a class="skip" href="#main">${l("К содержанию","Skip to content")}</a><div class="sheet"><header><div class="wrap bar">${headerLogo}<nav aria-label="${l("Основная навигация","Main navigation")}">${renderServiceMenu(lang,home,t.nav[0],icons,route)}${navRest(route)}</nav><div class="tools"><button class="menu" data-menu aria-controls="commands" aria-expanded="false" aria-label="${l("Меню","Menu")}">☰</button>${isMap?"":regionControl(lang,asset)}${themes}<a class="head-account" href="${ru && portalState(portalConfig).open ? portalState(portalConfig).url : home+"cabinet/"}" aria-label="${l("Личный кабинет","Client account")}" title="${l("Личный кабинет","Client account")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6"/></svg></a>${shareButton("","header-share",true)}${ru ? `<a href="${alternate}" hreflang="en" lang="en">EN</a>` : languageMenu(bases, route, "en")}${["links/","404.html"].includes(route) ? "" : link(t.cta,contactUrl,"button","contact_open")}</div></div></header><main id="main">${route==="404.html"?`<div class="wrap sub notfound"><p>404</p><h1>${l("Страница не найдена","Page not found")}</h1><p>${l("Возможно, адрес изменился. Вернитесь на главную или откройте каталог услуг.","The address may have changed. Go to the homepage or browse the services.")}</p><div class="actions">${link(l("На главную","Back to homepage"),home,"button")}${link(l("Все услуги","Browse services"),home+"services/","ghost")}</div></div>`:otherPages[route]??homeHTML}</main>${foot(route)}</div>${mobileBar(route)}<div id="progress" aria-hidden="true"></div>${commands(alternate)}${shareDialog}</body></html>`;
 }
 files[ru?"README.ru.md":"README.md"]=`# Devlarion\n\n${t.eyebrow} · ${person}\n\n${t.intro}\n\n[${t.cases}](${home}#work) · [${t.estimate}](${home}#quiz) · [${t.cta}](${id.telegram}) · [Threads](${id.threads}) · [${ru?"English":"Русский"}](${ru?"README.md":"README.ru.md"})\n\n## ${homeCopy[lang].audience}\n\n${segments.map(page=>`- [${page[lang].label}](${home}${page.route})`).join("\n")}\n\n## ${l("Рост","Growth")}\n\n${topics.map(page=>`- [${page[lang].label}](${home}${page.route})`).join("\n")}\n\n## ${l("Стоимость разработки","Project pricing")}\n\n${packages.map(p=>`- [${p.title}](${home}#small-business) — ${l("от", "from")} ${formatStartingPrice(p.rub,lang)}`).join("\n")}\n\n${l("Для компаний любого размера подбираем условия и возможную скидку индивидуально. Итоговую стоимость сообщим после созвона.","For companies of any size, we tailor the terms and discuss any applicable discount. We send the final quote after our call.")}\n\n## ${t.work}\n\n${work.map(c=>`- [${c.name}](${c.href}) — ${c.result}`).join("\n")}\n\n## ${t.products}\n\n- [AuraWatch](${home}aurawatch/) — ${aura.card}\n${lab.filter(p=>p.name!=="AuraWatch").map(p=>`- **${p.name}** — ${p.summary}`).join("\n")}\n\n${l("Редактирование сайта и учёт рефералов описаны в [инструкции](scripts/README.md).","See the [site maintenance guide](scripts/README.md) for the editor and referral ledger.")}\n`;
}
// The Telegram bot runs the same Growth Map engine as the site: bundle it as one ES module.
files["bot/tgcloud/lib/growth-map.js"]="// Generated by scripts/build.mjs from docs/assets/growth-map. Do not edit.\n"+
 (await Promise.all(["gm-copy.js","gm-catalog.js","gm-engine.js"].map(name=>readFile(new URL("docs/assets/growth-map/"+name,root),"utf8")))).join("\n")+
 "\nexport const GM = globalThis.DevlarionGM;\nexport const pricing = "+JSON.stringify(growthMapPricing)+";\nexport const sites = "+JSON.stringify({ru:bases.ru,en:bases.en})+";\n";
// The portal bot (@devlarion_ai, long polling on the server) answers Growth Map questions with the same code.
files["portal/growth-map.js"]=files["bot/tgcloud/lib/growth-map.js"];
files["portal/bot-growth.mjs"]="// Generated by scripts/build.mjs from bot/tgcloud/lib/growth.js. Do not edit.\n"+await readFile(new URL("bot/tgcloud/lib/growth.js",root),"utf8");
const collectionPath = process.env.DEVLARION_COLLECT_MESSAGES;
const localizedRoutes = new Set([...routes, "404.html"]);
const runtimeMessages = JSON.parse(await readFile(new URL("content/locales/runtime-en.json", root), "utf8"));
const mapMessages = [...growthMapEnglishMessages(),
  "Verify to use AI", "Loading verification…", "Continue without AI", "Verification is unavailable."];
if (collectionPath) {
  const collect = new Set();
  for (const route of localizedRoutes) {
    const source = files[`dist/en/${route}${route.endsWith(".html") ? "" : "index.html"}`];
    localizePage(source, { bases, routes: localizedRoutes, route, lang: "es", collect });
  }
  for (const message of [...runtimeMessages, ...mapMessages]) {
    const key = localeMessage(message);
    if (key) collect.add(key);
  }
  await writeFile(collectionPath, JSON.stringify([...collect].sort(), null, 2) + "\n");
} else {
  for (const lang of translatedLanguages) {
    const words = JSON.parse(await readFile(new URL(`content/locales/${lang}.json`, root), "utf8"));
    const localeAsset = (name, messages) => {
      const filename = `${name}-${lang}.js`;
      const script = localeScript(words, messages);
      files[`dist/en/assets/${filename}`] = script;
      const version = createHash("sha256").update(script).digest("hex").slice(0, 10);
      return `<script defer src="${asset}${filename}?v=${version}"></script>`;
    };
    const sharedScript = localeAsset("site-language", runtimeMessages);
    const mapScript = localeAsset("growth-map-language", mapMessages);
    for (const route of localizedRoutes) {
      const file = route + (route.endsWith(".html") ? "" : "index.html");
      const localized = localizePage(files[`dist/en/${file}`], {
        bases, routes: localizedRoutes, route, lang, demos: demoSites, words
      });
      files[`dist/en/${lang}/${file}`] = localized.replace("<head>",
        `<head>${sharedScript}${route === "growth-map/" ? mapScript : ""}`);
    }
  }
  for (const lang of Object.keys(publicLanguages)) {
    await Promise.all([...localizedExamples].map(path => {
      const slash = path.lastIndexOf("/");
      return access(new URL(`docs/assets/${path.slice(0, slash)}/localized/${lang}/${path.slice(slash + 1)}`, root));
    }));
    for (const route of localizedRoutes) {
      const path = `dist/en/${lang === "en" ? "" : lang + "/"}${route}${route.endsWith(".html") ? "" : "index.html"}`;
      files[path] = localizeExampleImages(files[path], lang, localizedExamples);
    }
  }
}

const workIndexLabels = { ru: "Проекты", en: "Projects", de: "Projekte", es: "Proyectos", fr: "Projets" };
for (const [locale, label] of Object.entries(workIndexLabels)) {
  const folder = locale === "ru" || locale === "en" ? locale : "en/" + locale;
  const target = esc(publicUrl(bases, locale, projectsRoute));
  files[`dist/${folder}/work/index.html`] = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${label} — Devlarion</title><link rel="canonical" href="${target}"><meta name="robots" content="noindex, follow"><meta http-equiv="refresh" content="0;url=${target}"></head><body><main><h1><a href="${target}">${label}</a></h1></main></body></html>`;
}

// Only material, reviewed edits. Omit unknown dates, including on generated-only changes.
const lastModified = new Map(
  ["", ...seoRoutes, ...cases.ru.map(caseRoute), "website/", "ai-assistant/", "telegram-bot/", "scenarios/", "business/",
    "private-ai/", "compute/", "hardware/", "vision/", "bundle/", "services/", "start/", "self-employed/", "enterprise/", "links/"].map(route => [route, "2026-12-12"])
);
for (const lang of ["ru", "en"]) {
  const indexable = routes.filter(route => !noindexRoutes.has(route));
  const sitemapLanguages = lang === "en" ? ["en", ...translatedLanguages] : ["ru"];
  const links = sitemapLanguages.flatMap(locale => indexable.map(route => {
    const alternates = localeAlternates(bases, route).map(([code, href]) =>
      `<xhtml:link rel="alternate" hreflang="${code}" href="${esc(href)}"/>`
    ).join("");
    const date = lastModified.get(route);
    return `<url><loc>${esc(publicUrl(bases, locale, route))}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}${alternates}</url>`;
  })).join("");
  files[`dist/${lang}/sitemap.xml`] = '<?xml version="1.0" encoding="UTF-8"?>' +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${links}</urlset>`;
}
const robotsAgents = ["*", "Googlebot", "Bingbot", "YandexBot", "YandexAdditional", "YandexImages", "Applebot", "Applebot-Extended", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "CCBot"];
for(const lang of ["ru","en"]) files["dist/"+lang+"/robots.txt"] = robotsAgents.map(agent => `User-agent: ${agent}\nAllow: /\nDisallow: /account/\nDisallow: /gm-ai/\nDisallow: /orders/\n`).join("\n") + `\nSitemap: ${bases[lang]}sitemap.xml\n`;
const llmsServices = [
  ["Сайт для заявок", "Enquiry website", "website/", ["landing","small"]],
  ["Сайт компании с админкой", "Company website with CMS", "business/", ["web","small"]],
  ["Интернет-магазин", "Online shop", "business/", ["shop","small"]],
  ["Telegram- или MAX-бот", "Telegram or MAX bot", "telegram-bot/", ["automation","small"]],
  ["Мини-приложение с каталогом", "Catalogue mini app", "telegram-bot/", ["mini","small"]],
  ["ИИ-ассистент для заявок с передачей в CRM", "AI assistant with CRM handoff", "ai-assistant/", ["assistant","small"]],
  ["Рост — сайт, ИИ-ассистент, CRM и личный кабинет", "Growth — website, AI assistant, CRM and client portal", "business/#package-growth", "growth"],
  ["Пилот мультиагентной системы", "Multi-agent pilot", "enterprise/", ["agents","medium"]],
  ["SEO-оптимизация", "SEO", "seo/", ["seo","small"]],
  ["GEO-аудит", "GEO audit", "geo/", ["geo","small"]],
  ["Сопровождение", "Support", "support/", ["support","small"]],
];
function llmsPrices(lang) {
  const ru = lang === "ru";
  const start = startPlans.find(plan => plan.id === "start");
  const first = `- [${ru ? "Сайт и Telegram-бот" : "Website and Telegram bot"}](${url(lang, "start/")}) — ${formatStartingPrice(start.price, lang)}`;
  const services = llmsServices.map(([name, english, route, reference]) => {
    const price = packageStartingPrice(reference, site.pricing);
    const quote = price === null ? (ru ? "по смете" : "on request")
      : (ru ? "от " : "from ") + formatStartingPrice(price, lang)
        + (route === "support/" ? (ru ? " / мес." : " / month") : "");
    return `- [${ru ? name : english}](${url(lang, route)}) — ${quote}`;
  });
  return [first, ...services].join("\n");
}
for (const lang of ["ru", "en"]) {
  const pick = (ru, en) => lang === "ru" ? ru : en;
  const links = [...segments, ...topics, ...enterprisePages].map(page =>
    `- [${page[lang].label}](${url(lang, page.route)})`
  );
  files[`dist/${lang}/llms.txt`] = `# Devlarion

> ${pick("Студия разработки Ильи Ларионова. Сайты и редизайн, боты для Telegram и MAX, внедрение ИИ и интеграции с CRM.", "Ilia Larionov’s development studio. Websites and redesigns, Telegram and MAX bots, AI implementation and CRM integrations. Prices in euros are approximate.")}

## ${pick("Услуги и стартовые цены", "Services and starting prices")}

${llmsPrices(lang)}

## ${pick("Проекты и инструменты", "Projects and tools")}

- [Orient Logic](${url(lang, "work/orient-logic/")})
- [Kitchen Showroom](${url(lang, "work/kitchens/")})
- [${pick("Карта роста", "Growth Map")}](${url(lang, "growth-map/")})

## ${pick("Направления", "Capabilities")}

${links.join("\n")}

## ${pick("Контакты и подробности", "Contact and details")}

- [Devlarion](${url(lang)})
- [Telegram](${id.telegram})
- [Threads](${id.threads})
- [llms-full.txt](${url(lang, "llms-full.txt")})
`;
}
for(const lang of ["ru","en"]) files["dist/"+lang+"/dla7c3e91f4b2d485a9c06e1b7d3f58a24.txt"] = "dla7c3e91f4b2d485a9c06e1b7d3f58a24";
const llmsFull = lang => {
  const tt = copy[lang], ru = lang === "ru";
  const plans = startPlans.filter(p => p.price).map(p => `- ${p[lang].name}: ${formatStartingPrice(p.price, lang)}. ${p[lang].items.join("; ")}.`).join("\n");
  return `# ${id.brand}: ${ru ? "полное описание для ИИ-ассистентов" : "full description for AI assistants"}

${ru ? "Devlarion — студия разработки Ильи Ларионова. Делает сайты, Telegram- и MAX-ботов, ИИ-ассистентов и интеграции с CRM. Работает по договору с ИП, удалённо, по всей России и за её пределами. Сайт: " : "Devlarion is Ilia Larionov’s development studio. It builds websites, Telegram and MAX bots, AI assistants and CRM integrations. Work is done under a contract, remotely, in Russia and abroad. Site: "}${url(lang)}

## ${ru ? "Главное предложение" : "Core offer"}

${plans}

## ${ru ? "Услуги и стартовые цены" : "Services and starting prices"}

${llmsPrices(lang)}

## ${ru ? "Как проходит работа" : "How the work goes"}

${tt.steps.map(([title, text], i) => `${i + 1}. ${title}. ${text}`).join("\n")}

## ${ru ? "Частые вопросы" : "FAQ"}

${tt.faqs.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}

## ${ru ? "Бесплатные инструменты" : "Free tools"}

- ${ru ? "Карта роста: считает, сколько денег бизнес теряет на необработанных заявках" : "Growth Map: estimates how much money a business loses on unanswered enquiries"}: ${url(lang, "growth-map/")}
- ${ru ? "Telegram-бот Devlarion" : "Devlarion Telegram bot"}: https://t.me/devlarion_ai

## ${ru ? "Контакты" : "Contact"}

- Telegram: ${id.telegram}
- ${ru ? "Все страницы" : "All pages"}: ${url(lang, "llms.txt")}
`;
};
for(const lang of ["ru","en"]) files["dist/"+lang+"/llms-full.txt"] = llmsFull(lang);

// Keep ownership challenges on their verified production hosts only.
if (bases.en === "https://devlarion.com/") {
  files["dist/en/googlea47f7769cb7bc426.html"] = "google-site-verification: googlea47f7769cb7bc426.html";
  files["dist/en/yandex_ceb0dee5ebc21a60.html"] = `<html>
    <head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"></head>
    <body>Verification: ceb0dee5ebc21a60</body>
</html>
`;
}
if (bases.ru === "https://devlarion.ru/") {
  files["dist/ru/yandex_f3f4cfac969a4d65.html"] = `<html>
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    </head>
    <body>Verification: f3f4cfac969a4d65</body>
</html>
`;
}
if (!collectionPath && process.argv.includes("--check")) validateSearchOutput(files, bases);
for(const [path,raw] of Object.entries(files)){
 // Arrows like ↗ have an emoji form on iOS and Android; U+FE0E keeps them as plain text glyphs.
 const textArrows = value => value.replace(/([↗↘↖↙↔↕⬆⬇➡⬅])(?!\uFE0E)/gu, "$1\uFE0E");
 const data = path.endsWith(".html")
   ? textArrows(versionedAssets.reduce((html, [name, version]) => html.replaceAll(
       `="${asset}${name}"`, `="${asset}${name}?v=${version}"`
     ), raw.replace(/[ \t]+$/gm,"")))
   : raw;
 if(preview && !path.startsWith("dist/")) continue;
 const f=path.startsWith("dist/") ? new URL(path.slice(5),dist) : new URL(path,root);
 if(path.startsWith("dist/")){ if(!process.argv.includes("--check")){await mkdir(new URL(".",f),{recursive:true});await writeFile(f,data);} continue; }
 if(process.argv.includes("--check")){if(await readFile(f,"utf8").catch(()=>null)!==data)throw Error("Out of date: "+path);}
 else {await mkdir(new URL(".",f),{recursive:true});await writeFile(f,data);}
}
if (!process.argv.includes("--check")) for (const lang of ["ru", "en"]) {
  await cp(new URL("docs/assets/",root),new URL(lang+"/assets/",dist),{recursive:true});
  for (const name of ["favicon.ico", "apple-touch-icon.png"]) {
    await cp(new URL("docs/assets/brand/" + name, root), new URL(lang + "/" + name, dist));
  }
  for (const [path, css] of Object.entries(files)) {
    if (path.startsWith("docs/assets/page-")) await writeFile(new URL(lang + path.slice(4), dist), css);
  }
}
