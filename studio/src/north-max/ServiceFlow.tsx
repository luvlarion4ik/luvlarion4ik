import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Apple, ArrowDownUp, ArrowRight, CarFront, Check, ChevronDown, ChevronRight, MapPin, Milk, Minus,
  Package, Plus, Search, ShoppingBag, Truck, Users, Wheat, X,
} from 'lucide-react'
import { addressKey, carRoute, cityPlaces, formatDistance } from './city-routes'
import AddressField, { isAddress, normalizeAddress } from './AddressField'
import './flows.css'

export type ServiceScreen = 'taxi' | 'shops' | 'salon' | 'sewer' | 'food' | 'utilities'
export type UtilityTopic = 'housing' | 'gas' | 'transport'
export interface ServiceReceipt {
  title: string
  detail: string
  price?: number
  address?: string
  items?: { label: string; quantity: number; price: number }[]
}
type Complete = (receipt: ServiceReceipt) => void
type Route = { from: string; to: string }

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })
const money = (value: number) => rubles.format(value)

const neighborhoods = ['Речной квартал', 'Северный район', 'Вокзальный район', 'Площадь Маяка']

function SelectField({ label, options, value, onChange }: {
  label: string
  options: readonly string[]
  value: string
  onChange: (value: string) => void
}) {
  return <label className="nm-flow-field">
    <span>{label}</span>
    <span className="nm-flow-select">
      <select value={value} onChange={event => onChange(event.target.value)}>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
      <ChevronDown size={16} aria-hidden="true" />
    </span>
  </label>
}

