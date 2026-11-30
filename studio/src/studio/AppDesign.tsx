import { RefreshCw, Wand2 } from 'lucide-react'
import type { Settings } from './appTypes'

const styles = [
  { id: 'strict', title: 'Строгий', hint: 'Чёткая сетка, сдержанные цвета' },
  { id: 'warm', title: 'Тёплый', hint: 'Уютно, мягкие тона' },
  { id: 'bright', title: 'Яркий', hint: 'Крупные акценты и контраст' },
  { id: 'minimal', title: 'Минимализм', hint: 'Много воздуха, ничего лишнего' },
  { id: 'premium', title: 'Премиум', hint: 'Сдержанно и дорого' },
  { id: 'playful', title: 'Игривый', hint: 'Живо и дружелюбно' },
]
const palettes = [
  { name: 'Лес', accent: '#2f6f5e', bg: '#f6f5ef', ink: '#1d2118', mode: 'light' },
  { name: 'Терракота', accent: '#c2410c', bg: '#fbf5ee', ink: '#2a1a12', mode: 'light' },
  { name: 'Океан', accent: '#0369a1', bg: '#f3f8fb', ink: '#0f1d28', mode: 'light' },
  { name: 'Ягода', accent: '#9d174d', bg: '#fdf4f7', ink: '#2a1220', mode: 'light' },
  { name: 'Индиго', accent: '#4f46e5', bg: '#f6f6fe', ink: '#14122b', mode: 'light' },
  { name: 'Лайм', accent: '#65a30d', bg: '#f9fbf2', ink: '#1c2410', mode: 'light' },
  { name: 'Графит', accent: '#111111', bg: '#ffffff', ink: '#111111', mode: 'light' },
  { name: 'Ночь', accent: '#e4a585', bg: '#14181b', ink: '#eeeae3', mode: 'dark' },
]
const fonts = [
  { id: 'sans', title: 'Современный', stack: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'serif', title: 'Книжный', stack: "Georgia, 'Times New Roman', serif" },
  { id: 'rounded', title: 'Мягкий', stack: "ui-rounded, 'SF Pro Rounded', system-ui, sans-serif" },
  { id: 'mono', title: 'Технический', stack: "ui-monospace, Menlo, Consolas, monospace" },
  { id: 'display', title: 'Выразительный', stack: "'Avenir Next', 'Segoe UI', system-ui, sans-serif" },
]
const sectionOptions = [
  ['about', 'О нас'], ['services', 'Услуги'], ['prices', 'Цены'], ['gallery', 'Галерея'], ['booking', 'Форма записи'],
  ['steps', 'Как всё проходит'], ['team', 'Команда'], ['faq', 'Вопросы и ответы'], ['contacts', 'Контакты'],
] as const
const contactFields = [
  ['phone', 'Телефон', '+7 900 000-00-00'], ['telegram', 'Telegram', '@name'], ['email', 'Почта', 'name@example.com'],
  ['address', 'Адрес', 'Город, улица, дом'], ['hours', 'Часы работы', 'Пн–Сб 10:00–20:00'],
] as const

