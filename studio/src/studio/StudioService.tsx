import { ArrowRight, ArrowUpRight, Check, ChevronDown, CreditCard, Globe2, LifeBuoy, ListChecks, MapPin, Rocket, Search, Store } from 'lucide-react'
import { developerContactUrl } from './cabinet'
import './studio-service.css'

const supportStages = [
  { icon: ListChecks, title: 'До первого черновика', text: 'Поможем выбрать формат под вашу задачу и понять, какие функции нужны на старте. Стоимость запуска видна заранее.' },
  { icon: LifeBuoy, title: 'Во время правок', text: 'Покажите проблемный блок или сценарий. Разработчик разберётся вместе с вами и подскажет, как исправить результат.' },
  { icon: Rocket, title: 'При запуске и после', text: 'Подключим оплату, проверим сайт и домен. После запуска к нам можно обратиться с вопросом или обсудить новые функции.' },
]

const serviceItems = [
  { icon: Search, title: 'Поиск и GEO', text: 'Готовим понятные страницы услуг и товаров. Выносим цены, характеристики, условия и контакты в HTML, чтобы поисковые системы могли прочитать их сразу. Команда использует свой опыт в SEO и подготовке контента для поиска с ИИ.' },
  { icon: Globe2, title: 'Домен и право управления', text: 'Подбираем имя и настраиваем DNS и HTTPS. Регистрируем домен на вас, управление остаётся у вас. Адрес на поддомене студии включён в подписку.' },
  { icon: ListChecks, title: 'Яндекс Вебмастер и Search Console', text: 'Помогаем подтвердить права, передать карту сайта и отправить ключевые страницы на обход. Можно использовать ваши кабинеты или согласовать ведение командой с доступом для вас.' },
  { icon: MapPin, title: 'Яндекс Карты и отзывы', text: 'Связываем адрес сайта с вашей карточкой в Яндекс Бизнесе. Если в Картах уже есть отзывы, добавим официальный виджет или ссылку на карточку, чтобы люди могли увидеть источник.' },
  { icon: Store, title: 'Витрина под ваш бизнес', text: 'Показываем реальные товары, услуги и цены. Для важного предложения можно подготовить отдельную страницу с фотографиями, характеристиками и понятным действием для клиента.' },
  { icon: CreditCard, title: 'Оплата и помощь разработчика', text: 'Специалист вручную подключит ваш магазин ЮKassa в рамках подписки. Поможем с Робокассой или другим совместимым провайдером. Объём нестандартной интеграции согласуем заранее.' },
]

const checks = [
  'Публичные страницы и карта сайта открываются с HTTP 200. Основной контент доступен в HTML до выполнения JavaScript.',
  'В robots.txt разрешён обход публичных страниц. Проверяем метатег robots и заголовок X-Robots-Tag, чтобы рабочие страницы были открыты, а пробные оставались вне поиска.',
  'У важных страниц есть свой адрес, заголовок и описание. Canonical указывает на основной URL, а sitemap.xml содержит адреса, которые стоит обойти.',
]

export default function StudioService() {
  return <section className="ds-service" id="support" aria-labelledby="service-title">
    <div className="ds-wrap ds-service-inner">
      <div className="ds-service-intro">
        <h2 id="service-title">Разработчик рядом на каждом этапе</h2>
        <p>Готовые модули сокращают стоимость сборки. В подписку входят редактор, размещение, подготовка сайта к поиску и помощь команды с вашим проектом.</p>
      </div>
      <div className="ds-support-stages">
        {supportStages.map(({ icon: Icon, title, text }) => <article key={title}>
          <Icon size={22} strokeWidth={1.75} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div>
        </article>)}
      </div>
      <div className="ds-service-grid">
        {serviceItems.map(({ icon: Icon, title, text }) => <article key={title}>
          <span className="ds-service-icon"><Icon size={22} strokeWidth={1.75} /></span><h3>{title}</h3><p>{text}</p>
        </article>)}
      </div>
      <div className="ds-service-foot">
        <details>
          <summary>Что проверяем перед отправкой в поиск <ChevronDown size={19} /></summary>
          <ul>{checks.map(check => <li key={check}><Check size={16} />{check}</li>)}</ul>
          <p>Поисковые системы сами решают, когда включить страницы в индекс и на каких позициях их показывать. Мы проверяем доступность и отслеживаем статус в кабинетах.</p>
        </details>
        <div className="ds-service-actions">
          <a href="#pricing" className="ds-button ds-button-dark">Посмотреть тарифы <ArrowRight size={17} /></a>
          <a href={developerContactUrl} className="ds-text-link">Написать разработчику в Telegram <ArrowUpRight size={17} /></a>
        </div>
      </div>
    </div>
  </section>
}
