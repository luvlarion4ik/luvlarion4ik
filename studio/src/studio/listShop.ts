export type ListLead = {
  id: string
  itemName: string
  price: number
  contact: string
  createdAt: string
}

export type ListShop = {
  id: string
  price: number
  leads: ListLead[]
}

const ownerEndpoint = '/api/studio/list-shop'

async function fetchOwner(options: RequestInit): Promise<ListShop | null> {
  const response = await fetch(ownerEndpoint, { cache: 'no-store', ...options })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Сервис витрин сейчас недоступен. Попробуйте ещё раз.')
  }
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Не удалось открыть витрину.')
  if (result.shop === null && options.method !== 'PUT') return null
  if (!result.shop || typeof result.shop.id !== 'string' || !Array.isArray(result.shop.leads)) {
    throw new Error('Сервер не вернул данные витрины. Обновите страницу.')
  }
  return result.shop
}

// The first owner response establishes a cookie. Serialize that handshake across tabs.
async function ownerRequest(options: RequestInit): Promise<ListShop | null> {
  if (!navigator.locks) return fetchOwner(options)
  return await navigator.locks.request('devlarion-list-owner', { signal: options.signal ?? undefined }, () => fetchOwner(options))
}

export function readListShop(signal?: AbortSignal) {
  return ownerRequest({ signal, headers: { 'X-Studio-Owner': '1' } })
}

export async function saveListPrice(price: number): Promise<ListShop> {
  const shop = await ownerRequest({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ price }),
  })
  if (!shop) throw new Error('Не удалось сохранить цену.')
  return shop
}

export function storefrontUrl(id: string): string {
  return new URL('/?' + new URLSearchParams({ shop: id }), window.location.origin).href
}

export function isLocalOnlyOrigin(): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
}
