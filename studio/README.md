# DevLarion Studio

Визуальный конструктор на React и TypeScript с двумя самостоятельными проектами в одном редакторе.

- **DevLarion Studio** — сайт студии и ресторанный пример. В режиме просмотра откройте ресторанное меню, добавьте блюдо в корзину и оформите тестовый заказ.
- **North Max** — мобильное демо городского приложения для Андрея. В нём есть схема города, каталог сервисов, история тестовых заказов и план развития.

## Запуск

Нужен Node.js 20.19+ или 22.12+.

```sh
npm ci
npm run dev
```

Откройте локальный адрес, который напечатает Vite. На первом экране выберите сайт, бот Telegram, VK или MAX и опишите задачу. Для сайта доступны три композиции с визуальными примерами. Studio собирает страницу с обложкой из библиотеки или готовит приветствие, кнопки и ответы для бота. Результат открывается в редакторе. В боте можно пройти все ответы и скачать сценарий или запускаемый файл для Node.js 22+. Файл содержит офлайн-проверку `--demo`. Для подключения к мессенджеру нужны реквизиты аккаунта площадки в окружении процесса. Для постоянного запуска MAX нужен HTTPS webhook.

Для генерации задайте `CLODEX_API_KEY` на сервере. Studio вызывает Clodex с `gpt-6-luna` для сценариев ботов и `gpt-6.2-sol` для сайтов и правок. После технического сбоя или неполного результата возможен один повтор на второй модели в пределах общего таймаута 55 секунд. Вызов через OpenAI можно выбрать через `STUDIO_GENERATION_PROVIDER=openai` и `OPENAI_API_KEY`. В production запросы принимаются после входа в кабинет. В Vite доступны запросы с loopback и, при необходимости, с одного точного локального адреса, например `STUDIO_SITE_DEV_ORIGIN=http://192.168.1.10:4173`. Бриф передаётся модели как текст. Инструменты в запросе отключены.

