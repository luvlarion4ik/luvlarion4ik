import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, ClipboardList, MapPin, ReceiptText } from 'lucide-react'
import { formatRoubles, paymentLabels } from './Checkout'
import { exampleOrders, type Order } from './orders'

const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

function OrderList({ orders, examples = false, onOpen }: { orders: readonly Order[]; examples?: boolean; onOpen: (id: string) => void }) {
  return <ul className="nm-orders">
    {orders.map(order => <li key={order.id}>
      <button type="button" className="nm-order-link" aria-label={`Открыть заказ ${examples ? order.title : order.id}`} onClick={() => onOpen(order.id)}>
        <ReceiptText className="nm-order-icon" size={20} aria-hidden="true" />
        <span className="nm-order-details">
          <small>{order.service}{order.createdAt ? ` · ${date.format(order.createdAt)}` : ''}</small>
          <strong>{order.title}</strong>
          <span>{order.detail}</span>
        </span>
        <span className="nm-order-meta"><strong>{order.price !== undefined ? formatRoubles(order.price) : 'Заявка'}</strong><ChevronRight size={17} aria-hidden="true" /></span>
      </button>
    </li>)}
  </ul>
}

export function OrderHistory({ orders, onOpen, onStart, onTaxi }: {
  orders: readonly Order[]; onOpen: (id: string) => void; onStart: () => void; onTaxi: () => void
}) {
  return <div className="nm-history">
    <section className="nm-history-section" aria-labelledby="nm-own-orders">
      <header className="nm-history-subhead"><h2 id="nm-own-orders">Мои заказы</h2><span>{orders.length}</span></header>
      {orders.length ? <OrderList orders={orders} onOpen={onOpen} /> :
        <div className="nm-history-empty">
          <ClipboardList size={25} aria-hidden="true" />
          <div><strong>Пока нет заказов</strong><p>Оформите поездку или выберите другую услугу, чтобы здесь появилась история.</p></div>
          <div className="nm-confirm-actions">
            <button className="nm-button" type="button" onClick={onTaxi}>Заказать такси <ArrowRight size={16} aria-hidden="true" /></button>
            <button className="nm-button nm-button-ghost" type="button" onClick={onStart}>Выбрать услугу</button>
          </div>
        </div>}
    </section>
    <section className="nm-history-section" aria-labelledby="nm-example-orders">
      <header className="nm-history-subhead"><h2 id="nm-example-orders">Примеры заказов</h2></header>
      <OrderList orders={exampleOrders} onOpen={onOpen} examples />
    </section>
  </div>
}

export function OrderDetails({ order, confirmed, onBack, onStart }: {
  order: Order; confirmed: boolean; onBack: () => void; onStart: () => void
}) {
  const example = order.id.startsWith('example-')
  return <section className="nm-order-receipt" aria-labelledby="nm-order-title">
    <button className="nm-back" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" /> К истории заказов</button>
    <div className="nm-order-receipt-card">
      <header className="nm-order-receipt-head">
        <span className="nm-confirm-mark">{confirmed ? <CheckCircle2 size={28} aria-hidden="true" /> : <ReceiptText size={26} aria-hidden="true" />}</span>
        <div><p className="nm-order-reference">{example ? 'Пример' : order.id} · {order.service}</p><h1 id="nm-order-title">{order.title}</h1></div>
      </header>
      <p>{order.detail}</p>
      {order.address && !order.detail.includes(order.address) && <p className="nm-confirmation-address"><MapPin size={16} aria-hidden="true" /> {order.address}</p>}
      <dl className="nm-order-summary">
        <div><dt>Статус</dt><dd>{order.method ? 'Тестовая оплата подтверждена' : 'Принято в демо'}</dd></div>
        {order.method && <div><dt>Способ оплаты</dt><dd>{paymentLabels[order.method]}</dd></div>}
        {order.items?.map((item, index) => <div key={index}><dt>{item.label} × {item.quantity}</dt><dd>{formatRoubles(item.price * item.quantity)}</dd></div>)}
        {order.price !== undefined && <div><dt>Итого</dt><dd>{formatRoubles(order.price)}</dd></div>}
      </dl>
      <div className="nm-confirm-actions">
        {confirmed && <button className="nm-button" type="button" onClick={onBack}>Мои заказы</button>}
        <button className="nm-button nm-button-ghost" type="button" onClick={onStart}>К меню</button>
      </div>
    </div>
  </section>
}
