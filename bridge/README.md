# AniTube+ Discord bridge

Показує в профілі Discord, що ти дивишся на AniTube: назву, серію, озвучку, постер і смугу часу, як у Spotify.

Браузер не може напряму говорити з Discord, тому між ними працює цей маленький міст. Він слухає тільки `127.0.0.1:6473` і нікуди нічого не шле, крім локального Discord.

Потрібен Python 3.8+. Залежностей немає.

## 1. Застосунок у Discord (один раз)

1. Відкрий https://discord.com/developers/applications → **New Application** → назва **AniTube+**.
   Саме ця назва буде в рядку «Дивиться AniTube+».
2. На сторінці **General Information** скопіюй **Application ID**.
3. **Rich Presence → Art Assets** → завантаж `logo-512.png` з ключем **`logo`**. Це маленька іконка біля постера.
4. Встав Application ID у розширенні: AniTube+ → вкладка **Discord**.

## 2. Запуск

```
python anitube_bridge.py
```

Discord desktop має бути відкритий. Вебверсія Discord не підходить.

Перевірка: у вкладці Discord у розширенні має з'явитися «Підключено · твій нік».

## 3. Автозапуск

**Windows.** Натисни `Win+R` → `shell:startup` → поклади туди ярлик на `start-windows.vbs`. Скрипт запускає міст без вікна.

**Linux (Arch / Omarchy / systemd):**

```
mkdir -p ~/.local/share/anitube-bridge ~/.config/systemd/user
cp anitube_bridge.py ~/.local/share/anitube-bridge/
cp anitube-bridge.service ~/.config/systemd/user/
systemctl --user enable --now anitube-bridge
journalctl --user -u anitube-bridge -f
```

Flatpak, Snap і Vesktop теж підхоплюються.

## Таймлайн серії

Плеєри на AniTube відкриваються з інших доменів в iframe. Щоб бачити, на якій ти хвилині, розширенню потрібен доступ до цих фреймів. Його можна дати кнопкою **Дозволити** у вкладці Discord.

Скрипт у фрейм вставляється тільки коли статус увімкнений, і тільки якщо фрейм відкритий на сторінці anitube.in.ua. Без цього доступу Discord показує, скільки часу ти вже дивишся серію.

## Налаштування

| Змінна | Що робить |
|---|---|
| `ATP_CLIENT_ID` | Application ID за замовчуванням, якщо не вказаний у розширенні |
