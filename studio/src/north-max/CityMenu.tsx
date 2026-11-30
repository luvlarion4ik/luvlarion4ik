import { useId, useState, type FormEvent, type MouseEvent } from 'react'
import {
  ArrowUpRight, Building2, CalendarDays, CarFront, ChevronDown, ChevronRight, CookingPot, Flame,
  Map, Route, Scissors, Search, ShoppingBasket, TramFront, Truck, Wrench, X,
} from 'lucide-react'
import type { ServiceScreen, UtilityTopic } from './ServiceFlow'
import { sortedBy, type MenuAppearance, type MenuSectionId } from './appearance'
import './city-menu.css'

type Icon = typeof Map
export type MenuDestination = Exclude<ServiceScreen, 'utilities'> | 'map' | 'roadmap' | `utilities/${UtilityTopic}`
interface MenuTask {
  to: MenuDestination
  label: string
  description: string
  terms: string
  icon: Icon
}

const groups = [
  {
    id: 'travel',
    name: 'Поездки и карта',
    description: 'Такси, пешие и автомобильные маршруты',
    icon: Route,
    tone: 'mint',
    tasks: [
      { to: 'taxi', label: 'Заказать такси', description: 'Адреса, тариф и оплата поездки', terms: 'транспорт машина доехать поездка', icon: CarFront },
      { to: 'map', label: 'Открыть карту', description: 'Выбрать точки и построить маршрут', terms: 'адрес пешком навигация парк набережная', icon: Map },
    ],
  },
  {
    id: 'shopping',
    name: 'Покупки и еда',
    description: 'Магазины, ресторанное меню и доставка',
    icon: ShoppingBasket,
    tone: 'peach',
    tasks: [
      { to: 'shops', label: 'Открыть магазины', description: 'Найти товары и собрать корзину', terms: 'продукты хлеб молоко магазин покупки доставка самовывоз', icon: ShoppingBasket },
      { to: 'food', label: 'Открыть меню ресторана', description: 'Выбрать блюда на доставку или самовывоз', terms: 'еда кафе обед блюдо том ям бао ресторан заказ доставка', icon: CookingPot },
    ],
  },
  {
    id: 'appointments',
    name: 'Запись и выезд',
    description: 'Парикмахерская и вызов спецтехники',
    icon: CalendarDays,
    tone: 'lilac',
    tasks: [
      { to: 'salon', label: 'Записаться в парикмахерскую', description: 'Выбрать мастера, услугу и время', terms: 'стрижка постричь барбер салон укладка записаться', icon: Scissors },
      { to: 'sewer', label: 'Вызвать ассенизаторскую машину', description: 'Указать адрес, объём и время выезда', terms: 'ассенизатор откачка стоки септик выгребная яма вывоз спецтехника', icon: Truck },
    ],
  },
  {
    id: 'municipal',
    name: 'Городские заявки',
    description: 'ЖКХ, газ и общественный транспорт',
    icon: Building2,
    tone: 'blue',
    tasks: [
      { to: 'utilities/housing', label: 'ЖКХ и благоустройство', description: 'Сообщить о проблеме во дворе или на улице', terms: 'жалоба мусор фонарь свет двор тротуар уборка жкх проблема', icon: Wrench },
      { to: 'utilities/gas', label: 'Подключение газа', description: 'Узнать условия или статус подключения', terms: 'газ газификация дом консультация', icon: Flame },
      { to: 'utilities/transport', label: 'Общественный транспорт', description: 'Задать вопрос о маршруте или остановке', terms: 'автобус трамвай расписание остановка предложение', icon: TramFront },
    ],
  },
] satisfies { id: MenuSectionId; name: string; description: string; icon: Icon; tone: string; tasks: MenuTask[] }[]

export const appearanceSections = groups.map(group => ({
  id: group.id,
  label: group.name,
  tasks: group.tasks.map(task => ({ id: task.to, label: task.label })),
}))

const roadmap: MenuTask = {
  to: 'roadmap', label: 'План развития', description: 'Демо, пилот и подключение городских служб', terms: 'план проект этапы roadmap', icon: Route,
}

