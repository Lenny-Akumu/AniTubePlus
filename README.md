# AniTube+

Розширення для браузера, яке перемальовує [anitube.in.ua](https://anitube.in.ua) у сучасний дизайн: теми, акценти, 12 розкладок, меню з будь-якого боку, рідке скло. Ще воно показує в Discord, що ти дивишся.

Працює у Firefox, Opera / Opera GX, Chrome, Edge, Brave.

![AniTube+](store/assets/1-midnight.png)

## Можливості

- 4 теми (Midnight, Light, Sakura, AMOLED) і власний акцент
- 12 розкладок сторінок і карток
- Меню зверху, знизу, зліва чи справа; панель або «острівець», компактний режим
- Окремий вигляд сторінки аніме: статус перегляду, франшиза, спільний перегляд
- Мобільна адаптація
- Вимкнув розширення, і старий дизайн повертається одразу
- Статус у Discord: назва, серія, озвучка, постер і смуга часу (необов'язково)
- Сповіщення про нову версію: крапка біля іконки й кнопка «Оновити» у вікні розширення

## Встановлення

Магазини: посилання з'являться після публікації (Chrome Web Store, Firefox Add-ons). Поки що файли беруться з [Releases](https://github.com/Lenny-Akumu/AniTubePlus/releases/latest).

### Який файл завантажити

| Браузер | Файл | Як поставити |
|---|---|---|
| Chrome, Edge, Brave, Opera, Opera GX, Vivaldi | `AniTube-plus-<версія>-chromium.zip` | Розпакуй архів. Відкрий сторінку розширень (`chrome://extensions`, `edge://extensions`, `opera://extensions`), увімкни режим розробника, натисни «Завантажити розпаковане» і вибери розпаковану папку |
| Firefox і браузери на його основі: Zen, LibreWolf, Waterfox, Floorp (потрібна база Firefox 140+) | `AniTube-plus-<версія>-firefox.zip` | `about:debugging` → «Цей Firefox» → «Завантажити тимчасовий додаток» → вибери zip або `manifest.json` з нього. Тимчасово: після перезапуску браузера доведеться додати знову, поки розширення нема в Firefox Add-ons |
| Windows, для статусу в Discord | `AniTube-Bridge-Setup.cmd` | Двічі клацни по файлу |
| Linux, для статусу в Discord | `AniTube-Bridge-Setup.sh` | `bash AniTube-Bridge-Setup.sh` |
| macOS, для статусу в Discord | `anitube_bridge.py` | `python3 anitube_bridge.py` |

Файли мосту потрібні тільки для статусу в Discord. Без них решта розширення працює як є. Сторінка встановлення мосту відкривається з вкладки Discord у вікні розширення і сама підказує файл під твою ОС.

> Розпаковане розширення з релізу не має фіксованого ID, тому міст Discord його не впізнає. Для Discord постав версію з магазину або збери розширення сам (`python build.py`, ID зберігається) і завантаж `dist/chromium`.

### Для розробки

- **Firefox:** `about:debugging` → «Цей Firefox» → «Завантажити тимчасовий додаток» → `dist/firefox/manifest.json`
- **Opera / Chrome:** `opera://extensions` → режим розробника → «Завантажити розпаковане» → `dist/chromium`

## Discord

Браузер не може напряму говорити з Discord, тому потрібен маленький міст (Python, без залежностей). Установник для Windows і Linux завантажується зі сторінки налаштування в розширенні, файли лежать у [Releases](https://github.com/Lenny-Akumu/AniTubePlus/releases). Деталі: [bridge/README.md](bridge/README.md).

## Збірка

```
python build.py                    # dist/firefox, dist/chromium, dist/release
python build.py --zip              # + zip-архіви
python build.py --store            # для магазинів: без key, з zip
python build.py --version 1.11.0 --store
```

У `dist/release` лежать установники мосту. Їх треба додати до GitHub Release, чим займається `.github/workflows/release.yml` при пуші тега `v*`.

## Тести

```
pip install playwright && playwright install chromium
python tests/e2e.py
```

Тест піднімає мок сайту (`tests/mock`), iframe-плеєр, справжній native-міст і фейковий Discord IPC. Він перевіряє віджети сторінки серії, popup і те, що статус доходить до Discord і очищається.

Скріни для магазинів: `python tools/store_assets.py` → `store/assets/`.

## Публікація

Тексти, дозволи, нотатки для рецензентів і чекліст у [store/](store/CHECKLIST.md).

## Приватність

Розширення нічого не збирає й не надсилає розробнику. [Політика конфіденційності](https://lenny-akumu.github.io/AniTubePlus/privacy.html).

## Ліцензія

[MIT](LICENSE)

> Неофіційне розширення, не пов'язане з адміністрацією AniTube.
