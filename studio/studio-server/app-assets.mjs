// Studio v2: the materials and the look of an app. Photos and reference screenshots are uploaded by the owner,
// design settings are validated here, and colours, font, corners and spacing can be changed instantly by
// rewriting one marked CSS block, without asking the model again.

export const imageKinds = ['photo', 'reference']
export const limits = { photo: 16, reference: 4, uploadBytes: 6 * 1024 * 1024, totalBytes: 40 * 1024 * 1024 }

export const fontStacks = {
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  rounded: "ui-rounded, 'SF Pro Rounded', 'Hiragino Maru Gothic ProN', system-ui, sans-serif",
  mono: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  display: "'Avenir Next', 'Segoe UI', system-ui, sans-serif",
}
const radii = { sharp: '2px', soft: '10px', round: '24px' }
const spaces = { compact: '0.8', regular: '1', airy: '1.3' }

const choice = values => value => values.includes(value)
const color = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
const text = limit => value => typeof value === 'string' && value.length <= limit && !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)

const sectionIds = ['about', 'services', 'prices', 'gallery', 'faq', 'contacts', 'booking', 'steps', 'team']
const scalar = {
  style: choice(['strict', 'warm', 'bright', 'minimal', 'premium', 'playful']),
  mode: choice(['light', 'dark', 'auto']),
  font: choice(Object.keys(fontStacks)),
  radius: choice(Object.keys(radii)),
  density: choice(Object.keys(spaces)),
  hero: choice(['text', 'image', 'split']),
  motion: choice(['none', 'subtle']),
  tone: choice(['formal', 'friendly', 'bold']),
  language: choice(['ru', 'en']),
  notes: text(1000),
}

/** Returns a clean settings object, or null when something is out of range. Unknown keys are dropped. */
export function validateSettings(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const clean = {}
  for (const [key, test] of Object.entries(scalar)) {
    if (raw[key] === undefined || raw[key] === '') continue
    if (!test(raw[key])) return null
    clean[key] = raw[key]
  }
  if (raw.palette !== undefined) {
    if (raw.palette === null || typeof raw.palette !== 'object') return null
    clean.palette = {}
    for (const key of ['accent', 'bg', 'ink']) {
      if (raw.palette[key] === undefined || raw.palette[key] === '') continue
      if (!color(raw.palette[key])) return null
      clean.palette[key] = raw.palette[key].toLowerCase()
    }
  }
  if (raw.sections !== undefined) {
    if (!Array.isArray(raw.sections) || raw.sections.length > sectionIds.length || raw.sections.some(id => !sectionIds.includes(id))) return null
    clean.sections = [...new Set(raw.sections)]
  }
  if (raw.contacts !== undefined) {
    if (raw.contacts === null || typeof raw.contacts !== 'object') return null
    clean.contacts = {}
    for (const key of ['phone', 'telegram', 'email', 'address', 'hours']) {
      if (raw.contacts[key] === undefined || raw.contacts[key] === '') continue
      if (!text(120)(raw.contacts[key])) return null
      clean.contacts[key] = raw.contacts[key].trim()
    }
  }
  return clean
}

export function mergeSettings(current = {}, patch = {}) {
  return { ...current, ...patch, palette: { ...current.palette, ...patch.palette }, contacts: { ...current.contacts, ...patch.contacts } }
}

const themeStart = '/* dl-theme:start */'
const themeEnd = '/* dl-theme:end */'

export function themeBlock(settings = {}) {
  const dark = settings.mode === 'dark'
  const palette = {
    accent: settings.palette?.accent ?? '#2f6f5e',
    bg: settings.palette?.bg ?? (dark ? '#14181b' : '#fbfaf7'),
    ink: settings.palette?.ink ?? (dark ? '#eeeae3' : '#1d2118'),
  }
  const lines = [
    `--dl-accent:${palette.accent}`, `--dl-bg:${palette.bg}`, `--dl-ink:${palette.ink}`,
    `--dl-font:${fontStacks[settings.font] ?? fontStacks.sans}`, `--dl-radius:${radii[settings.radius] ?? radii.soft}`, `--dl-space:${spaces[settings.density] ?? '1'}`,
  ]
  return `${themeStart}\n:root{${lines.join(';')}}\n${themeEnd}\n`
}

/** Replaces the marked block, or puts it on top. Reports whether the stylesheet actually uses the variables. */
export function applyThemeBlock(css, settings) {
  const block = themeBlock(settings)
  const start = css.indexOf(themeStart)
  const end = css.indexOf(themeEnd)
  const next = start !== -1 && end > start
    ? css.slice(0, start) + block + css.slice(end + themeEnd.length).replace(/^\n/, '')
    : block + css
  return { css: next, usesVariables: /var\(\s*--dl-/.test(next.replace(block, '')) }
}

/** File type from the first bytes, never from the name or the declared type. SVG is refused on purpose. */
export function sniffImage(buffer) {
  if (buffer.length < 12) return null
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { type: 'image/jpeg', extension: 'jpg' }
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { type: 'image/png', extension: 'png' }
  if (buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') return { type: 'image/webp', extension: 'webp' }
  return null
}

export async function readRaw(request, limit, makeError) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > limit) throw makeError(413, 'body_limit', 'Файл слишком большой.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export const assetNamePattern = /^(?:photo|ref)-\d{1,3}\.(?:jpg|png|webp)$/
export const assetMime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