function searchable(value: string) {
  return value.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

interface Props {
  appearance: MenuAppearance
  imagePosition?: 'top' | 'left' | 'right' | 'none'
  standalone: boolean
  onOpen: (destination: MenuDestination) => void
}

export default function CityMenu({ appearance, imagePosition, standalone, onOpen }: Props) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string[]>(['travel'])
  const words = searchable(query).split(' ').filter(Boolean)
  const searching = words.length > 0
  const matches = sortedBy(groups, appearance.order, group => group.id)
    .map(group => {
      const name = appearance.sectionTitles[group.id]?.trim() || group.name
      const tasks = (sortedBy(group.tasks as MenuTask[], appearance.taskOrder[group.id] ?? [], task => task.to))
        .map(task => ({ ...task, label: appearance.taskTitles[task.to]?.trim() || task.label }))
      return {
        ...group, name,
        tasks: searching ? tasks.filter(task => {
          const content = searchable(`${task.label} ${task.description} ${task.terms} ${name} ${group.name}`)
          return words.every(word => content.includes(word))
        }) : tasks,
      }
    })
    .filter(group => group.tasks.length > 0)
  const taskCount = matches.reduce((total, group) => total + group.tasks.length, 0)

  function openTask(event: MouseEvent<HTMLAnchorElement> | FormEvent<HTMLFormElement>, task: MenuTask) {
    if ('button' in event && standalone && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return
    event.preventDefault()
    onOpen(task.to)
  }

  function taskLink(task: MenuTask, className = 'nm-menu-task') {
    const Icon = task.icon
    return <a key={task.to} className={className} data-task={task.to} href={standalone ? `#${task.to}` : '#'} onClick={event => openTask(event, task)}>
      <span className="nm-menu-task-icon"><Icon size={19} strokeWidth={1.75} aria-hidden="true" /></span>
      <span className="nm-menu-task-label"><strong>{task.label}</strong>{appearance.showDescriptions && <small>{task.description}</small>}</span>
      {task.to === 'roadmap' ? <ArrowUpRight size={17} aria-hidden="true" /> : <ChevronRight size={17} aria-hidden="true" />}
    </a>
  }

  return <section className="nm-directory" data-layout={appearance.layout} data-image={imagePosition}>
    <header className="nm-directory-intro">
      <div className="nm-directory-image" aria-hidden="true" />
      <div className="nm-directory-copy"><h1>{appearance.title.trim() || 'Что нужно сделать?'}</h1>{appearance.subtitle.trim() && <p>{appearance.subtitle}</p>}</div>
    </header>
    <form className="nm-menu-search" role="search" onSubmit={event => {
      if (searching && taskCount === 1) openTask(event, matches[0].tasks[0])
      else event.preventDefault()
    }}>
      <label htmlFor={`${id}-search`} className="nm-menu-visually-hidden">Найти услугу</label>
      <Search size={20} strokeWidth={1.9} aria-hidden="true" />
      <input id={`${id}-search`} type="search" placeholder="Найти услугу" value={query} onChange={event => setQuery(event.target.value)}
        aria-controls={`${id}-groups`} onKeyDown={event => { if (event.key === 'Escape') setQuery('') }} />
      {query && <button type="button" onClick={() => { setQuery(''); document.getElementById(`${id}-search`)?.focus() }} aria-label="Очистить поиск"><X size={18} aria-hidden="true" /></button>}
    </form>
    {searching && <p className="nm-menu-visually-hidden" role="status">{taskCount ? `Найдено задач: ${taskCount}` : 'Услуги не найдены'}</p>}
    <div id={`${id}-groups`} className="nm-menu-groups">
      {matches.map(group => {
        const canExpand = !searching && appearance.layout === 'sections'
        const open = !canExpand || expanded.includes(group.id)
        const Icon = group.icon
        const panel = `${id}-${group.id}`
        const toggle = () => setExpanded(current => open ? current.filter(item => item !== group.id) : [...current, group.id])
        const content = <>
          <span className={`nm-menu-group-icon nm-tone-${group.tone}`}><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
          <span className="nm-menu-group-label"><strong>{group.name}</strong>{appearance.showDescriptions && <small>{group.description}</small>}</span>
        </>
        return <section className="nm-menu-group" data-section={group.id} key={group.id}>
          <h2>{!canExpand ? <span className="nm-menu-group-head">{content}</span> :
            <button type="button" className="nm-menu-group-head" aria-expanded={open} aria-controls={panel} aria-label={group.name} onClick={toggle}>
              {content}<ChevronDown className="nm-menu-group-arrow" size={20} strokeWidth={1.8} aria-hidden="true" />
            </button>}
          </h2>
          <div className="nm-menu-task-list" id={panel} hidden={!open}>{group.tasks.map(task => taskLink(task))}</div>
        </section>
      })}
    </div>
    {!taskCount && <div className="nm-menu-empty"><h2>Услуга не найдена</h2><p>Попробуйте «такси», «стрижка» или «ЖКХ».</p></div>}
    {!searching && taskLink(roadmap, 'nm-menu-task nm-menu-roadmap')}
  </section>
}
