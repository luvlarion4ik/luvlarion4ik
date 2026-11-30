import { useRef, useState, type ReactNode, type Ref } from 'react'
import { ArrowRight, Bell, Boxes, Building2, CircleHelp, ClipboardList, CreditCard, MapPin, Settings2, Truck } from 'lucide-react'
import {
  capacityLabels, channelNames, cityNames, cityTemplate, coreNames, decisionNames, deliveryNames, dispatchNames, homeNames,
  moduleNames, modulePrompts, monetizationNames, paymentNames, presets, pricingLabels, pricingNames,
  resolveLaunchDecisions, roleNames, statuses, taxiNames, themeNames,
  type CityId, type CityOverride, type DecisionId, type LaunchConfiguration, type ModuleId,
} from './config'
import './config.css'

type Fields = Omit<LaunchConfiguration, 'schemaVersion' | 'dependencies' | 'openQuestions'>

const cityIds = Object.keys(cityNames) as CityId[]
const moduleIds = Object.keys(moduleNames) as ModuleId[]
const moneyIds = Object.keys(monetizationNames) as (keyof typeof monetizationNames)[]
const modelStages = { start: statuses.start, later: statuses.later, discuss: statuses.discuss } as const

function Select<T extends string>({ label, value, options, onChange, hint }: {
  label: string; value: T; options: Record<T, string>; onChange: (value: T) => void; hint?: string
}) {
  return <label className="lc-field">
    <span>{label}</span>
    <select value={value} onChange={event => onChange(event.currentTarget.value as T)}>
      {(Object.entries(options) as [T, string][]).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
    {hint && <small>{hint}</small>}
  </label>
}

function TextField({ label, value, onChange, placeholder, multiline = false }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; multiline?: boolean
}) {
  return <label className="lc-field">
    <span>{label}</span>
    {multiline
      ? <textarea value={value} rows={2} maxLength={1200} onChange={event => onChange(event.currentTarget.value)} placeholder={placeholder} />
      : <input value={value} maxLength={1200} onChange={event => onChange(event.currentTarget.value)} placeholder={placeholder} />}
  </label>
}

function Numeric({ label, value, onChange, empty, min = 0, max = 1_000_000, step = 1 }: {
  label: string; value: number | null; onChange: (value: number | null) => void; empty?: string; min?: number; max?: number; step?: number
}) {
  return <label className="lc-field">
    <span>{label}</span>
    <input type="number" inputMode={step < 1 ? 'decimal' : 'numeric'} min={min} max={max} step={step} value={value ?? ''} placeholder={empty}
      onChange={event => {
        const field = event.currentTarget
        if (!field.value) onChange(null)
        else if (Number.isFinite(field.valueAsNumber)) onChange(Math.min(max, Math.max(min, field.valueAsNumber)))
      }} />
  </label>
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <label className="lc-toggle"><input type="checkbox" checked={value} onChange={event => onChange(event.currentTarget.checked)} /><span>{label}</span></label>
}

