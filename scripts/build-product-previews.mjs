import { mkdir, readFile, writeFile } from "node:fs/promises";

const copy = {
  ru: {
    sample: "Пример для иллюстрации",
    city: [["Коммерческий", "сервис"], ["Государственная", "платформа"]],
    attention: ["Пример макета", "Заголовок", "Действие"],
    tutor: ["Задача от руки", "Решение по шагам", "Вычесть 4", "Разделить на 2"],
  },
  en: {
    sample: "Illustrative example",
    city: [["Commercial", "service"], ["Public-sector", "platform"]],
    attention: ["Example layout", "Headline", "Action"],
    tutor: ["Handwritten problem", "Step-by-step solution", "Subtract 4", "Divide by 2"],
  },
  es: {
    sample: "Ejemplo ilustrativo",
    city: [["Servicio", "comercial"], ["Plataforma", "pública"]],
    attention: ["Diseño de ejemplo", "Título", "Acción"],
    tutor: ["Ejercicio escrito a mano", "Solución paso a paso", "Resta 4", "Divide entre 2"],
  },
  de: {
    sample: "Schematisches Beispiel",
    city: [["Kommerzieller", "Dienst"], ["Öffentliche", "Plattform"]],
    attention: ["Beispiellayout", "Überschrift", "Aktion"],
    tutor: ["Handschriftliche Aufgabe", "Lösung in zwei Schritten", "4 abziehen", "Durch 2 teilen"],
  },
  fr: {
    sample: "Exemple illustratif",
    city: [["Service", "commercial"], ["Plateforme", "publique"]],
    attention: ["Maquette d’exemple", "Titre", "Action"],
    tutor: ["Exercice manuscrit", "Résolution en deux étapes", "Soustraire 4", "Diviser par 2"],
  },
};

const escape = text => text.replace(/[&<>]/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;",
})[character]);

const ink = "#f4e9dd", mute = "#9fb0c1", copper = "#e79d70", deep = "#b9714c", card = "#1f2b3b", edge = "#ffffff24";
const label = (text, x, y, {size = 18, anchor = "middle", weight = 600, color = ink, family = ""} = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}"${family ? ` font-family="${family}"` : ""}>${escape(text)}</text>`;

const frame = (lang, words, body) => `<svg xmlns="http://www.w3.org/2000/svg" xml:lang="${lang}" width="480" height="300" viewBox="0 0 480 300" role="img">
  <title>${escape(words.sample)}</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d2a39"/><stop offset="1" stop-color="#0f1720"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${copper}" stop-opacity=".42"/><stop offset="1" stop-color="${copper}" stop-opacity="0"/></radialGradient>
    <radialGradient id="heat" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff6a3d" stop-opacity=".85"/><stop offset=".5" stop-color="#f2a244" stop-opacity=".4"/><stop offset="1" stop-color="#f2a244" stop-opacity="0"/></radialGradient>
    <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#fff" opacity=".07"/></pattern>
  </defs>
  <rect width="480" height="300" fill="url(#bg)"/>
  <rect width="480" height="300" fill="url(#dots)"/>
  <ellipse cx="240" cy="150" rx="230" ry="120" fill="url(#glow)" opacity=".5"/>
  <g font-family="system-ui, sans-serif">
    ${label(words.sample.toUpperCase(), 240, 34, {size: 11, weight: 650, color: copper}).replace("<text ", '<text letter-spacing="2" ')}
    ${body.trimStart()}
  </g>
</svg>
`;