function Choice({ label, value, options, onChange }: { label: string; value?: string; options: { id: string; title: string; hint?: string }[]; onChange: (id: string) => void }) {
  return (
    <fieldset className="ad-group">
      <legend>{label}</legend>
      <div className="ad-choices">
        {options.map(option => (
          <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(value === option.id ? '' : option.id)}>
            <strong>{option.title}</strong>{option.hint && <small>{option.hint}</small>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function AppDesign({ settings, onChange, hasVersion, busy, working, onInstant, onRebuild, note }: {
  settings: Settings; onChange: (patch: Settings) => void; hasVersion: boolean; busy: boolean; working: boolean
  onInstant: () => void; onRebuild: () => void; note: string
}) {
  const palette = settings.palette ?? {}
  const pick = (key: keyof Settings) => (id: string) => onChange({ [key]: id } as Settings)
  const sections = settings.sections ?? []
  return (
    <div className="ad-panel">
      <p className="ad-lead">Всё необязательно: чего не выберете, то Studio решит сама. {hasVersion ? 'Цвета, шрифт, скругления и отступы можно применить сразу, без новой сборки.' : 'Настройки учтутся при первой сборке.'}</p>

      <Choice label="Стиль" value={settings.style} options={styles} onChange={pick('style')} />

      <fieldset className="ad-group">
        <legend>Цвета</legend>
        <div className="ad-swatches">
          {palettes.map(preset => (
            <button key={preset.name} type="button" title={preset.name} aria-label={`Палитра ${preset.name}`}
              aria-pressed={palette.accent === preset.accent && palette.bg === preset.bg}
              onClick={() => onChange({ palette: { accent: preset.accent, bg: preset.bg, ink: preset.ink }, mode: preset.mode })}
              style={{ background: preset.bg, color: preset.ink }}>
              <span style={{ background: preset.accent }} aria-hidden="true" />{preset.name}
            </button>
          ))}
        </div>
        <div className="ad-colors">
          {([['accent', 'Акцент', '#2f6f5e'], ['bg', 'Фон', '#fbfaf7'], ['ink', 'Текст', '#1d2118']] as const).map(([key, label, fallback]) => (
            <label key={key}><span>{label}</span>
              <input type="color" value={palette[key] ?? fallback} onChange={event => onChange({ palette: { ...palette, [key]: event.target.value } })} />
              <code>{palette[key] ?? 'авто'}</code>
            </label>
          ))}
        </div>
        <Choice label="Режим" value={settings.mode} onChange={pick('mode')} options={[{ id: 'light', title: 'Светлый' }, { id: 'dark', title: 'Тёмный' }, { id: 'auto', title: 'Как в телефоне' }]} />
      </fieldset>

      <fieldset className="ad-group">
        <legend>Шрифт</legend>
        <div className="ad-fonts">
          {fonts.map(font => (
            <button key={font.id} type="button" aria-pressed={settings.font === font.id} onClick={() => onChange({ font: settings.font === font.id ? '' : font.id })} style={{ fontFamily: font.stack }}>
              <span>Аа Студия</span><small style={{ fontFamily: 'system-ui' }}>{font.title}</small>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="ad-row">
        <Choice label="Скругления" value={settings.radius} onChange={pick('radius')} options={[{ id: 'sharp', title: 'Острые' }, { id: 'soft', title: 'Мягкие' }, { id: 'round', title: 'Круглые' }]} />
        <Choice label="Плотность" value={settings.density} onChange={pick('density')} options={[{ id: 'compact', title: 'Плотно' }, { id: 'regular', title: 'Обычно' }, { id: 'airy', title: 'Просторно' }]} />
      </div>

      <div className="ad-apply">
        <button type="button" className="ab-ghost" disabled={!hasVersion || busy || working} onClick={onInstant}><Wand2 size={16} aria-hidden="true" /> Применить цвета и шрифт сразу</button>
        {note && <p role="status">{note}</p>}
      </div>

      <Choice label="Первый экран" value={settings.hero} onChange={pick('hero')} options={[{ id: 'text', title: 'Только текст' }, { id: 'image', title: 'С большим фото' }, { id: 'split', title: 'Текст и фото рядом' }]} />

      <fieldset className="ad-group">
        <legend>Разделы</legend>
        <div className="ad-sections">
          {sectionOptions.map(([id, title]) => (
            <label key={id}>
              <input type="checkbox" checked={sections.includes(id)}
                onChange={event => onChange({ sections: event.target.checked ? [...sections, id] : sections.filter(item => item !== id) })} />
              <span>{title}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="ad-row">
        <Choice label="Тон текстов" value={settings.tone} onChange={pick('tone')} options={[{ id: 'formal', title: 'Деловой' }, { id: 'friendly', title: 'Дружелюбный' }, { id: 'bold', title: 'Дерзкий' }]} />
        <Choice label="Язык" value={settings.language} onChange={pick('language')} options={[{ id: 'ru', title: 'Русский' }, { id: 'en', title: 'English' }]} />
        <Choice label="Анимации" value={settings.motion} onChange={pick('motion')} options={[{ id: 'none', title: 'Без анимаций' }, { id: 'subtle', title: 'Лёгкие' }]} />
      </div>

      <fieldset className="ad-group">
        <legend>Контакты (появятся на странице дословно)</legend>
        <div className="ad-contacts">
          {contactFields.map(([key, label, placeholder]) => (
            <label key={key}><span>{label}</span>
              <input type="text" maxLength={120} placeholder={placeholder} value={settings.contacts?.[key] ?? ''}
                onChange={event => onChange({ contacts: { ...settings.contacts, [key]: event.target.value } })} />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="ad-notes"><span>Ваши особые пожелания</span>
        <textarea rows={3} maxLength={1000} value={settings.notes ?? ''} placeholder="Например: логотип слева, кнопка записи всегда видна, без слова «услуги»"
          onChange={event => onChange({ notes: event.target.value })} />
      </label>

      {hasVersion && (
        <div className="ad-apply">
          <button type="button" className="ab-primary" disabled={busy || working} onClick={onRebuild}><RefreshCw size={16} aria-hidden="true" /> Пересобрать с этими настройками</button>
          <small>Использует одну сборку из дневного лимита и меняет структуру страницы: разделы, первый экран, тон и контакты.</small>
        </div>
      )}
    </div>
  )
}
