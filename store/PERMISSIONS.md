# Обґрунтування дозволів (для Chrome Web Store та AMO)

| Дозвіл | Навіщо |
|---|---|
| `storage` | Зберігає налаштування вигляду й Application ID Discord локально. |
| `*://anitube.in.ua/*`, `*://*.anitube.in.ua/*` | Єдиний сайт, який розширення перемальовує: content script і CSS. |
| `alarms` | Таймер раз на 6 годин для перевірки номера останньої версії на GitHub (крапка біля іконки, якщо є оновлення). |
| `scripting` (Chromium) | Динамічна реєстрація скрипта-зонда в iframe плеєрів, лише коли користувач увімкнув Discord і дав дозвіл. |
| `nativeMessaging` | Зв'язок з локальним мостом `anitube_plus.bridge`, який передає статус у Discord desktop. |
| `http://127.0.0.1/*` | Запасний канал до того ж мосту (HTTP на localhost), якщо Native Messaging не встановлений. Назовні не виходить. |
| `optional_host_permissions` / `optional_permissions`: `<all_urls>` | Необов'язково. Плеєри відкриваються в iframe на сторонніх доменах; щоб прочитати хвилину відтворення для статусу в Discord, потрібен доступ до них. Запитується кнопкою «Дозволити» у вкладці Discord, скрипт працює тільки у фреймах, відкритих з anitube.in.ua. |

## Chrome Web Store: single purpose
Змінює вигляд anitube.in.ua і (за бажанням) показує поточне аніме як статус у Discord.

## Chrome Web Store: Privacy practices
- Remote code: **ні**. Увесь код усередині пакета.
- Збір даних: **нічого не збирається і не передається розробнику**. У формі не відмічати категорії.
- Підтвердити три пункти: не продаємо дані, не використовуємо поза основною функцією, не для кредитних оцінок.
- Privacy policy URL: https://lenny-akumu.github.io/AniTubePlus/privacy.html

## AMO: data collection
`data_collection_permissions`: required `none`, optional `browsingActivity` (назва аніме з відкритої сторінки передається в Discord через локальний міст, лише якщо користувач сам увімкнув статус).

## Мережеві запити
Єдиний запит назовні: `GET https://api.github.com/repos/Lenny-Akumu/AniTubePlus/releases/latest` (номер версії, без даних користувача, вимикається в popup). Хост-дозвіл не потрібен: API віддає CORS `*`. Оновлення самого розширення робить магазин; кнопка «Оновити» лише викликає `runtime.requestUpdateCheck` або відкриває сторінку релізу.
