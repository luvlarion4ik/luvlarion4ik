import { appearancePresets, defaultAppearance, normalizeAppearance, type MenuAppearance, type MenuLayout } from '../appearance'

export interface FitupSelection {
  paletteIds: string[]
  favoritePalette: string
  layout: MenuLayout
  alternativeLayout?: MenuLayout
  image: 'top' | 'left' | 'right' | 'none'
  density: 'compact' | 'standard' | 'airy'
  corners: 'straight' | 'soft' | 'round'
  descriptions: boolean
  menuAppearance?: MenuAppearance
}

export const fitupPalettes = [
  ...appearancePresets,
  { id: 'dune', name: 'Песок', colors: { accent: '#7b511c', surface: '#f7f1e5', ink: '#352c20' } },
  { id: 'berry', name: 'Ягода', colors: { accent: '#943057', surface: '#fcf0f4', ink: '#452438' } },
  { id: 'night', name: 'Полярная ночь', colors: { accent: '#9abaff', surface: '#171e32', ink: '#ebeffc' } },
]
export const layoutOptions = [
  { id: 'sections', label: 'Разделы', description: 'Пункты раскрываются внутри выбранной категории.' },
  { id: 'tiles', label: 'Плитки', description: 'Каждая услуга видна отдельной карточкой в сетке.' },
  { id: 'list', label: 'Список', description: 'Все пункты сразу видны в одном вертикальном списке.' },
  { id: 'compact', label: 'Компактный', description: 'Невысокие карточки помещают больше услуг на экран.' },
] as const
export const imageOptions = [
  { id: 'top', label: 'Сверху', description: 'Большая фотография над заголовком.' },
  { id: 'left', label: 'Слева', description: 'Фото слева, заголовок и описание справа.' },
  { id: 'right', label: 'Справа', description: 'Заголовок слева, фото занимает правую часть.' },
  { id: 'none', label: 'Без фото', description: 'Заголовок и описание на однотонной плашке.' },
] as const
export const densityOptions = [
  { id: 'compact', label: 'Плотно', description: 'Меньше отступы, больше задач помещается на экране.' },
  { id: 'standard', label: 'Средне', description: 'Стандартная высота и отступы меню.' },
  { id: 'airy', label: 'Свободно', description: 'Крупнее текст и свободнее интервалы.' },
] as const
export const cornerOptions = [
  { id: 'straight', label: 'Прямые', description: 'Прямоугольные карточки и кнопки.' },
  { id: 'soft', label: 'Мягкие', description: 'Умеренные скругления по всему меню.' },
  { id: 'round', label: 'Круглые', description: 'Заметно округлённые панели.' },
] as const

export const defaultFitup: FitupSelection = {
  paletteIds: ['forest', 'indigo'],
  favoritePalette: 'forest',
  layout: 'sections',
  alternativeLayout: undefined,
  image: 'right',
  density: 'standard',
  corners: 'soft',
  descriptions: true,
}
export const FITUP_STORAGE = 'north-max.fitup.v2'

const paletteIds = new Set(fitupPalettes.map(palette => palette.id))
const customPaletteId = 'custom'
const maxShareLength = 16_000
const density = {
  compact: { scale: 95, spacing: 78 },
  standard: { scale: 100, spacing: 100 },
  airy: { scale: 105, spacing: 127 },
}
const radius = { straight: 0, soft: 14, round: 26 }

function option<T extends string>(choices: readonly { id: T }[], key: unknown): T | undefined {
  return choices.find(choice => choice.id === key)?.id
}

export function normalizeFitup(data: unknown, final = false): FitupSelection | undefined {
  if (!data || typeof data !== 'object') return undefined
  const value = data as Record<string, unknown>
  const custom = value.menuAppearance && typeof value.menuAppearance === 'object' && !Array.isArray(value.menuAppearance)
  const preferred = new Set<string>()
  if (Array.isArray(value.paletteIds)) {
    for (const id of value.paletteIds) {
      if (typeof id === 'string' && (paletteIds.has(id) || (custom && id === customPaletteId))) preferred.add(id)
    }
  }
  const selected = [...preferred].slice(0, 4)
  const favoritePalette = typeof value.favoritePalette === 'string' && selected.includes(value.favoritePalette)
    ? value.favoritePalette : selected[0] ?? ''
  const layout = option(layoutOptions, value.layout)
  const alternativeLayout = option(layoutOptions, value.alternativeLayout)
  const image = option(imageOptions, value.image)
  const spacing = option(densityOptions, value.density)
  const corners = option(cornerOptions, value.corners)
  if (final && (selected.length < 2 || !layout || !image || !spacing || !corners || typeof value.descriptions !== 'boolean')) return undefined
  const selection: FitupSelection = {
    paletteIds: selected,
    favoritePalette,
    layout: layout ?? defaultFitup.layout,
    alternativeLayout: alternativeLayout === layout ? undefined : alternativeLayout,
    image: image ?? defaultFitup.image,
    density: spacing ?? defaultFitup.density,
    corners: corners ?? defaultFitup.corners,
    descriptions: typeof value.descriptions === 'boolean' ? value.descriptions : defaultFitup.descriptions,
  }
  if (custom) selection.menuAppearance = normalizeAppearance(value.menuAppearance, variantAppearance(selection))
  return selection
}

export function restoreFitup(legacyAppearance?: MenuAppearance): FitupSelection {
  try {
    const current = localStorage.getItem(FITUP_STORAGE)
    const stored = current ?? localStorage.getItem('north-max.fitup.v1')
    const selection = stored ? normalizeFitup(JSON.parse(stored)) ?? defaultFitup : defaultFitup
    return !current && legacyAppearance && !selection.menuAppearance
      ? fitupWithMenuAppearance(selection, legacyAppearance) : selection
  } catch {
    return defaultFitup
  }
}

