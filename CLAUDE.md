# AniTube+ — контекст для Claude

Автор — Lenny (Любомир). Спілкуємось українською, неформально, як брати. У коді коментарі тільки короткі й по ділу, без пояснювальних простирадл, щоб не виглядало як ШІ-код.

## Що це
Браузерне розширення-редизайн для anitube.in.ua (DLE-сайт, стара верстка) + Discord Rich Presence.
- Firefox: MV2 (`manifests/firefox.json`, gecko id `anitube-plus@lenny.dev`, min 140).
- Chromium (Opera GX у пріоритеті): MV3 (`manifests/chromium.json`). Поле `key` фіксує ID `cfamphkneajpcfjbgeacdilamhehkkbf`, від нього залежить native messaging. Для Chrome Web Store `key` треба прибрати, а ID магазину додати в `CHROME_IDS` у мосту.
- Спільний код у `src/`, збірка `python build.py` → `dist/`. Ніколи не правити `dist/` руками.

## Структура
- `src/content/content.js` — головний скрипт (один IIFE). Тягне дані зі старої розмітки евристиками за текстом, будує `#atp-root` з новим UI. Оригінал не видаляє, а ховає за екран.
- `src/content/content.css` — всі стилі. Теми через CSS-змінні, скло через `--g-*`.
- `src/content/probe.js` — інжектиться в iframe плеєрів (тільки якщо фрейм на anitube), шле `{__atp:'player', t, d, p}` у top.
- `src/background.js` — native port `anitube_plus.bridge` (fallback: HTTP `127.0.0.1:6473`), реєстрація probe, статус для popup.
  Ще перевірка оновлень: GitHub API releases/latest раз на 6 год (alarms), бейдж «●» біля іконки, панель у popup по кліку на версію. STORE-посилання в `background.js` заповнити після публікації.
- `src/popup/` — 4 вкладки: Вигляд / Розкладка / Опції / Discord. **Висота popup ≤ 600px**, тест це перевіряє.
- `src/setup/` — сторінка встановлення мосту (визначає ОС).
- `bridge/anitube_bridge.py` — stdlib-only. Без аргументів встановлює себе (реєстр / NativeMessagingHosts для всіх браузерів). Від браузера працює в native-режимі. `--server` вмикає старий HTTP-режим, `--remove` видаляє.
- `tools/make_cmd.py`, `tools/make_sh.py` — генерують однофайлові установники з вбудованим мостом.
- `tests/e2e.py` — повний прогін у Playwright Chromium. `tools/shoot.py` — скріни на моках (шим storage + інжект css/js).

## Важливі грабли (не наступати)
- `\b` не працює з кирилицею. Використовуй lookahead `(?![а-яіїєґ])`. Сайт пише «Дивится» з помилкою.
- Перенесення елементів тільки через `take()` / `teardown()` з маркерами-коментарями: вимкнення має повертати старий дизайн наживо.
- Оригінальні блоки ховаються offscreen (`left:-300vw`, clip-path, opacity), **не** `display:none`: інакше скрипти сайту й плеєр ламаються.
- У плеєрі ніколи не ставити `display` на li/таби озвучок, інакше вилазять усі сховані списки.
- Білбуд відкладений до `load` (макс 1.5 с). Перший кадр малюється з `localStorage['atp:boot']`, щоб не блимав світлий фон.
- Сайт пізно вставляє віджети (статус перегляду, «Спільний перегляд», франшизу). Їх підхоплює `adoptWidgets()` по таймерах і MutationObserver.
- Модалки сайту на рівні body позначаються `data-atp-ext` і перефарбовуються.
- Сторінку кімнати спільного перегляду не чіпаємо, там у сайту свій темний UI.

## Що далі (TODO)
- Подача в магазини: AMO (Firefox), Chrome Web Store (покриває Opera GX), опційно Opera addons.
  - Firefox `data_collection_permissions`: зараз `none`, але статус у Discord передає назву аніме в іншу програму, а Mozilla вважає це збором. Задекларувати як optional (`websiteActivity` / `browsingActivity`).
  - Установники мосту краще винести в GitHub Releases, а в розширенні лишити посилання.
  - Потрібні: політика конфіденційності (GitHub Pages), тексти UA/EN, скріни 1280×800, плитка 440×280, примітка «неофіційне».
- На справжньому Windows і в Opera GX native-міст ще не перевірявся.