Сборка сайта использует руководство по дизайну Studio и копию навыка Anthropic Frontend Design. Визуальный выбор оформления использует подход Theme Factory. [Frontend Design](https://github.com/anthropics/skills/tree/41bbe19d1a1a7eaab5e7bb9050a417e5c6cffc8f/skills/frontend-design) · [Theme Factory](https://github.com/anthropics/skills/tree/main/skills/theme-factory)

На главной также доступны готовые примеры, мастер для Mini App и проектов из нескольких форматов, калькулятор подписки, годового домена и разовых дополнений. Тарифы заданы в [src/studio/pricing.ts](src/studio/pricing.ts).

## «Лист» — от шаблона до заявки

На главной откройте «Лист», укажите цену букета «Белый сад» и создайте свою витрину. Ссылка покупателя открывает каталог с телефона. Покупатель выбирает букет и оставляет телефон или имя в Telegram. В кабинете мастерской (`/?view=list-cabinet`) появятся букет, цена на момент отправки, контакт и время обращения. Новые заявки появляются автоматически, пока кабинет открыт. Там же можно снова поменять цену, адрес витрины сохраняется.

Кабинет доступен в браузере владельца по закрытому cookie. Ссылка для покупателя открывает только витрину. Данные хранятся в закрытом каталоге `list-shops/` внутри `STUDIO_TRIAL_DATA_DIR`. В этой версии одна витрина принимает до 250 заявок. На один каталог нужен один пишущий серверный процесс. Проверка API выполняется командой `node --test studio-server/list-shops.test.mjs`.

Для проверки по домашнему Wi-Fi соберите сайт и запустите `npm run preview -- --host 0.0.0.0`. Откройте на компьютере адрес **Network**, напечатанный Vite, и создайте витрину именно по этому адресу. Тогда скопированная ссылка будет вести на компьютер из той же сети. Для клиентов из интернета нужны доступные снаружи сайт и Studio API. Шаблоны nginx и службы находятся в `deploy/studio/`.

## Как студия готовит черновик

1. Luna собирает из ответов краткое описание задачи и аудитории.
2. Luna готовит бота. Sol готовит сайт и Mini App. Редакторы получают только поля своего формата и работают параллельно с общим ограничением на число запросов.
3. Sol сверяет материалы с ответами. Сервер проверяет структуру результата и сохраняет исходные названия и цены предложений.
4. Мастер получает состояния этапов потоково через `POST /api/studio/compose` и открывает готовые черновики в редакторе. Если один этап недоступен, остаются шаблонные поля этого формата. Создание можно отменить из мастера (ответы остаются в открытом мастере).

В редакторе `/?view=editor` сайт, бот и Mini App имеют отдельные настройки и предпросмотры, а этапы проекта показаны над ними. В режиме комментариев нажмите значок у блока, оставьте одну или несколько правок и выберите «Применить правки». Проверьте обновлённую версию рядом с настройками, при необходимости отмените последний прогон или измените поля вручную. Бота можно проверить через кнопки и ответы в симуляторе.

«Пробный запуск» сохраняет снимок веб-проекта на 3 или 7 дней. Ссылка открывается в другом браузере, которому доступен сервер. Снимок переживает перезапуск и сохраняет опубликованную версию после правок черновика. Для изменений создайте новую ссылку. Если на сайте есть раздел заявки, посетитель может отправить имя и контакт. Заявки по текущей ссылке доступны в редакторе в браузере, где её выпустили. Черновики и комментарии хранятся в браузере или в кабинете после сохранения проекта.

API пробных запусков и Clodex работают в Vite dev и preview. `CLODEX_MODEL` переопределяет модель в мастере нескольких форматов и в правках старых проектов. Сервер передаёт модели ответы мастера, комментарии и редактируемые поля. На публичной Studio вызовы Clodex доступны после входа через кабинет. Для гостя мастер собирает черновик по шаблону. Приём платежей, регистрация доменов и подключение ботов к аккаунтам мессенджеров настраиваются отдельно.

Пробные снимки хранятся в `.studio-data/`. Переменной `STUDIO_TRIAL_DATA_DIR` можно указать закрытый каталог. Статическая копия `dist/` содержит витрину и редактор. Генерация Clodex и пробные ссылки требуют Node-сервера. Существующий редактор проектов открывается по `/?view=legacy-editor`.

Сборка сохраняет текст публичной главной в HTML. Её основной адрес указан в `canonical` и `sitemap.xml`. Vite dev и preview возвращают `X-Robots-Tag: noindex, nofollow` для редактора, мастера и пробных ссылок. При публикации на другом сервере перенесите это правило для служебных URL. Добавление сайта в Яндекс Вебмастер и Google Search Console выполняется после подтверждения прав.

Для проверки и запуска production-сборки выполните:

```sh
npm run build
npm run preview
```

## Вход через кабинет DevLarion

В кабинете кнопка «Открыть DevLarion Studio» открывает студию с тем же аккаунтом. В разделе «Мои проекты» можно продолжить сайт, бота или Mini App с другого устройства. Studio сохраняет правки, активную вкладку редактора, комментарии и пробные ссылки в аккаунте. Существующий черновик из браузера добавляется кнопкой «Сохранить в кабинете» или «Войти и сохранить». При конфликте версий можно открыть новую версию или сохранить свои правки копией. Через «Помощь» можно скопировать вопрос с названием проекта, форматом и этапом, затем отправить его в Telegram или в переписке по проекту в кабинете.

Для совместного локального запуска задайте в кабинете `PORTAL_STUDIO_ORIGIN` с точным адресом Studio, а в Studio задайте `STUDIO_ACCOUNT_UPSTREAM` с адресом отдельного слушателя кабинета. Например, `STUDIO_ACCOUNT_UPSTREAM=http://127.0.0.1:4177 npm run preview -- --port 4239 --strictPort`. Прокси обслуживает маршруты `/api/studio/account`, `/api/studio/login`, `/api/studio/callback` и `/api/studio/projects`. Без него ссылки ведут в действующий личный кабинет, а редактор открывается в гостевом режиме.

На сервере nginx раздаёт `dist/`. Маршруты аккаунта обслуживает процесс кабинета, а `/api/studio/compose`, `/api/studio/assist` и `/api/studio/trials` идут в `node studio-server/server.mjs`. Шаблоны службы и nginx лежат в [deploy/studio](deploy/studio). Для production задайте `STUDIO_PUBLIC_ORIGIN`, закрытый постоянный `STUDIO_TRIAL_DATA_DIR` и loopback-адрес кабинета в `STUDIO_ACCOUNT_UPSTREAM`.

## Отдельные ссылки на демо

[Публичное мобильное демо North Max](https://north-max-city-demo.affablemidge2.chatgpt.site/) доступно по ссылке.

К адресу сервера Vite добавьте один из путей:

- DevLarion Studio — `/?project=devlarion-studio&view=demo`
- Мобильное приложение North Max — `/?project=north-max&view=demo&page=app`
- Ресторанный сценарий студии — `/?project=devlarion-studio&view=demo&page=menu`

Откроется сайт выбранного проекта без панелей редактора. Кнопка со стрелкой над холстом открывает текущую страницу таким способом. Версия в другом браузере загружается из начального макета. Изменения доступны в браузере, где их внесли.

## Мобильное демо North Max

В меню раскройте нужный раздел или воспользуйтесь поиском по задаче. Например, «стрижка» открывает запись в парикмахерскую, а «мусор» ведёт к заявке по ЖКХ. Разделы остаются раскрытыми при возврате, карта и заказы доступны из нижнего меню.

Кнопка **«Настроить вид»** открывает редактор меню с живым предпросмотром. В разделе «Вид» доступны раскрывающиеся разделы, плитки, список и компактный режим, пять палитр и собственные цвета. Ползунки регулируют скругления, размер текста и отступы. В разделе «Порядок» можно перетаскивать разделы и пункты внутри них или передвигать их стрелками. В разделе «Тексты» редактируются заголовок, подзаголовок и названия. Правки сохраняются в этом браузере, а «Сбросить» возвращает исходные настройки.

Перемещайте карту мышью или касанием, меняйте масштаб и перетаскивайте точки A и B. Адреса можно ввести с клавиатуры или выбрать из подсказок. Карта передаёт обе точки в заказ такси.

В магазине и меню откройте карточку товара, выберите количество и способ получения. Для доставки, выезда ассенизаторской машины и городского обращения можно ввести адрес. В заявке доступны тема и комментарий, а в парикмахерской можно выбрать мастера и время.

На экране проверки заказа можно изменить параметры и продолжить оплату. Для карты используйте кнопку «Подставить тестовую карту» или введите демонстрационные данные `4242 4242 4242 4242`, `12/39` и `123`. Кнопка «Проверить отказ» показывает, как выглядит отклонённый платёж. Для СБП выберите демо-банк и подтвердите тестовый перевод. Демо-заказы и чеки сохраняются в текущем браузере. В «Заказах» также доступны учебные примеры.

Карта и расчёт маршрутов условные. Используйте тестовые адреса и реквизиты. Оплата, заявки и записи моделируются в браузере.

### Дизайн

Откройте раздел [«Дизайн»](https://north-max-city-demo.affablemidge2.chatgpt.site/#fitup). Выберите от двух до четырёх палитр и одну основную. Шаги подбора можно открывать в любом порядке. На телефоне переключайтесь между настройками и предпросмотром. Можно добавить второй формат меню для сравнения на той же палитре. В «Точной настройке» есть цветовое колесо, тексты и порядок пунктов. Настройки сразу видны в предпросмотре.

В итоговой подборке переключаются варианты и интерактивные примеры меню, такси и магазина. «Экспортировать PDF» скачивает описание выбора, примеры страниц и сравнение палитр. В документ встроена кликабельная ссылка на эту подборку. Ссылка переносит сам выбор и открывается в другом браузере без учётной записи. Черновик сохраняется в браузере. Кнопка «Применить к демо» переносит выбранный вариант в основное меню.

### Конфигурация запуска «Технологии города»

Откройте [конфигурацию запуска](https://north-max-city-demo.affablemidge2.chatgpt.site/#launch). В «Сценариях» есть учебный заказ, общий для клиента, бизнеса, диспетчера и курьера, а также отдельные заявки на услуги и такси. Город, роль, сценарий и устройство меняются на общей панели. В «Сборке и релизе» сравниваются три шаблона, настраиваются модули, каналы, города, тарифы, оплата и расчёты. В [«Синхронизации»](https://north-max-city-demo.affablemidge2.chatgpt.site/#launch/sync) выберите, какие данные передавать в Telegram. В демо есть очередь, ручная и автоматическая передача, имитация потери связи и журнал событий.

В «Экспорте» можно скопировать итог, скачать Markdown или JSON и восстановить выбор из JSON. Данные выбора сохраняются в текущем браузере. «Вернуть шаблон» запрашивает подтверждение. Цены, адреса, назначения, платежи и заказы в сценариях учебные.

Для отдельного развёртывания соберите статическую версию North Max:

```sh
npm run build:north-max
npm run preview -- --outDir dist-north-max
```

Сборка `dist-north-max/` содержит мобильное приложение и его ресурсы. Ссылки `/#map`, `/#taxi` и `/#roadmap` открывают соответствующие экраны автономной сборки.

## Работа в редакторе

1. Выберите проект и страницу. Изменения каждого проекта сохраняются в браузере отдельно.
2. Перетащите блок из библиотеки на холст или добавьте его нажатием. Выберите блок на холсте, чтобы открыть его свойства и сменить вариант. В расширенном режиме доступны дополнительные параметры.
3. Переключайте холст между компьютером, планшетом и телефоном. Кнопки отмены и повтора возвращают изменения в текущем сеансе.
4. Откройте просмотр, чтобы проверить ссылки, корзину и формы. В этом режиме отправка форм и заказов показывает локальное подтверждение.
5. Нажмите «Экспорт JSON», чтобы скачать JSON с настройками и страницами выбранного проекта.

## Структура и экспорт

В [src/model.ts](src/model.ts) описаны типы проекта и реестр из 12 блоков с вариантами и начальными настройками. В [src/projects.ts](src/projects.ts) находятся начальные макеты двух демо. Компоненты редактора расположены в [src/editor/](src/editor/), компоненты просмотра — в [src/preview/](src/preview/). Блок `CityApp` и отдельная статическая сборка используют приложение и стили из [src/north-max/](src/north-max/).

Файл экспорта содержит поля `schemaVersion`, `id`, `name` и массив `pages`. Свойство `theme` задаёт палитру проекта или переопределяет её на отдельной странице. У страницы есть `id`, `title`, `path` и массив `blocks`. Порядок элементов в `blocks` определяет порядок на странице. Каждый элемент содержит `id`, `type` и объект `props` с вариантом, содержимым и оформлением блока.

- [Пример экспорта DevLarion Studio](examples/devlarion-studio.json)
- [Пример экспорта North Max](examples/north-max.json)
- [Примеры маршрутов, заказов и заявок North Max](examples/north-max-scenarios.json)

Приложение работает целиком в браузере. Автосохранение использует хранилище браузера, а встроенные изображения доступны в `public/media/`.

<details>
<summary>Иллюстрации и запросы к ImageGen</summary>

Иллюстрации созданы встроенным ImageGen и сохранены как локальные WebP. Для `tomyam.webp` использована уменьшенная версия обложки `hero.webp`.

- [hero.webp](public/media/hero.webp) — Use case photorealistic-natural. One elevated editorial restaurant photograph for a boutique modern pan-Asian restaurant website. Portrait-leaning square crop. A large single matte dark hand-thrown ceramic bowl filled with authentic golden orange Thai tom yum soup, shrimp with coral shells, silky broth, lime halves, cilantro, red chiles, and mushrooms. Center the bowl a little low in the frame, seen from 35 degrees above on a very dark walnut table, a linen napkin and small bowl of limes near the edges. Warm dramatic natural side light, rich deep brown shadows, aspirational real food magazine photography, restrained styling, cozy mood. Close crop with strong food detail. No humans, lettering, borders, watermarks or graphics.
- [studio.webp](public/media/studio.webp) — Use case photorealistic-natural. Cinematic editorial photo for an independent digital product studio, close-up of a sculptural brushed aluminum upright slab with a broad perfectly rounded circular cutout, on a muted almost black ultramarine cobalt background and matching blue plinth. A glowing soft ultramarine spotlight creates a bright elliptical blue pool of light on the plinth. Slab sleek slightly worn, precise geometric industrial design, framed like an art object in a design gallery, main object centered, strong soft controlled shadows, slight analog grain, high end magazine photography. Vertical-leaning near-square composition. No text, marks, people, border, or watermark.
- [city.webp](public/media/city.webp) — Use case photorealistic-natural. Cinematic editorial photograph of a contemporary northern city at pale blue hour, taken from street level in a beautiful well-planned pedestrian square. Human-scale brick and glass public architecture, illuminated ground-floor windows, pale concrete paving over a gentle incline, young trees and native grasses, a few tiny distant people for scale. Composed with strong architectural depth and clean diagonal lines, broad moody blue-gray highlights with warm window light, subtle greenery. Vertical-leaning near-square frame, full bleed. Sophisticated annual report for a city technologies company. Authentic photography. No writing, logos, marks, text, watermark, illustrations.
- [bao.webp](public/media/bao.webp) — Use case photorealistic-natural. Upscale restaurant menu photograph. Two fluffy folded Taiwanese bao buns with glazed chicken, pickled carrots, cucumber, and scallion, on charcoal glazed ceramic on a warm dark wood table, warm side light, 3:2 landscape framing, shallow depth of field and lifelike details. Keep entire dish centered. No text.
- [salad.webp](public/media/salad.webp) — Use case photorealistic-natural. Upscale restaurant menu photograph. Pan-Asian green salad with cucumber ribbons, edamame, crisp greens, lime and sesame dressing on a dark charcoal plate on walnut, warm side light, 3:2 landscape, central food styling. No text.

</details>
