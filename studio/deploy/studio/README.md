# Развёртывание Studio

`nginx-http.conf` подключается в контексте `http`, а `nginx-api.conf` — в HTTPS-блоке `server_name studio.devlarion.ru`. В том же блоке задайте корень собранной Studio (`dist`), обычный `location /` с `try_files $uri $uri/ /index.html` и заголовок `add_header X-Robots-Tag $devlarion_studio_robots always;` для HTML. Уберите дубли этих API-маршрутов при подключении файла целиком. Префиксный `location ^~ /api/` может скрыть маршруты, заданные регулярными выражениями.

| Адрес | Обработчик |
| --- | --- |
| Studio `/api/studio/account`, `callback`, `projects` и `projects/*` | Кабинет на `127.0.0.1:4177` |
| Studio `/api/studio/login`, `compose`, `assist`, `trials`, `list-shop`, `generate-site`, `generate-bot`, `revise-codex` | Служба Studio на `127.0.0.1:4178` |
| `https://devlarion.ru/account/` и `/account/studio/authorize` | HTTPS-виртуальный хост кабинета |

У кабинета `PORTAL_STUDIO_ORIGIN=https://studio.devlarion.ru`, у Studio `STUDIO_PUBLIC_ORIGIN=https://studio.devlarion.ru` и `STUDIO_ACCOUNT_UPSTREAM=http://127.0.0.1:4177`. `Origin` браузера и cookies остаются в проксируемом запросе. Не кэшируйте маршруты аккаунта и проектов в Nginx или CDN.

## dCAPTCHA

В кабинете DDoS‑Guard разрешите домен `studio.devlarion.ru` для ключа dCAPTCHA. Запишите `DDG_CAPTCHA_SITE_KEY` и `DDG_CAPTCHA_PRIVATE_KEY` в серверный `/etc/devlarion-studio.env` с правами `0600`. Служба читает обе переменные при запуске. Для локальной проверки задайте их в `.env.local` с правами `0600` или в окружении Vite и разрешите тестовый хост в настройках ключа. Без обеих переменных Studio работает в прежнем режиме, одна переменная считается ошибкой конфигурации.

С включённой dCAPTCHA гостевой переход в кабинет открывает экран проверки Studio. После проверки кабинет выполняет собственный вход, затем Studio возвращает пользователя по исходному адресу. Проверку также проходят запросы к ИИ для генерации и правок. Браузер загружает скрипт и виджеты с `https://captcha.ddos-guard.net`, сервер обращается к этому же хосту за проверкой токена. Если задана CSP, разрешите хост в `script-src` и `frame-src`.

## Проверка

На сервере перед применением конфигурации запустите `nginx -t`. Снаружи проверьте DNS, редиректы, доверие TLS и ответы без сессии. Команды ниже используют только чтение, без входа в аккаунт.

```sh
for domain in devlarion.ru studio.devlarion.ru; do
  for record in A AAAA CNAME; do
    dig +noall +answer "$domain" "$record"
  done
  curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' "http://$domain/"
  curl -sS -o /dev/null -w '%{http_code} %{ssl_verify_result}\n' "https://$domain/"
done

for endpoint in account projects compose trials list-shop generate-site generate-bot revise-codex missing; do
  curl -sS -o /dev/null -w "$endpoint %{http_code} %{content_type}\n" \
    "https://studio.devlarion.ru/api/studio/$endpoint"
done
curl -sS https://studio.devlarion.ru/api/studio/account
```

Гостевой `account` должен вернуть `200` и `{"authenticated":false}`, `projects` — `401`, `compose`, `trials` и три маршрута генерации/правок — `405` для GET. `list-shop` должен вернуть `200` с JSON, `missing` — `404` с JSON. Ответ `200 text/html` на API указывает на переход к статическому HTML Studio.

В браузере для проверки входа откройте Studio, нажмите «Войти через DevLarion», завершите вход в кабинете и убедитесь, что после возврата `/api/studio/account` возвращает `authenticated: true`. В этом же браузере проверьте, что `/api/studio/projects` возвращает список проектов.
