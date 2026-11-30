import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type ChangeEvent } from 'react'
import { ArrowLeft, ClipboardCopy, Download, FileJson, LayoutPanelTop, PlayCircle, RefreshCw, RotateCcw, Settings2, Upload } from 'lucide-react'
import { appearanceStyle, defaultAppearance } from '../appearance'
import LaunchConfig from './LaunchConfig'
import LaunchFinance, { financeMarkdown, financeSample } from './LaunchFinance'
import LaunchOperations from './LaunchOperations'
import { cityNames, defaultConfig, launchMarkdown, parseLaunchConfig, presets, serializeLaunchConfig, type CityId, type LaunchConfiguration } from './config'
import { roleOptions, scenarioOptions, type LaunchRole, type LaunchScenario } from './operations'
import TelegramSync, { initialSync, syncReducer, type SyncUpdate } from './TelegramSync'
import './launch-studio.css'

export const launchTabs = ['preview', 'setup', 'sync', 'export'] as const
export type LaunchTab = typeof launchTabs[number]
const labels = { preview: 'Сценарии', setup: 'Сборка и релиз', sync: 'Синхронизация', export: 'Экспорт' } satisfies Record<LaunchTab, string>
const tabIcons = { preview: PlayCircle, setup: Settings2, sync: RefreshCw, export: Download }
const devices = [
  { id: 'desktop', label: 'По ширине экрана' },
  { id: 'narrow', label: 'Телефон · 360 px' },
  { id: 'wide', label: 'Телефон · 430 px' },
] as const
type Device = typeof devices[number]['id']

const themeColors = {
  city: { accent: '#1d5caa', surface: '#f1f6ff', ink: '#152e41' },
  service: { accent: '#893d9c', surface: '#f8f0fa', ink: '#152e41' },
  retail: { accent: '#216045', surface: '#f6f7e9', ink: '#152e41' },
}

function displayStyle(config: LaunchConfiguration, prefersDark: boolean): CSSProperties {
  const preset = themeColors[config.design.theme] ?? themeColors.city
  const colors = config.design.tokens ?? {}
  const dark = config.design.appearance === 'dark' || (config.design.appearance === 'device' && prefersDark)
  const appearance = defaultAppearance('Технологии города')
  appearance.palette = {
    accent: colors.accent ?? preset.accent,
    surface: colors.surface ?? (dark ? '#172631' : preset.surface),
    ink: colors.text ?? (dark ? '#edf6fc' : preset.ink),
  }
  appearance.radius = config.design.radius
  appearance.spacing = Math.round(config.design.spacing / 16 * 100)
  appearance.scale = Math.round(config.design.textSize / 15 * 100)
  return {
    ...appearanceStyle(appearance),
    '--nm-launch-status': colors.status ?? preset.accent,
    '--nm-launch-success': colors.success ?? '#156848',
    '--nm-launch-warning': colors.warning ?? '#9b550d',
    '--nm-launch-error': colors.error ?? '#ad3545',
  } as CSSProperties
}

