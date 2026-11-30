export const origin = 'Северная площадь'
export const routes = {
  quay: { name: 'Набережная', car: { km: 3.2, minutes: 8 }, walk: { km: 2.1, minutes: 25 } },
  market: { name: 'Городской рынок', car: { km: 2.4, minutes: 7 }, walk: { km: 1.6, minutes: 20 } },
  park: { name: 'Северный парк', car: { km: 4.8, minutes: 12 }, walk: { km: 3.5, minutes: 43 } },
}
export const cityPlaces = [origin, ...Object.values(routes).map(route => route.name)]
const decimal = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
export const formatDistance = (km: number) => `${decimal.format(km)} км`

export function carRoute(from: string, to: string) {
  const stops = Object.values(routes)
  const first = addressKey(from)
  const second = addressKey(to)
  const center = addressKey(origin)
  if (first === second) return { km: 0, minutes: 0 }
  const start = stops.find(stop => addressKey(stop.name) === first)
  const end = stops.find(stop => addressKey(stop.name) === second)
  const centralRoute = first === center ? end : second === center ? start : undefined
  if (centralRoute) return centralRoute.car
  if (start && end) {
    const km = Math.round((start.car.km + end.car.km) * 6.5) / 10
    return { km, minutes: Math.round(km * 3) }
  }
  return addressRoute(first, second)
}

export function addressKey(address: string) {
  return address.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU')
}

function addressRoute(from: string, to: string) {
  const pair = [from, to].sort().join('|')
  let hash = 0
  for (const character of pair) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0
  const km = (17 + hash % 73) / 10
  return { km, minutes: Math.round(3 + km * 2.7) }
}
