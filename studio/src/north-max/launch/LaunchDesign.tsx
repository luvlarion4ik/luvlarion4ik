import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowUp, Bell, CarFront, CheckCircle2, ChevronRight, CircleAlert, MapPin, Minus, Plus, Search, ShoppingBag, Store, TriangleAlert } from 'lucide-react'
import type { MenuAppearance } from '../appearance'
import ColorWheel, { colorContrast } from './ColorWheel'
import { cityNames, designSections, homeNames, semanticNames, type DesignSection, type LaunchConfiguration, type SemanticToken } from './config'
import './launch-design.css'

type Theme = LaunchConfiguration['design']['theme']
type Design = LaunchConfiguration['design']
type Screen = 'home' | 'shop' | 'checkout'
type Delivery = 'delivery' | 'pickup'

const themes = [
  { id: 'city', text: 'Город и услуги на первом экране.', home: 'services', accent: '#1d5caa', dark: '#9bc8ff', surface: '#f1f6ff' },
  { id: 'service', text: 'Быстрый вход в заказ и проверка статуса.', home: 'quick', accent: '#893d9c', dark: '#e4a7f5', surface: '#f8f0fa' },
  { id: 'retail', text: 'Витрина магазинов, цены и время доставки.', home: 'shops', accent: '#216045', dark: '#a0e3b7', surface: '#f6f7e9' },
] as const satisfies readonly { id: Theme; text: string; home: Design['home']; accent: string; dark: string; surface: string }[]

const screens: { id: Screen; name: string }[] = [
  { id: 'home', name: 'Главная' }, { id: 'shop', name: 'Магазин' }, { id: 'checkout', name: 'Оформление' },
]

const explanations: Record<SemanticToken, string> = {
  text: 'Заголовки, названия товаров и основной текст.',
  surface: 'Фон страниц и основа для карточек.',
  accent: 'Главные кнопки, активные вкладки и ссылки.',
  error: 'Ошибки ввода и действия, которые не удалось выполнить.',
  warning: 'Ограничения, недоступное окно и важные предупреждения.',
  success: 'Подтверждение оплаты или завершения.',
  status: 'Промежуточный этап заказа и ожидание.',
}

type Palette = Record<SemanticToken, string>
const stateTokens = ['error', 'warning', 'success', 'status'] as const
const stateText = { error: 'Адрес вне зоны', warning: 'Мало мест в слоте', success: 'Оплата подтверждена', status: 'Заказ собирают' }
const market = { name: 'Магазин «Север»', item: 'Набор продуктов', price: 490, delivery: 149, slot: 'сегодня, 17:00–19:00' }

function colors(theme: typeof themes[number], dark: boolean, override?: Design['tokens']): Palette {
  return {
    text: dark ? '#f1f5fb' : '#152e41',
    surface: dark ? '#20293a' : theme.surface,
    accent: dark ? theme.dark : theme.accent,
    error: dark ? '#ffc1c1' : '#9f2133',
    warning: dark ? '#ffda9c' : '#765009',
    success: dark ? '#a1efbc' : '#1b643b',
    status: dark ? '#b8d9ff' : '#254a7e',
    ...override,
  }
}

function readable(background: string) {
  return colorContrast(background, '#ffffff') >= colorContrast(background, '#13272e') ? '#ffffff' : '#13272e'
}

function DemoTask({ icon, children, action }: { icon: React.ReactNode; children: React.ReactNode; action: () => void }) {
  return <button type="button" className="nm-launch-demo-task" onClick={action}>{icon}<span>{children}</span></button>
}

