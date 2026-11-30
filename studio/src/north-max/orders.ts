import type { PaymentMethod } from './Checkout'
import type { ServiceReceipt } from './ServiceFlow'

export interface Order extends ServiceReceipt {
  id: string
  service: string
  method?: PaymentMethod
  createdAt?: number
}

export const exampleOrders: readonly Order[] = [
  { id: 'example-taxi', service: 'Такси', title: 'Поездка до набережной', detail: 'Площадь Маяка → Речная набережная · тариф «Эконом»', price: 240, method: 'card' },
  { id: 'example-shop', service: 'Магазины', title: 'Доставка продуктов', detail: 'Заказ из магазина «Северный» · доставка в Речной квартал', price: 549, method: 'sbp',
    items: [{ label: 'Овощной набор', quantity: 1, price: 390 }, { label: 'Доставка', quantity: 1, price: 159 }] },
  { id: 'example-service', service: 'Городские услуги', title: 'Заявка в городскую службу', detail: 'Во дворе не работает фонарь. Заявка передана в службу ЖКХ.' },
]

const storage = 'north-max.orders.v1'
const maxOrders = 40

export function orderNumber(id: string) {
  return /^NM-\d{4,10}$/.test(id) ? Number(id.slice(3)) : 0
}

function isOrder(value: unknown): value is Order {
  if (!value || typeof value !== 'object') return false
  const order = value as Partial<Order>
  return typeof order.id === 'string' && orderNumber(order.id) > 0
    && typeof order.service === 'string' && typeof order.title === 'string' && typeof order.detail === 'string'
    && (order.method === undefined || order.method === 'card' || order.method === 'sbp')
    && (order.address === undefined || typeof order.address === 'string')
    && (order.price === undefined || typeof order.price === 'number' && Number.isFinite(order.price) && order.price >= 0)
    && (order.createdAt === undefined || typeof order.createdAt === 'number' && Number.isFinite(order.createdAt) && Math.abs(order.createdAt) <= 8.64e15)
    && (order.items === undefined || Array.isArray(order.items) && order.items.length <= 40 && order.items.every(item =>
      item && typeof item.label === 'string' && Number.isFinite(item.quantity) && Number.isFinite(item.price)))
}

export function restoreOrders() {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storage) ?? '[]')
    return Array.isArray(parsed) ? parsed.slice(0, maxOrders).filter(isOrder) : []
  } catch {
    return []
  }
}

export function saveOrders(orders: Order[]) {
  try { localStorage.setItem(storage, JSON.stringify(orders.slice(0, maxOrders))) } catch {
    // The current session remains usable if storage is blocked.
  }
}
