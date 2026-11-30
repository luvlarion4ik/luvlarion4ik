import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, CreditCard, Landmark, LockKeyhole, MapPin, ReceiptText, Smartphone } from 'lucide-react'
import type { ServiceReceipt } from './ServiceFlow'
import './checkout.css'

export type PaymentMethod = 'card' | 'sbp'

const demoCard = '4242424242424242'
const declineCard = '4000000000000002'
const banks = ['Демо Банк «Маяк»', 'Демо Банк «Север»', 'Демо Городской банк']
const roubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })

export const formatRoubles = (amount: number) => roubles.format(amount)
export const paymentLabels = { card: 'Банковская карта', sbp: 'СБП' } satisfies Record<PaymentMethod, string>

type Step = 'review' | 'methods' | 'card' | 'sbp' | 'bank'
interface Props {
  service: string
  draft: ServiceReceipt & { price: number }
  onEdit: () => void
  onPaid: (payment: PaymentMethod) => void
}

function groupNumber(value: string) {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ')
}

export default function Checkout({ service, draft, onEdit, onPaid }: Props) {
  const [step, setStep] = useState<Step>('review')
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [bank, setBank] = useState(banks[0])
  const amount = formatRoubles(draft.price)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.closest('section')?.scrollIntoView({ block: 'start' })
  }, [step])

  function show(next: Step) {
    setError('')
    if (step === 'card' && next !== 'card') {
      setNumber('')
      setExpiry('')
      setCode('')
    }
    setStep(next)
  }

  function back() {
    if (step === 'review') onEdit()
    else if (step === 'methods') show('review')
    else if (step === 'bank') show('sbp')
    else show('methods')
  }

  function editCard() { setError('') }

  function fillCard(value: string) {
    setNumber(groupNumber(value))
    setExpiry('12/39')
    setCode('123')
    setError('')
  }

  function submitCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const digits = number.replace(/\D/g, '')
    if (![demoCard, declineCard].includes(digits) || expiry !== '12/39' || code !== '123') {
      setError('Используйте тестовую карту, срок 12/39 и код 123.')
      return
    }
    if (digits === declineCard) {
      setError('Демо-банк отклонил платёж. Подставьте успешную тестовую карту или выберите СБП.')
      return
    }
    onPaid('card')
  }

  const heading = {
    review: 'Проверьте заказ',
    methods: 'Способ оплаты',
    card: 'Оплата картой',
    sbp: 'Оплата по СБП',
    bank: 'Подтверждение в банке',
  }[step]

  return <section className="nm-checkout" aria-labelledby="nm-checkout-heading">
    <button type="button" className="nm-back" onClick={back}><ArrowLeft size={18} /> {step === 'review' ? 'К параметрам заказа' : 'Назад'}</button>
    <ol className="nm-pay-steps" aria-label="Шаги оформления">
      <li aria-current={step === 'review' ? 'step' : undefined}><span>{step === 'review' ? '1' : <Check size={13} />}</span> Заказ</li>
      <li aria-current={step !== 'review' ? 'step' : undefined}><span>2</span> Оплата</li>
      <li><span>3</span> Подтверждение</li>
    </ol>
    <h1 id="nm-checkout-heading" tabIndex={-1} ref={headingRef}>{heading}</h1>

    {step === 'review' && <>
      <div className="nm-pay-panel">
        <div className="nm-pay-panel-title"><ReceiptText size={21} /><h2>{service}</h2></div>
        {draft.items?.length ? <>
          <ul className="nm-pay-items">{draft.items.map((item, index) => <li key={index}>
            <span>{item.label} <small>× {item.quantity}</small></span><strong>{formatRoubles(item.price * item.quantity)}</strong>
          </li>)}</ul>
          <p className="nm-pay-description">{draft.detail}</p>
        </> : <p className="nm-pay-description">{draft.detail}</p>}
        {draft.address && <div className="nm-pay-address"><MapPin size={18} /><span>{draft.detail.includes(draft.address) ? 'Адреса маршрута' : draft.address}</span><button type="button" onClick={onEdit}>Изменить</button></div>}
      </div>
      <div className="nm-pay-bottom"><span>Итого <strong>{amount}</strong></span>
        <button type="button" className="nm-button nm-pay-button" onClick={() => show('methods')}>Выбрать способ оплаты <ArrowRight size={18} /></button>
      </div>
    </>}

    {step === 'methods' && <>
      <p className="nm-pay-intro">К оплате <strong>{amount}</strong></p>
      <div className="nm-payment-methods">
        <button type="button" onClick={() => show('card')}><span className="nm-pay-icon"><CreditCard size={23} /></span><span><strong>Банковская карта</strong><small>Введите или вставьте данные тестовой карты</small></span><ChevronRight size={19} /></button>
        <button type="button" onClick={() => show('sbp')}><span className="nm-pay-icon"><Smartphone size={23} /></span><span><strong>СБП</strong><small>Подтвердите перевод в демо-банке</small></span><ChevronRight size={19} /></button>
      </div>
    </>}

    {step === 'card' && <form className="nm-payment-form" onSubmit={submitCard} autoComplete="off">
      <div className="nm-card-preview" aria-hidden="true">
        <span><CreditCard size={24} /> ГОРОДСКАЯ КАРТА <b>DEMO</b></span>
        <strong>{[groupNumber(demoCard), groupNumber(declineCard)].includes(number) ? number : '•••• •••• •••• ••••'}</strong>
        <small>{expiry || 'ММ/ГГ'}<LockKeyhole size={16} /></small>
      </div>
      <div className="nm-pay-panel nm-card-fields">
        <div className="nm-fill-card">
          <button type="button" className="nm-button nm-button-ghost" onClick={() => fillCard(demoCard)}>Подставить тестовую карту</button>
          <button type="button" className="nm-pay-plain" onClick={() => fillCard(declineCard)}>Проверить отказ</button>
        </div>
        <label>Номер тестовой карты<input inputMode="numeric" value={number} onChange={event => { setNumber(groupNumber(event.target.value)); editCard() }} placeholder="4242 4242 4242 4242" autoComplete="off" required /></label>
        <div className="nm-card-pair">
          <label>Срок действия<input inputMode="numeric" value={expiry} onChange={event => { const digits = event.target.value.replace(/\D/g, '').slice(0, 4); setExpiry(digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits); editCard() }} placeholder="ММ/ГГ" autoComplete="off" required /></label>
          <label>Тестовый CVC<input inputMode="numeric" value={code} onChange={event => { setCode(event.target.value.replace(/\D/g, '').slice(0, 3)); editCard() }} placeholder="123" autoComplete="off" required /></label>
        </div>
        {error && <p className="nm-pay-error" role="alert">{error}</p>}
      </div>
      <button type="submit" className="nm-button nm-pay-button">Оплатить {amount} <ArrowRight size={18} /></button>
    </form>}

    {step === 'sbp' && <>
      <p className="nm-pay-intro">Выберите приложение для оплаты <strong>{amount}</strong></p>
      <div className="nm-payment-methods" role="group" aria-label="Демо-банки">
        {banks.map(item => <button type="button" key={item} aria-pressed={bank === item} onClick={() => setBank(item)}><span className="nm-pay-icon"><Landmark size={22} /></span><span><strong>{item}</strong></span>{bank === item ? <Check size={20} /> : <ChevronRight size={18} />}</button>)}
      </div>
      <button type="button" className="nm-button nm-pay-button" onClick={() => show('bank')}>Открыть демо-банк <ArrowRight size={18} /></button>
    </>}

    {step === 'bank' && <>
      <div className="nm-pay-panel nm-bank-screen">
        <span className="nm-pay-icon"><Landmark size={25} /></span>
        <h2>{bank}</h2><strong>{amount}</strong>
        <p>Получатель <b>Городские услуги</b></p><p>Способ <b>СБП</b></p>
      </div>
      <button type="button" className="nm-button nm-pay-button" onClick={() => onPaid('sbp')}>Подтвердить тестовый перевод <ArrowRight size={18} /></button>
      <button type="button" className="nm-pay-plain" onClick={() => show('methods')}>Отменить перевод</button>
    </>}

    <p className="nm-pay-note"><LockKeyhole size={15} /> Демонстрационный платёж. Используйте только тестовые реквизиты.</p>
  </section>
}