function saveFile(name: string, type: string, value: string) {
  const url = URL.createObjectURL(new Blob([value], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function LaunchStudio({ tab, standalone, config, onConfigChange, onTab, onExit }: {
  tab: LaunchTab
  standalone: boolean
  config: LaunchConfiguration
  onConfigChange: (config: LaunchConfiguration) => void
  onTab: (tab: LaunchTab) => void
  onExit: () => void
}) {
  const [city, setCity] = useState<CityId>(config.cities.first)
  const [role, setRole] = useState<LaunchRole>('client')
  const [scenario, setScenario] = useState<LaunchScenario>('shop')
  const [device, setDevice] = useState<Device>('desktop')
  const [sync, dispatchSync] = useReducer(syncReducer, initialSync)
  const [prefersDark, setPrefersDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const [notice, setNotice] = useState('')
  const reset = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const exportDocument = useRef<HTMLDetailsElement>(null)
  const exportText = useRef<HTMLTextAreaElement>(null)
  const configText = useMemo(() => launchMarkdown(config) + '\n' + financeMarkdown(config), [config])
  const currentPreset = presets.find(item => item.id === config.preset)
  const roles = roleOptions.filter(item => config.roles.includes(item.id)).map(item => item.label)

  const recordSync = useCallback((update: SyncUpdate) => {
    dispatchSync({ type: 'record', update, settings: config.synchronization })
  }, [config.synchronization])

  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const update = (event: MediaQueryListEvent) => setPrefersDark(event.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  function exportJson() {
    const document = { ...JSON.parse(serializeLaunchConfig(config)), sampleMoneyFlow: financeSample(config) }
    saveFile('tehnologii-goroda.json', 'application/json;charset=utf-8', JSON.stringify(document, null, 2) + '\n')
  }

  function changeConfig(next: LaunchConfiguration) {
    if (city === config.cities.first && next.cities.first !== config.cities.first) setCity(next.cities.first)
    if (next.synchronization !== config.synchronization) dispatchSync({ type: 'settings', settings: next.synchronization })
    onConfigChange(next)
  }

  function returnTemplate() {
    changeConfig(structuredClone(currentPreset?.config ?? defaultConfig))
    reset.current?.close()
    setNotice('Настройки вернулись к выбранному шаблону.')
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(configText)
      setNotice('Итог скопирован.')
    } catch {
      if (exportDocument.current) exportDocument.current.open = true
      exportText.current?.focus()
      exportText.current?.select()
      setNotice('Текст выделен. Скопируйте его вручную.')
    }
  }

  async function importConfig(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    try {
      if (file.size > 1_000_000) throw new Error('size')
      const imported = parseLaunchConfig(JSON.parse(await file.text()))
      if (!imported) {
        setNotice('Файл не соответствует схеме конфигурации. Выберите JSON, выгруженный из демо.')
        return
      }
      changeConfig(imported)
      setNotice('Конфигурация восстановлена из JSON.')
    } catch {
      setNotice('Не удалось прочитать JSON. Проверьте формат и размер файла.')
    }
  }

  const posted = config.cities.next.length ? config.cities.next.map(id => cityNames[id]).join(', ') : 'Один город'

  function openTab(next: LaunchTab) {
    setNotice('')
    onTab(next)
  }

  function chooseScenario(next: LaunchScenario) {
    setScenario(next)
    setRole('client')
  }

  return <section className="nm-launch-studio" aria-label="Технологии города">
    <header className="nm-launch-head">
      <div className="nm-launch-title">
        <h1>Запуск</h1>
        <span>{currentPreset?.label ?? 'Сборка проекта'}</span>
      </div>
      <p>Пройдите заказ по ролям или настройте релиз.</p>
    </header>
    <nav className="nm-launch-nav" aria-label="Разделы конфигурации">
      {launchTabs.map(id => {
        const Icon = tabIcons[id]
        return <button type="button" key={id} onClick={() => openTab(id)} aria-pressed={id === tab}><Icon size={18} aria-hidden="true" />{labels[id]}</button>
      })}
    </nav>
    <section className="nm-launch-scenario-view" aria-label="Сквозной сценарий" hidden={tab !== 'preview'}>
      <div className="nm-launch-controls">
        <label>Сценарий<select value={scenario} onChange={event => chooseScenario(event.currentTarget.value as LaunchScenario)}>
          {scenarioOptions.map(item => <option key={item.id} value={item.id}>{item.id === 'shop' ? 'Магазин' : item.label}</option>)}
        </select></label>
        <label>Рабочая роль<select value={role} onChange={event => setRole(event.currentTarget.value as LaunchRole)}>
          {roleOptions.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
        <details className="nm-launch-preview-options">
          <summary>Город и размер экрана <span>· {cityNames[city]}</span></summary>
          <div>
            <label>Город<select value={city} onChange={event => setCity(event.currentTarget.value as CityId)}>
              {Object.entries(cityNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <label>Устройство<select value={device} onChange={event => setDevice(event.currentTarget.value as Device)}>
              {devices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select></label>
          </div>
        </details>
      </div>
      <div className="nm-launch-preview-area" style={displayStyle(config, prefersDark)} data-theme={config.design.theme} data-device={device}>
        <div className="nm-launch-preview-frame">
          <div className="nm-launch-preview-body">
            <LaunchOperations config={config} city={city} role={role} scenario={scenario} onRoleChange={setRole}
              onScenarioChange={chooseScenario} onSyncUpdate={recordSync} />
          </div>
        </div>
      </div>
      <p className="nm-launch-simulation-note">Адреса, тарифы и заказы учебные. Назначение, оплата и уведомления моделируются внутри демо.</p>
    </section>
    {tab === 'setup' && <>
      <LaunchConfig config={config} onChange={changeConfig} onReview={() => openTab('export')} />
      <LaunchFinance config={config} />
    </>}
    {tab === 'sync' && <TelegramSync settings={config.synchronization} city={city} state={sync}
      onSettings={synchronization => changeConfig({ ...config, synchronization })}
      onUpdate={recordSync} onConnection={() => dispatchSync({ type: 'connection', settings: config.synchronization })}
      onSend={() => dispatchSync({ type: 'send', settings: config.synchronization })} onPreview={() => onTab('preview')} />}
    {tab === 'export' && <section className="nm-launch-export" aria-labelledby="nm-launch-export-title">
      <div className="nm-launch-export-head"><LayoutPanelTop size={27} aria-hidden="true" /><div><h2 id="nm-launch-export-title">Итог для команды разработки</h2><p>{standalone ? 'Выбор сохраняется в этом браузере. Передайте команде Markdown или JSON.' : 'Передайте команде Markdown или JSON.'}</p></div></div>
      <dl className="nm-launch-export-summary"><div><dt>Первый город</dt><dd>{cityNames[config.cities.first]}</dd></div><div><dt>Следующие города</dt><dd>{posted}</dd></div><div><dt>Роли запуска</dt><dd>{roles.join(', ') || 'Не выбраны'}</dd></div></dl>
      <div className="nm-launch-export-tools">
        <button type="button" className="nm-button" onClick={() => saveFile('tehnologii-goroda.md', 'text/markdown;charset=utf-8', configText)}><Download size={17} /> Скачать Markdown</button>
        <button type="button" className="nm-button nm-button-ghost" onClick={exportJson}><FileJson size={17} /> Скачать JSON</button>
        <button type="button" className="nm-button nm-button-ghost" onClick={copySummary}><ClipboardCopy size={17} /> Скопировать итог</button>
        <button type="button" className="nm-button nm-button-ghost" onClick={() => fileInput.current?.click()}><Upload size={17} /> Восстановить из JSON</button>
        <input type="file" aria-label="Импорт конфигурации JSON" accept=".json,application/json" ref={fileInput} onChange={importConfig} hidden />
        <button type="button" className="nm-button nm-button-ghost" onClick={() => reset.current?.showModal()}><RotateCcw size={17} /> Вернуть шаблон</button>
      </div>
      <p className="nm-launch-export-notice" role="status">{notice}</p>
      <details className="nm-launch-export-document" ref={exportDocument}>
        <summary>Посмотреть текст Markdown</summary>
        <label className="nm-launch-export-copy"><span>Текст Markdown</span><textarea readOnly value={configText} ref={exportText} rows={12} /></label>
      </details>
      <dialog ref={reset} className="nm-launch-reset" aria-labelledby="nm-launch-reset-title">
        <h3 id="nm-launch-reset-title">Вернуть шаблон?</h3><p>Текущие параметры и комментарии будут заменены настройками шаблона «{currentPreset?.label ?? 'Пилот'}».</p>
        <div><button type="button" className="nm-button nm-button-ghost" onClick={() => reset.current?.close()}>Сохранить текущий выбор</button><button type="button" className="nm-button" onClick={returnTemplate}>Вернуть шаблон</button></div>
      </dialog>
    </section>}
    <button type="button" className="nm-back nm-launch-exit" onClick={onExit}><ArrowLeft size={17} aria-hidden="true" /> В главное меню</button>
  </section>
}
