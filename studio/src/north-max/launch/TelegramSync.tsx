import { useId } from 'react'
import { ArrowUpRight, RefreshCw, Send, Wifi, WifiOff } from 'lucide-react'
import { cityNames, syncModeNames, syncScopeNames, type CityId, type LaunchConfiguration, type SyncScope } from './config'
import './telegram-sync.css'

type Settings = LaunchConfiguration['synchronization']
export type SyncUpdate = { scope: SyncScope; city: CityId; label: string }
type SyncEntry = SyncUpdate & { id: number; received: boolean }
export type SyncState = { online: boolean; entries: SyncEntry[]; nextId: number }
type SyncAction =
  | { type: 'record'; update: SyncUpdate; settings: Settings }
  | { type: 'connection'; settings: Settings }
  | { type: 'send'; settings: Settings }
  | { type: 'settings'; settings: Settings }

export const initialSync: SyncState = { online: true, entries: [], nextId: 1 }

function flush(state: SyncState, settings: Settings): SyncState {
  if (!state.online || settings.mode === 'off') return state
  return {
    ...state,
    entries: state.entries.map(entry => !entry.received && settings.scopes.includes(entry.scope)
      ? { ...entry, received: true } : entry),
  }
}

export function syncReducer(state: SyncState, action: SyncAction): SyncState {
  const { settings } = action
  switch (action.type) {
    case 'connection': {
      const next = { ...state, online: !state.online }
      return settings.mode === 'automatic' && settings.retryOnReconnect ? flush(next, settings) : next
    }
    case 'settings':
      return settings.mode === 'automatic' ? flush(state, settings) : state
    case 'send':
      return flush(state, settings)
    case 'record': {
      if (settings.mode === 'off' || !settings.scopes.includes(action.update.scope)) return state
      const entry = { ...action.update, id: state.nextId, received: state.online && settings.mode === 'automatic' }
      return { ...state, nextId: state.nextId + 1, entries: [entry, ...state.entries] }
    }
  }
}

const descriptions: Record<SyncScope, string> = {
  orders: 'Новые заказы и изменения статуса.',
  catalog: 'Карточки товаров и остатки.',
  availability: 'Рабочие смены и доступность услуг.',
}

function demoUpdate(scope: 'catalog' | 'availability', city: CityId, entries: SyncEntry[]): SyncUpdate {
  const previous = entries.filter(entry => entry.scope === scope && entry.city === city).length
  return { scope, city, label: scope === 'catalog'
    ? `Хлеб северный · остаток ${12 - previous % 12} шт.`
    : `Мастерская · ${previous % 2 ? 'запись закрыта' : 'открыто окно на 16:00'}` }
}

export default function TelegramSync({ settings, city, state, onSettings, onUpdate, onConnection, onSend, onPreview }: {
  settings: Settings
  city: CityId
  state: SyncState
  onSettings: (settings: Settings) => void
  onUpdate: (update: SyncUpdate) => void
  onConnection: () => void
  onSend: () => void
  onPreview: () => void
}) {
  const id = useId()
  const pending = state.entries.filter(entry => !entry.received)
  const ready = pending.some(entry => settings.scopes.includes(entry.scope))
  const received = state.entries.length - pending.length
  const active = settings.mode !== 'off'

  return <section className="nm-sync" aria-labelledby={id}>
    <header className="nm-sync-head">
      <span className="nm-sync-icon"><Send size={20} aria-hidden="true" /></span>
      <div>
        <h2 id={id}>Синхронизация с Telegram</h2>
        <p>Выберите данные для передачи и проверьте, что происходит при потере связи. Все события моделируются внутри демо.</p>
      </div>
    </header>
    <div className="nm-sync-grid">
      <section className="nm-sync-card" aria-labelledby={id + '-options'}>
        <h3 id={id + '-options'}>Настройки передачи</h3>
        <label className="nm-sync-mode">Режим синхронизации
          <select value={settings.mode} onChange={event => onSettings({ ...settings, mode: event.target.value as Settings['mode'] })}>
            {Object.entries(syncModeNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <fieldset className="nm-sync-scopes">
          <legend>Что синхронизировать</legend>
          {(Object.keys(syncScopeNames) as SyncScope[]).map(scope => <label key={scope}>
            <input type="checkbox" checked={settings.scopes.includes(scope)} onChange={event => onSettings({ ...settings,
              scopes: event.target.checked ? [...settings.scopes, scope] : settings.scopes.filter(value => value !== scope),
            })} />
            <span><strong>{syncScopeNames[scope]}</strong><small>{descriptions[scope]}</small></span>
          </label>)}
        </fieldset>
        <label className="nm-sync-retry">
          <input type="checkbox" checked={settings.retryOnReconnect} disabled={settings.mode !== 'automatic'}
            onChange={event => onSettings({ ...settings, retryOnReconnect: event.target.checked })} />
          <span>Повторить отправку после восстановления связи</span>
        </label>
      </section>
      <section className="nm-sync-card" aria-labelledby={id + '-control'}>
        <div className="nm-sync-card-head">
          <h3 id={id + '-control'}>Состояние передачи</h3>
          <span className="nm-sync-status" data-online={state.online}>
            {state.online ? <Wifi size={15} /> : <WifiOff size={15} />} {state.online ? 'Есть связь' : 'Без связи'}
          </span>
        </div>
        <dl className="nm-sync-counts" aria-live="polite"><div><dt>В очереди</dt><dd>{pending.length}</dd></div>
          <div><dt>Получено в демо Telegram</dt><dd>{received}</dd></div></dl>
        <button className="nm-button" type="button" disabled={!active || !ready || !state.online} onClick={onSend}>
          <RefreshCw size={16} aria-hidden="true" /> Синхронизировать сейчас
        </button>
        <button className="nm-button nm-button-ghost" type="button" onClick={onConnection}>
          {state.online ? 'Имитировать потерю связи' : 'Восстановить связь Telegram'}
        </button>
        <h4>Проверить на примерах · {cityNames[city]}</h4>
        <div className="nm-sync-examples">
          <button className="nm-button nm-button-ghost" type="button" disabled={!active || !settings.scopes.includes('catalog')}
            onClick={() => onUpdate(demoUpdate('catalog', city, state.entries))}>Изменить остаток товара</button>
          <button className="nm-button nm-button-ghost" type="button" disabled={!active || !settings.scopes.includes('availability')}
            onClick={() => onUpdate(demoUpdate('availability', city, state.entries))}>Изменить доступность услуги</button>
          <button className="nm-button nm-button-ghost" type="button" onClick={onPreview}>Открыть сценарий заказа <ArrowUpRight size={15} aria-hidden="true" /></button>
        </div>
      </section>
    </div>
    <section className="nm-sync-card" aria-labelledby={id + '-journal'}>
      <h3 id={id + '-journal'}>Журнал синхронизации</h3>
      {state.entries.length ? <ol className="nm-sync-log" aria-label="Последние события">
        {state.entries.slice(0, 12).map(entry => <li key={entry.id}>
          <div><strong>{entry.label}</strong><small>{cityNames[entry.city]} · {syncScopeNames[entry.scope]}</small></div>
          <span className="nm-sync-status" data-online={entry.received}>{entry.received ? 'Получено' : 'В очереди'}</span>
        </li>)}
      </ol> : <p>Измените остаток или оформите заказ, чтобы увидеть первое событие.</p>}
    </section>
  </section>
}
