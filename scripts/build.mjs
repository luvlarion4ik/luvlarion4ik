import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, readdir, cp } from "node:fs/promises";
import { identity as id, copy, homeCopy, styleCopy, siteBase, languageBases } from "../content/profile.mjs";
import { renderHome } from "../content/home.mjs";
import { renderStartPage, startMeta, plans as startPlans } from "../content/start.mjs";
import { seoRoutes, growthMapSeoMeta, renderGrowthMapSeoPage, growthMapSeoFaq } from "../content/growth-map-seo.mjs";
import { cases, products, contacts } from "../content/work.mjs";
import { estimator, serviceRate, starterPackages, renderQuiz, packageStartingPrice } from "../content/pricing.mjs";
import { offerPages, renderOfferPage, renderOffers, renderCompanySolutions, renderReadySolutions } from "../content/solutions.mjs";
import { site, esc, formatStartingPrice, regionControl, renderTeam, renderCaseFilter, renderCaseDetails, renderCurators, renderProductDetails, renderReferral, renderLegal } from "../content/site.mjs";
import { segments, topics, pageFAQ, renderSegmentPage, renderTopicPage } from "../content/segments.mjs";
import { enterprisePages, renderEnterprisePage } from "../content/enterprise.mjs";
import { auraCopy, auraCover, renderAuraCase } from "../content/aurawatch.mjs";
import { renderPortalPage } from "../content/portal.mjs";
import { growthMapAssets, growthMapText, renderGrowthMapPage, renderGrowthMapServiceButton, renderGrowthMapTeaser } from "../content/growth-map.mjs";
import { validateSite } from "./validate-site.mjs";

