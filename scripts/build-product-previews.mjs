import { mkdir, readFile, writeFile } from "node:fs/promises";

const copy = {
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

const label = (text, x, y, {size = 18, anchor = "middle", weight = 600, color = "#41342e"} = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}">${escape(text)}</text>`;

const frame = (lang, words, body) => `<svg xmlns="http://www.w3.org/2000/svg" xml:lang="${lang}" width="480" height="300" viewBox="0 0 480 300" role="img">
  <title>${escape(words.sample)}</title>
  <rect x="14" y="12" width="452" height="276" rx="20" fill="#fbf4eb" stroke="#ded0c2"/>
  <g font-family="system-ui, sans-serif">
    ${label(words.sample, 240, 40, {size: 15, weight: 650, color: "#705643"})}
    ${body.trimStart()}
  </g>
</svg>
`;

function city(words) {
  const panel = (x, y, lines) => `<rect x="${x}" y="${y}" width="155" height="145" rx="14" fill="#fffdf9" stroke="#b09b89"/>
    ${lines.map((text, index) => label(text, x + 77.5, y + 97 + index * 23)).join("\n")}`;
  return `
    ${panel(41, 79, words.city[0])}
    ${panel(284, 79, words.city[1])}
    <rect x="95" y="103" width="47" height="34" rx="5" fill="#efdfd2" stroke="#995d42" stroke-width="2"/>
    <path d="M95 111h47m-38 9h23m-23 7h15M335 136v-21m14 21v-21m15 21v-21m15 21v-21m-47 21h50m-49-22h47l-24-16Z" fill="none" stroke="#995d42" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M209 137h62m-11-10 11 10-11 10m11 23h-62m11-10-11 10 11 10" fill="none" stroke="#995d42" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function attention(words) {
  const [layout, headline, action] = words.attention;
  return `
    <rect x="53" y="61" width="374" height="174" rx="16" fill="#fffdf9" stroke="#b09b89"/>
    <path d="M53 98h374" stroke="#ddcec1"/>
    <circle cx="70" cy="79" r="3" fill="#b09b89"/><circle cx="82" cy="79" r="3" fill="#b09b89"/>
    ${label(layout, 240, 85, {size: 16})}
    <circle cx="150" cy="128" r="42" fill="#ce7852" opacity=".22"/>
    <circle cx="148" cy="191" r="32" fill="#ce7852" opacity=".3"/>
    <rect x="297" y="115" width="98" height="94" rx="9" fill="#ecddd0"/>
    <path d="M306 190l18-24 13 13 17-17 29 28" fill="none" stroke="#ac8d76" stroke-width="2"/>
    <circle cx="353" cy="154" r="24" fill="#ce7852" opacity=".24"/>
    ${label(headline, 150, 134, {size: 20})}
    <rect x="93" y="176" width="110" height="30" rx="15" fill="#995d42"/>
    ${label(action, 148, 196, {size: 16, color: "#fffdf9"})}`;
}

function tutor(words) {
  const [problem, solution, subtract, divide] = words.tutor;
  return `
    <rect x="31" y="69" width="191" height="160" rx="12" fill="#fffdf9" stroke="#b09b89"/>
    <path d="M43 133h166m-166 26h166m-166 26h166m-152-65v96" stroke="#e5d7ca"/>
    ${label(problem, 126.5, 103, {size: 14})}
    ${label("2x + 4 = 10", 126.5, 155, {size: 25})}
    <path d="M230 149h21m-8-8 8 8-8 8" fill="none" stroke="#995d42" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="259" y="69" width="190" height="160" rx="12" fill="#fffdf9" stroke="#b09b89"/>
    ${label(solution, 354, 103, {size: 14})}
    ${label(subtract, 278, 134, {size: 14, anchor: "start", color: "#705643"})}
    ${label("2x = 6", 429, 156, {size: 20, anchor: "end"})}
    <path d="M277 167h153" stroke="#e5d7ca"/>
    ${label(divide, 278, 187, {size: 14, anchor: "start", color: "#705643"})}
    ${label("x = 3", 429, 212, {size: 22, anchor: "end", color: "#824329"})}`;
}

const drawings = {"city-integration": city, "cognivue-attention": attention, "axenta-tutor": tutor};
const root = new URL("../docs/assets/products/localized/", import.meta.url);
const check = process.argv.includes("--check");
for (const [lang, words] of Object.entries(copy)) {
  const directory = new URL(lang + "/", root);
  if (!check) await mkdir(directory, {recursive: true});
  for (const [name, draw] of Object.entries(drawings)) {
    const target = new URL(name + ".svg", directory);
    const markup = frame(lang, words, draw(words));
    if (check) {
      if (await readFile(target, "utf8") !== markup) throw new Error("Out of date: " + target.pathname);
    } else await writeFile(target, markup);
  }
}