function DemoScreen({ theme, config, palette, screen, go, quantity, setQuantity, delivery, setDelivery, confirmDetails, setConfirmed, payment, pay }: {
  theme: typeof themes[number]
  config: LaunchConfiguration
  palette: Palette
  screen: Screen
  go: (next: Screen) => void
  quantity: number
  setQuantity: (next: number) => void
  delivery: Delivery
  setDelivery: (next: Delivery) => void
  confirmDetails: boolean
  setConfirmed: (next: boolean) => void
  payment: boolean
  pay: () => void
}) {
  const design = config.design
  const home = theme.id === design.theme ? design.home : theme.home
  const fee = delivery === 'delivery' ? market.delivery : 0
  const withPhoto = design.media === 'photo' || (theme.id !== design.theme && theme.id === 'retail')
  const rows: Record<DesignSection, React.ReactNode> = {
    address: <div className="nm-launch-demo-title"><MapPin size={13}/><span>ул. Мира, 7</span><small>Учебный адрес</small></div>,
    search: <DemoTask action={() => go('shop')} icon={<Search size={13}/>}>Поиск товаров и услуг</DemoTask>,
    categories: home === 'map'
      ? <><div className="nm-launch-design-hero" data-photo="true"><strong>Центр</strong><small>2 зоны доставки · учебная карта</small></div>{design.mapAndList && <p>Центр и Северная зона</p>}</>
      : <div className="nm-launch-demo-task-list" data-layout={home === 'quick' ? 'grid' : design.catalog}>
        <DemoTask action={() => go('shop')} icon={<Store size={13}/>}>{home === 'shops' ? 'Магазин «Север»' : 'Заказать доставку'}</DemoTask>
        <DemoTask action={() => go('checkout')} icon={home === 'quick' ? <CarFront size={13}/> : <ShoppingBag size={13}/>}>{home === 'quick' ? 'Текущий заказ' : 'Моя корзина'}</DemoTask>
      </div>,
    current: <div className={design.tracking === 'map' ? 'nm-launch-demo-card' : 'nm-launch-demo-state'} style={{ color: palette.status }}>{design.tracking === 'map' ? <MapPin size={12}/> : <Bell size={12}/>} {payment ? 'Оплата подтверждена' : 'Доставка 17:00–19:00'}</div>,
    collections: <DemoTask action={() => go('shop')} icon={<ShoppingBag size={13}/>}>Подборка «На каждый день»</DemoTask>,
    partners: <div className="nm-launch-demo-card"><strong>{market.name}</strong><div className="nm-launch-demo-summary"><small>Доступно</small><strong>{market.price} ₽</strong></div></div>,
    news: <div className="nm-launch-demo-state"><Bell size={12}/> Учебные новости города</div>,
    help: <div className="nm-launch-demo-state"><CircleAlert size={12}/> Помощь · 09:00–21:00</div>,
  }
  const demoStyle = {
    '--nm-demo-text': palette.text,
    '--nm-demo-surface': palette.surface,
    '--nm-demo-accent': palette.accent,
    '--nm-demo-on-accent': readable(palette.accent),
    '--nm-demo-link': colorContrast(palette.accent, palette.surface) >= 3 ? palette.accent : palette.text,
    '--nm-demo-radius': `${design.radius}px`,
    '--nm-demo-heading': `${Math.round(design.headingSize / 2)}px`,
    '--nm-demo-gap': `${Math.max(4, Math.round(design.spacing / (design.clientDensity === 'compact' ? 4 : 2)))}px`,
    '--nm-demo-secondary': design.secondary,
    borderRadius: design.radius,
    boxShadow: design.shadow ? '0 3px 10px #18265128' : 'none',
    borderWidth: design.borders ? '1px' : '0px',
    fontFamily: design.typography === 'Inter' ? 'Inter, system-ui, sans-serif' : 'Manrope, Avenir Next, system-ui, sans-serif',
    fontSize: Math.max(10, design.textSize - 3),
  } as CSSProperties

  return <div className="nm-launch-design-screen" style={demoStyle} data-density={design.clientDensity} data-cards={design.cards} data-preview={screen}>
    <div className="nm-launch-demo-title">
      <span>{design.brandMark === 'logo' ? '◆ ' : ''}{config.project || 'Технологии города'}</span>
      <small>Демо</small>
    </div>
    {screen === 'home' && <>
      <div className="nm-launch-design-hero" data-photo={withPhoto} data-media={design.media}>
        <strong>{cityNames[config.cities.first]}</strong>
        <small>{homeNames[home]}</small>
      </div>
      {design.sections.filter(section => !design.hiddenSections.includes(section)).map(section =>
        <div key={section}>{rows[section]}</div>)}
    </>}
    {screen === 'shop' && <>
      <div className="nm-launch-design-hero" data-photo={withPhoto} data-media={design.media}>
        <strong>{market.name}</strong><small>Окно доставки {market.slot}</small>
      </div>
      <div className="nm-launch-demo-card">
        <h4>{market.item}</h4><p>Овощи, крупа и чай · демонстрационные данные</p>
        <div className="nm-launch-demo-summary"><strong className="nm-launch-demo-price">{market.price} ₽</strong>
          <div className="nm-launch-demo-stepper">
            <button type="button" aria-label="Уменьшить количество" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={11}/></button>
            <output aria-label="Количество">{quantity}</output>
            <button type="button" aria-label="Увеличить количество" disabled={quantity >= 4} onClick={() => setQuantity(quantity + 1)}><Plus size={11}/></button>
          </div>
        </div>
      </div>
      <button className="nm-launch-demo-cta" type="button" onClick={() => go('checkout')}>К оформлению <ChevronRight size={11}/></button>
    </>}
    {screen === 'checkout' && <>
      <div className="nm-launch-demo-card">
        <h4>{design.checkout === 'steps' ? `Оформление · ${confirmDetails ? 2 : 1} из 2` : 'Оформление заказа'}</h4>
        <p>{market.item} × {quantity}</p>
        {(design.checkout === 'screen' || !confirmDetails) && <div className="nm-launch-demo-checkout-modes">
          <button type="button" aria-pressed={delivery === 'delivery'} onClick={() => setDelivery('delivery')}>Доставка</button>
          <button type="button" aria-pressed={delivery === 'pickup'} onClick={() => setDelivery('pickup')}>Самовывоз</button>
        </div>}
        <p>{delivery === 'delivery' ? 'Учебный адрес, ул. Мира, 7' : 'Пункт выдачи магазина'}</p>
        <div className="nm-launch-demo-summary"><span>Доставка</span><span>{fee} ₽</span></div>
        <div className="nm-launch-demo-summary"><span>Итого</span><strong className="nm-launch-demo-price">{market.price * quantity + fee} ₽</strong></div>
      </div>
      {design.checkout === 'steps' && !confirmDetails
        ? <button type="button" className="nm-launch-demo-cta" onClick={() => setConfirmed(true)}>Продолжить к оплате</button>
        : <button type="button" className="nm-launch-demo-cta" onClick={pay} disabled={payment}>{payment ? 'Оплата подтверждена' : 'Проверить тестовую оплату'}</button>}
      {design.checkout === 'steps' && confirmDetails && !payment && <button type="button" className="nm-launch-demo-task" onClick={() => setConfirmed(false)}>Изменить способ получения</button>}
      <p className="nm-launch-demo-state" style={{ color: payment ? palette.success : palette.status }}>
        {payment ? <CheckCircle2 size={12}/> : <ShoppingBag size={12}/>} {payment ? 'Демонстрационный чек' : 'Ожидает оплаты'}
      </p>
    </>}
    {design.navigation === 'bottom' && <nav className="nm-launch-demo-navigation" style={{ gridTemplateColumns: `repeat(${design.navCount}, minmax(0, 1fr))` }} aria-label="Пример навигации">
      {screens.map(item => <button type="button" key={item.id} aria-current={item.id === screen ? 'page' : undefined} onClick={() => go(item.id)}>{item.name}</button>)}
      {design.navCount > 3 && <button type="button" disabled title="Включается через модуль профиля">Профиль</button>}
      {design.navCount > 4 && <button type="button" disabled title="Включается через модуль поддержки">Помощь</button>}
    </nav>}
  </div>
}

