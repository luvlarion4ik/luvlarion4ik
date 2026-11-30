import { useRef, useState } from 'react'
import {
  ArrowLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy, Download, FileText, Link2, PencilLine,
} from 'lucide-react'
import FitupPreview from './FitupPreview'
import {
  cornerOptions, densityOptions, fitupPalette, fitupVariants, imageOptions, layoutOptions, type FitupSelection,
} from './fitup-model'
import { downloadFitupPdf } from './exportPdf'
import './preview.css'

export default function FitupResult({ selection, shareUrl, onEdit, onExit, onApply }: {
  selection: FitupSelection
  shareUrl: string
  onEdit: () => void
  onExit: () => void
  onApply: (selection: FitupSelection) => void
}) {
  const variants = fitupVariants(selection)
  const [selected, setSelected] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const [copyMessage, setCopyMessage] = useState('')
  const shared = useRef<HTMLInputElement>(null)
  const shareSection = useRef<HTMLElement>(null)
  const current = variants[selected] ?? variants[0]
  const palette = fitupPalette(selection, current.paletteId)
  const parameters = [
    ['Палитра', palette.name],
    ['Меню', layoutOptions.find(item => item.id === current.layout)?.label],
    ['Изображение', imageOptions.find(item => item.id === selection.image)?.label],
    ['Отступы', selection.menuAppearance ? `${selection.menuAppearance.spacing}%` : densityOptions.find(item => item.id === selection.density)?.label],
    ['Углы карточек', selection.menuAppearance ? `${selection.menuAppearance.radius} px` : cornerOptions.find(item => item.id === selection.corners)?.label],
    ['Подписи', selection.descriptions ? 'Включены' : 'Скрыты'],
  ]

  function browse(direction: number) {
    setSelected(value => (value + direction + variants.length) % variants.length)
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopyMessage('Ссылка скопирована.')
    } catch {
      shared.current?.focus()
      shared.current?.select()
      setCopyMessage('Ссылка выделена. Скопируйте её вручную.')
    }
  }

  async function exportPdf() {
    setExporting(true)
    setExportMessage('')
    try {
      await downloadFitupPdf(selection, shareUrl)
      setExportMessage('PDF готов.')
    } catch {
      setExportMessage('Не удалось выгрузить PDF. Повторите попытку.')
    } finally {
      setExporting(false)
    }
  }

  return <div className="nm-fitup-result">
    <button className="nm-back" type="button" onClick={onExit}><ArrowLeft size={17} aria-hidden="true" /> К меню</button>
    <header className="nm-fitup-result-head">
      <div><h1>Варианты оформления</h1><p>Переключайте варианты и проверяйте каждый на примерах меню, карты и услуг.</p></div>
      <div className="nm-fitup-result-actions">
        <button className="nm-button nm-button-ghost" type="button" onClick={onEdit}><PencilLine size={17} aria-hidden="true" /> К настройкам</button>
        <button className="nm-button nm-button-ghost" type="button" onClick={exportPdf} disabled={exporting}>
          <Download size={17} aria-hidden="true" /> {exporting ? 'Готовим PDF…' : 'Экспортировать PDF'}
        </button>
        <button className="nm-button nm-button-ghost" type="button" onClick={() => {
          shareSection.current?.scrollIntoView({ block: 'start' })
          shared.current?.focus({ preventScroll: true })
        }}><Link2 size={17} aria-hidden="true" /> Поделиться</button>
        <button type="button" className="nm-button" onClick={() => onApply({
          ...selection, favoritePalette: current.paletteId, layout: current.layout,
          alternativeLayout: selection.layout === current.layout ? selection.alternativeLayout : selection.layout,
        })}><Check size={17} aria-hidden="true" /> Применить к демо</button>
      </div>
    </header>
    <p className="nm-fitup-result-message" aria-live="polite">{exportMessage}</p>
    <div className="nm-fitup-result-grid">
      <section className="nm-fitup-result-choices" aria-label="Варианты">
        <div className="nm-fitup-result-switch">
          <h2>Вариант <span aria-live="polite">{selected + 1} из {variants.length}</span></h2>
          <div>
            <button type="button" aria-label="Предыдущий вариант" onClick={() => browse(-1)}><ChevronLeft size={19} aria-hidden="true" /></button>
            <button type="button" aria-label="Следующий вариант" onClick={() => browse(1)}><ChevronRight size={19} aria-hidden="true" /></button>
          </div>
        </div>
        <div className="nm-fitup-result-options" role="group" aria-label="Выбрать вариант">
          {variants.map((variant, index) => {
            const variantPalette = fitupPalette(selection, variant.paletteId)
            const colors = variantPalette.colors
            const format = layoutOptions.find(item => item.id === variant.layout)?.label
            const subtitle = index === 0 ? 'Основной вариант' : format === variant.label ? variantPalette.name : format
            return <button key={variant.id} type="button" onClick={() => setSelected(index)} aria-pressed={selected === index}>
              <span className="nm-fitup-result-swatch" style={{ background: colors.surface }} aria-hidden="true">
                <i style={{ background: colors.accent }} /><i style={{ background: colors.ink }} />
              </span>
              <span className="nm-fitup-result-option-name"><strong>{variant.label}</strong><small>{subtitle}</small></span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          })}
        </div>
      </section>
      <div className="nm-fitup-result-preview">
        <FitupPreview selection={selection} paletteId={current.paletteId} layout={current.layout} />
      </div>
      <section className="nm-fitup-result-parameters" aria-label="Параметры выбранного варианта">
        <h2>Параметры варианта</h2>
        <dl>{parameters.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
      </section>
    </div>
    <section className="nm-fitup-result-share" aria-label="Поделиться подборкой" ref={shareSection}>
      <span className="nm-fitup-share-mark"><Link2 size={22} aria-hidden="true" /></span>
      <div><h2>Ссылка на подборку</h2><p>Ссылка открывает выбранные варианты и примеры страниц.</p></div>
      <div className="nm-fitup-share-actions">
        <input readOnly ref={shared} value={shareUrl} aria-label="Публичная ссылка на подборку" />
        <button className="nm-button nm-button-ghost" type="button" onClick={copyShareLink}><Copy size={16} aria-hidden="true" /> Скопировать ссылку</button>
        <a className="nm-fitup-share-open" href={shareUrl} target="_blank" rel="noopener" aria-label="Открыть подборку в новой вкладке"><ArrowUpRight size={19} aria-hidden="true" /></a>
      </div>
      <p aria-live="polite" className="nm-fitup-result-message">{copyMessage}</p>
      <p className="nm-fitup-result-footnote"><FileText size={15} aria-hidden="true" /> PDF включает описание, примеры страниц и ссылку на интерактивную подборку.</p>
    </section>
  </div>
}
