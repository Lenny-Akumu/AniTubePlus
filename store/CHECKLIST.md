# Чекліст запуску

## Один раз
- [ ] GitHub Pages: Settings → Pages → Deploy from branch → `main` / `/docs`. Перевір, що відкривається `https://lenny-akumu.github.io/AniTubePlus/privacy.html`.
- [ ] Репо публічне, у ньому є LICENSE.
- [ ] `python3 build.py --store` → у `dist/` лежать `AniTube-plus-<ver>-firefox.zip`, `…-chromium.zip` і `release/`.
- [ ] Створи GitHub Release з тегом `v<ver>` і додай файли з `dist/release/` (робить `.github/workflows/release.yml` при пуші тега). Без цього кнопки на сторінці setup ведуть у нікуди.

## Chrome Web Store (покриває Chrome, Edge, Brave, Opera GX через сторонні магазини)
- [ ] Акаунт розробника ($5 один раз).
- [ ] Завантаж `AniTube-plus-<ver>-chromium.zip` (`--store` вже прибирає `key`).
- [ ] У Developer Dashboard скопіюй **Item ID**. Додай його в `CHROME_IDS` у `bridge/anitube_bridge.py` поруч зі старим dev-ID, перезбери й випусти новий Release. Інакше native-міст не пустить розширення з магазину.
- [ ] Листинг: тексти з `store/listing/`, скріни `store/assets/1…6` (1280×800), мала плитка 440×280, marquee 1400×560.
- [ ] Privacy practices і дозволи: з `store/PERMISSIONS.md`.
- [ ] Видимість: Public (або Unlisted для першого тесту).

## Firefox (AMO)
- [ ] Завантаж `AniTube-plus-<ver>-firefox.zip` на addons.mozilla.org, канал «On this site».
- [ ] Source code upload не потрібен (збірка = копія `src/`), але за потреби вкажи в нотатках `python3 build.py --store`.
- [ ] Notes to reviewer: `store/REVIEW_NOTES.md`.
- [ ] Gecko ID `anitube-plus@lenny.dev` уже прописаний, міст його знає.

## Opera addons (опційно)
- [ ] Opera ставить з Chrome Web Store через «Install Chrome Extensions», окрема подача не обов'язкова. Для свого ID Opera вимагає окремий upload того ж chromium-zip; тоді ID теж додати в `CHROME_IDS`.

## Перед кожним релізом
- [ ] `python3 build.py --version X.Y.Z --store`
- [ ] `python3 tests/e2e.py`
- [ ] Оновити скріни: `python3 tools/store_assets.py`