function Field<T extends string>({ label, value, choices, update }: { label: string; value: T; choices: Record<T, string>; update: (next: T) => void }) {
  return <label className="nm-launch-design-field">{label}<select value={value} onChange={event => {
    const next = event.currentTarget.value
    if (Object.hasOwn(choices, next)) update(next as T)
  }}>{Object.entries(choices).map(([id, text]) => <option key={id} value={id}>{String(text)}</option>)}</select></label>
}

export default function LaunchDesign({ config, onChange, sharedAppearance }: {
  config: LaunchConfiguration
  onChange: (next: LaunchConfiguration) => void
  sharedAppearance: MenuAppearance
}) {
  const design = config.design
  const colorSettings = useRef<HTMLElement>(null)
  const [screen, setScreen] = useState<Screen>('home')
  const [semantic, setSemantic] = useState<(typeof stateTokens)[number]>('status')
  const [quantity, setQuantity] = useState(1)
  const [delivery, setDelivery] = useState<Delivery>('delivery')
  const [paid, setPaid] = useState(false)
  const [confirmDetails, setConfirmed] = useState(false)
  const [deviceDark, setDeviceDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    function change(event: MediaQueryListEvent) { setDeviceDark(event.matches) }
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  const dark = design.appearance === 'dark' || (design.appearance === 'device' && deviceDark)
  const selected = themes.find(theme => theme.id === design.theme) ?? themes[0]
  const palette = {
    ...colors(selected, dark, design.tokens),
    accent: sharedAppearance.palette.accent, surface: sharedAppearance.palette.surface, text: sharedAppearance.palette.ink,
  }
  const previewConfig = { ...config, design: {
    ...design, radius: sharedAppearance.radius, spacing: Math.round(sharedAppearance.spacing * 16 / 100),
    textSize: Math.round(sharedAppearance.scale * 15 / 100),
  } }
  const contrast = colorContrast(palette[semantic], palette.surface)
  const setDesign = <K extends keyof Design>(key: K, next: Design[K]) => onChange({ ...config, design: { ...design, [key]: next } })

  function moveSection(section: DesignSection, offset: number) {
    const position = design.sections.indexOf(section)
    const sections = [...design.sections]
    if (position + offset < 0 || position + offset >= sections.length) return
    sections.splice(position, 1)
    sections.splice(position + offset, 0, section)
    setDesign('sections', sections)
  }

  return <section className="nm-launch-design" aria-label="Рабочие экраны">
    <div className="nm-launch-design-intro">
      <div><h2>Рабочие экраны</h2><p>Здесь используются цвета и размеры из подбора. Настройте статусы, оформление заказа и кабинеты.</p></div>
      <div className="nm-launch-design-tools">
        <div className="nm-launch-design-tabs" aria-label="Экран предпросмотра">
          {screens.map(item => <button key={item.id} type="button" aria-pressed={screen === item.id} onClick={() => setScreen(item.id)}>{item.name}</button>)}
        </div>
        <button type="button" className="nm-launch-design-select" onClick={() => {
          colorSettings.current?.scrollIntoView({ block: 'start' })
          colorSettings.current?.focus({ preventScroll: true })
        }}>Цвета статусов</button>
      </div>
    </div>
    <div className="nm-launch-design-single">
      <DemoScreen theme={selected} config={previewConfig} palette={palette}
        screen={screen} go={setScreen} quantity={quantity} setQuantity={next => { setQuantity(next); setPaid(false) }} delivery={delivery}
        setDelivery={next => { setDelivery(next); setPaid(false) }} confirmDetails={confirmDetails} setConfirmed={setConfirmed} payment={paid} pay={() => setPaid(true)} />
    </div>
    <div className="nm-launch-design-settings">
      <section className="nm-launch-design-box" aria-label="Назначение цветов" ref={colorSettings} tabIndex={-1}>
        <h3>Назначение цветов</h3>
        <p>Выберите цвет для каждого состояния заказа.</p>
        <div className="nm-launch-design-semantic" aria-label="Роль цвета">
          {stateTokens.map(id => <button key={id} type="button" aria-pressed={id === semantic} onClick={() => setSemantic(id)}>
            <i style={{ background: palette[id] }} />{semanticNames[id]}
          </button>)}
        </div>
        <p>{explanations[semantic]}</p>
        <ColorWheel key={semantic} label={semanticNames[semantic]} value={palette[semantic]} onChange={value => setDesign('tokens', { ...design.tokens, [semantic]: value })} />
        <button type="button" className="nm-launch-design-select" disabled={!design.tokens?.[semantic]} onClick={() => {
          const tokens = { ...design.tokens }
          delete tokens[semantic]
          setDesign('tokens', tokens)
        }}>Сбросить выбранный цвет</button>
        <p className="nm-launch-design-contrast"><strong>Контраст {contrast.toFixed(2)}:1.</strong> {contrast >= 4.5 ? 'Подходит для обычного текста.' : 'Для обычного текста ориентир 4,5:1.'}</p>
        <div className="nm-launch-design-token-example" aria-label="Примеры статусов">
          {stateTokens.map(id => <span key={id} style={{ color: palette[id], background: palette.surface }}>
            {id === 'error' ? <CircleAlert size={11} /> : id === 'warning' ? <TriangleAlert size={11}/> : id === 'success' ? <CheckCircle2 size={11}/> : <Bell size={11}/>} {stateText[id]}
          </span>)}
        </div>
      </section>
      <section className="nm-launch-design-box">
        <h3>Вид и структура</h3>
        <label className="nm-launch-design-field">Рабочее название
          <input value={config.project} maxLength={100} onChange={event => onChange({ ...config, project: event.currentTarget.value })} />
        </label>
        <div className="nm-launch-design-options">
          <Field label="Знак бренда" value={design.brandMark} choices={{ text: 'Текст', logo: 'Знак и название' }} update={next => setDesign('brandMark', next)} />
          <Field label="Режим" value={design.appearance} choices={{ light: 'Светлый', dark: 'Тёмный', device: 'Как на устройстве' }} update={next => setDesign('appearance', next)} />
          <Field label="Графика" value={design.media} choices={{ photo: 'Фотографии', graphics: 'Графика', icons: 'Иконки' }} update={next => setDesign('media', next)} />
          <Field label="Шрифт" value={design.typography} choices={{ Inter: 'Inter', Manrope: 'Manrope' }} update={next => setDesign('typography', next)} />
          <Field label="Главная" value={design.home} choices={homeNames} update={next => setDesign('home', next)} />
          <Field label="Каталог" value={design.catalog} choices={{ list: 'Список', grid: 'Сетка' }} update={next => setDesign('catalog', next)} />
          <Field label="Навигация" value={design.navigation} choices={{ bottom: 'Нижняя панель', quick: 'Быстрые входы' }} update={next => setDesign('navigation', next)} />
          <Field label="Оформление" value={design.checkout} choices={{ steps: 'По шагам', screen: 'Один экран' }} update={next => setDesign('checkout', next)} />
          <Field label="Плотность клиента" value={design.clientDensity} choices={{ regular: 'Обычная', compact: 'Компактная' }} update={next => setDesign('clientDensity', next)} />
          <Field label="Плотность кабинета" value={design.opsDensity} choices={{ regular: 'Обычная', compact: 'Компактная' }} update={next => setDesign('opsDensity', next)} />
          <Field label="Городская символика" value={design.regional} choices={{ discuss: 'Обсудить', later: 'Позже' }} update={next => setDesign('regional', next)} />
          <Field label="Карточки" value={design.cards} choices={{ large: 'Крупные', compact: 'Компактные' }} update={next => setDesign('cards', next)} />
          <Field label="Навигация кабинета" value={design.webNavigation} choices={{ roles: 'Разделы по ролям', tables: 'Таблицы и фильтры' }} update={next => setDesign('webNavigation', next)} />
          <Field label="Отслеживание" value={design.tracking} choices={{ timeline: 'Шкала статусов', map: 'Карточка с картой' }} update={next => setDesign('tracking', next)} />
        </div>
        <label className="nm-launch-design-range"><span>Заголовки<strong>{design.headingSize} px</strong></span>
          <input type="range" min={20} max={44} value={design.headingSize} onChange={event => setDesign('headingSize', event.currentTarget.valueAsNumber)} />
        </label>
        <div className="nm-launch-design-options">
          <Field label="Пунктов на нижней панели" value={String(design.navCount) as '3'|'4'|'5'}
            choices={{ '3': '3', '4': '4', '5': '5' }} update={next => setDesign('navCount', Number(next))} />
          <label className="nm-launch-design-field">Дополнительная палитра<input type="color" value={design.secondary} onChange={event => setDesign('secondary', event.currentTarget.value)} /></label>
          <label><input type="checkbox" checked={design.mapAndList} onChange={event => setDesign('mapAndList', event.currentTarget.checked)} /> Список зон рядом с картой</label>
          <label><input type="checkbox" checked={design.shadow} onChange={event => setDesign('shadow', event.currentTarget.checked)} /> Тени</label>
          <label><input type="checkbox" checked={design.borders} onChange={event => setDesign('borders', event.currentTarget.checked)} /> Границы</label>
        </div>
        <h3>Порядок секций</h3>
        <ul className="nm-launch-design-sections">
          {design.sections.map((section, index) => <li key={section}>
            <label><input type="checkbox" checked={!design.hiddenSections.includes(section)} onChange={event => setDesign('hiddenSections',
              event.currentTarget.checked ? design.hiddenSections.filter(item => item !== section) : [...design.hiddenSections, section])} /> {designSections[section]}</label>
            <div className="nm-launch-design-move">
              <button type="button" aria-label={`Выше: ${designSections[section]}`} disabled={index === 0} onClick={() => moveSection(section, -1)}><ArrowUp size={13} /></button>
              <button type="button" aria-label={`Ниже: ${designSections[section]}`} disabled={index === design.sections.length - 1} onClick={() => moveSection(section, 1)}><ArrowDown size={13} /></button>
            </div>
          </li>)}
        </ul>
      </section>
    </div>
  </section>
}