// Versioned, URL-safe preferences. No account, storage or generated document is needed to open a shared result.
export function encodeFitup(value: FitupSelection): string | undefined {
  const selection = normalizeFitup(value, true)
  if (!selection) return undefined
  const values: unknown[] = [
    selection.menuAppearance ? 2 : 1, selection.paletteIds, selection.favoritePalette, selection.layout, selection.alternativeLayout ?? '',
    selection.image, selection.density, selection.corners, selection.descriptions,
  ]
  if (selection.menuAppearance) {
    const { palette, radius, scale, spacing, title, subtitle, order, sectionTitles, taskTitles, taskOrder } = selection.menuAppearance
    values.push({ palette, radius, scale, spacing, title, subtitle, order, sectionTitles, taskTitles, taskOrder })
  }
  const bytes = new TextEncoder().encode(JSON.stringify(values))
  const encoded = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return encoded.length <= maxShareLength ? encoded : undefined
}

export function decodeFitup(token: string | undefined): FitupSelection | undefined {
  if (!token || token.length > maxShareLength || !/^[A-Za-z0-9_-]+$/.test(token)) return undefined
  try {
    const bytes = Uint8Array.from(atob(token.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0))
    const values: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!Array.isArray(values) || !(values[0] === 1 && values.length === 9 || values[0] === 2 && values.length === 10)) return undefined
    const [, paletteIds, favoritePalette, layout, alternativeLayout, image, density, corners, descriptions, menuAppearance] = values
    return normalizeFitup({ paletteIds, favoritePalette, layout, alternativeLayout, image, density, corners, descriptions, menuAppearance }, true)
  } catch {
    return undefined
  }
}

export function fitupPalette(selection: FitupSelection, paletteId = selection.favoritePalette) {
  if (paletteId === customPaletteId && selection.menuAppearance) {
    return { id: customPaletteId, name: 'Своя палитра', colors: selection.menuAppearance.palette }
  }
  return fitupPalettes.find(item => item.id === paletteId) ?? fitupPalettes[0]
}

export function variantAppearance(selection: FitupSelection, paletteId?: string, layout?: MenuLayout): MenuAppearance {
  return {
    ...defaultAppearance('Что нужно сделать?'),
    ...density[selection.density],
    radius: radius[selection.corners],
    ...selection.menuAppearance,
    palette: fitupPalette(selection, paletteId).colors,
    layout: layout ?? selection.layout,
    showDescriptions: selection.descriptions,
  }
}

export function fitupWithMenuAppearance(selection: FitupSelection, value: MenuAppearance): FitupSelection {
  const previous = variantAppearance(selection)
  const paletteChanged = value.palette.accent !== previous.palette.accent || value.palette.surface !== previous.palette.surface || value.palette.ink !== previous.palette.ink
  const paletteIds = paletteChanged && !selection.paletteIds.includes(customPaletteId)
    ? [customPaletteId, ...selection.paletteIds.filter(id => id !== selection.favoritePalette)]
    : selection.paletteIds
  const closestDensity = densityOptions.reduce((best, item) =>
    Math.abs(density[item.id].spacing - value.spacing) < Math.abs(density[best.id].spacing - value.spacing) ? item : best)
  const closestCorners = cornerOptions.reduce((best, item) =>
    Math.abs(radius[item.id] - value.radius) < Math.abs(radius[best.id] - value.radius) ? item : best)
  return {
    ...selection,
    paletteIds,
    favoritePalette: paletteChanged ? customPaletteId : selection.favoritePalette,
    layout: value.layout,
    alternativeLayout: value.layout === selection.alternativeLayout ? undefined : selection.alternativeLayout,
    density: value.spacing === previous.spacing ? selection.density : closestDensity.id,
    corners: value.radius === previous.radius ? selection.corners : closestCorners.id,
    descriptions: value.showDescriptions,
    menuAppearance: { ...value, palette: paletteChanged ? value.palette : selection.menuAppearance?.palette ?? value.palette },
  }
}

export function withFitupDensity(selection: FitupSelection, spacing: FitupSelection['density']): FitupSelection {
  const menuAppearance = selection.menuAppearance && { ...selection.menuAppearance, ...density[spacing] }
  return { ...selection, density: spacing, menuAppearance }
}

export function withFitupCorners(selection: FitupSelection, corners: FitupSelection['corners']): FitupSelection {
  const menuAppearance = selection.menuAppearance && { ...selection.menuAppearance, radius: radius[corners] }
  return { ...selection, corners, menuAppearance }
}

export function fitupVariants(selection: FitupSelection): { id: string; label: string; layout: MenuLayout; paletteId: string }[] {
  const ordered = [...new Set([selection.favoritePalette, ...selection.paletteIds])]
    .filter(id => paletteIds.has(id) || (selection.menuAppearance && id === customPaletteId))
  const picks = ordered.map(id => ({
    id,
    paletteId: id,
    layout: selection.layout,
    label: fitupPalette(selection, id).name,
  }))
  if (selection.alternativeLayout && selection.alternativeLayout !== selection.layout) {
    const name = layoutOptions.find(item => item.id === selection.alternativeLayout)?.label
    picks.push({
      id: 'alternative-layout',
      paletteId: ordered[0] ?? defaultFitup.favoritePalette,
      layout: selection.alternativeLayout,
      label: name ?? 'Другой формат',
    })
  }
  return picks
}
