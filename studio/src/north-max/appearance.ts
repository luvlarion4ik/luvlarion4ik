import type { CSSProperties } from 'react'

export const menuSectionIds = ['travel', 'shopping', 'appointments', 'municipal'] as const
export type MenuSectionId = typeof menuSectionIds[number]
export type MenuLayout = 'sections' | 'tiles' | 'list' | 'compact'
type Palette = { accent: string; surface: string; ink: string }

export interface MenuAppearance {
  layout: MenuLayout
  palette: Palette
  radius: number
  scale: number
  spacing: number
  showDescriptions: boolean
  title: string
  subtitle: string
  order: MenuSectionId[]
  sectionTitles: Partial<Record<MenuSectionId, string>>
  taskTitles: Record<string, string>
  taskOrder: Partial<Record<MenuSectionId, string[]>>
}

export const appearancePresets = [
  { id: 'forest', name: 'Мята', colors: { accent: '#0c685a', surface: '#f4f7f3', ink: '#132d32' } },
  { id: 'indigo', name: 'Индиго', colors: { accent: '#4535a9', surface: '#f2effb', ink: '#252042' } },
  { id: 'clay', name: 'Терракота', colors: { accent: '#a6422b', surface: '#fbf0e6', ink: '#392821' } },
  { id: 'sky', name: 'Лазурь', colors: { accent: '#075f9b', surface: '#eef6fa', ink: '#183447' } },
  { id: 'graphite', name: 'Графит', colors: { accent: '#81bca6', surface: '#192526', ink: '#ebf3ef' } },
] satisfies { id: string; name: string; colors: Palette }[]

export const APPEARANCE_STORAGE = 'north-max.appearance.v1'
const hex = /^#[0-9a-f]{6}$/i
const layouts = new Set<MenuLayout>(['sections', 'tiles', 'list', 'compact'])

export function defaultAppearance(title: string, surface?: string, ink?: string): MenuAppearance {
  const palette = appearancePresets[0].colors
  return {
    layout: 'sections',
    palette: { ...palette, surface: surface && hex.test(surface) ? surface : palette.surface, ink: ink && hex.test(ink) ? ink : palette.ink },
    radius: 15,
    scale: 100,
    spacing: 100,
    showDescriptions: true,
    title,
    subtitle: 'Выберите задачу или найдите услугу.',
    order: [...menuSectionIds],
    sectionTitles: {},
    taskTitles: {},
    taskOrder: {},
  }
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function bounded(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback
}

function valueText(value: unknown, max: number, fallback = '') {
  return typeof value === 'string' ? value.slice(0, max) : fallback
}

function savedColor(value: unknown, fallback: string) {
  return typeof value === 'string' && hex.test(value) ? value.toLowerCase() : fallback
}

function validSection(id: unknown): id is MenuSectionId {
  return typeof id === 'string' && (menuSectionIds as readonly string[]).includes(id)
}

export function normalizeAppearance(value: unknown, fallback: MenuAppearance): MenuAppearance {
  const saved = object(value)
  const palette = object(saved.palette)
  const sections = object(saved.sectionTitles)
  const taskOrders = object(saved.taskOrder)
  const order = Array.isArray(saved.order) ? saved.order.filter(validSection) : []
  const sectionTitles: MenuAppearance['sectionTitles'] = {}
  const taskOrder: MenuAppearance['taskOrder'] = {}
  for (const id of menuSectionIds) {
    if (typeof sections[id] === 'string') sectionTitles[id] = valueText(sections[id], 58)
    const entries = taskOrders[id]
    if (Array.isArray(entries)) {
      taskOrder[id] = [...new Set(entries.filter((entry): entry is string => typeof entry === 'string' && entry.length <= 60))].slice(0, 20)
    }
  }
  const taskTitles = Object.fromEntries(Object.entries(object(saved.taskTitles))
    .filter(([id, label]) => id.length <= 60 && typeof label === 'string').slice(0, 25)
    .map(([id, label]) => [id, valueText(label, 72)]))
  return {
    ...fallback,
    layout: layouts.has(saved.layout as MenuLayout) ? saved.layout as MenuLayout : fallback.layout,
    palette: {
      accent: savedColor(palette.accent, fallback.palette.accent),
      surface: savedColor(palette.surface, fallback.palette.surface),
      ink: savedColor(palette.ink, fallback.palette.ink),
    },
    radius: bounded(saved.radius, 0, 28, fallback.radius),
    scale: bounded(saved.scale, 85, 125, fallback.scale),
    spacing: bounded(saved.spacing, 70, 135, fallback.spacing),
    showDescriptions: typeof saved.showDescriptions === 'boolean' ? saved.showDescriptions : fallback.showDescriptions,
    title: valueText(saved.title, 72, fallback.title),
    subtitle: valueText(saved.subtitle, 120, fallback.subtitle),
    order: [...new Set([...order, ...menuSectionIds])],
    sectionTitles,
    taskTitles,
    taskOrder,
  }
}

export function restoreAppearance(fallback: MenuAppearance): MenuAppearance {
  try {
    return normalizeAppearance(JSON.parse(localStorage.getItem(APPEARANCE_STORAGE) ?? '{}'), fallback)
  } catch {
    return fallback
  }
}

export function sortedBy<T>(items: readonly T[], order: readonly string[], id: (item: T) => string): T[] {
  const indexes = new Map(order.map((key, index) => [key, index]))
  return [...items].sort((a, b) => (indexes.get(id(a)) ?? order.length) - (indexes.get(id(b)) ?? order.length))
}

function luminance(color: string) {
  const rgb = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16) / 255)
    .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]
}

function contrast(a: string, b: string) {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05)
}

function mix(a: string, b: string, weight: number) {
  return '#' + [1, 3, 5].map(offset => {
    const first = parseInt(a.slice(offset, offset + 2), 16)
    const second = parseInt(b.slice(offset, offset + 2), 16)
    return Math.round(first * weight + second * (1 - weight)).toString(16).padStart(2, '0')
  }).join('')
}

function bestInk(background: string) {
  return contrast(background, '#ffffff') >= contrast(background, '#101d21') ? '#ffffff' : '#101d21'
}

export function appearanceStyle(value: MenuAppearance): CSSProperties {
  const { accent, surface, ink } = value.palette
  const dark = luminance(surface) < .32
  const card = mix(surface, '#ffffff', dark ? .9 : .2)
  const text = contrast(ink, card) >= 4.5 && contrast(ink, surface) >= 4.5
    ? ink : bestInk(dark ? card : surface)
  const readableAccent = contrast(accent, card) >= 4.5 && contrast(accent, surface) >= 4.5 ? accent : text
  const onAccent = bestInk(accent)
  const hero = mix(accent, '#101c24', .37)
  return {
    '--nm-accent': accent,
    '--nm-accent-ink': readableAccent,
    '--nm-on-accent': onAccent,
    '--nm-surface': surface,
    '--nm-ink': text,
    '--nm-muted': mix(text, card, .72),
    '--nm-line': mix(text, card, .16),
    '--nm-white': card,
    '--nm-soft': mix(accent, card, dark ? .19 : .09),
    '--nm-hero': hero,
    '--nm-hero-ink': contrast(ink, hero) >= 4.5 ? ink : bestInk(hero),
    '--nm-menu-radius': `${value.radius}px`,
    '--nm-menu-scale': value.scale / 100,
    '--nm-menu-spacing': value.spacing / 100,
  } as CSSProperties
}
