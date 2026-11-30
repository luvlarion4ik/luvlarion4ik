import { useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, SlidersHorizontal, Sparkles, Star } from 'lucide-react'
import AppearancePanel from '../AppearancePanel'
import { appearanceSections } from '../CityMenu'
import FitupPreview from './FitupPreview'
import {
  cornerOptions, densityOptions, fitupPalette, fitupPalettes, fitupWithMenuAppearance, imageOptions, layoutOptions,
  variantAppearance, withFitupCorners, withFitupDensity, type FitupSelection,
} from './fitup-model'
import './wizard.css'

interface Props {
  selection: FitupSelection
  onChange: (selection: FitupSelection) => void
  onFinish: () => void
  onExit: () => void
  initialEditorOpen?: boolean
}

type Option<T extends string> = { id: T; label: string; description: string }

const steps = [
  { label: 'Палитры', title: 'Какие цвета вам нравятся?' },
  { label: 'Меню', title: 'Как показать меню?' },
  { label: 'Картинка', title: 'Где разместить картинку?' },
  { label: 'Детали', title: 'Настройте детали' },
] as const

function ChoiceGrid<T extends string>({
  label, options, value, onChange, illustration, compact = false,
}: {
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  illustration?: (id: T) => ReactNode
  compact?: boolean
}) {
  return (
    <div className={'nm-fitup-wizard-choices' + (compact ? ' nm-fitup-wizard-choices-compact' : '')} role="group" aria-label={label}>
      {options.map(option => (
        <button key={option.id} type="button" className="nm-fitup-wizard-choice" aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}>
          {illustration?.(option.id)}
          <span className="nm-fitup-wizard-choice-name">{option.label}</span>
          <small>{option.description}</small>
        </button>
      ))}
    </div>
  )
}

function LayoutIllustration({ layout }: { layout: FitupSelection['layout'] }) {
  return <span className="nm-fitup-wizard-layout-art" data-layout={layout} aria-hidden="true">
    <i /><i /><i /><i />
  </span>
}

function ImageIllustration({ image }: { image: FitupSelection['image'] }) {
  return <span className="nm-fitup-wizard-image-art" data-image={image} aria-hidden="true">
    {image !== 'none' && <i />}
    <span><b /><b /></span>
  </span>
}

