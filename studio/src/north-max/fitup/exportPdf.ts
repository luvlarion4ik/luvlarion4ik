import {
  cornerOptions, densityOptions, fitupPalette, fitupVariants, imageOptions, layoutOptions,
  type FitupSelection,
} from './fitup-model'

const PAGE_WIDTH = 595
const PAGE_HEIGHT = 842
const PIXEL_SCALE = 2
const MARGIN = 45
const CONTENT = PAGE_WIDTH - MARGIN * 2
const PAPER = '#f8faf7'
const INK = '#172a24'
const MUTED = '#445750'
const LINE = '#dae3dc'
const ACCENT = '#0c685a'

type Context = CanvasRenderingContext2D
type PagePainter = (ctx: Context) => void
type Variant = ReturnType<typeof fitupVariants>[number]
type Palette = ReturnType<typeof fitupPalette>['colors']
type Layout = FitupSelection['layout']
type Screen = 'menu' | 'taxi' | 'shops'

interface Theme extends Palette {
  card: string
  onAccent: string
  radius: number
  gap: number
}

function rgb(hex: string) {
  return [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16))
}

function blend(first: string, second: string, weight: number) {
  const other = rgb(second)
  return '#' + rgb(first).map((channel, index) =>
    Math.round(channel * weight + other[index] * (1 - weight)).toString(16).padStart(2, '0')).join('')
}