function Action({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return <button className="nm-flow-action" type="submit" disabled={disabled}>{children}<ArrowRight size={18} aria-hidden="true" /></button>
}

function Selection<T extends string>({ legend, items, selected, onSelect }: {
  legend: string
  items: readonly T[]
  selected: T
  onSelect: (value: T) => void
}) {
  return <fieldset className="nm-flow-choices">
    <legend>{legend}</legend>
    <div className="nm-flow-chips">
      {items.map(item => <button key={item} type="button" aria-pressed={item === selected} onClick={() => onSelect(item)}>{item}</button>)}
    </div>
  </fieldset>
}

function ChoiceMenu<T extends string>({ legend, items, selected, onSelect, detail }: {
  legend: string
  items: readonly T[]
  selected: T
  onSelect: (value: T) => void
  detail?: (item: T) => string
}) {
  return <fieldset className="nm-flow-choices">
    <legend>{legend}</legend>
    <div className="nm-flow-choice-menu">
      {items.map(item => <button key={item} type="button" aria-pressed={item === selected} onClick={() => onSelect(item)}>
        <span><strong>{item}</strong>{detail && <small>{detail(item)}</small>}</span>
        <span className="nm-flow-choice-mark" aria-hidden="true">{item === selected && <Check size={14} />}</span>
      </button>)}
    </div>
  </fieldset>
}

const tariffs = [
  { id: 'economy', name: 'Эконом', price: 190, time: 4, Icon: CarFront },
  { id: 'comfort', name: 'Комфорт', price: 260, time: 6, Icon: CarFront },
  { id: 'family', name: 'Семейный', price: 340, time: 8, Icon: Users },
]

function Taxi({ onComplete, initialRoute }: { onComplete: Complete; initialRoute?: Route }) {
  const [from, setFrom] = useState(initialRoute?.from ?? cityPlaces[0])
  const [to, setTo] = useState(initialRoute?.to ?? cityPlaces[1])
  const [tariffId, setTariffId] = useState(tariffs[0].id)
  const tariff = tariffs.find(item => item.id === tariffId) ?? tariffs[0]
  const start = normalizeAddress(from)
  const destination = normalizeAddress(to)
  const route = carRoute(start, destination)
  const surcharge = Math.round(Math.max(0, route.km - 3) * 35)
  const price = tariff.price + surcharge
  const completeRoute = isAddress(start) && isAddress(destination)
  const samePlace = completeRoute && addressKey(start) === addressKey(destination)
  const canOrder = completeRoute && !samePlace

  function submit(event: FormEvent) {
    event.preventDefault()
    if (canOrder) onComplete({
      title: 'Демо-поездка заказана',
      detail: `Тариф «${tariff.name}», подача через ${tariff.time} мин, поездка около ${route.minutes} мин.`,
      address: `${start} → ${destination}`,
      price,
    })
  }

  return <form className="nm-flow" onSubmit={submit}>
    <div className="nm-flow-panel">
      <div className="nm-flow-panel-heading">
        <h2>Маршрут поездки</h2>
        <button className="nm-flow-icon-action" type="button" aria-label="Поменять адреса местами" title="Поменять адреса местами" onClick={() => {
          setFrom(to)
          setTo(from)
        }}><ArrowDownUp size={19} aria-hidden="true" /></button>
      </div>
      <div className="nm-flow-field-grid">
        <AddressField label="Откуда" value={from} onChange={setFrom} required />
        <AddressField label="Куда" value={to} onChange={setTo} required />
      </div>
      {samePlace && <p className="nm-flow-error" role="status">Укажите разные адреса отправления и назначения.</p>}
      {canOrder && <div className="nm-flow-summary"><MapPin size={17} aria-hidden="true" /><span>{formatDistance(route.km)} · около {route.minutes} мин в пути</span></div>}
    </div>
    <fieldset className="nm-flow-choices">
      <legend>Тариф</legend>
      <div className="nm-flow-options">
        {tariffs.map(({ id, Icon, name, price, time }) => <button type="button" className="nm-flow-option" key={id} aria-pressed={tariff.id === id} onClick={() => setTariffId(id)}>
          <Icon size={21} aria-hidden="true" />
          <span><strong>{name}</strong><small>Подача через {time} мин</small></span>
          <b>{money(canOrder ? price + surcharge : price)}</b>
          <span className="nm-flow-choice-mark" aria-hidden="true">{tariff.id === id && <Check size={14} />}</span>
        </button>)}
      </div>
    </fieldset>
    <div className="nm-flow-submit">
      {canOrder && <div className="nm-flow-basket-total"><span>Итого за поездку</span><strong>{money(price)}</strong></div>}
      <Action disabled={!canOrder}>К оформлению поездки</Action>
    </div>
  </form>
}

type Product = {
  id: string
  name: string
  description: string
  category: string
  store?: string
  price: number
  image?: string
  Icon?: typeof Milk
  tint?: string
}

const stores = ['Все магазины', 'Северная ферма', 'Городская пекарня', 'Северный рынок']
const groceries: Product[] = [
  { id: 'milk', name: 'Молоко 3,2%', description: 'Северная ферма · 930 мл', store: stores[1], category: 'Молочное', price: 115, Icon: Milk, tint: 'pale-blue' },
  { id: 'bread', name: 'Хлеб на закваске', description: 'Городская пекарня · 450 г', store: stores[2], category: 'Выпечка', price: 159, Icon: Wheat, tint: 'pale-amber' },
  { id: 'apples', name: 'Яблоки сезонные', description: 'Северный рынок · 1 кг', store: stores[3], category: 'Овощи и фрукты', price: 179, Icon: Apple, tint: 'pale-green' },
  { id: 'kefir', name: 'Кефир 2,5%', description: 'Северная ферма · 500 мл', store: stores[1], category: 'Молочное', price: 89, Icon: Milk, tint: 'pale-blue' },
  { id: 'roll', name: 'Булочка с корицей', description: 'Городская пекарня · 110 г', store: stores[2], category: 'Выпечка', price: 109, Icon: Wheat, tint: 'pale-amber' },
  { id: 'pears', name: 'Груши конференция', description: 'Северный рынок · 1 кг', store: stores[3], category: 'Овощи и фрукты', price: 249, Icon: Apple, tint: 'pale-green' },
]

const restaurant: Product[] = [
  { id: 'soup', name: 'Том-ям с креветками', description: 'Кокосовый бульон, лайм и красный чили', category: 'Горячее', price: 690, image: `${import.meta.env.BASE_URL}media/tomyam.webp` },
  { id: 'bao', name: 'Бао с курицей', description: 'Паровая булочка и маринованные овощи', category: 'Закуски', price: 490, image: `${import.meta.env.BASE_URL}media/bao.webp` },
  { id: 'salad', name: 'Салат с эдамаме', description: 'Хрустящая зелень и кунжутная заправка', category: 'Закуски', price: 420, image: `${import.meta.env.BASE_URL}media/salad.webp` },
]

const fulfillmentOptions = ['Самовывоз', 'Доставка'] as const
type Fulfillment = typeof fulfillmentOptions[number]

function ProductDialog({ product, onDismiss, onAdd }: { product: Product; onDismiss: () => void; onAdd: (quantity: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [quantity, setQuantity] = useState(1)
  const Icon = product.Icon ?? Package

  useEffect(() => { dialog.current?.showModal() }, [])

  return <dialog className="nm-flow-product-dialog" ref={dialog} onClose={onDismiss} aria-label={product.name}>
    <div className="nm-flow-dialog-media">
      {product.image ? <img src={product.image} alt="" /> : <div className={`nm-flow-product-art ${product.tint ?? ''}`}><Icon size={54} aria-hidden="true" /></div>}
      <button className="nm-flow-dialog-close" type="button" aria-label="Закрыть карточку" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
    </div>
    <div className="nm-flow-dialog-body">
      <small>{product.category}</small>
      <h2>{product.name}</h2>
      <p>{product.description}</p>
      <div className="nm-flow-dialog-actions">
        <div className="nm-flow-stepper">
          <button type="button" aria-label="Уменьшить количество" disabled={quantity <= 1} onClick={() => setQuantity(value => value - 1)}><Minus size={16} aria-hidden="true" /></button>
          <output aria-label="Количество">{quantity}</output>
          <button type="button" aria-label="Увеличить количество" disabled={quantity >= 99} onClick={() => setQuantity(value => value + 1)}><Plus size={16} aria-hidden="true" /></button>
        </div>
        <button className="nm-flow-action" type="button" onClick={() => {
          onAdd(quantity)
          dialog.current?.close()
        }}>В корзину <strong>{money(product.price * quantity)}</strong></button>
      </div>
    </div>
  </dialog>
}

function Catalog({ food, onComplete }: { food: boolean; onComplete: Complete }) {
  const items = food ? restaurant : groceries
  const [store, setStore] = useState(stores[0])
  const [category, setCategory] = useState('Все')
  const [search, setSearch] = useState('')
  const [basket, setBasket] = useState<Record<string, number>>({})
  const [product, setProduct] = useState<Product>()
  const [fulfillment, setFulfillment] = useState<Fulfillment>('Самовывоз')
  const [address, setAddress] = useState('')
  const [addressInvalid, setAddressInvalid] = useState(false)
  const basketPanel = useRef<HTMLElement>(null)
  const inBasket = items.filter(item => basket[item.id] > 0)
  const basketCount = inBasket.reduce((sum, item) => sum + basket[item.id], 0)
  const itemTotal = inBasket.reduce((sum, item) => sum + item.price * basket[item.id], 0)
  const deliveryFee = fulfillment === 'Доставка' && inBasket.length ? (food ? 99 : 149) : 0
  const total = itemTotal + deliveryFee
  const normalizedQuery = search.trim().toLocaleLowerCase('ru')
  const assortment = store === stores[0] ? items : items.filter(item => item.store === store)
  const categories = ['Все', ...new Set(assortment.map(item => item.category))]
  const visible = assortment.filter(item =>
    (category === 'Все' || item.category === category) &&
    `${item.name} ${item.description}`.toLocaleLowerCase('ru').includes(normalizedQuery))

  function changeStore(value: string) {
    setStore(value)
    setCategory('Все')
  }

  function adjust(id: string, change: number) {
    setBasket(current => ({ ...current, [id]: Math.min(99, Math.max(0, (current[id] ?? 0) + change)) }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!inBasket.length) return
    if (fulfillment === 'Доставка' && !isAddress(address)) {
      setAddressInvalid(true)
      return
    }
    const lines = inBasket.map(item => ({ label: item.name, quantity: basket[item.id], price: item.price }))
    if (deliveryFee) lines.push({ label: 'Доставка', quantity: 1, price: deliveryFee })
    onComplete({
      title: food ? 'Демо-заказ из меню оформлен' : 'Демо-покупки оформлены',
      detail: `${fulfillment} · ${inBasket.map(item => `${item.name} × ${basket[item.id]}`).join(' · ')}`,
      address: fulfillment === 'Доставка' ? normalizeAddress(address) : undefined,
      price: total,
      items: lines,
    })
  }

  return <>
    <form className="nm-flow" onSubmit={submit}>
      <div className="nm-flow-panel nm-flow-catalog-filters">
        <div className="nm-flow-panel-heading">
          <h2>{food ? 'Меню ресторана' : 'Каталог магазинов'}</h2>
          <button type="button" className="nm-flow-cart-link" onClick={() => {
            basketPanel.current?.focus({ preventScroll: true })
            basketPanel.current?.scrollIntoView({ block: 'start' })
          }}>
            <ShoppingBag size={17} aria-hidden="true" /> Корзина <strong>{basketCount}</strong>
          </button>
        </div>
        {!food && <Selection legend="Магазин" items={stores} selected={store} onSelect={changeStore} />}
        <label className="nm-flow-field">
          {food ? 'Найти блюдо' : 'Найти товар'}
          <span className="nm-flow-search">
            <Search size={17} aria-hidden="true" />
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={food ? 'Например, бао' : 'Например, хлеб'}
              onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} />
          </span>
        </label>
        <Selection legend={food ? 'Разделы меню' : 'Категории товаров'} items={categories} selected={category} onSelect={setCategory} />
      </div>
      {visible.length ? <div className="nm-flow-products">
        {visible.map(item => {
          const { id, name, image, description, price, Icon = Package, tint } = item
          return <article className="nm-flow-product" key={id}>
            {image ? <img src={image} alt="" loading="lazy" /> : <div className={`nm-flow-product-art ${tint ?? ''}`}><Icon size={30} strokeWidth={1.6} aria-hidden="true" /></div>}
            <div className="nm-flow-product-body">
              <h2><button type="button" className="nm-flow-product-title" onClick={() => setProduct(item)}>{name}<ChevronRight size={15} aria-hidden="true" /></button></h2><p>{description}</p>
              <div className="nm-flow-product-actions">
                <b>{money(price)}</b>
                <button type="button" className="nm-flow-small-action" onClick={() => adjust(id, 1)}>
                  <Plus size={15} aria-hidden="true" /> В корзину
                  {basket[id] > 0 && <span aria-hidden="true">{basket[id]}</span>}
                </button>
              </div>
            </div>
          </article>
        })}
      </div> : <div className="nm-flow-panel" role="status"><h2>Ничего не найдено</h2><p>Измените поиск или выберите другой раздел.</p></div>}
      <section className="nm-flow-panel nm-flow-basket" ref={basketPanel} tabIndex={-1} aria-label="Корзина">
        <h2><ShoppingBag size={20} aria-hidden="true" /> Корзина</h2>
        {inBasket.length ? <>
          <ul>{inBasket.map(item => <li key={item.id}>
            <span>{item.name}</span>
            <div className="nm-flow-stepper">
              <button type="button" aria-label={`Убрать: ${item.name}`} onClick={() => adjust(item.id, -1)}><Minus size={15} aria-hidden="true" /></button>
              <output aria-label={`Количество: ${item.name}`}>{basket[item.id]}</output>
              <button type="button" aria-label={`Добавить: ${item.name}`} onClick={() => adjust(item.id, 1)}><Plus size={15} aria-hidden="true" /></button>
            </div>
          </li>)}</ul>
          <Selection legend="Как получить заказ" items={fulfillmentOptions} selected={fulfillment} onSelect={value => {
            setFulfillment(value)
            setAddressInvalid(false)
          }} />
          {fulfillment === 'Доставка' && <>
            <AddressField label="Адрес доставки" value={address} onChange={value => {
              setAddress(value)
              setAddressInvalid(false)
            }} required />
            {addressInvalid && <p className="nm-flow-error" role="alert">Укажите улицу и номер дома.</p>}
            <div className="nm-flow-basket-total"><span>Доставка</span><span>{money(deliveryFee)}</span></div>
          </>}
          <div className="nm-flow-basket-total nm-flow-total"><span>Итого</span><strong>{money(total)}</strong></div>
        </> : <p>Добавьте товары, чтобы оформить {food ? 'заказ' : 'покупки'}.</p>}
      </section>
      {!!inBasket.length && <div className="nm-flow-submit">
        <Action>{food ? 'Оформить заказ' : 'Оформить покупки'}</Action>
      </div>}
    </form>
    {product && <ProductDialog product={product} onDismiss={() => setProduct(undefined)}
      onAdd={quantity => adjust(product.id, quantity)} />}
  </>
}

const salons = ['Салон «Маяк»', 'Парикмахерская «Север»']
const salonStaff = [
  ['Любой мастер', 'Анна · стилист', 'Михаил · барбер'],
  ['Любой мастер', 'Ирина · стилист', 'Никита · барбер'],
] as const
const styles = [
  { name: 'Стрижка', price: 1200, duration: 45 },
  { name: 'Укладка', price: 950, duration: 30 },
  { name: 'Стрижка и укладка', price: 1900, duration: 70 },
]
const salonSlots = { Сегодня: ['12:30', '15:00', '18:15'], Завтра: ['10:00', '13:30', '17:45'] }
type Day = keyof typeof salonSlots
const days: Day[] = ['Сегодня', 'Завтра']

function Salon({ onComplete }: { onComplete: Complete }) {
  const [salon, setSalon] = useState(salons[0])
  const masters = salonStaff[salons.indexOf(salon)] ?? salonStaff[0]
  const [master, setMaster] = useState<string>(salonStaff[0][0])
  const [serviceName, setServiceName] = useState(styles[0].name)
  const [day, setDay] = useState<Day>(days[0])
  const [time, setTime] = useState(salonSlots[days[0]][0])
  const service = styles.find(item => item.name === serviceName) ?? styles[0]

  function changeDay(value: Day) {
    setDay(value)
    setTime(salonSlots[value][0])
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    onComplete({
      title: 'Демо-запись подтверждена',
      detail: `${salon}. ${service.name} · ${master} · ${day.toLowerCase()} в ${time} · ${service.duration} мин.`,
      price: service.price,
    })
  }

  return <form className="nm-flow" onSubmit={submit}>
    <div className="nm-flow-panel">
      <Selection legend="Парикмахерская" items={salons} selected={salon} onSelect={value => {
        setSalon(value)
        setMaster(salonStaff[0][0])
      }} />
      <ChoiceMenu legend="Услуга" items={styles.map(item => item.name)} selected={serviceName} onSelect={setServiceName}
        detail={name => {
          const choice = styles.find(item => item.name === name) ?? styles[0]
          return `${choice.duration} мин · ${money(choice.price)}`
        }} />
      <Selection legend="Мастер" items={masters} selected={master} onSelect={setMaster} />
    </div>
    <div className="nm-flow-panel">
      <Selection legend="День записи" items={days} selected={day} onSelect={changeDay} />
      <Selection legend="Свободное время" items={salonSlots[day]} selected={time} onSelect={setTime} />
    </div>
    <div className="nm-flow-submit">
      <div className="nm-flow-basket-total"><span>{day}, {time}</span><strong>{money(service.price)}</strong></div>
      <Action>Записаться</Action>
    </div>
  </form>
}

const trucks = [
  { name: 'Малая машина', capacity: 4, price: 2800, note: 'Для дачи или узкого проезда' },
  { name: 'Стандартная машина', capacity: 7, price: 3900, note: 'Для частного дома' },
  { name: 'Большая машина', capacity: 10, price: 5200, note: 'Для большого объёма' },
]
const sewerServices = ['Откачка септика', 'Очистка выгребной ямы', 'Промывка колодца']
const serviceSlots = ['Сегодня, 15:00–18:00', 'Завтра, 09:00–12:00', 'Завтра, 12:00–15:00']

function Sewer({ onComplete }: { onComplete: Complete }) {
  const [neighborhood, setNeighborhood] = useState(neighborhoods[0])
  const [service, setService] = useState(sewerServices[0])
  const [address, setAddress] = useState('')
  const [addressInvalid, setAddressInvalid] = useState(false)
  const [slot, setSlot] = useState(serviceSlots[0])
  const [capacity, setCapacity] = useState(trucks[0].capacity)
  const truck = trucks.find(item => item.capacity === capacity) ?? trucks[0]
  const total = truck.price + (service === sewerServices[2] ? 700 : 0)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!isAddress(address)) {
      setAddressInvalid(true)
      return
    }
    onComplete({
      title: 'Демо-вызов машины оформлен',
      detail: `${service} · ${truck.capacity} м³ · ${neighborhood}. Окно выезда: ${slot.toLowerCase()}.`,
      address: normalizeAddress(address),
      price: total,
    })
  }

  return <form className="nm-flow" onSubmit={submit}>
    <div className="nm-flow-panel">
      <h2>Куда подать машину?</h2>
      <SelectField label="Район" options={neighborhoods} value={neighborhood} onChange={setNeighborhood} />
      <AddressField label="Адрес выезда" value={address} onChange={value => {
        setAddress(value)
        setAddressInvalid(false)
      }} required />
      {addressInvalid && <p className="nm-flow-error" role="alert">Укажите улицу и номер дома.</p>}
      <Selection legend="Время выезда" items={serviceSlots} selected={slot} onSelect={setSlot} />
    </div>
    <Selection legend="Вид работ" items={sewerServices} selected={service} onSelect={setService} />
    <fieldset className="nm-flow-choices">
      <legend>Машина и объём</legend>
      <div className="nm-flow-options">
        {trucks.map(item => <button type="button" className="nm-flow-option" key={item.capacity} aria-pressed={item.capacity === capacity} onClick={() => setCapacity(item.capacity)}>
          <Truck size={21} aria-hidden="true" /><span><strong>{item.name}, {item.capacity} м³</strong><small>{item.note}</small></span><b>{money(item.price + (service === sewerServices[2] ? 700 : 0))}</b>
          <span className="nm-flow-choice-mark" aria-hidden="true">{item.capacity === capacity && <Check size={14} />}</span>
        </button>)}
      </div>
    </fieldset>
    <div className="nm-flow-submit">
      <div className="nm-flow-basket-total"><span>Расчётная стоимость</span><strong>{money(total)}</strong></div>
      <Action>Заказать машину</Action>
    </div>
  </form>
}

const utilityServices = {
  housing: 'ЖКХ и благоустройство',
  gas: 'Подключение газа',
  transport: 'Общественный транспорт',
} as const satisfies Record<UtilityTopic, string>
const requests = Object.values(utilityServices)
const examplesByRequest: Record<string, string[]> = {
  'ЖКХ и благоустройство': ['Не работает освещение', 'Нужен ремонт тротуара', 'Вывоз мусора'],
  'Подключение газа': ['Уточнить условия подключения', 'Узнать статус подключения', 'Получить консультацию'],
  'Общественный транспорт': ['Уточнить расписание', 'Сообщить об остановке', 'Предложить изменение маршрута'],
}

function Utilities({ onComplete, initial }: { onComplete: Complete; initial: UtilityTopic }) {
  const [request, setRequest] = useState(utilityServices[initial])
  const [neighborhood, setNeighborhood] = useState(neighborhoods[0])
  const [issue, setIssue] = useState(examplesByRequest[utilityServices[initial]][0])
  const [address, setAddress] = useState('')
  const [addressInvalid, setAddressInvalid] = useState(false)
  const [comment, setComment] = useState('')

  function changeRequest(value: typeof requests[number]) {
    setRequest(value)
    setIssue(examplesByRequest[value][0])
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!isAddress(address)) {
      setAddressInvalid(true)
      return
    }
    onComplete({
      title: 'Демо-заявка принята',
      detail: `${request} · ${neighborhood}. Тема: «${issue}».${comment.trim() ? ` ${comment.trim()}` : ''}`,
      address: normalizeAddress(address),
    })
  }

  return <form className="nm-flow" onSubmit={submit}>
    <div className="nm-flow-panel">
      <ChoiceMenu legend="Городская служба" items={requests} selected={request} onSelect={changeRequest} />
      <ChoiceMenu legend="Тема обращения" items={examplesByRequest[request]} selected={issue} onSelect={setIssue} />
    </div>
    <div className="nm-flow-panel">
      <h2>Где нужна помощь?</h2>
      <SelectField label="Район" options={neighborhoods} value={neighborhood} onChange={setNeighborhood} />
      <AddressField label="Адрес обращения" value={address} onChange={value => {
        setAddress(value)
        setAddressInvalid(false)
      }} required />
      {addressInvalid && <p className="nm-flow-error" role="alert">Укажите улицу и номер дома.</p>}
      <label className="nm-flow-field nm-flow-comment">
        <span>Комментарий к заявке <small>{comment.length}/300</small></span>
        <textarea value={comment} rows={4} maxLength={300} placeholder="Например, у какого подъезда нужна помощь?"
          onChange={event => setComment(event.target.value)} />
      </label>
    </div>
    <div className="nm-flow-submit"><Action>Отправить заявку</Action></div>
  </form>
}

export default function ServiceFlow({ screen, onComplete, initialRoute, initialUtility = 'housing' }: {
  screen: ServiceScreen
  onComplete: Complete
  initialRoute?: Route
  initialUtility?: UtilityTopic
}) {
  switch (screen) {
    case 'taxi': return <Taxi key={JSON.stringify(initialRoute)} initialRoute={initialRoute} onComplete={onComplete} />
    case 'shops': return <Catalog key={screen} food={false} onComplete={onComplete} />
    case 'food': return <Catalog key={screen} food onComplete={onComplete} />
    case 'salon': return <Salon onComplete={onComplete} />
    case 'sewer': return <Sewer onComplete={onComplete} />
    case 'utilities': return <Utilities key={initialUtility} initial={initialUtility} onComplete={onComplete} />
  }
}
