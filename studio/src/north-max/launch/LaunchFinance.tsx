import { Coins } from 'lucide-react'
import { cityNames, monetizationNames, presets, type LaunchConfiguration } from './config'
import { estimate, initialOrder } from './operations'

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })
const format = (amount: number) => rubles.format(amount)

export function financeSample(config: LaunchConfiguration) {
  const city = config.cities.first
  const order = { ...initialOrder(config, city, 'shop'), basket: { bread: 2, milk: 1, berries: 1 } }
  const original = presets.find(item => item.id === config.preset)?.config ?? config
  const alternative = (priority: 'commission' | 'service-fee') =>
    estimate({ ...config, monetization: { ...config.monetization, priority } }, city, 'shop', order)
  return {
    city,
    before: estimate(original, city, 'shop', order),
    now: estimate(config, city, 'shop', order),
    commission: alternative('commission'),
    serviceFee: alternative('service-fee'),
  }
}

export function financeMarkdown(config: LaunchConfiguration) {
  const sample = financeSample(config)
  const rows = [
    ['Сборка до правок', sample.before],
    ['Текущий выбор', sample.now],
    ['Доставка и комиссия', sample.commission],
    ['Доставка и сервисный сбор', sample.serviceFee],
  ] as const
  return [
    '## Пример распределения одного заказа', '',
    `Учебная корзина, ${cityNames[sample.city]}. Расчёт зависит от текущих ставок. Для реального запуска нужно согласовать договорную и платёжную схему.`, '',
    '| Модель | Платит клиент | Партнёру | Курьеру | Платформе |',
    '|---|---:|---:|---:|---:|',
    ...rows.map(([label, money]) => `| ${label} | ${format(money.total)} | ${format(money.partner)} | ${format(money.operator)} | ${format(money.platform)} |`),
  ].join('\n') + '\n'
}

export default function LaunchFinance({ config }: { config: LaunchConfiguration }) {
  const sample = financeSample(config)
  const rows = [
    ['Доставка и комиссия', sample.commission, 'commission'],
    ['Доставка и сервисный сбор', sample.serviceFee, 'service-fee'],
  ] as const
  return <details className="nm-launch-finance" open>
    <summary><Coins size={18} aria-hidden="true" /> Проверка тарифа и денежных потоков</summary>
    <p>Учебная корзина в городе {cityNames[sample.city]}. Приоритет — {monetizationNames[config.monetization.priority].toLocaleLowerCase('ru-RU')}.</p>
    <dl className="nm-launch-finance-delta">
      <div><dt>Сумма по шаблону</dt><dd>{format(sample.before.total)}</dd></div>
      <div><dt>После настройки</dt><dd>{format(sample.now.total)}</dd></div>
      <div><dt>Доля платформы</dt><dd>{format(sample.now.platform)}</dd></div>
    </dl>
    <div className="nm-launch-finance-rows">
      {rows.map(([label, value, kind]) => {
        const option = config.monetization.options[kind]
        return <article key={kind}>
          <h3>{label}</h3>
          <p>{option.payer || 'Плательщик уточняется'} · {kind === 'commission' ? option.amount + '%' : format(option.amount)} · {option.at || 'момент уточняется'}</p>
          <dl><div><dt>Клиент</dt><dd>{format(value.total)}</dd></div><div><dt>Партнёр</dt><dd>{format(value.partner)}</dd></div><div><dt>Курьер</dt><dd>{format(value.operator)}</dd></div><div><dt>Платформа</dt><dd>{format(value.platform)}</dd></div></dl>
        </article>
      })}
    </div>
  </details>
}
