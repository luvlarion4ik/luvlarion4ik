# Задание для Codex: баннеры, картинки и последние правки

Рабочая папка: корень этого репозитория (ветка `claude/devlarion-redesign-12cefe`). Сайт собирается командой `node scripts/build.mjs`, тесты: `npm test`. Исходные картинки лежат в `docs/assets/`, сборка копирует их в `dist/ru` и `dist/en`.

## Стиль (обязательно)
Спокойный редакторский плоский стиль, как у сайта: тёплая бумага `#f5efe6`, белый лист `#fffdfa`, медный акцент `#9a4a2e`, графит `#1f1a16`. Без градиентов, неона, свечения, стекла, 3D, «ИИ-мозгов» и абстрактных сеток-миллиметровок. Без текста на картинке (текст добавляется в Telegram и на сайте). Вместо абстракций рисуйте понятные вещи: знак Devlarion (буква D с вырезом L, см. `docs/assets/brand/mark.svg`), схему «сайт → бот → заявка → кабинет» простыми линиями, экран телефона с чатом.

## 1. Баннеры бота @devlarion_ai (сгенерировать через ImageGen)
Сохранить в `docs/assets/bot/`:
- `bot-welcome-ru.png` и `bot-welcome-en.png`: 1280×640, приветствие при `/start`. Знак слева, справа лёгкая схема потока заявок.
- `bot-map.png`: 1280×640, для ответа «Карта роста»: схема из 5 узлов с одним красным узлом-потерей.
- `bot-order.png`: 1280×640, для уведомления «Заказ оплачен».
- `bot-profile.png`: 640×640, аватар бота: знак D медью на тёплой бумаге.
Проверить размеры (`sips -g pixelWidth -g pixelHeight`) и вес до 300 КБ на файл (сжать при необходимости, `sips -s format jpeg` допустим для широких баннеров с расширением `.jpg`).

Подключить баннер в бота кабинета: `portal/telegram-login.mjs` уже умеет `sendPhoto`. Для приветствия `/start` использовать `docs/assets/bot/bot-welcome-ru.png` вместо старого `portal/banner.jpg` (положить копию в `portal/banner.jpg`, путь не менять). Для ответа Карты роста отправлять `bot-map.png` перед текстом (в `bot/tgcloud/lib/growth.js` и в `portal/bot-growth.mjs`, который генерирует сборка, править только `bot/tgcloud/lib/growth.js`, затем `node scripts/build.mjs`).

## 2. Картинки для сайта (ImageGen)
Сохранить в `docs/assets/start/` и подключить в `content/start.mjs` вместо CSS-макета `.st-hero-art` (оставить CSS как запасной вариант, если картинка не загрузилась):
- `hero-site-bot.png`: 1600×1200, сайт-визитка и телефон с Telegram-ботом рядом, стиль плоский.
- четыре превью дизайнов 800×500 `design-warm.png`, `design-clean.png`, `design-bright.png`, `design-dark.png`: мини-макет сайта салона в соответствующей палитре (см. `designs` в `content/start.mjs`). Подставить в `.st-swatch` как фон (`background-image`), палитру-плашку оставить как подпись.
Открытки для соцсетей `docs/assets/brand/og-ru.png` и `og-en.png` (1200×630) пересоздать в новом стиле (без текста, знак и схема потока), старые заменить.

## 3. Капча DDoS-Guard для devlarion.com
Капча привязана к домену: сервер Карты роста (`server/growth-map/captcha.mjs`) сверяет hostname из ответа DDoS-Guard с заголовком Host запроса. Для `devlarion.com` нужен сайт-ключ, зарегистрированный на этот домен. Это делается в личном кабинете DDoS-Guard, не в коде.
В коде сделать так, чтобы два домена работали с двумя парами ключей:
- `server/growth-map/captcha.mjs`: брать ключи по hostname из переменных `DDG_CAPTCHA_SITE_KEY` / `DDG_CAPTCHA_PRIVATE_KEY` (для `.ru`) и `DDG_CAPTCHA_SITE_KEY_COM` / `DDG_CAPTCHA_PRIVATE_KEY_COM` (для `.com`); если для домена ключей нет, капчу не требовать (ИИ-разбор остаётся доступен только с проверкой лимитов по IP).
- Добавить тест в `scripts/test-growth-map-server.mjs` на выбор ключей по Host.
- Описать в `docs-guide/LAUNCH.md`, как добавить `devlarion.com` в DDoS-Guard и куда вписать ключи (`/etc/devlarion-growth-map-captcha.env` на сервере).

## 4. Проверки
`node scripts/build.mjs && node scripts/build.mjs --check && npm test` должны проходить. Ничего не коммитить с секретами. Ничего не выкладывать на сервер: выкладку делаем отдельно.
