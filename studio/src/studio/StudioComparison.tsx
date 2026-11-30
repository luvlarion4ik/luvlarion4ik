import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { plans, rubles } from './pricing'
import './studio-comparison.css'

const alternatives = [
  {
    name: 'Tilda', price: '750 ₽/мес.', plan: 'Personal · один сайт при оплате за месяц',
    use: 'Сайт, лендинг или магазин с визуальным редактором, инструментами SEO и готовыми интеграциями с оплатой.',
    difference: 'В DevLarion можно собрать из одного брифа сайт и нужные мессенджеры, а техническую настройку запуска поручить команде.',
    sources: [{ label: 'Тарифы', url: 'https://tilda.cc/ru/pricing/' }, { label: 'SEO', url: 'https://help-ru.tilda.cc/search-engine' }, { label: 'Оплата', url: 'https://help-ru.tilda.cc/online-store' }],
  },
  {
    name: 'Salebot', price: '2 999 ₽/мес.', plan: 'Тариф «Бизнес»',
    use: 'Боты, рассылки, CRM и автоматизации. Есть конструктор сайтов и создание интернет-магазина с ИИ.',
    difference: 'В DevLarion мы ведём по короткому брифу, принимаем правки прямо на блоках и помогаем с доменом, поиском и оплатой.',
    sources: [{ label: 'Тарифы', url: 'https://salebot.pro/docs/nashi-uslugi-tarify' }, { label: 'ИИ-магазин', url: 'https://www.salebot.pro/docs/sale-for-online-shop' }],
  },
  {
    name: 'Квесча', price: '990 ₽/мес.', plan: 'Тариф «Бизнес» · сборка бота под ключ за отдельную плату',
    use: 'Генерация чат-ботов по описанию, редактор сценариев и CRM. Генерации Mini Apps и лендингов считаются отдельно.',
    difference: 'В DevLarion можно начать с публичного сайта и подключать нужные каналы. В подписку входят подготовка к поиску и ручная интеграция ЮKassa.',
    sources: [{ label: 'Тарифы и возможности', url: 'https://quescha.com/' }],
  },
  {
    name: 'Build Mini', price: '1 290 ₽/мес.', plan: 'Тариф «Старт» · одно опубликованное приложение',
    use: 'Мини-приложения для Telegram и MAX с ИИ-сборкой. Есть режим сайта в браузере.',
    difference: 'В DevLarion сайт, бот и Mini App можно настраивать как отдельные продукты из одного проекта и согласовать технический запуск с разработчиком.',
    sources: [{ label: 'Тарифы и возможности', url: 'https://build-mini.app/ru' }],
  },
]

export default function StudioComparison() {
  return <section className="ds-compare" id="comparison" aria-labelledby="ds-compare-title">
    <div className="ds-wrap ds-compare-inner">
      <div className="ds-section-head">
        <h2 id="ds-compare-title">Чем отличается DevLarion Studio</h2>
        <p>Сравните, под какую задачу подходит каждый сервис и какую работу можно передать команде при запуске.</p>
      </div>
      <div className="ds-compare-own">
        <div className="ds-compare-own-price"><strong>DevLarion Studio</strong><span>от {rubles(plans[0].price)} / мес.</span><small>Один формат на тарифе «Старт»</small></div>
        <ul>
          <li><Check size={17} /> Бриф, ИИ-черновик и правки на блоках</li>
          <li><Check size={17} /> Подготовка сайта к поиску и помощь с доменом</li>
          <li><Check size={17} /> Ручное подключение ЮKassa</li>
          <li><Check size={17} /> Прямая связь с разработчиком во время правок и после запуска</li>
        </ul>
        <a className="ds-text-link" href="#support">Что берёт на себя команда <ArrowRight size={17} /></a>
      </div>
      <div className="ds-compare-grid">
        {alternatives.map(({ name, price, plan, use, difference, sources }) => <article className="ds-compare-card" key={name}>
          <div className="ds-compare-card-top"><h3>{name}</h3><span>{price}</span></div>
          <p className="ds-compare-plan">{plan}</p>
          <p>{use}</p>
          <div className="ds-compare-difference"><b>Подход DevLarion</b><p>{difference}</p></div>
          <div className="ds-compare-sources">{sources.map(({ label, url }) => <a key={url} href={url} aria-label={`${name} — ${label}`}>{label} <ArrowUpRight size={14} /></a>)}</div>
        </article>)}
      </div>
      <p className="ds-compare-note">Указаны публичные цены выбранных тарифов по состоянию на 23 ноября 2026 года. В стоимость каждого тарифа входит свой набор услуг.</p>
    </div>
  </section>
}