function luminance(color: string) {
  const [r, g, b] = rgb(color).map(channel => {
    const fraction = channel / 255
    return fraction <= .04045 ? fraction / 12.92 : ((fraction + .055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b
}

function foreground(background: string) {
  return luminance(background) > .179 ? '#0d1a17' : '#ffffff'
}

function themeFor(palette: Palette, selection: FitupSelection): Theme {
  return {
    ...palette,
    card: blend(palette.surface, '#ffffff', luminance(palette.surface) > .35 ? .18 : .88),
    onAccent: foreground(palette.accent),
    radius: selection.menuAppearance ? selection.menuAppearance.radius / 2 : { straight: 2, soft: 8, round: 13 }[selection.corners],
    gap: selection.menuAppearance ? 5 * selection.menuAppearance.spacing / 100 : { compact: 3, standard: 5, airy: 8 }[selection.density],
  }
}

function font(ctx: Context, size: number, weight: number) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`
}

function text(ctx: Context, value: string, x: number, y: number, size = 12, color = INK, weight = 400) {
  font(ctx, size, weight)
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}

function fitText(ctx: Context, value: string, x: number, y: number, width: number, size: number, color: string, weight = 600) {
  font(ctx, size, weight)
  let visible = value
  if (ctx.measureText(visible).width > width) {
    while (visible.length > 1 && ctx.measureText(`${visible}…`).width > width) visible = visible.slice(0, -1)
    visible += '…'
  }
  ctx.fillStyle = color
  ctx.fillText(visible, x, y)
}

function block(ctx: Context, value: string, x: number, top: number, width: number, size: number, lineHeight: number, color = MUTED, weight = 400) {
  font(ctx, size, weight)
  const lines: string[] = []
  let line = ''
  for (const word of value.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word
    if (line && ctx.measureText(candidate).width > width) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  for (const [index, content] of lines.entries()) text(ctx, content, x, top + index * lineHeight, size, color, weight)
}

function panel(ctx: Context, x: number, y: number, w: number, h: number, fill: string, radius = 10, stroke?: string) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = .8
    ctx.stroke()
  }
}

function rule(ctx: Context, x: number, y: number, width: number, color = LINE) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, .8)
}

function labelFor(options: readonly { id: string; label: string; description: string }[], id: string) {
  return options.find(option => option.id === id) ?? { id, label: id, description: '' }
}

function cover(ctx: Context, image: HTMLImageElement | undefined, x: number, y: number, w: number, h: number, fallback: string, radius = 0) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.clip()
  ctx.fillStyle = fallback
  ctx.fillRect(x, y, w, h)
  if (image) {
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight)
    const width = image.naturalWidth * scale
    const height = image.naturalHeight * scale
    ctx.drawImage(image, x + (w - width) / 2, y + (h - height) / 2, width, height)
  }
  ctx.restore()
}

function loadCover(): Promise<HTMLImageElement | undefined> {
  return new Promise(resolve => {
    const image = new Image()
    const timeout = window.setTimeout(() => resolve(undefined), 3500)
    image.onload = () => {
      window.clearTimeout(timeout)
      resolve(image)
    }
    image.onerror = () => {
      window.clearTimeout(timeout)
      resolve(undefined)
    }
    image.src = `${import.meta.env.BASE_URL}media/city.webp`
  })
}

function pageHeader(ctx: Context, number: string, title: string, subtitle: string) {
  text(ctx, 'ТЕХНОЛОГИИ ГОРОДА  /  ДИЗАЙН', MARGIN, 52, 9, ACCENT, 750)
  text(ctx, number, PAGE_WIDTH - MARGIN - 15, 52, 9, ACCENT, 750)
  rule(ctx, MARGIN, 69, CONTENT)
  text(ctx, title, MARGIN, 122, 41, INK, 720)
  block(ctx, subtitle, MARGIN, 148, CONTENT - 12, 12, 17)
}

const linkRect = { x: MARGIN, y: 738, w: CONTENT, h: 54 }

function pageFooter(ctx: Context, url: URL, index: number, count: number) {
  panel(ctx, linkRect.x, linkRect.y, linkRect.w, linkRect.h, '#eaf4ed', 9)
  text(ctx, 'Открыть интерактивную подборку  ↗', MARGIN + 13, linkRect.y + 19, 12, ACCENT, 700)
  const printable = url.host + url.pathname + url.hash
  font(ctx, 8.1, 480)
  const maxWidth = CONTENT - 26
  let splitAt = printable.length
  while (splitAt > 1 && ctx.measureText(printable.slice(0, splitAt)).width > maxWidth) splitAt -= 1
  text(ctx, printable.slice(0, splitAt), MARGIN + 13, linkRect.y + 34, 8.1, MUTED, 480)
  if (splitAt < printable.length) fitText(ctx, printable.slice(splitAt), MARGIN + 13, linkRect.y + 45, maxWidth, 8.1, MUTED, 480)
  rule(ctx, MARGIN, 802, CONTENT)
  text(ctx, 'Технологии города  /  Демонстрационные материалы', MARGIN, 817, 8, MUTED, 520)
  text(ctx, `${index} / ${count}`, PAGE_WIDTH - MARGIN - 23, 817, 8, MUTED, 600)
}

function swatches(ctx: Context, palette: Palette, x: number, y: number, w: number, h: number, showCodes = false) {
  const colors = [palette.accent, palette.surface, palette.ink]
  const gap = 5
  const item = (w - gap * 2) / colors.length
  for (const [index, color] of colors.entries()) {
    const left = x + index * (item + gap)
    panel(ctx, left, y, item, h, color, 4, blend(color, INK, .85))
    if (showCodes) text(ctx, color.toUpperCase(), left + 2, y + h + 11, 7.5, MUTED, 620)
  }
}

function renderBrief(ctx: Context, selection: FitupSelection, variants: Variant[]) {
  const main = fitupPalette(selection, variants[0].paletteId)
  const layout = labelFor(layoutOptions, selection.layout)
  const image = labelFor(imageOptions, selection.image)
  const density = labelFor(densityOptions, selection.density)
  const corners = labelFor(cornerOptions, selection.corners)
  pageHeader(ctx, '01', 'Выбранный дизайн', 'Сохранённые настройки, примеры экранов и варианты для сравнения.')
  panel(ctx, MARGIN, 181, CONTENT, 104, main.colors.accent, 14)
  const ink = foreground(main.colors.accent)
  text(ctx, 'ОСНОВНОЙ ВАРИАНТ', MARGIN + 17, 204, 8, ink, 720)
  fitText(ctx, main.name, MARGIN + 17, 235, CONTENT - 180, 24, ink, 720)
  fitText(ctx, `Формат меню: ${layout.label}`, MARGIN + 17, 260, CONTENT - 180, 11, ink, 550)
  swatches(ctx, main.colors, PAGE_WIDTH - MARGIN - 146, 221, 129, 24)

  text(ctx, 'Выбранные палитры', MARGIN, 325, 18, INK, 700)
  const cardWidth = (CONTENT - 12) / 2
  const picked = [main, ...selection.paletteIds.filter(id => id !== main.id).map(id => fitupPalette(selection, id))]
  for (const [index, palette] of picked.slice(0, 4).entries()) {
    const x = MARGIN + (index % 2) * (cardWidth + 12)
    const y = 340 + Math.floor(index / 2) * 74
    panel(ctx, x, y, cardWidth, 65, '#ffffff', 9, LINE)
    text(ctx, palette.name, x + 11, y + 17, 11, INK, 650)
    swatches(ctx, palette.colors, x + 11, y + 24, cardWidth - 22, 19, true)
  }

  text(ctx, 'Параметры интерфейса', MARGIN, 523, 18, INK, 700)
  const settings = [
    ['Формат меню', layout.label],
    ['Изображение', image.label],
    ['Плотность', density.label],
    ['Скругление', corners.label],
    ['Описания пунктов', selection.descriptions ? 'Показаны' : 'Скрыты'],
    ['Сравнение', selection.alternativeLayout ? labelFor(layoutOptions, selection.alternativeLayout).label : 'Палитры'],
  ]
  for (const [index, [name, value]] of settings.entries()) {
    const x = MARGIN + (index % 2) * (cardWidth + 12)
    const y = 537 + Math.floor(index / 2) * 54
    panel(ctx, x, y, cardWidth, 47, '#ffffff', 8, LINE)
    text(ctx, name, x + 10, y + 15, 8, MUTED, 560)
    fitText(ctx, value, x + 10, y + 33, cardWidth - 20, 12, INK, 680)
  }
}

function drawHeaderInPhone(
  ctx: Context, theme: Theme, selection: FitupSelection, image: HTMLImageElement | undefined,
  x: number, y: number, w: number,
) {
  const imagePosition = selection.image
  const imageAtTop = imagePosition === 'top'
  const noImage = imagePosition === 'none'
  const height = imageAtTop ? 76 : 51
  const copyX = imagePosition === 'left' ? x + w * .36 : x
  const copyWidth = imageAtTop || noImage ? w : w * .64
  const copyY = imageAtTop ? y + 32 : y
  panel(ctx, x, y, w, height, theme.accent, theme.radius)
  if (imageAtTop) {
    cover(ctx, image, x, y, w, 31, theme.card, theme.radius)
  } else if (!noImage) {
    const imageX = imagePosition === 'left' ? x : x + w * .64
    cover(ctx, image, imageX, y, w * .36, height, theme.card, theme.radius)
  }
  fitText(ctx, selection.menuAppearance?.title.trim() || 'Городские услуги', copyX + 6, copyY + 20, copyWidth - 12, 8, theme.onAccent, 760)
  if (selection.descriptions) fitText(ctx, selection.menuAppearance?.subtitle.trim() ?? 'Выберите задачу', copyX + 6, copyY + 32, copyWidth - 12, 6.8, theme.onAccent, 500)
  return height
}

const menuExamples = [
  ['travel', 'Поездки и карта', 'Такси и маршруты'],
  ['shopping', 'Покупки и еда', 'Магазины и доставка'],
  ['appointments', 'Запись и выезд', 'Услуги и спецтехника'],
  ['municipal', 'Городские заявки', 'ЖКХ, газ и транспорт'],
] as const

function drawMenuRows(ctx: Context, theme: Theme, selection: FitupSelection, layout: Layout, x: number, top: number, width: number, miniature = false) {
  const tight = layout === 'compact'
  const isTile = layout === 'tiles'
  const height = (isTile ? 45 : tight ? 23 : miniature ? 25 : 34) + (selection.descriptions ? 4 : 0) + theme.gap / 2
  const cellWidth = isTile ? (width - theme.gap) / 2 : width
  const order = selection.menuAppearance?.order
  const rows = order ? [...menuExamples].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])) : menuExamples
  for (const [index, [id, title, summary]] of rows.entries()) {
    const y = top + Math.floor(index / (isTile ? 2 : 1)) * (height + theme.gap)
    const position = x + (isTile ? (index % 2) * (cellWidth + theme.gap) : 0)
    panel(ctx, position, y, cellWidth, height, theme.card, theme.radius)
    ctx.fillStyle = theme.accent
    ctx.beginPath()
    ctx.arc(position + 9, y + (isTile ? 9 : 10), 2.4, 0, Math.PI * 2)
    ctx.fill()
    const titleX = position + (isTile ? 5 : 15)
    const titleRight = layout === 'sections' ? 12 : 7
    const visibleTitle = selection.menuAppearance?.sectionTitles[id]?.trim() || title
    fitText(ctx, visibleTitle, titleX, y + (isTile ? 23 : 13), position + cellWidth - titleX - titleRight, miniature ? 7.1 : 7.8, theme.ink, 680)
    if (selection.descriptions) {
      fitText(ctx, summary, titleX, y + (isTile ? 34 : 24), position + cellWidth - titleX - 6, 6.4, theme.ink, 460)
    }
    if (layout === 'sections') text(ctx, '›', position + cellWidth - 10, y + 14, 8, theme.ink, 750)
  }
}

function drawField(ctx: Context, theme: Theme, name: string, value: string, x: number, y: number, width: number) {
  text(ctx, name, x, y + 9, 7, theme.ink, 620)
  panel(ctx, x, y + 14, width, 23, theme.card, theme.radius)
  fitText(ctx, value, x + 7, y + 29, width - 14, 8, theme.ink, 630)
}

function drawPhone(
  ctx: Context, theme: Theme, selection: FitupSelection, layout: Layout, screen: Screen, image: HTMLImageElement | undefined,
  x: number, y: number, w: number,
) {
  const height = 371
  const inset = 6
  const left = x + inset + 7
  const width = w - (inset + 7) * 2
  panel(ctx, x, y, w, height, '#263a34', 17)
  panel(ctx, x + inset, y + inset, w - inset * 2, height - inset * 2, theme.surface, 12)
  panel(ctx, x + w / 2 - 13, y + 12, 26, 4, blend(theme.surface, theme.ink, .75), 2)
  text(ctx, 'Технологии города', left, y + 33, 9, theme.ink, 800)
  rule(ctx, left, y + 41, width, blend(theme.surface, theme.ink, .82))
  if (screen === 'menu') {
    const heroY = y + 50
    const heroHeight = drawHeaderInPhone(ctx, theme, selection, image, left, heroY, width)
    drawMenuRows(ctx, theme, selection, layout, left, heroY + heroHeight + theme.gap + 3, width)
  } else if (screen === 'taxi') {
    text(ctx, 'Заказать такси', left, y + 65, 12, theme.ink, 730)
    drawField(ctx, theme, 'Откуда', 'Северный проспект, 14', left, y + 76, width)
    drawField(ctx, theme, 'Куда', 'Площадь Маяка, 2', left, y + 118, width)
    text(ctx, 'Класс поездки', left, y + 173, 8, theme.ink, 670)
    for (const [index, title] of ['Эконом', 'Комфорт'].entries()) {
      const top = y + 181 + index * 35
      panel(ctx, left, top, width, 30, index === 0 ? theme.accent : theme.card, theme.radius)
      const color = index === 0 ? theme.onAccent : theme.ink
      text(ctx, title, left + 7, top + 19, 8.2, color, 690)
      text(ctx, index === 0 ? '390 ₽' : '520 ₽', left + width - 28, top + 19, 7.5, color, 640)
    }
    panel(ctx, left, y + 264, width, 25, theme.accent, theme.radius)
    text(ctx, 'К оформлению', left + 8, y + 280, 8, theme.onAccent, 720)
  } else {
    text(ctx, 'Магазины', left, y + 65, 12, theme.ink, 730)
    drawField(ctx, theme, 'Поиск', 'Найти товар', left, y + 76, width)
    const items = [['Северная ферма', 'Сыр и молоко'], ['Городская пекарня', 'Хлеб и выпечка'], ['Северный рынок', 'Товары к столу']]
    for (const [index, [title, detail]] of items.entries()) {
      const top = y + 125 + index * (47 + theme.gap)
      panel(ctx, left, top, width, 43, theme.card, theme.radius)
      panel(ctx, left + 6, top + 8, 25, 27, blend(theme.card, theme.accent, .8), Math.min(theme.radius, 6))
      text(ctx, ['С', 'П', 'Р'][index], left + 13, top + 25, 9, theme.ink, 780)
      fitText(ctx, title, left + 38, top + 17, width - 42, 7.6, theme.ink, 690)
      fitText(ctx, detail, left + 38, top + 30, width - 42, 6.4, theme.ink, 450)
    }
  }
  panel(ctx, left - 1, y + height - 35, width + 2, 21, theme.card, Math.min(theme.radius, 7))
  text(ctx, 'Меню', left + 6, y + height - 22, 6.5, theme.ink, 650)
  text(ctx, 'Карта', left + width / 2 - 9, y + height - 22, 6.5, theme.ink, 560)
  text(ctx, 'Заказы', left + width - 30, y + height - 22, 6.5, theme.ink, 560)
}

function renderExamples(ctx: Context, selection: FitupSelection, main: Variant, image: HTMLImageElement | undefined) {
  pageHeader(ctx, '02', 'Примеры экранов', 'Три страницы в основной палитре. На странице подбора эти сценарии можно открыть и попробовать.')
  const theme = themeFor(fitupPalette(selection, main.paletteId).colors, selection)
  const screens: { id: Screen; title: string; note: string }[] = [
    { id: 'menu', title: 'Меню', note: 'Группы задач и переходы к услугам.' },
    { id: 'taxi', title: 'Поездка', note: 'Адреса, класс поездки и оформление.' },
    { id: 'shops', title: 'Магазин', note: 'Каталог, поиск и выбор магазина.' },
  ]
  const width = (CONTENT - 2 * 15) / 3
  for (const [index, screen] of screens.entries()) {
    const x = MARGIN + index * (width + 15)
    drawPhone(ctx, theme, selection, main.layout, screen.id, image, x, 190, width)
    text(ctx, screen.title, x, 585, 13, INK, 720)
    block(ctx, screen.note, x, 603, width - 2, 9, 13)
  }
  panel(ctx, MARGIN, 647, CONTENT, 53, '#eef4ee', 9)
  text(ctx, 'Как читать примеры', MARGIN + 12, 666, 10, INK, 700)
  const imageLabel = labelFor(imageOptions, selection.image).label
  const layoutLabel = labelFor(layoutOptions, main.layout).label
  block(ctx, `Формат меню: ${layoutLabel}. Изображение: ${imageLabel}. В примерах показаны учебные данные.`, MARGIN + 12, 683, CONTENT - 24, 9, 13)
}

function renderComparison(ctx: Context, selection: FitupSelection, variants: Variant[]) {
  pageHeader(ctx, '03', 'Сравнение вариантов', 'Палитры и форматы можно переключать в интерактивной подборке.')
  const width = (CONTENT - 13) / 2
  for (const [index, variant] of variants.entries()) {
    const x = MARGIN + index % 2 * (width + 13)
    const y = 184 + Math.floor(index / 2) * 270
    const palette = fitupPalette(selection, variant.paletteId)
    const theme = themeFor(palette.colors, selection)
    panel(ctx, x, y, width, 253, '#ffffff', 12, LINE)
    const label = index === 0 ? 'ОСНОВНОЙ' : `ВАРИАНТ ${index + 1}`
    text(ctx, label, x + 11, y + 21, 8, ACCENT, 750)
    fitText(ctx, variant.label, x + 11, y + 43, width - 22, 14, INK, 720)
    const layout = labelFor(layoutOptions, variant.layout)
    fitText(ctx, `${palette.name}  /  ${layout.label}`, x + 11, y + 60, width - 22, 9, MUTED, 570)
    swatches(ctx, palette.colors, x + 11, y + 68, width - 22, 13)
    panel(ctx, x + 11, y + 90, width - 22, 131, theme.surface, theme.radius)
    const sample = { ...selection, descriptions: false }
    drawMenuRows(ctx, { ...theme, gap: Math.min(3, theme.gap) }, sample, variant.layout, x + 17, y + 95, width - 34, true)
    block(ctx, layout.description, x + 11, y + 235, width - 22, 8, 11)
  }
}

function renderFormatComparison(
  ctx: Context, selection: FitupSelection, primary: Variant, alternate: Variant, image: HTMLImageElement | undefined,
) {
  pageHeader(ctx, '04', 'Два формата меню', 'Сравните, как группируются услуги и сколько пунктов видно на одном экране.')
  const width = (CONTENT - 27) / 2
  for (const [index, variant] of [primary, alternate].entries()) {
    const x = MARGIN + index * (width + 27)
    const mode = labelFor(layoutOptions, variant.layout)
    const palette = fitupPalette(selection, variant.paletteId)
    text(ctx, index === 0 ? 'ОСНОВНОЙ' : 'ДЛЯ СРАВНЕНИЯ', x, 191, 9, ACCENT, 750)
    drawPhone(ctx, themeFor(palette.colors, selection), selection, variant.layout, 'menu', image, x, 203, width)
    text(ctx, mode.label, x, 599, 17, INK, 720)
    block(ctx, mode.description, x, 619, width - 12, 10, 15)
  }
  const palette = fitupPalette(selection, primary.paletteId)
  panel(ctx, MARGIN, 658, CONTENT, 44, '#eef4ee', 9)
  text(ctx, 'Общая палитра', MARGIN + 11, 675, 8, MUTED, 600)
  text(ctx, palette.name, MARGIN + 11, 689, 11, INK, 690)
  swatches(ctx, palette.colors, PAGE_WIDTH - MARGIN - 135, 674, 124, 14)
}

function createPage(paint: PagePainter, url: URL, index: number, count: number) {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_WIDTH * PIXEL_SCALE
  canvas.height = PAGE_HEIGHT * PIXEL_SCALE
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Браузер не поддерживает подготовку PDF.')
  context.scale(PIXEL_SCALE, PIXEL_SCALE)
  context.fillStyle = PAPER
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
  paint(context)
  pageFooter(context, url, index, count)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      canvas.width = 0
      canvas.height = 0
      if (!blob || blob.type !== 'image/jpeg') reject(new Error('Не удалось собрать изображение страницы PDF.'))
      else resolve(blob)
    }, 'image/jpeg', .9)
  })
}

function pdfLiteral(text: string) {
  return text.replace(/[^\x20-\x7E]/g, character => encodeURIComponent(character)).replace(/[\\()]/g, '\\$&')
}

/** Encodes one JPEG XObject and one functional URL annotation per page in a PDF 1.4 container. */
function encodePdf(pages: Blob[], url: URL) {
  const encoder = new TextEncoder()
  const chunks: BlobPart[] = []
  const offsets: number[] = [0]
  let offset = 0
  let object = 0
  const write = (value: string | Blob) => {
    const bytes = typeof value === 'string' ? encoder.encode(value).buffer : value
    chunks.push(bytes)
    offset += value instanceof Blob ? value.size : (bytes as ArrayBuffer).byteLength
  }
  const entry = (body: string, stream?: string | Blob) => {
    object += 1
    offsets.push(offset)
    write(`${object} 0 obj\n${body}`)
    if (stream !== undefined) {
      write('\nstream\n')
      write(stream)
      write('\nendstream')
    }
    write('\nendobj\n')
  }
  const pageId = (index: number) => 4 + index * 4
  write('%PDF-1.4\n')
  const binaryHint = new Blob([new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])])
  write(binaryHint)
  entry('<< /Type /Catalog /Pages 2 0 R /Lang (ru-RU) /ViewerPreferences << /DisplayDocTitle true >> >>')
  entry(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${pageId(index)} 0 R`).join(' ')}] >>`)
  entry('<< /Title (City Technologies - Design selection) /Creator (City Technologies) >>')
  for (const [index, image] of pages.entries()) {
    const id = pageId(index)
    const content = `q ${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm /Artwork Do Q`
    entry(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /XObject << /Artwork ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R /Annots [${id + 3} 0 R] >>`)
    entry(`<< /Length ${encoder.encode(content).length} >>`, content)
    entry(`<< /Type /XObject /Subtype /Image /Width ${PAGE_WIDTH * PIXEL_SCALE} /Height ${PAGE_HEIGHT * PIXEL_SCALE} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>`, image)
    const { x, y, w, h } = linkRect
    entry(`<< /Type /Annot /Subtype /Link /Rect [${x} ${PAGE_HEIGHT - y - h} ${x + w} ${PAGE_HEIGHT - y}] /Border [0 0 0] /Contents (Open the interactive design proposal) /A << /S /URI /URI (${pdfLiteral(url.href)}) >> >>`)
  }
  const xref = offset
  write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (const position of offsets.slice(1)) write(`${String(position).padStart(10, '0')} 00000 n \n`)
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(chunks, { type: 'application/pdf' })
}

export async function buildFitupPdf(selection: FitupSelection, shareUrl: string): Promise<Blob> {
  const url = new URL(shareUrl)
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Для PDF нужна ссылка на веб-страницу.')
  const variants = fitupVariants(selection)
  if (!variants.length) throw new Error('Выберите варианты перед экспортом PDF.')
  const image = selection.image === 'none' ? undefined : await loadCover()
  const painters: PagePainter[] = [
    ctx => renderBrief(ctx, selection, variants),
    ctx => renderExamples(ctx, selection, variants[0], image),
  ]
  painters.push(ctx => renderComparison(ctx, selection, variants.slice(0, 4)))
  if (variants.length > 4) painters.push(ctx => renderFormatComparison(ctx, selection, variants[0], variants[4], image))
  const pages = await Promise.all(painters.map((paint, index) => createPage(paint, url, index + 1, painters.length)))
  return encodePdf(pages, url)
}

export async function downloadFitupPdf(selection: FitupSelection, shareUrl: string): Promise<void> {
  const blob = await buildFitupPdf(selection, shareUrl)
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = 'north-max-design.pdf'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(href), 30_000)
}
