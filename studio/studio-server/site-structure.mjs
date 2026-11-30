// Keep this validator identical to portal/site-structure.mjs in the cabinet deployment.
const maximumPrice = 10_000_000
const identifier = /^[a-z0-9][a-z0-9_-]{0,47}$/
const pageSlug = /^(?:[a-z0-9]+-)*[a-z0-9]+$/
const reservedSlugs = new Set(['api', 'assets', 'media'])
const pageSections = new Set(['hero', 'catalog', 'promo', 'contact'])
const unsafeText = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|<\s*(?:\/?[a-z][^>]*>|[!?])/i

function exact(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}

function text(value, max, required = true) {
  return typeof value === 'string' && value.length <= max && (!required || Boolean(value.trim())) && !unsafeText.test(value)
}

function id(value) {
  return typeof value === 'string' && identifier.test(value)
}

function boundedList(value, min, max) {
  return Array.isArray(value) && value.length >= min && value.length <= max
}

function unique(values) {
  return new Set(values).size === values.length
}

function amount(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= maximumPrice
}

export function isPublicPageSlug(value) {
  return typeof value === 'string' && (value === '' || (value.length <= 48 && pageSlug.test(value) && !reservedSlugs.has(value)))
}

export function validStudioPages(pages) {
  return boundedList(pages, 3, 5)
    && pages.every(page => exact(page, ['slug', 'label', 'title', 'description', 'sections'])
      && isPublicPageSlug(page.slug) && text(page.label, 40) && text(page.title, 160) && text(page.description, 1000, false)
      && boundedList(page.sections, 1, 4) && unique(page.sections) && page.sections.every(section => pageSections.has(section)))
    && unique(pages.map(page => page.slug)) && pages.some(page => page.slug === '')
}

function validModifierGroup(group) {
  return exact(group, ['id', 'title', 'min', 'max', 'options']) && id(group.id) && text(group.title, 120)
    && boundedList(group.options, 1, 12) && Number.isSafeInteger(group.min) && Number.isSafeInteger(group.max)
    && group.min >= 0 && group.max >= Math.max(1, group.min) && group.max <= group.options.length
    && group.options.every(option => exact(option, ['id', 'label', 'priceDelta'])
      && id(option.id) && text(option.label, 80) && amount(option.priceDelta))
    && unique(group.options.map(option => option.id))
}

function validCatalogItem(item, groupIds) {
  return exact(item, ['id', 'name', 'detail', 'price', 'modifierGroupIds']) && id(item.id)
    && text(item.name, 120) && text(item.detail, 300, false) && amount(item.price)
    && boundedList(item.modifierGroupIds, 0, 6)
    && unique(item.modifierGroupIds) && item.modifierGroupIds.every(groupId => groupIds.has(groupId))
}

export function validStudioCatalog(catalog) {
  if (!exact(catalog, ['categories', 'modifierGroups']) || !boundedList(catalog.categories, 1, 12)
    || !boundedList(catalog.modifierGroups, 0, 16) || !catalog.modifierGroups.every(validModifierGroup)) return false
  const ids = catalog.modifierGroups.map(group => group.id)
  if (!unique(ids)) return false
  const groupIds = new Set(ids)
  if (!catalog.categories.every(category => exact(category, ['id', 'title', 'items'])
    && id(category.id) && text(category.title, 120) && boundedList(category.items, 1, 40)
    && category.items.every(item => validCatalogItem(item, groupIds)))) return false
  const items = catalog.categories.flatMap(category => category.items)
  return unique(catalog.categories.map(category => category.id)) && items.length <= 40 && unique(items.map(item => item.id))
}

export function validStudioStructure(project) {
  const hasPages = Object.hasOwn(project, 'pages')
  const hasCatalog = Object.hasOwn(project, 'catalog')
  return (!hasPages || validStudioPages(project.pages)) && (!hasCatalog || validStudioCatalog(project.catalog))
    && ((!hasPages && !hasCatalog) || Buffer.byteLength(JSON.stringify(project)) <= 75 * 1024)
}