export default function FitupWizard({ selection, onChange, onFinish, onExit, initialEditorOpen = false }: Props) {
  const id = useId()
  const [step, setStep] = useState(0)
  const [pane, setPane] = useState<'settings' | 'preview'>('settings')
  const [previewPalette, setPreviewPalette] = useState<string>()
  const [previewAlternative, setPreviewAlternative] = useState(false)
  const [editing, setEditing] = useState(initialEditorOpen)
  const heading = useRef<HTMLHeadingElement>(null)
  const preview = useRef<HTMLElement>(null)
  const editor = useRef<HTMLDivElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)

  const palettes = selection.paletteIds
  const customPalette = fitupPalette(selection, 'custom')
  const isOwnPalette = selection.menuAppearance && (palettes.includes(customPalette.id) || !fitupPalettes.some(({ colors }) =>
    colors.accent === customPalette.colors.accent && colors.surface === customPalette.colors.surface && colors.ink === customPalette.colors.ink))
  const paletteOptions = isOwnPalette
    ? [customPalette, ...fitupPalettes]
    : fitupPalettes
  const ready = palettes.length >= 2
  const activePalette = !editing && previewPalette && palettes.includes(previewPalette) ? previewPalette : selection.favoritePalette
  const previewLayout = !editing && step === 1 && previewAlternative && selection.alternativeLayout ? selection.alternativeLayout : selection.layout

  function goTo(next: number) {
    setEditing(false)
    setPane('settings')
    setStep(next)
    setPreviewAlternative(false)
    setPreviewPalette(undefined)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'start' })
    })
  }

  function togglePalette(paletteId: string) {
    const selected = palettes.includes(paletteId)
    if (!selected && palettes.length >= 4) return
    const paletteIds = selected ? palettes.filter(item => item !== paletteId) : [...palettes, paletteId]
    const favoritePalette = paletteIds.includes(selection.favoritePalette) ? selection.favoritePalette : paletteIds[0] ?? ''
    setPreviewPalette(selected ? favoritePalette : paletteId)
    onChange({ ...selection, paletteIds, favoritePalette })
  }

  function setMainLayout(layout: FitupSelection['layout']) {
    setPreviewAlternative(false)
    onChange({ ...selection, layout, alternativeLayout: layout === selection.alternativeLayout ? undefined : selection.alternativeLayout })
  }

  function openEditor() {
    setEditing(true)
    setPane('settings')
    requestAnimationFrame(() => editor.current?.focus())
  }

  function closeEditor() {
    setEditing(false)
    setPreviewPalette(undefined)
    setPreviewAlternative(false)
    requestAnimationFrame(() => editButton.current?.focus())
  }

  function resetEditor() {
    const replacement = fitupPalettes.find(palette => !palettes.includes(palette.id))?.id ?? fitupPalettes[0].id
    const paletteIds = palettes.map(paletteId => paletteId === 'custom' ? replacement : paletteId)
    const favoritePalette = selection.favoritePalette === 'custom' ? replacement : selection.favoritePalette
    onChange({ ...selection, paletteIds, favoritePalette, menuAppearance: undefined })
  }

  function next() {
    if (step < steps.length - 1) goTo(step + 1)
  }

  function showPane(next: typeof pane) {
    setPane(next)
    const target = next === 'preview' ? preview : editing ? editor : heading
    requestAnimationFrame(() => target.current?.scrollIntoView({ block: 'start' }))
  }

  const paletteStatus = palettes.length === 4
    ? 'Снимите отметку с одной палитры, чтобы заменить её.'
    : ready ? '' : 'Для сравнения нужны минимум две палитры.'

  return (
    <section className="nm-fitup-wizard" aria-labelledby={id + '-title'}>
      <header className="nm-fitup-wizard-intro">
        <button type="button" className="nm-fitup-wizard-back" onClick={onExit}><ArrowLeft size={17} /> К меню</button>
        <h1 id={id + '-title'}>Дизайн</h1>
        <p>Выберите оформление, настройте детали и соберите варианты для сравнения.</p>
      </header>

      <nav className="nm-fitup-wizard-progress" aria-label="Этапы подбора">
        <ol>
          {steps.map(({ label }, index) => (
            <li key={label}>
              <button type="button" aria-current={!editing && index === step ? 'step' : undefined}
                onClick={() => goTo(index)}>
                <span className="nm-fitup-wizard-step-number" aria-hidden="true">{index + 1}</span>
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="nm-fitup-wizard-review">
        <div className="nm-fitup-wizard-panes" role="group" aria-label="Рабочая область">
          <button type="button" aria-pressed={pane === 'settings'} onClick={() => showPane('settings')}>
            <SlidersHorizontal size={16} aria-hidden="true" /> Настройки
          </button>
          <button type="button" aria-pressed={pane === 'preview'} onClick={() => showPane('preview')}>
            <Eye size={16} aria-hidden="true" /> Предпросмотр
          </button>
        </div>
        {ready ? <button type="button" className="nm-fitup-wizard-review-button" onClick={onFinish}>
          <Sparkles size={16} aria-hidden="true" /> Сравнить варианты <span>{palettes.length + Number(Boolean(selection.alternativeLayout))}</span>
        </button> : <button type="button" className="nm-fitup-wizard-review-button" onClick={() => goTo(0)}>
          <ArrowLeft size={16} aria-hidden="true" /> Выбрать ещё палитры
        </button>}
      </div>

      <div className="nm-fitup-wizard-workspace" data-pane={pane}>
        <div className="nm-fitup-wizard-settings">
        {editing ? <div className="nm-fitup-wizard-editor" ref={editor} tabIndex={-1}
          onKeyDown={event => { if (event.key === 'Escape' && !event.defaultPrevented) closeEditor() }}>
          <AppearancePanel value={variantAppearance(selection)} sections={appearanceSections}
            onChange={value => onChange(fitupWithMenuAppearance(selection, value))}
            onClose={closeEditor} onReset={resetEditor} />
          <button type="button" className="nm-fitup-wizard-preview-link" onClick={() => showPane('preview')}>
            <Eye size={17} aria-hidden="true" /> Посмотреть изменения
          </button>
        </div> : <div className="nm-fitup-wizard-panel">
          <div className="nm-fitup-wizard-flow">
            <div className="nm-fitup-wizard-step-head">
              <h2 ref={heading} tabIndex={-1}>{steps[step].title}</h2>
              <button ref={editButton} type="button" className="nm-fitup-wizard-fine" onClick={openEditor}>
                <SlidersHorizontal size={16} aria-hidden="true" /> Точная настройка
              </button>
            </div>
            {step === 0 && <>
              <p className="nm-fitup-wizard-intro-text">Отметьте 2–4 палитры для сравнения. У каждой будет свой предпросмотр.</p>

              <div className="nm-fitup-wizard-palettes" role="group" aria-label="Палитры">
                {paletteOptions.map(palette => (
                  <button className="nm-fitup-wizard-palette" key={palette.id} type="button" aria-pressed={palettes.includes(palette.id)}
                    disabled={!palettes.includes(palette.id) && palettes.length >= 4} onClick={() => togglePalette(palette.id)}>
                    <span className="nm-fitup-wizard-samples" aria-hidden="true">
                      <i style={{ backgroundColor: palette.colors.accent }} />
                      <i style={{ backgroundColor: palette.colors.surface }} />
                      <i style={{ backgroundColor: palette.colors.ink }} />
                    </span>
                    <span className="nm-fitup-wizard-palette-name">{palette.name}</span>
                    <span className="nm-fitup-wizard-check" aria-hidden="true"><Check size={14} /></span>
                  </button>
                ))}
              </div>
              <p className="nm-fitup-wizard-status" aria-live="polite">Выбрано {palettes.length} из 4. {paletteStatus}</p>
              {palettes.length > 0 && <fieldset className="nm-fitup-wizard-fieldset">
                <legend>Основная палитра</legend>
                <div className="nm-fitup-wizard-chips">
                  {palettes.map(paletteId => {
                    const paletteName = fitupPalette(selection, paletteId).name
                    return <button key={paletteId} type="button" aria-label={'Основная палитра: ' + paletteName}
                      aria-pressed={selection.favoritePalette === paletteId} onClick={() => {
                        setPreviewPalette(paletteId)
                        onChange({ ...selection, favoritePalette: paletteId })
                      }}>
                      <Star size={14} aria-hidden="true" /> {paletteName}
                    </button>
                  })}
                </div>
              </fieldset>}
            </>}

            {step === 1 && <>
              <p className="nm-fitup-wizard-intro-text">Попробуйте открыть разделы или сами пункты в предпросмотре, чтобы выбрать формат.</p>
              <ChoiceGrid label="Основной формат меню" options={layoutOptions} value={selection.layout}
                onChange={setMainLayout} illustration={layout => <LayoutIllustration layout={layout} />} />

              <label className="nm-fitup-wizard-select">
                <span>Дополнительный формат для сравнения</span>
                <select value={selection.alternativeLayout ?? ''} onChange={event => {
                  const alternativeLayout = layoutOptions.find(option => option.id === event.currentTarget.value)?.id
                  setPreviewAlternative(Boolean(alternativeLayout))
                  onChange({ ...selection, alternativeLayout })
                }}>
                  <option value="">Без дополнительного формата</option>
                  {layoutOptions.filter(option => option.id !== selection.layout).map(option => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </label>
              {selection.alternativeLayout && <div className="nm-fitup-wizard-chips" role="group" aria-label="Какой формат посмотреть">
                <button type="button" aria-pressed={!previewAlternative} onClick={() => setPreviewAlternative(false)}>Основной</button>
                <button type="button" aria-pressed={previewAlternative} onClick={() => setPreviewAlternative(true)}>Дополнительный</button>
              </div>}
            </>}

            {step === 2 && <>
              <p className="nm-fitup-wizard-intro-text">Выберите, как фотография будет сочетаться с заголовком на главной странице.</p>
              <ChoiceGrid label="Положение картинки" options={imageOptions} value={selection.image}
                onChange={image => onChange({ ...selection, image })} illustration={image => <ImageIllustration image={image} />} />
            </>}

            {step === 3 && <>
              <p className="nm-fitup-wizard-intro-text">Подберите расстояния между элементами, углы карточек и объём текста.</p>
              <fieldset className="nm-fitup-wizard-fieldset">
                <legend>Расстояния между элементами</legend>
                <ChoiceGrid label="Плотность" options={densityOptions} value={selection.density}
                  onChange={density => onChange(withFitupDensity(selection, density))} compact />
              </fieldset>
              <fieldset className="nm-fitup-wizard-fieldset">
                <legend>Углы карточек</legend>
                <ChoiceGrid label="Скругление" options={cornerOptions} value={selection.corners}
                  onChange={corners => onChange(withFitupCorners(selection, corners))} compact />
              </fieldset>
              <label className="nm-fitup-wizard-switch">
                <span><strong>Показывать описания</strong><small>Короткие подсказки под пунктами меню.</small></span>
                <input type="checkbox" checked={selection.descriptions} onChange={event => onChange({ ...selection, descriptions: event.currentTarget.checked })} />
              </label>
            </>}
          </div>

          <div className="nm-fitup-wizard-actions">
            <button type="button" className="nm-fitup-wizard-preview-link" onClick={() => showPane('preview')}>
              <Eye size={17} aria-hidden="true" /> Посмотреть изменения
            </button>
            <div className="nm-fitup-wizard-step-actions">
              {step > 0 && <button type="button" className="nm-fitup-wizard-prev" onClick={() => goTo(step - 1)}><ArrowLeft size={17} /> Назад</button>}
              <button type="button" className="nm-fitup-wizard-next" disabled={step === steps.length - 1 && !ready}
                onClick={step === steps.length - 1 ? onFinish : next}>
                {step === steps.length - 1 ? <>Собрать варианты <Sparkles size={18} /></> : <>Далее <ArrowRight size={18} /></>}
              </button>
            </div>
          </div>
        </div>}
        </div>

        <aside className="nm-fitup-wizard-preview" aria-label="Живой предпросмотр" ref={preview}>
          <div className="nm-fitup-wizard-preview-header">
            <h2><Eye size={17} aria-hidden="true" /> Живой предпросмотр</h2>
            <button type="button" className="nm-fitup-wizard-preview-return" onClick={() => showPane('settings')}>К настройкам</button>
          </div>
          <FitupPreview selection={selection} paletteId={activePalette} layout={previewLayout} />
        </aside>
      </div>
    </section>
  )
}