await validateSite(site);
const root=new URL("../",import.meta.url), files={}, icons={};
for(const f of await readdir(new URL("docs/assets/icons/",root))) icons[f.slice(0,-4)]=await readFile(new URL("docs/assets/icons/"+f,root),"utf8");
const bases=languageBases(), asset="/assets/", brand=asset+"brand/";
const siteRoots = Object.values(bases).map(value => new URL(value));
const link = (label, url, style = "link", goal = "") => {
  const target = new URL(url, siteRoots[0]);
  const external = !siteRoots.some(root => target.origin === root.origin);
  return `<a class="${style}" href="${esc(url)}"${goal ? ` data-goal="${esc(goal)}"` : ""}>${esc(label)}${external ? ` ${icons.diagonal}` : ""}</a>`;
};
const versionedAssets = await Promise.all([
  "theme.js", "start.js", "v2.js", "v2.css", "brand/fonts.css", "studio.js", "currency.js", "commercial.js", "devlarion-logo.js", "solutions.js", "quiz.js", "payback.js", "portal.js", "shop.js", "viewer3d.js",
  "brand/favicon.svg", "brand/favicon-32.png", "brand/favicon-48.png", "brand/apple-touch-icon.png",
  "brand/logo-horizontal-copper-light.svg", "brand/logo-horizontal-copper.svg", "brand/og-ru.png", "brand/og-en.png",
  "products/city-integration.svg", "products/cognivue-attention.svg", "products/axenta-tutor.svg", "growth-map/growth-flow.svg",
  "aurawatch/gallery.js", "aurawatch/orb.js",
  "exchange-rates.json", "growth-map/growth-map.css", "growth-map/gm-locations.css", ...growthMapAssets,
].map(async name => {
  const bytes = await readFile(new URL("docs/assets/" + name, root));
  return [name, createHash("sha256").update(bytes).digest("hex").slice(0, 10)];
}));
const growthMapPricing = Object.fromEntries(Object.entries(estimator).map(([id, tiers]) => [
  id, Object.fromEntries(Object.keys(tiers).map(tier => [tier, serviceRate(id, tier, site.pricing)]))
]));
const growthMapRates = JSON.parse(await readFile(new URL("docs/assets/exchange-rates.json",root),"utf8")).rates;
const readAsset = name => readFile(new URL("docs/assets/"+name,root),"utf8");
const themeScript = await readAsset("theme.js");
// The browser may resolve an incoming transition while the external CSS is still loading.
const navigationMotion = '<style media="(prefers-reduced-motion: no-preference)">@view-transition { navigation: auto; }</style>';
const styleGroups = {
  common: [],
  home: ["quiz.css","home.css","cases.css"],
  case: ["home.css","cases.css"],
  aurawatch: ["home.css", "cases.css", "aurawatch/case.css", "aurawatch/media.css", "aurawatch/orb.css"],
  picker: ["home.css"],
  portal: ["portal.css"],
};
const commonStyles = await Promise.all(["brand/fonts.css","portfolio.css","commercial.css","solutions.css"].map(readAsset));
commonStyles[0] = commonStyles[0].replaceAll("url(fonts/","url(brand/fonts/");
const finalStyles = await Promise.all(["brand-logo.css","v2.css"].map(readAsset));
const styleLinks = Object.fromEntries(await Promise.all(Object.entries(styleGroups).map(async ([group,extras]) => {
  const payload = [...commonStyles,...await Promise.all(extras.map(readAsset)),...finalStyles].join("\n");
  const name = "page-" + group + ".css";
  const version = createHash("sha256").update(payload).digest("hex").slice(0,10);
  files["docs/assets/"+name] = payload;
  return [group,`<link rel="stylesheet" href="${asset}${name}?v=${version}">`];
})));
const serviceIcon = { web: "web", mini: "mini", automation: "bot" };
const caseRoute = project => "work/" + project.id + "/";
const audiencePages = [...segments,...topics,...enterprisePages];
const routes = ["", "start/", ...seoRoutes, "links/", "aurawatch/", "privacy/", "licenses/", "solutions/", "cabinet/", "growth-map/", ...Object.keys(offerPages), ...audiencePages.map(page=>page.route), ...cases.ru.map(caseRoute)];
const url=(l,r="")=>bases[l]+r;
const pic=(file,alt,size)=>`<img loading="lazy" width="${size[0]}" height="${size[1]}" src="${asset+file}" alt="${esc(alt)}">`;
for(const lang of ["ru","en"]){
 const base=bases[lang], abs=base+"assets/brand/";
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
   ["Threads", id.threads, "threads", "threads"],
   ["GitHub", id.github, "github", "github"],
   ["Telegram", id.telegram, "telegram", "telegram"],
   [l("Почта", "Email"), "mailto:" + contacts.email, "email", "mail"],
 ];
 const channelSlot='<span data-channel hidden></span>';
 const social = `<div class="social social--icons">${channelSlot}${socials.map(([label, href, goal, icon]) =>
   `<a class="social-icon" href="${esc(href)}" aria-label="${label}" title="${label}" data-goal="${goal}">${icons[icon]}</a>`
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
 const navRest = ["#work", "#bureau", "links/"].map((target, i) =>
   `<a href="${home}${target}">${t.nav[i + 1]}</a>`
 ).join("") + `<a href="${home}cabinet/">${l("Кабинет","Portal")}</a>`;
 const servicesMenu = () => {
   const groups = [
     [homeCopy[lang].audience, segments.map(page => [page.route,page[lang].label])],
     [l("ИИ для бизнеса","AI for business"),[
       ["private-ai/",l("Корпоративный ИИ в РФ","Private AI in Russia")],
       ["ai-assistant/",l("ИИ-ассистент","AI assistant")],
       ["documents/",l("Документы, OCR и 1С","Documents, OCR and 1C")],
       ["vision/",l("Компьютерное зрение","Computer vision")],
       ["ml/",l("Дообучение и точность","Fine-tuning and accuracy")],
     ]],
     [l("Железо для бизнеса","Hardware for business"),[
       ["shop/",l("Магазин услуг и железа","Service and hardware shop")],
       ["hardware/",l("GPU-серверы и DGX","GPU servers and DGX")],
       ["compute/",l("Купить или арендовать мощности","Buy or rent compute")],
       ["import/",l("Техника под заказ, в том числе из Китая","Equipment to order, incl. from China")],
     ]],
     [l("Кейсы по отраслям","Industry cases"),[
       ["scenarios/",l("Все кейсы и сценарии","All cases and scenarios")],
       ["industries/clinics/",l("Клиники","Clinics")],
       ["industries/legal/",l("Юристы","Law firms")],
       ["industries/finance/",l("Банки и страхование","Banking and insurance")],
       ["industries/operations/",l("Производство и логистика","Manufacturing and logistics")],
       ["industries/contact-centers/",l("Контакт-центры","Contact centres")],
     ]],
     [l("Сайты и боты","Websites and bots"),[
       ["website/",l("Сайт","Website")],
       ["telegram-bot/",l("Бот и мини-приложение","Bot and mini app")],
       ["solutions/",l("Готовые модули","Ready modules")],
       ["bundle/",l("Пакетом выгоднее","Better as a bundle")],
     ]],
     [l("Рост и поддержка","Growth and support"),[...topics.filter(page=>page.route!=="bundle/").map(page => [page.route,page.route==="seo/"?"SEO":page[lang].label]),["outsourcing/",l("ИТ-аутсорсинг","IT outsourcing")]]],
   ];
   return `<details class="services-nav"><summary>${t.nav[0]}</summary><div class="services-nav-links">
     ${renderGrowthMapServiceButton(lang, home)}
     <div class="services-top"><a class="services-all" href="${home}services/">${l("Каталог услуг","Service catalogue")} <span aria-hidden="true">→</span></a></div>
     ${groups.map(([title,items],gi)=>`<div class="services-col" style="--c:${gi}"><strong>${esc(title)}</strong><ul>${items.map(([route,label],li)=>`<li style="--r:${li}"><a href="${home}${route}">${esc(label)}</a></li>`).join("")}</ul></div>`).join("")}
   </div></details>`;
 };
 const homeLabel = l("Devlarion — главная", "Devlarion — home");
 const headerLogo = intro => `<a class="wordmark" href="${home}" aria-label="${homeLabel}">
   <devlarion-logo variant="full" height="33" aria-hidden="true" ${intro ? "intro" : ""}></devlarion-logo>
   <img class="wordmark-fallback" src="${brand}logo-horizontal-copper-light.svg" alt="" width="235" height="52">
 </a>`;
 const footerLogo = `<a class="dl-footer-mark" href="${home}" aria-label="${homeLabel}">
   <devlarion-logo variant="mark" height="48" view aria-hidden="true"></devlarion-logo>
   <img src="${brand}mark.svg" alt="" width="50" height="52">
   <span class="dl-footer-word" aria-hidden="true">${Array.from("evlarion", (letter, index) => `<span style="--i:${index}">${letter}</span>`).join("")}</span>
 </a>`;
 const motionSite=siteBase(process.env.DEVLARION_MOTION_URL || "https://luvlarion4ik.github.io/devlarion-motion/")+(ru?"":"en/");
 const studioSite=process.env.DEVLARION_STUDIO_URL ? siteBase(process.env.DEVLARION_STUDIO_URL) : "";
 const studioLink=studioSite ? link(l("Конструктор «Сборка»","Sborka site builder"),studioSite,"link","studio") : "";
 const styles=styleCopy[lang];
 const styleChoices = `<button type="button" class="btn" data-site-version="classic" aria-current="page">${styles.classic}</button>
   <a class="btn" href="${motionSite}" data-site-version="motion">${styles.motion}</a>`;
 const themeNames=l(["Авто","Медь","Небо","Тёмная"],["Auto","Copper","Sky","Midnight"]);
 const themeLabel=l("Цветовая тема","Colour theme");
 const themes=`<div class="theme-picker" hidden>
   <button type="button" id="theme" aria-label="${themeLabel}" title="${themeLabel}" aria-expanded="false" aria-controls="theme-choices">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><g class="theme-sun"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"></path></g><path class="theme-moon" d="M20.5 14A8.8 8.8 0 0 1 10 3.5 8.8 8.8 0 1 0 20.5 14Z"></path></svg>
   </button>
   <div id="theme-choices" hidden><fieldset><legend>${themeLabel}</legend>${["auto","copper","sky","midnight"].map((v,i)=>`<label><input type="radio" name="theme-choice" value="${v}"><span>${themeNames[i]}</span></label>`).join("")}</fieldset></div>
 </div>`;
 const mapLabel = growthMapText(lang, "intro.eyebrow");
 const footLinks=[[l("Услуги","Services"),home+"services/"],[l("Кейсы","Work"),home+"#work"],[l("Процесс","Process"),home+"#process"],[l("Команда","Team"),home+"#bureau"],[l("Рассчитать проект","Estimate"),home+"#quiz"]];
 const foot = route => `<footer class="foot"><div class="wrap"><div class="foot-grid">
   <div>${headerLogo(false)}<p>${t.intro}</p></div>
   <div><h4>${l("Разделы","Sections")}</h4><ul>${footLinks.map(([a,b])=>`<li><a href="${b}">${a}</a></li>`).join("")}</ul></div>
   <div><h4>${l("Сервисы","Services")}</h4><ul><li><a href="${home}start/">${l("Сайт и бот за 12 990 ₽","Website and bot for 12,990 ₽")}</a></li><li><a href="${home}growth-map/">${esc(mapLabel)}</a></li><li><a href="${home}shop/">${l("Магазин","Shop")}</a></li><li><a href="${home}cabinet/">${l("Кабинет","Client portal")}</a></li>${studioSite?`<li><a href="${studioSite}" data-goal="studio">${l("Конструктор «Сборка»","Sborka site builder")}</a></li>`:""}</ul></div>
   <div><h4>${l("Связь","Contact")}</h4><ul><li><a href="${id.telegram}" data-goal="telegram">Telegram</a></li><li><a href="https://t.me/devlarion_ai?start=map_${lang}" data-goal="bot">${l("Бот Devlarion","Devlarion bot")}</a></li><li><a href="${id.threads}" data-goal="threads">Threads</a></li><li><a href="mailto:${contacts.email}" data-goal="mail">${contacts.email}</a></li></ul>${social}</div>
  </div>
  <div class="foot-word" aria-hidden="true"><span>Devlarion</span></div>
  <div class="foot-fine"><span>© 2026 Devlarion · ${renderLegal(lang)}</span><span><a href="${home}privacy/">${l("Конфиденциальность","Privacy")}</a> · <a href="${home}licenses/">${l("Лицензии","Licences")}</a> · <a href="${url(other,"")}">${ru?"English · devlarion.com":"Русский · devlarion.ru"}</a></span>
   <span><button hidden data-preferences>${l("Настройки аналитики","Analytics preferences")}</button> ${shareButton()}</span></div></div></footer>`;
 const mobileBar=route=>["links/","growth-map/","cabinet/","shop/","404.html"].includes(route)?"":`<div class="mobilebar">${route==="aurawatch/"?beta:tg}</div>`;
 const section=(key,title,content,cls="")=>`<section id="${key}" class="section wrap ${cls}"><h2>${title}</h2>${content}</section>`;
 const aura = auraCopy[lang];
 const caseAssets = asset;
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
   <div class="product-copy"><small>${esc(product.status)}</small><h3>${esc(product.name)}</h3><p>${esc(product.summary)}</p></div>
   ${renderProductPreview(product.preview)}
   ${renderProductDetails(lang,product.details)}
   ${product.links.length ? `<div class="product-links">${product.links.map(item => link(item.label,item.href)).join("")}</div>` : ""}
 </article>`).join("");
 const demoBadge = project => project.concept ? `<small class="demo-badge">${l("Демо-данные","Demo data")}</small>` : "";
 const caseCover = (project, href, featured = false) => `<a class="case-cover${featured ? " featured-stage" : ""}" href="${esc(href)}" aria-label="${esc(project.name)}">
   <div class="${featured ? "featured-browser" : "case-window"}">${featured ? `<span aria-hidden="true">${esc(new URL(project.href).hostname)}</span>` : ""}${pic(project.image, project.alt, project.size)}</div>
   <img class="${featured ? "featured-phone" : "case-mobile"}" src="${asset+project.mobile}" width="390" height="844" alt="" loading="lazy">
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
     ${caseCover(project,details,featured)}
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
   return [caseRoute(project), `<article class="wrap sub case-detail">
     <small>${esc(project.type)}</small> ${demoBadge(project)}
     <h1>${esc(project.name)}</h1><p class="intro">${esc(project.result)}</p>
     ${project.demoNote ? `<p class="demo-note">${esc(project.demoNote)}</p>` : ""}
     ${caseCover(project,project.href)}
     <h2>${l("Задача и решение","Brief and build")}</h2>
     ${caseTerms(project)}${renderCaseDetails(lang,project)}${supportingShot}
     <div class="actions">${link(project.concept ? l("Открыть сайт демо","Open demo website") : l("Открыть сайт проекта","Open the project website"),project.href,"button")}${shareButton()}</div>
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
 const featured = work.find(c => c.name === "Orient Logic");
 const casePreview = `<a class="featured-case" href="#orient-logic">
   <div class="featured-stage">
     <div class="featured-browser"><span aria-hidden="true">orientlogic.ru</span><img src="${asset+featured.image}" width="1440" height="900" alt="" fetchpriority="high"></div>
     <img class="featured-phone" src="${asset+featured.mobile}" width="390" height="844" alt="">
   </div>
   <div class="featured-caption"><div><small>${l("Клиентский проект · Логистика","Client project · Logistics")}</small><strong>Orient Logic</strong><span>${l("Ассистент, заявки, CRM и личные кабинеты","Assistant, enquiries, CRM and customer accounts")}</span></div><span class="featured-arrow" aria-hidden="true">↓</span></div>
 </a>`;
 const teamSection = section("bureau", t.bureau, renderTeam(lang, {bio:t.bio, work, home, asset, link}));
 const processSection = section("process", t.process, `<p class="intro" id="about">${l("Работаем по договору с ИП.", "We work under a contract with a sole proprietor.")}</p><ol class="steps">${t.steps.map(([title, text]) =>
   `<li><h3>${title}</h3><p>${text}</p></li>`
 ).join("")}</ol>`);
 const contactPage = `<div class="contact-page">
   <div class="wrap contact-hero">
     <h1>${contactTitle}</h1>
     <p class="intro">${t.close}</p>
     <div class="contact-channels">
       ${channelSlot}
       ${socials.map(([label, href, goal, icon]) => `<a class="contact-channel" href="${esc(href)}" data-goal="${goal}">
         ${icons[icon]}<span>${esc(label)}</span>${icons.diagonal}
       </a>`).join("")}
     </div>
   </div>
   ${teamSection}
   ${processSection}
   ${renderGrowthMapTeaser(lang, home, asset)}
   ${section("contact-links", l("Услуги и проекты", "Services and projects"), `<div class="actions">
     ${link(t.estimate, home + "#quiz", "ghost")}
     ${link(t.cases, home + "#work", "ghost")}
     ${link("AuraWatch", home + "aurawatch/", "ghost")}
     ${segments.map(page => link(page[lang].label, home + page.route, "ghost")).join("")}
   </div>`)}
 </div>`;
 const parts=renderHome({parts:true,lang,icons,asset,home,work,lab:[],packages:[],link,tg,beta,social,person,caseRoute,pic,productPreviews:{}});
 const homeHTML=`${parts.hero}${parts.startStrip}${parts.mani}
 <section class="wrap segment-strip" aria-label="${esc(front.audience)}"><h2 class="segment-strip-title">${esc(front.audience)}</h2>${segmentPicker}</section>
 ${renderGrowthMapTeaser(lang, home, asset)}
 <div id="services">${renderOffers(lang,icons,site.ready)}</div>
 ${section("service-directions",t.services,`<div id="small-business" class="service-group"><h3>${l("Цены для самозанятых, ИП и небольших команд","Pricing for freelancers, sole traders and small teams")}</h3><p>${l("В каждом пакете один сценарий. Подключение оплаты, CRM и дополнительные функции оцениваем отдельно.","Each package covers one workflow. We quote payment processing, CRM integrations and extra features separately.")}</p><p><a class="link" href="${home}self-employed/">${l("Все пакеты для самозанятых и ИП →","All packages for freelancers and sole proprietors →")}</a> <a class="link" href="${home}business/">${l("Малому и среднему бизнесу →","Small and medium business →")}</a></p><div class="service-grid">${packages.map(p=>`<article><span class="service-mark">${icons[serviceIcon[p.id]]}</span><h4>${esc(p.title)}</h4><p>${esc(p.description)}</p><div class="rate"><div class="starter-price" data-region-price-row><span class="starter-price-prefix">${l("от", "from")}</span><strong class="starter-price-amount" data-region-price="${p.rub}">${formatStartingPrice(p.rub,lang)}</strong></div></div>${link(l("Обсудить пакет","Discuss this package"),id.telegram+"?text="+encodeURIComponent(l("Хочу обсудить пакет «","I'd like to discuss the “")+p.title+l("».","”.")),"link","telegram")}</article>`).join("")}</div></div>
 <p data-region-note hidden></p>
 <div id="companies" class="service-group"><h3>${l("ИИ, интеграции и сервисы для компаний","AI, integrations and custom services for companies")}</h3>
   <p>${l("В карточках указано, что входит в работу и от какой суммы начинается проект.","The cards show what each service includes and its starting price.")}</p>
   ${renderCompanySolutions(lang,icons,site.pricing)}<p><a class="link" href="${home}enterprise/">${l("Крупным компаниям: диагностика и пилот →","Large companies: discovery and pilot →")}</a></p></div>
 <aside class="service-support"><div><strong>${l("Два месяца поддержки","Two months of support")}</strong><p>${l("Исправления в согласованном объёме входят в каждый проект.","Every project includes fixes within the agreed scope.")}</p></div>${link(t.estimate,"#quiz")}</aside>`)}
 ${section("why", front.why, `<p class="intro">${esc(front.whyText)}</p>${link(front.whyLink, home + "why-website/")}`)}
 ${section("growth",front.growth,`<div class="home-growth">${["seo/","geo/","support/"].map((route,index)=>{
   const [title,body]=front.growthLinks[index];
   return `<a href="${home}${route}"><strong>${esc(title)} <span aria-hidden="true">→</span></strong><span>${esc(body)}</span></a>`;
 }).join("")}</div>`)}
 <aside class="wrap bundle-teaser"><div>
   <h2>${l("Сайт, продвижение и бот","Website, search and bot")}</h2>
   <p>${l("Если нужны все три, их можно заказать одним проектом.","If you need all three, you can commission them as one project.")}</p>
 </div>${link(l("Состав пакета","See what is included"), home+"bundle/", "link")}</aside>
 ${site.sales?.capacity?.enabled !== false && site.sales?.capacity?.[lang]?.text ? `<aside class="wrap capacity"><div>
   <strong>${esc(site.sales.capacity[lang].title || l("Когда можно начать", "Project start dates"))}</strong>
   <p>${esc(site.sales.capacity[lang].text)}</p></div>${link(l("Уточнить сроки", "Ask about timing"), id.telegram, "button", "capacity")}</aside>` : ""}
 ${parts.sys}
 ${section("work",t.work,caseHTML)}
 ${processSection}
 <section class="product-feature wrap"><div><small>${esc(aura.eyebrow)}</small><h2>AuraWatch</h2><p>${esc(aura.card)}</p>
   <div class="actions">${link(l("Читать кейс","Read the case study"),home+"aurawatch/","button")}${link(betaLabel,betaUrl,"link","beta")}</div></div>
   <a class="product-visual" href="${home}aurawatch/" aria-label="${l("Кейс AuraWatch","AuraWatch case study")}"><img loading="lazy" width="1200" height="630" src="${caseAssets}${auraCover}" alt="${esc(aura.imageAlt)}"></a></section>
 ${section("products",t.products,`<div class="lab product-list">${productCards}</div>`)}
 ${teamSection}
 ${section("faq",t.faq,t.faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join(""))}
 ${section("quiz",t.estimate,renderQuiz(lang,id.telegram,site.pricing,site.portal)+renderReferral(lang,id.telegram))}
 ${section("contact", t.ask, `<p class="intro">${t.close}</p>
   <div class="actions">${tg}${link(contactTitle, contactUrl, "ghost")}</div>
   ${social}
 `)}`;
 const privacy=l("Конфиденциальность","Privacy");
 const hosting = l("Сайт размещён на сервере Devlarion в России.", "Devlarion hosts this site on its own server.");
 const privacyText=l(["На этом сайте","Калькулятор обрабатывает ответы в вашем браузере. Настройки темы и валюты сохраняются в браузере. При необходимости браузер запрашивает справочные курсы у Frankfurter. "+hosting+" Для доставки страниц хостинг обрабатывает технические сведения о соединении.","Переход в Telegram","Кнопка отправки расчёта открывает Telegram с черновиком. В него могут попасть выбранные услуги, регион и реферальный код. Вы решаете, отправлять ли сообщение.","Аналитика","Счётчик Яндекс Метрики и запись сеансов отключены. По вопросам обработки данных напишите основателю."],["On this site","The estimator processes answers in your browser. Theme and currency preferences are saved in your browser. When needed, your browser requests reference rates from Frankfurter. "+hosting+" The host processes technical connection information to serve the pages.","Opening Telegram","The estimate button opens a Telegram draft with your selected services, region and any referral code. You decide whether to send it.","Analytics","Yandex Metrica and session recording are disabled. Contact the founder with questions about data handling."]);
 privacyText.push(l("Карта роста", "Growth Map"), l(
   "Карта роста хранит бриф и схемы в вашем браузере. Если вы включите ИИ-разбор, Devlarion передаёт сервису CLODEX ответы брифа без названия и контактов и рассчитанные показатели. Показатели точек и кампаний передаются без их названий. Если вы отдельно разрешите ИИ разобрать текстовое описание, сервис получит введённый текст целиком. Уберите из него имена и контакты перед отправкой.",
   "The Growth Map stores your brief and maps in your browser. If you opt in to AI review, Devlarion sends brief answers without the business name or contact details and calculated figures to CLODEX. Location and campaign figures are sent without their names. If you separately opt in to AI parsing, the service receives your full text. Remove names and contact details before sending."
 ));
 const auBody = renderAuraCase(lang, {
   asset: caseAssets, beta, contact: link(t.cta,id.telegram,"link","telegram"), share: shareButton(),
 });
 const licencePage = `<div class="wrap sub"><h1>${l("Лицензии","Licences")}</h1>
   <p>${l("© 2026 Devlarion. Все права на оригинальные материалы и дизайн защищены.","© 2026 Devlarion. All rights reserved for original materials and design.")}</p>
   <h2>${l("Компоненты сайта","Site components")}</h2>
   <ul>
     <li>${link("Golos Text · SIL OFL 1.1",brand+"fonts/golostext-OFL.txt")}</li>
     <li>${link("Source Serif 4 · SIL OFL 1.1",brand+"fonts/sourceserif4-OFL.txt")}</li>
     <li>${link("Animateicons · MIT",asset+"licenses/animateicons.txt")}</li>
     <li>${link("Simple Icons · CC0",asset+"licenses/simple-icons.txt")}</li>
   </ul><p>${l("Названия и знаки сторонних сервисов принадлежат их владельцам.","Third-party names and marks belong to their owners.")}</p>
 </div>`;
 const audienceContext={sales:site.sales,asset,home,tg:id.telegram,icons,pricing:site.pricing,work,segmentPicker,llmsUrl:base+"llms.txt"};
 const otherPages={"start/":renderStartPage(lang,{home,tg:id.telegram,icons}),...Object.fromEntries(seoRoutes.map(route=>[route,renderGrowthMapSeoPage(lang,route,{home})])),"growth-map/":renderGrowthMapPage(lang,{home,tg:id.telegram,icons,estimator:growthMapPricing,growthMap:{...site.growthMap,endpoint:String(site.growthMap.endpoint||"").replace(/^https:\/\/devlarion\.ru/,base.replace(/\/$/,""))},region:regionControl(lang,asset),exchangeRates:growthMapRates,logo:brand+"logo-horizontal-copper.svg"}),"cabinet/":renderPortalPage(lang,{home,tg:id.telegram,icons,portal:site.portal,referral:site.referral,alternate:url(other,"cabinet/")}),"licenses/":licencePage,"solutions/":renderReadySolutions(lang,id.telegram,site.ready,home),...casePages,...Object.fromEntries(segments.map(page=>[page.route,renderSegmentPage(lang,page.route,audienceContext)])),...Object.fromEntries(topics.map(page=>[page.route,renderTopicPage(lang,page.route,audienceContext)])),...Object.fromEntries(enterprisePages.map(page=>[page.route,renderEnterprisePage(lang,page.route,audienceContext)])),...Object.fromEntries(Object.keys(offerPages).map(route=>[route,renderOfferPage(lang,route,home,site.pricing)])),"links/":contactPage,"aurawatch/":auBody,"privacy/":`<div class="wrap sub"><h1>${privacy}</h1>${[0,2,4,6].map(i=>`<h3>${privacyText[i]}</h3><p ${i===4?"data-analytics-policy":""}>${privacyText[i+1]}</p>`).join("")}<div data-operator></div>${link(l("Написать по вопросам данных","Email us about your data"),"mailto:"+contacts.email)}</div>`};
 for(const route of [...routes,"404.html"]){
 const caseProject = work.find(project => caseRoute(project) === route);
 const audience = audiencePages.find(page=>page.route===route);
 const offer = offerPages[route]?.[lang] ?? audience?.[lang] ?? (route==="start/"?startMeta[lang]:growthMapSeoMeta(lang,route) ?? undefined);
 const isMap = route === "growth-map/";
 const isAura = route === "aurawatch/";
 const styleGroup = !route ? "home" : isAura ? "aurawatch" : caseProject || route === "links/" ? "case" :
   route === "why-website/" ? "picker" : route === "cabinet/" ? "portal" : "common";
 const mapAssets = isMap ? `<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="${asset}growth-map/growth-map.css"><link rel="stylesheet" href="${asset}growth-map/gm-locations.css">${growthMapAssets.map(src => `<script defer src="${asset}${src}"></script>`).join("")}` : "";
 const description = isMap ? growthMapText(lang, "meta.description")
   : caseProject?.result ?? offer?.description ?? (route==="cabinet/"?portalIntro:isAura?aura.description:route==="links/"?t.close:route==="404.html"?l("Страница не найдена.","Page not found."):!route?front.intro:t.intro);
 const dest=url(lang,route),title=isMap?esc(growthMapText(lang, "meta.title")):(caseProject?.name ?? offer?.title ?? (route==="licenses/"?l("Лицензии","Licences"):route==="solutions/"?l("Готовые решения","Ready-made solutions"):route==="cabinet/"?l("Личный кабинет","Client portal"):isAura?"AuraWatch · "+aura.subtitle:route==="privacy/"?privacy:route==="404.html"?"404":route==="links/"?contactTitle:t.title.replace(/<br\s*\/?>/gi," ")))+" — Devlarion";
 const socialImage = isAura ? base + "assets/" + auraCover : abs + "og-" + lang + ".png";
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
       provider:{"@type":"Organization",name:id.brand,url:home},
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
 const schema={"@context":"https://schema.org","@graph":route==="aurawatch/"?[{"@type":"SoftwareApplication",name:"AuraWatch",operatingSystem:"iOS, watchOS",applicationCategory:"BusinessApplication"}]:[{"@type":"ProfessionalService",name:id.brand,url:home,logo:abs+"icon-512.png",sameAs:[id.telegram,id.github,id.threads],founder:{"@type":"Person",name:person}},...audienceSchema,...(seoRoutes.includes(route)?[{"@type":"FAQPage",mainEntity:growthMapSeoFaq(lang,route).map(([q,a])=>({"@type":"Question",name:q,acceptedAnswer:{"@type":"Answer",text:a}}))}]:[]),...(route==="start/"?startPlans.filter(p=>p.price).map(p=>({"@type":"Product",name:"Devlarion · "+p[lang].name,description:p[lang].items.join(". "),brand:{"@type":"Brand",name:id.brand},offers:{"@type":"Offer",price:p.price,priceCurrency:"RUB",availability:"https://schema.org/InStock",url:dest}})):[]),...(!route?[{"@type":"FAQPage",mainEntity:t.faqs.map(([q,a])=>({"@type":"Question",name:q,acceptedAnswer:{"@type":"Answer",text:a}}))}]:[])]};
 files["dist/"+lang+"/"+route+(route.endsWith(".html")?"":"index.html")]=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${navigationMotion}<title>${title}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${dest}">${["en","ru","x-default"].map(k=>`<link rel="alternate" hreflang="${k}" href="${url(k==="ru"?"ru":"en",route)}">`).join("")}<meta property="og:title" content="${title}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${dest}"><meta property="og:locale" content="${ru?"ru_RU":"en_US"}"><meta property="og:image" content="${socialImage}"><meta property="og:image:type" content="${isAura?"image/jpeg":"image/png"}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${isAura?esc(aura.imageAlt):esc(t.title)+" — Devlarion"}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" type="image/svg+xml" href="${brand}favicon.svg"><link rel="icon" type="image/png" sizes="32x32" href="${brand}favicon-32.png"><link rel="icon" type="image/png" sizes="48x48" href="${brand}favicon-48.png"><link rel="apple-touch-icon" href="${brand}apple-touch-icon.png"><link rel="manifest" href="${brand}site.webmanifest"><script>document.documentElement.classList.add("js");${themeScript}</script>${(ru?["cyrillic","latin"]:["latin"]).map(subset=>`<link rel="preload" href="${brand}fonts/onest-${subset}.woff2" as="font" type="font/woff2" crossorigin>`).join("")}${styleLinks[styleGroup]}${mapAssets}<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<","\\u003c")}</script><script defer src="${asset}settings.js"></script><script defer src="${asset}studio.js"></script><script defer src="${asset}devlarion-logo.js"></script><script defer src="${asset}currency.js"></script><script defer src="${asset}commercial.js"></script><script defer src="${asset}solutions.js"></script>${audience?.paybackPackages?`<script defer src="${asset}payback.js"></script>`:""}${(route==="shop/"||route==="compute/"||route==="hardware/")?`<script defer src="${asset}shop.js"></script>`:""}${["compute/","shop/","hardware/"].includes(route)?`<script defer src="${asset}viewer3d.js"></script>`:""}${!route?`<script defer src="${asset}quiz.js"></script>`:""}${route==="cabinet/"?`<script defer src="${asset}portal.js"></script>`:""}<script defer src="${asset}v2.js"></script>${route==="start/"?`<script defer src="${asset}start.js"></script>`:""}${auraScripts}</head><body ${!route?'class="hero-page"':""} data-privacy-url="${home}privacy/"><a class="skip" href="#main">${l("К содержанию","Skip to content")}</a><div class="sheet"><header><div class="wrap bar">${headerLogo(!route)}<nav>${servicesMenu()}${navRest}</nav><div class="tools"><button class="menu" data-menu aria-label="${l("Меню","Menu")}">☰</button>${isMap?"":regionControl(lang,asset)}${themes}${shareButton("","header-share",true)}<a href="${alternate}">${ru?"EN":"RU"}</a>${["links/","404.html"].includes(route) ? "" : tg}</div></div></header><main id="main">${route==="404.html"?`<div class="wrap sub notfound"><p>404</p><h1>${l("Страница не найдена","Page not found")}</h1><p>${l("Возможно, адрес изменился. Вернитесь на главную или откройте каталог услуг.","The address may have changed. Go to the homepage or browse the services.")}</p><div class="actions">${link(l("На главную","Back to homepage"),home,"button")}${link(l("Все услуги","Browse services"),home+"services/","ghost")}</div></div>`:otherPages[route]??homeHTML}</main>${foot(route)}</div>${mobileBar(route)}<div id="progress" aria-hidden="true"></div><dialog id="commands" aria-label="${l("Быстрые действия","Quick actions")}"><form method="dialog"><button aria-label="${l("Закрыть","Close")}">×</button></form><nav>${servicesMenu()}${navRest}<a href="${home}#quiz">${t.estimate}</a><a href="${home}start/">${l("Сайт и бот за 12 990 ₽","Website and bot for 12,990 ₽")}</a>${studioLink}<a href="${alternate}">${ru?"English":"Русский"}</a><button type="button" class="select-theme">${l("Сменить тему","Change theme")}</button>${shareButton()}${tg}</nav></dialog>${shareDialog}</body></html>`;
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
for(const lang of ["ru","en"]) files["dist/"+lang+"/sitemap.xml"]='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>"<url><loc>"+url(lang,r)+"</loc></url>").join("")+"</urlset>";
const robotsAgents = ["*", "GPTBot", "OAI-SearchBot", "PerplexityBot", "YandexBot", "Google-Extended"];
for(const lang of ["ru","en"]) files["dist/"+lang+"/robots.txt"] = robotsAgents.map(agent => `User-agent: ${agent}\nAllow: /\n`).join("\n") + `\nSitemap: ${bases[lang]}sitemap.xml\n`;
const llmsServices = [
  ["Сайт для заявок", "Enquiry website", "website/", ["landing","small"]],
  ["Сайт компании с админкой", "Company website with CMS", "business/", ["web","small"]],
  ["Интернет-магазин", "Online shop", "business/", ["shop","small"]],
  ["Telegram- или MAX-бот", "Telegram or MAX bot", "telegram-bot/", ["automation","small"]],
  ["Мини-приложение с каталогом", "Catalogue mini app", "telegram-bot/", ["mini","small"]],
  ["ИИ-ассистент", "AI assistant", "ai-assistant/", ["assistant","small"]],
  ["Пилот мультиагентной системы", "Multi-agent pilot", "enterprise/", ["agents","medium"]],
  ["SEO-оптимизация", "SEO", "seo/", ["seo","small"]],
  ["GEO-аудит", "GEO audit", "geo/", ["geo","small"]],
  ["Сопровождение", "Support", "support/", ["support","small"]],
];
const llmsPrices = llmsServices.map(([ru,en,route,reference]) => {
  const price = packageStartingPrice(reference, site.pricing);
  const quote = price === null ? "по смете / on request" : "от " + formatStartingPrice(price, "ru") + (route==="support/"?" / мес.":"");
  return `- [${ru} / ${en}](${url("ru",route)}): ${quote}`;
}).join("\n");
const llmsPages = pages => pages.map(page => `- [${page.ru.label}](${url("ru",page.route)}) · [${page.en.label}](${url("en",page.route)})`).join("\n");
const llms = `# Devlarion