function city(words) {
  const panel = (x, lines) => `<rect x="${x}" y="70" width="170" height="170" rx="16" fill="${card}" stroke="${edge}"/>
    <rect x="${x + 1}" y="71" width="168" height="40" rx="15" fill="#fff" opacity=".03"/>
    ${lines.map((text, index) => label(text, x + 85, 196 + index * 21, {size: 15})).join("\n")}`;
  return `
    ${panel(32, words.city[0])}
    ${panel(278, words.city[1])}
    <g transform="translate(0 -4)" fill="none" stroke="${copper}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <rect x="95" y="104" width="44" height="32" rx="6" fill="${copper}" fill-opacity=".14"/>
      <path d="M95 114h44m-35 9h20m-20 7h13"/>
      <path d="M342 138v-22m13 22v-22m13 22v-22m13 22v-22m-47 22h52m-51-23h50l-25-17Z" fill="${copper}" fill-opacity=".1"/>
    </g>
    <circle cx="240" cy="138" r="30" fill="url(#glow)"/>
    <path d="M206 128h56m-10-9 10 9-10 9" fill="none" stroke="${copper}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M274 156h-56m10-9-10 9 10 9" fill="none" stroke="${deep}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="198" y="256" width="84" height="22" rx="11" fill="none" stroke="${copper}" stroke-opacity=".5"/>
    <path d="M221 267h0m-4-3v-2a4 4 0 0 1 8 0v2m-9 0h10v8h-10Z" fill="none" stroke="${copper}" stroke-width="1.6" stroke-linecap="round" transform="translate(4 -6)"/>
    ${label("NDA", 252, 271, {size: 12, weight: 650, color: copper})}`;
}
function attention(words) {
  const [layout, headline, action] = words.attention;
  return `
    <rect x="48" y="54" width="384" height="198" rx="16" fill="${card}" stroke="${edge}"/>
    <path d="M48 90h384" stroke="${edge}"/>
    <circle cx="66" cy="72" r="3.5" fill="#ff7b66"/><circle cx="80" cy="72" r="3.5" fill="#f2c25c"/><circle cx="94" cy="72" r="3.5" fill="#6fd08c"/>
    ${label(layout, 240, 77, {size: 13, weight: 550, color: mute})}
    <circle cx="150" cy="148" r="58" fill="url(#heat)"/>
    <circle cx="130" cy="216" r="42" fill="url(#heat)" opacity=".8"/>
    <circle cx="348" cy="160" r="38" fill="url(#heat)" opacity=".55"/>
    <rect x="72" y="108" width="190" height="14" rx="7" fill="#fff" opacity=".12"/>
    ${label(headline, 72, 152, {size: 24, anchor: "start", weight: 700})}
    <rect x="72" y="166" width="150" height="7" rx="3.5" fill="#fff" opacity=".12"/><rect x="72" y="180" width="118" height="7" rx="3.5" fill="#fff" opacity=".1"/>
    <rect x="72" y="200" width="112" height="32" rx="16" fill="${copper}"/>
    ${label(action, 128, 221, {size: 15, color: "#1b1510"})}
    <rect x="290" y="108" width="118" height="124" rx="12" fill="#2a394d"/>
    <path d="M300 214l26-34 18 20 24-26 40 40" fill="none" stroke="#6f8399" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M196 146L204 216 346 160" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" stroke-dasharray="4 5" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[196, 146, "1"], [204, 216, "2"], [346, 160, "3"]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff"/>${label(n, x, y + 4, {size: 11, weight: 700, color: "#1b1510"})}`).join("")}`;
}

function tutor(words) {
  const [problem, solution, subtract, divide] = words.tutor;
  return `
    <rect x="28" y="62" width="196" height="178" rx="14" fill="#f2e9dc"/>
    <path d="M40 128h172m-172 28h172m-172 28h172" stroke="#c9b8a4" stroke-width="1"/>
    <path d="M58 76v152" stroke="#e08c78" stroke-width="1.2" opacity=".7"/>
    ${label(problem, 130, 100, {size: 13, weight: 600, color: "#6b5846"})}
    ${label("2x + 4 = 10", 132, 150, {size: 28, weight: 500, color: "#243a5e", family: "'Bradley Hand', 'Segoe Print', cursive"})}
    <circle cx="242" cy="150" r="22" fill="url(#glow)"/>
    <path d="M232 150h20m-8-8 8 8-8 8" fill="none" stroke="${copper}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="262" y="62" width="190" height="178" rx="14" fill="${card}" stroke="${edge}"/>
    ${label(solution, 357, 92, {size: 13, color: mute})}
    <circle cx="282" cy="124" r="8" fill="${copper}" opacity=".2"/><path d="M278 124l3 3 5-6" fill="none" stroke="${copper}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${label(subtract, 298, 129, {size: 14, anchor: "start", color: mute})}
    ${label("2x = 6", 436, 129, {size: 19, anchor: "end"})}
    <path d="M276 148h162" stroke="${edge}"/>
    <circle cx="282" cy="172" r="8" fill="${copper}" opacity=".2"/><path d="M278 172l3 3 5-6" fill="none" stroke="${copper}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${label(divide, 298, 177, {size: 14, anchor: "start", color: mute})}
    <rect x="352" y="188" width="86" height="40" rx="12" fill="${copper}"/>
    ${label("x = 3", 395, 215, {size: 22, weight: 700, color: "#1b1510"})}`;
}

const drawings = {"city-integration": city, "cognivue-attention": attention, "axenta-tutor": tutor};
const root = new URL("../docs/assets/products/localized/", import.meta.url);
const base = new URL("../docs/assets/products/", import.meta.url);
const check = process.argv.includes("--check");
for (const [lang, words] of Object.entries(copy)) {
  const directory = lang === "ru" ? base : new URL(lang + "/", root);
  if (!check) await mkdir(directory, {recursive: true});
  for (const [name, draw] of Object.entries(drawings)) {
    const target = new URL(name + ".svg", directory);
    const markup = frame(lang, words, draw(words));
    if (check) {
      if (await readFile(target, "utf8") !== markup) throw new Error("Out of date: " + target.pathname);
    } else await writeFile(target, markup);
  }
}