function ListField({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  const [draft, setDraft] = useState<string>()
  return <label className="lc-field">
    <span>{label}</span>
    <input value={draft ?? value.join(', ')} maxLength={500} placeholder="Через запятую" onBlur={() => setDraft(undefined)} onChange={event => {
      const next = event.currentTarget.value
      setDraft(next)
      onChange([...new Set(next.split(',').map(item => item.trim().slice(0, 100)).filter(Boolean))].slice(0, 50))
    }} />
  </label>
}

function Choices<T extends string>({ title, options, value, onChange, lock = () => false }: {
  title: string; options: Record<T, string> | Partial<Record<T, string>>; value: T[]; onChange: (value: T[]) => void; lock?: (value: T) => boolean
}) {
  return <fieldset className="lc-choices"><legend>{title}</legend>
    <div>{(Object.entries(options) as [T, string][]).map(([key, name]) => <label key={key}>
      <input type="checkbox" checked={value.includes(key)} disabled={lock(key)}
        onChange={event => onChange(event.currentTarget.checked ? [...value, key] : value.filter(item => item !== key))} />
      <span>{name}</span>
    </label>)}</div>
  </fieldset>
}

function Panel({ title, description, icon, children, panelRef }: { title: string; description: string; icon: ReactNode; children: ReactNode; panelRef?: Ref<HTMLDetailsElement> }) {
  return <details className="lc-panel" ref={panelRef}>
    <summary><span className="lc-panel-icon">{icon}</span><span><strong>{title}</strong><small>{description}</small></span></summary>
    <div className="lc-panel-inner">{children}</div>
  </details>
}

export default function LaunchConfig({ config, onChange, onReview }: {
  config: LaunchConfiguration
  onChange: (value: LaunchConfiguration) => void
  onReview: () => void
}) {
  const [cityOnScreen, setCity] = useState<CityId>()
  const [decision, setDecision] = useState<DecisionId>('cities')
  const [previewPreset, setPreviewPreset] = useState<LaunchConfiguration['preset']>()
  const firstPass = useRef<HTMLElement>(null)
  const modulePanel = useRef<HTMLDetailsElement>(null)
  const { cities, modules, channels, roles, design, workflows, dispatch, payments, pricingRules, monetization, capacityAssumptions } = config
  const city = cityOnScreen ?? cities.first
  const override = cities.overrides[city] ?? cityTemplate
  const resolved = resolveLaunchDecisions(config)
  const active = moduleIds.filter(id => modules[id].status === 'start')
  const selectedPreset = presets.find(item => item.id === (previewPreset ?? config.preset)) ?? presets[0]
  const example = selectedPreset.config
  const exampleModules = moduleIds.filter(id => example.modules[id].status === 'start')
  const isCurrent = config.preset === selectedPreset.id
  const nextCityChoices: Partial<Record<CityId, string>> = { ...cityNames }
  delete nextCityChoices[cities.first]

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    onChange(resolveLaunchDecisions({ ...config, [key]: value }))
  }

  function cityOverride(patch: Partial<CityOverride>) {
    update('cities', { ...cities, overrides: { ...cities.overrides, [city]: { ...override, ...patch } } })
  }

  return <div className="lc-config">
    <section className="lc-summary lc-setup-intro" aria-labelledby="lc-summary-title">
      <div className="lc-title"><ClipboardList size={20} aria-hidden="true" /><h2 id="lc-summary-title">План первого релиза</h2></div>
      <div className="lc-summary-grid">
        <div><strong>{cityNames[cities.first]}</strong><span>{cities.zones.join(', ') || 'Зоны надо согласовать'}</span></div>
        <div><strong>{active.length} модулей на старте</strong><span>{active.map(id => moduleNames[id]).join(', ') || 'Модули надо выбрать'}</span></div>
      </div>
      <div className="lc-setup-actions">
        <button type="button" className="lc-preset-button" onClick={() => firstPass.current?.scrollIntoView({ block: 'start' })}>Изменить план</button>
        <button type="button" className="nm-button nm-button-ghost" onClick={onReview}>К экспорту <ArrowRight size={15} aria-hidden="true" /></button>
      </div>
    </section>
    <Panel title="Шаблоны запуска" description="Сравните три стартовые сборки." icon={<Boxes size={19} aria-hidden="true" />}>
      <label className="lc-field"><span>Шаблон для сравнения</span>
        <select value={selectedPreset.id} onChange={event => setPreviewPreset(event.currentTarget.value as LaunchConfiguration['preset'])}>
          {presets.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <div className="lc-preset-preview">
        <p>{selectedPreset.description}</p>
        <dl>
          <div><dt>Города</dt><dd>{[example.cities.first, ...example.cities.next].map(id => cityNames[id]).join(', ')}</dd></div>
          <div><dt>Модули на старте · {exampleModules.length}</dt><dd>{exampleModules.map(id => moduleNames[id]).join(', ')}</dd></div>
          <div><dt>Рабочие роли</dt><dd>{example.roles.map(id => roleNames[id as keyof typeof roleNames]).join(', ')}</dd></div>
          <div><dt>Telegram</dt><dd>{example.channels.map(id => channelNames[id]).join(', ')}</dd></div>
        </dl>
        {isCurrent ? <p role="status">Текущий план основан на этом шаблоне.</p> : <>
          <p>Применение шаблона заменит текущий план запуска.</p>
          <button type="button" className="lc-preset-button" onClick={() => {
            setCity(undefined)
            onChange(resolveLaunchDecisions({ ...structuredClone(example), design }))
          }}>Применить шаблон</button>
        </>}
      </div>
    </Panel>

    <section className="lc-first" aria-labelledby="lc-first-title" ref={firstPass}>
      <div className="lc-title"><MapPin size={20} aria-hidden="true" /><h2 id="lc-first-title">Решения первого релиза</h2></div>
      <p className="lc-muted">Эти решения влияют на число интерфейсов и операционных ролей. Остальные параметры можно согласовать ниже.</p>
      <div className="lc-fields">
        <TextField label="Рабочее название" value={config.project} onChange={value => update('project', value)} />
        <Select label="Первый город" options={cityNames} value={cities.first} onChange={first => update('cities', { ...cities, first, zones: cities.overrides[first]?.zones ?? cityTemplate.zones, next: cities.next.filter(id => id !== first) })} />
        <ListField label="Зоны первого города" value={cities.zones} onChange={zones => update('cities', { ...cities, zones, overrides: { ...cities.overrides, [cities.first]: { ...(cities.overrides[cities.first] ?? cityTemplate), zones } } })} />
        <Select label="Масштаб ядра" options={coreNames} value={cities.core} onChange={core => update('cities', { ...cities, core })}
          hint={cities.core === 'multi' ? 'Проверяем доступ, очереди и отчёты по каждому городу.' : cities.core === 'ready' ? 'Закладываем отдельные настройки зон, партнёров и часов для следующего города.' : 'Процессы и отчётность оцениваются для одного города.'} />
        <Select label="Модель доставки" options={deliveryNames} value={workflows.delivery} onChange={delivery => update('workflows', { ...workflows, delivery })} hint="Определяет, кто управляет сменами и вручением." />
        <Select label="Формат такси" options={taxiNames} value={workflows.taxi} onChange={taxi => update('workflows', { ...workflows, taxi })} hint="Автопоиск добавляет источник машин, ETA и правила назначения." />
        <Select label="Подход к оплате" options={paymentNames} value={payments.mode} onChange={mode => update('payments', { ...payments, mode })} hint="Онлайн-оплата требует согласовать получателя, чек и возврат." />
        <Select label="Вариант главной" options={homeNames} value={design.home} onChange={home => update('design', { ...design, home })} />
        <Select label="Тема предпросмотра" options={themeNames} value={design.theme} onChange={theme => update('design', { ...design, theme })} />
        <Select label="Приоритет монетизации" options={monetizationNames} value={monetization.priority} onChange={priority => update('monetization', { ...monetization, priority })} />
      </div>
      <Choices title="Следующие города" options={nextCityChoices} value={cities.next} onChange={next => update('cities', { ...cities, next })} />
      {!cities.next.length && <p className="lc-muted">Следующие города пока не выбраны.</p>}
      <Choices title="Форматы Telegram в первом релизе" options={channelNames} value={channels}
        onChange={value => update('channels', value)} lock={id => channels.length === 1 && channels.includes(id)} />
      <Choices title="Рабочие роли" options={roleNames} value={roles as (keyof typeof roleNames)[]} onChange={value => update('roles', value)} lock={id => id === 'client'} />
    </section>

    <section className="lc-summary" aria-labelledby="lc-modules-title">
      <div className="lc-title"><Boxes size={20} aria-hidden="true" /><h2 id="lc-modules-title">Модули и открытые вопросы</h2>
        <button type="button" className="lc-jump" onClick={() => {
          if (!modulePanel.current) return
          modulePanel.current.open = true
          modulePanel.current.scrollIntoView({ block: 'start' })
        }}>Настроить модули <ArrowRight size={15} aria-hidden="true" /></button>
      </div>
      <div className="lc-summary-grid">
        <div><strong>{active.length} модулей на старте</strong><span>{active.map(id => moduleNames[id]).join(', ') || 'Модули надо выбрать'}</span></div>
        <div><strong>{resolved.openQuestions.length} открытых вопросов</strong><span>{resolved.openQuestions[0]?.question || 'Можно переходить к оценке'}</span></div>
      </div>
    </section>

    <Panel panelRef={modulePanel} title="Матрица модулей" description="Отметьте этап. Можно добавить комментарий и пример." icon={<Boxes size={19} aria-hidden="true" />}>
      {moduleIds.map(id => {
        const detail = modules[id]
        const patch = (change: Partial<typeof detail>) => update('modules', { ...modules, [id]: { ...detail, ...change } })
        return <article className="lc-module" key={id}>
          <div className="lc-module-main">
            <div><h3>{moduleNames[id]}</h3><p>{modulePrompts[id]}</p></div>
            <Select label={'Статус — ' + moduleNames[id]} value={detail.status} options={statuses} onChange={status => patch({ status })} />
          </div>
          <details className="lc-module-note" open={detail.status === 'discuss' || undefined}>
            <summary>Комментарий и пример</summary>
            <div className="lc-fields">
              <TextField label={detail.status === 'discuss' ? 'Вопрос по модулю' : 'Комментарий по модулю'} value={detail.comment} onChange={comment => patch({ comment })} multiline />
              <TextField label="Пример" value={detail.example} onChange={example => patch({ example })} multiline />
            </div>
          </details>
        </article>
      })}
    </Panel>

    <Panel title="Настройки по городам" description="Зоны, партнёры, часы, цены и доступность модулей." icon={<Building2 size={19} aria-hidden="true" />}>
      <div className="lc-fields">
        <Select label="Настраиваемый город" options={cityNames} value={city} onChange={setCity} />
        <ListField key={city} label="Зоны города" value={city === cities.first ? cities.zones : override.zones}
          onChange={zones => city === cities.first ? update('cities', { ...cities, zones, overrides: { ...cities.overrides, [city]: { ...override, zones } } }) : cityOverride({ zones })} />
        <Numeric label="Коэффициент тарифа" value={override.multiplier} onChange={multiplier => cityOverride({ multiplier: multiplier ?? 1 })} min={.1} max={10} step={.01} />
        <TextField label="Часы работы" value={override.hours} onChange={hours => cityOverride({ hours })} />
        <TextField label="Партнёры города" value={override.partners} onChange={partners => cityOverride({ partners })} placeholder="Условные названия для согласования" />
        <TextField label="Ответственный за город" value={override.owner} onChange={owner => cityOverride({ owner })} />
      </div>
      <Choices title="Недоступные в этом городе модули" options={moduleNames} value={override.disabledModules} onChange={disabledModules => cityOverride({ disabledModules })} />
    </Panel>

    <Panel title="Сценарии и поддержка" description="Каталог, вход через Telegram, подтверждение вручения и уведомления." icon={<Bell size={19} aria-hidden="true" />}>
      <div className="lc-fields">
        <Select label="Определение города" options={{ manual: 'Ручной выбор', location: 'Запрос геопозиции' }} value={workflows.cityChoice} onChange={cityChoice => update('workflows', { ...workflows, cityChoice })} />
        <Select label="Модель каталога" options={{ stores: 'Каталог партнёров', products: 'Товарная витрина', both: 'Оба режима' }} value={workflows.catalogModel} onChange={catalogModel => update('workflows', { ...workflows, catalogModel })} />
        <Select label="Получение заказа" options={{ delivery: 'Доставка', pickup: 'Самовывоз', both: 'Оба режима' }} value={workflows.fulfillment} onChange={fulfillment => update('workflows', { ...workflows, fulfillment })} />
        <Select label="Продавцы в заказе" options={{ single: 'Один продавец', multi: 'Несколько продавцов' }} value={workflows.sellers} onChange={sellers => update('workflows', { ...workflows, sellers })} />
        <Select label="Адрес ПВЗ" options={{ directory: 'Справочник', manual: 'Ручной ввод', both: 'Оба режима' }} value={workflows.pickupAddress} onChange={pickupAddress => update('workflows', { ...workflows, pickupAddress })} />
        <Select label="Подтверждение вручения" options={{ code: 'Код', photo: 'Фото', both: 'Код или фото' }} value={workflows.deliveryProof} onChange={deliveryProof => update('workflows', { ...workflows, deliveryProof })} />
        <Select label="Стоимость услуги" options={{ fixed: 'Фиксированная цена', estimate: 'Согласование сметы' }} value={workflows.servicesPricing} onChange={servicesPricing => update('workflows', { ...workflows, servicesPricing })} />
        <Select label="Кто назначает исполнителя" options={{ client: 'Выбирает клиент', dispatcher: 'Назначает диспетчер' }} value={workflows.servicesAssignment} onChange={servicesAssignment => update('workflows', { ...workflows, servicesAssignment })} />
        <TextField label="Часы поддержки" value={workflows.supportHours} onChange={supportHours => update('workflows', { ...workflows, supportHours })} />
      </div>
      <Toggle label="Каталог доступен до входа" value={workflows.catalogBeforeLogin} onChange={catalogBeforeLogin => update('workflows', { ...workflows, catalogBeforeLogin })} />
      <Toggle label="Уведомления о заказах в боте Telegram" value={workflows.notifications.includes('telegram')}
        onChange={enabled => update('workflows', { ...workflows, notifications: enabled ? ['telegram'] : [] })} />
      <TextField label="Комментарий к сценариям" value={workflows.comment} onChange={comment => update('workflows', { ...workflows, comment })} multiline />
    </Panel>

    <Panel title="Правила заказа" description="Тариф, назначение, ограничения и объёмы. Все числа учебные." icon={<Truck size={19} aria-hidden="true" />}>
      <div className="lc-fields">
        <Select label="Модель тарифа" options={pricingNames} value={pricingRules.kind} onChange={kind => update('pricingRules', { ...pricingRules, kind })} />
        <Select label="Цена фиксируется" options={{ checkout: 'При оформлении', acceptance: 'При подтверждении' }} value={pricingRules.lock} onChange={lock => update('pricingRules', { ...pricingRules, lock })} />
        {(Object.keys(pricingLabels) as (keyof typeof pricingLabels)[]).map(id => <Numeric key={id} label={pricingLabels[id]} value={pricingRules[id]}
          onChange={value => update('pricingRules', { ...pricingRules, [id]: value ?? 0 })} />)}
        <TextField label="Окна заказа" value={pricingRules.windows} onChange={windows => update('pricingRules', { ...pricingRules, windows })} />
        <TextField label="Комментарий к тарифу" value={pricingRules.comment} onChange={comment => update('pricingRules', { ...pricingRules, comment })} />
      </div>
      <h3 className="lc-subtitle">Очередь и резерв</h3>
      <div className="lc-fields">
        <Select label="Назначение" options={dispatchNames} value={dispatch.mode} onChange={mode => update('dispatch', { ...dispatch, mode })} />
        <Numeric label="Таймер ответа, мин" value={dispatch.timeout} min={1} max={90} onChange={value => update('dispatch', { ...dispatch, timeout: value ?? 5 })} />
        <Numeric label="Радиус, км" value={dispatch.radius} min={1} max={150} onChange={value => update('dispatch', { ...dispatch, radius: value ?? 4 })} />
        <Select label="Если никто не принял заказ" options={{ dispatcher: 'Ручной резерв', cancel: 'Отмена' }} value={dispatch.fallback} onChange={fallback => update('dispatch', { ...dispatch, fallback })} />
        <TextField label="Ответственный за очередь" value={dispatch.owner} onChange={owner => update('dispatch', { ...dispatch, owner })} />
        <TextField label="Комментарий к назначению" value={dispatch.comment} onChange={comment => update('dispatch', { ...dispatch, comment })} />
      </div>
      <Toggle label="Приостанавливать зону по погоде" value={dispatch.weatherPause} onChange={weatherPause => update('dispatch', { ...dispatch, weatherPause })} />
      <h3 className="lc-subtitle">География и нагрузка</h3>
      <div className="lc-fields">
        {(Object.keys(capacityLabels) as (keyof typeof capacityLabels)[]).map(id => <Numeric key={id} label={capacityLabels[id]} value={capacityAssumptions[id]} empty="Пока неизвестно"
          onChange={value => update('capacityAssumptions', { ...capacityAssumptions, [id]: value })} />)}
        <TextField label="Праздничные окна" value={capacityAssumptions.holidays} onChange={holidays => update('capacityAssumptions', { ...capacityAssumptions, holidays })} />
        <TextField label="Комментарий к нагрузке" value={capacityAssumptions.comment} onChange={comment => update('capacityAssumptions', { ...capacityAssumptions, comment })} />
      </div>
    </Panel>

    <Panel title="Оплата и монетизация" description="Определите получателей, чеки, возвраты и гипотезы дохода." icon={<CreditCard size={19} aria-hidden="true" />}>
      <div className="lc-fields">
        <TextField label="Кто принимает деньги" value={payments.receiver} onChange={receiver => update('payments', { ...payments, receiver })} placeholder="Обсудить" />
        <TextField label="Кто выдаёт чек" value={payments.receipts} onChange={receipts => update('payments', { ...payments, receipts })} placeholder="Обсудить" />
        <TextField label="Кто получает выплату" value={payments.payouts} onChange={payouts => update('payments', { ...payments, payouts })} placeholder="Обсудить" />
        <TextField label="Кого касается комиссия" value={payments.commissionParty} onChange={commissionParty => update('payments', { ...payments, commissionParty })} />
        <Select label="Возвраты" options={{ full: 'Полный', partial: 'Частичный', both: 'Полный и частичный' }} value={payments.refund} onChange={refund => update('payments', { ...payments, refund })} />
        <Numeric label="Доля аванса, %" value={payments.depositPercent} min={1} max={100} onChange={value => update('payments', { ...payments, depositPercent: value ?? 20 })} />
      </div>
      <div className="lc-toggles">
        <Toggle label="Резерв при оформлении, списание при принятии" value={payments.twoStage} onChange={twoStage => update('payments', { ...payments, twoStage })} />
        <Toggle label="Разделение платежа по получателям" value={payments.split} onChange={split => update('payments', { ...payments, split })} />
      </div>
      <TextField label="Комментарий к расчётам" value={payments.comment} onChange={comment => update('payments', { ...payments, comment })} multiline />
      {moneyIds.map(id => {
        const model = monetization.options[id]
        const patch = (change: Partial<typeof model>) => update('monetization', { ...monetization, options: { ...monetization.options, [id]: { ...model, ...change } } })
        return <details className="lc-module-note" key={id}>
          <summary>{monetizationNames[id]} · {statuses[model.status]}</summary>
          <div className="lc-fields">
            <Select label="Этап" options={modelStages} value={model.status} onChange={status => patch({ status })} />
            <Numeric label={id === 'commission' ? 'Доля от заказа, %' : 'Сумма, ₽'} value={model.amount} max={id === 'commission' ? 100 : 1_000_000} onChange={value => patch({ amount: value ?? 0 })} />
            <TextField label="Плательщик" value={model.payer} onChange={payer => patch({ payer })} />
            <TextField label="Момент списания" value={model.at} onChange={at => patch({ at })} />
            <TextField label="Комментарий к модели" value={model.comment} onChange={comment => patch({ comment })} multiline />
          </div>
        </details>
      })}
    </Panel>

    <Panel title="Комментарии к решениям" description="Пояснения выгружаются рядом с итоговой конфигурацией." icon={<ClipboardList size={19} aria-hidden="true" />}>
      <div className="lc-fields">
        <Select label="Решение" options={decisionNames} value={decision} onChange={setDecision} />
        <TextField label="Комментарий к решению" value={config.decisionNotes?.[decision] ?? ''}
          onChange={note => update('decisionNotes', { ...config.decisionNotes, [decision]: note })} multiline />
      </div>
    </Panel>

    <Panel title="Зависимости перед оценкой"  description="Вопросы и связи меняются по мере выбора настроек." icon={<CircleHelp size={19} aria-hidden="true" />}>
      <ul className="lc-dependencies">{resolved.dependencies.map(item => <li key={item.id}>{item.needs}</li>)}</ul>
      <h3 className="lc-subtitle"><Settings2 size={16} aria-hidden="true" /> Что осталось обсудить</h3>
      <ul className="lc-dependencies">{resolved.openQuestions.map(item => <li key={item.id}>{item.question}{item.example && <small>Пример · {item.example}</small>}</li>)}</ul>
    </Panel>
  </div>
}
