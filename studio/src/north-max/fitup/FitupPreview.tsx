import { useRef, useState } from 'react'
import { CheckCircle2, LayoutGrid, Map, Navigation, ShoppingBasket, Waypoints } from 'lucide-react'
import CityMenu, { type MenuDestination } from '../CityMenu'
import CityMap from '../CityMap'
import ServiceFlow, { type ServiceReceipt, type ServiceScreen, type UtilityTopic } from '../ServiceFlow'
import { appearanceStyle, type MenuLayout } from '../appearance'
import { variantAppearance, type FitupSelection } from './fitup-model'
import './preview.css'

const tabs = [
  { id: 'menu', label: 'Меню', icon: LayoutGrid },
  { id: 'map', label: 'Карта', icon: Map },
  { id: 'taxi', label: 'Поездка', icon: Waypoints },
  { id: 'shops', label: 'Магазин', icon: ShoppingBasket },
] as const

type PreviewTab = typeof tabs[number]['id']
type PreviewScreen = 'menu' | 'map' | 'roadmap' | ServiceScreen
interface PreviewPage {
  id: PreviewScreen
  utility?: UtilityTopic
  initialRoute?: { from: string; to: string }
}

const services = {
  taxi: { title: 'Заказать такси', text: 'Укажите адреса и выберите тариф.' },
  shops: { title: 'Магазины', text: 'Выберите магазин и соберите корзину.' },
  food: { title: 'Меню ресторана', text: 'Выберите блюда на доставку или самовывоз.' },
  salon: { title: 'Запись в парикмахерскую', text: 'Выберите услугу и удобное время.' },
  sewer: { title: 'Вызов спецтехники', text: 'Укажите вид работ, адрес и время.' },
  utilities: { title: 'Городская заявка', text: 'Выберите службу и заполните обращение.' },
} satisfies Record<ServiceScreen, { title: string; text: string }>

function isService(id: PreviewScreen): id is ServiceScreen {
  return Object.hasOwn(services, id)
}

export default function FitupPreview({ selection, paletteId, layout, initialPage = 'menu' }: {
  selection: FitupSelection
  paletteId?: string
  layout?: MenuLayout
  initialPage?: PreviewTab
}) {
  const [page, setPage] = useState<PreviewPage>({ id: initialPage })
  const [receipt, setReceipt] = useState<ServiceReceipt>()
  const viewport = useRef<HTMLDivElement>(null)
  const appearance = variantAppearance(selection, paletteId ?? selection.favoritePalette, layout)
  const currentTab = page.id === 'map' || page.id === 'taxi' ? page.id : page.id === 'shops' || page.id === 'food' ? 'shops' : 'menu'

  function show(next: PreviewPage) {
    setPage(next)
    setReceipt(undefined)
    moveToPreviewStart()
  }

  function openTask(destination: MenuDestination) {
    if (destination.startsWith('utilities/')) {
      const utility = destination.split('/')[1] as UtilityTopic
      show({ id: 'utilities', utility })
      return
    }
    show({ id: destination as PreviewScreen })
  }

  function showReceipt(next: ServiceReceipt) {
    setReceipt(next)
    moveToPreviewStart()
  }

  function moveToPreviewStart() {
    const area = viewport.current
    if (!area) return
    area.scrollTo({ top: 0 })
    const card = area.parentElement
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' })
  }

  return <section className="nm-fitup-demo" aria-label="Интерактивный предпросмотр" style={appearanceStyle(appearance)}>
    <header className="nm-fitup-demo-bar">
      <span className="nm-fitup-demo-brand"><span><Navigation size={13} aria-hidden="true" /></span> Технологии города</span>
      <nav aria-label="Примеры страниц" className="nm-fitup-demo-tabs">
        {tabs.map(({ id, icon: Icon, label }) => <button type="button" key={id} onClick={() => show({ id })} aria-pressed={currentTab === id}>
          <Icon size={15} aria-hidden="true" />{label}
        </button>)}
      </nav>
    </header>
    <div className="nm-fitup-demo-viewport" ref={viewport}>
      {page.id === 'menu' && <div className="nm-menu-preview">
        <CityMenu appearance={appearance} standalone={false} imagePosition={selection.image} onOpen={openTask} />
      </div>}
      {page.id === 'map' && <div className="nm-fitup-demo-service">
        <header><h3>Карта и маршруты</h3><p>Выберите адреса или точки на карте.</p></header>
        <CityMap onTaxi={initialRoute => show({ id: 'taxi', initialRoute })} />
      </div>}
      {page.id === 'roadmap' && <div className="nm-fitup-demo-service">
        <header><h3>План развития</h3><p>От демонстрации до подключения городских служб.</p></header>
        <ol className="nm-fitup-demo-roadmap">
          <li>Кликабельное демо</li><li>Подготовка пилота</li><li>Запуск городских сервисов</li>
        </ol>
      </div>}
      {isService(page.id) && <div className="nm-fitup-demo-service">
        {receipt ? <div className="nm-fitup-demo-receipt" role="status">
          <CheckCircle2 size={30} aria-hidden="true" /><h3>{receipt.title}</h3><p>{receipt.detail}</p>
          <button className="nm-button nm-button-ghost" type="button" onClick={() => show(page)}>К примеру услуги</button>
        </div> : <>
          <header><h3>{services[page.id].title}</h3><p>{services[page.id].text}</p></header>
          <ServiceFlow key={`${page.id}/${page.utility ?? ''}`} screen={page.id} initialRoute={page.initialRoute}
            initialUtility={page.utility} onComplete={showReceipt} />
        </>}
      </div>}
    </div>
  </section>
}