> Студия разработки Ильи Ларионова. Сайты, боты, мини-приложения, ИИ и интеграции, SEO, GEO и сопровождение.
> Ilia Larionov’s development studio builds websites, bots, mini apps, AI tools and integrations and offers SEO, GEO and ongoing support.

## Услуги и стартовые цены / Services and starting prices

${llmsPrices}

## Для кого / Who we work with

${llmsPages(segments)}

## Рост / Growth

${llmsPages(topics)}

## Контакты / Contact

- [Telegram](${id.telegram})
- [Threads](${id.threads})
- [Сайт](${url("ru")}) · [Website](${url("en")})
`;

for(const lang of ["ru","en"]) files["dist/"+lang+"/llms.txt"] = llms;
if (bases.ru === "https://devlarion.ru/") {
  files["dist/ru/yandex_f3f4cfac969a4d65.html"] = `<html>
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    </head>
    <body>Verification: f3f4cfac969a4d65</body>
</html>
`;
}
for(const [path,raw] of Object.entries(files)){
 const data = path.endsWith(".html")
   ? versionedAssets.reduce((html, [name, version]) => html.replaceAll(
       `="${asset}${name}"`, `="${asset}${name}?v=${version}"`
     ), raw.replace(/[ \t]+$/gm,""))
   : raw;
 const f=new URL(path,root);
 if(path.startsWith("dist/")){ if(!process.argv.includes("--check")){await mkdir(new URL(".",f),{recursive:true});await writeFile(f,data);} continue; }
 if(process.argv.includes("--check")){if(await readFile(f,"utf8").catch(()=>null)!==data)throw Error("Out of date: "+path);}
 else {await mkdir(new URL(".",f),{recursive:true});await writeFile(f,data);}
}
if(!process.argv.includes("--check")) for(const lang of ["ru","en"]) await cp(new URL("docs/assets/",root),new URL("dist/"+lang+"/assets/",root),{recursive:true});
