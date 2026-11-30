// Keep this resolver identical to portal/catalog-selection.mjs in the cabinet deployment.
import { validStudioCatalog } from './site-structure.mjs'

const id = /^[a-z0-9][a-z0-9_-]{0,47}$/
const isId = value => typeof value === 'string' && id.test(value)

export function validCatalogSelection(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => ['itemId', 'options', 'total'].includes(key))
    && isId(value.itemId) && Array.isArray(value.options) && value.options.length <= 72
    && value.options.every(option => option !== null && typeof option === 'object' && !Array.isArray(option)
      && Object.keys(option).length === 2 && Object.hasOwn(option, 'groupId') && Object.hasOwn(option, 'optionId')
      && isId(option.groupId) && isId(option.optionId))
    && (!Object.hasOwn(value, 'total') || (Number.isSafeInteger(value.total) && value.total >= 0))
}

export function resolveCatalogSelection(project, { itemId, options, total: expected }) {
  if (!project.sections?.offer || !validStudioCatalog(project.catalog)) return { status: 409, error: 'Каталог изменился. Обновите страницу.' }
  const item = project.catalog.categories.flatMap(category => category.items).find(entry => entry.id === itemId)
  if (!item) return { status: 409, error: 'Позиция недоступна. Обновите страницу.' }

  const groups = new Map(project.catalog.modifierGroups.map(group => [group.id, group]))
  const modifiers = []
  let total = item.price
  for (const groupId of item.modifierGroupIds) {
    const group = groups.get(groupId)
    const picked = options.filter(option => option.groupId === groupId)
    if (picked.length < group.min || picked.length > group.max || new Set(picked.map(option => option.optionId)).size !== picked.length) {
      return { status: 422, error: 'Выберите нужное количество вариантов в каждой группе.' }
    }
    for (const option of picked) {
      const match = group.options.find(entry => entry.id === option.optionId)
      if (!match) return { status: 409, error: 'Варианты изменились. Обновите страницу.' }
      modifiers.push({ groupId, optionId: match.id, group: group.title, label: match.label, priceDelta: match.priceDelta })
      total += match.priceDelta
    }
  }
  if (modifiers.length !== options.length || (expected !== undefined && total !== expected)) {
    return { status: 409, error: 'Настройки или цена изменились. Обновите страницу.' }
  }
  return { itemId: item.id, itemName: item.name, options: modifiers, total }
}
