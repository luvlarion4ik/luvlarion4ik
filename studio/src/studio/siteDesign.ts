export const siteDesigns = [
  { id: 'editorial', theme: 'ink', label: 'Журнальный', description: 'Выразительный заголовок и крупная фотография' },
  { id: 'natural', theme: 'sage', label: 'Природный', description: 'Спокойная палитра и мягкие формы' },
  { id: 'bold', theme: 'blue', label: 'Контрастный', description: 'Насыщенный цвет и чёткая геометрия' },
] as const

export type SiteDesignStyle = (typeof siteDesigns)[number]['id']
