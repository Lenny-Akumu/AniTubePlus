import sys
head = r'''#!/usr/bin/env bash
# AniTube+ — міст для Discord. Встановлення / видалення.
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/anitube-bridge"
SELF="$(readlink -f "$0")"

if [ ! -t 0 ] && [ -z "$ATP_NOTERM" ] && ! command -v zenity >/dev/null && ! command -v kdialog >/dev/null; then
  for t in alacritty ghostty kitty foot wezterm konsole xfce4-terminal x-terminal-emulator xterm; do
    command -v "$t" >/dev/null && ATP_NOTERM=1 exec "$t" -e bash "$SELF"
  done
  command -v gnome-terminal >/dev/null && ATP_NOTERM=1 exec gnome-terminal -- bash "$SELF"
fi

gui() { [ ! -t 0 ] && { command -v zenity >/dev/null || command -v kdialog >/dev/null; }; }
say() {
  if gui && command -v zenity >/dev/null; then zenity --info --title="AniTube+" --width=380 --text="$1" 2>/dev/null
  elif gui; then kdialog --title "AniTube+" --msgbox "$1" 2>/dev/null
  else printf '\n   %b\n' "${1//$'\n'/\\n   }"; fi
}
fail() {
  if gui && command -v zenity >/dev/null; then zenity --error --title="AniTube+" --width=380 --text="$1" 2>/dev/null
  elif gui; then kdialog --title "AniTube+" --error "$1" 2>/dev/null
  else printf '\n   ✗ %b\n' "$1"; fi
  done_wait; exit 1
}
done_wait() { [ -t 0 ] && [ -n "$ATP_NOTERM" ] && { printf '\n   Натисни Enter, щоб закрити…'; read -r _; }; }
pick() {
  if gui && command -v zenity >/dev/null; then
    zenity --list --title="AniTube+" --text="Міст уже встановлено" --column=" " --hide-header --width=320 --height=200 "Перевстановити" "Видалити" 2>/dev/null
  elif gui; then
    kdialog --title "AniTube+" --menu "Міст уже встановлено" "Перевстановити" "Перевстановити" "Видалити" "Видалити" 2>/dev/null
  else
    printf '   Міст уже встановлено.\n\n   [1] Перевстановити\n   [2] Видалити\n\n   Твій вибір: ' >&2
    read -r c; [ "$c" = 2 ] && echo "Видалити" || echo "Перевстановити"
  fi
}

findpy() {
  for p in python3 python; do
    command -v "$p" >/dev/null && "$p" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' 2>/dev/null && { PY="$(command -v "$p")"; return 0; }
  done
  return 1
}

root() { if [ -t 0 ] && command -v sudo >/dev/null; then sudo "$@"; else pkexec "$@"; fi; }

getpy() {
  if command -v pacman >/dev/null; then root pacman -S --needed --noconfirm python
  elif command -v apt-get >/dev/null; then root apt-get install -y python3
  elif command -v dnf >/dev/null; then root dnf install -y python3
  elif command -v zypper >/dev/null; then root zypper --non-interactive install python3
  else return 1; fi
}

[ -t 1 ] && printf '\n   AniTube+  |  міст для Discord\n   ------------------------------\n\n'

if [ -f "$DEST/anitube_bridge.py" ] && [ "$(pick)" = "Видалити" ]; then
  if findpy; then "$PY" "$DEST/anitube_bridge.py" --remove --from-cmd >/dev/null
  else
    rm -f "${XDG_CONFIG_HOME:-$HOME/.config}"/*/NativeMessagingHosts/anitube_plus.bridge.json \
          "${XDG_CONFIG_HOME:-$HOME/.config}"/BraveSoftware/*/NativeMessagingHosts/anitube_plus.bridge.json \
          "$HOME"/.mozilla/native-messaging-hosts/anitube_plus.bridge.json
    rm -rf "$DEST"
  fi
  say "Міст видалено."
  done_wait; exit 0
fi

if ! findpy; then
  [ -t 1 ] && echo "   Python не знайдено, ставлю його…"
  getpy && findpy || fail "Не вийшло поставити Python автоматично.\nПостав пакет python3 своїм менеджером пакетів і запусти файл ще раз."
fi

mkdir -p "$DEST" || fail "Не можу створити $DEST"
sed -n '/^__PYBEGIN__$/,$p' "$SELF" | tail -n +2 > "$DEST/anitube_bridge.py" || fail "Не вдалося розпакувати міст"
"$PY" "$DEST/anitube_bridge.py" --from-cmd || fail "Щось пішло не так під час встановлення."

say "Готово, міст встановлено ✓\n\nБільше нічого запускати не треба: браузер сам вмикає міст,\nколи ти дивишся аніме з увімкненим статусом Discord."
done_wait
exit 0
__PYBEGIN__
'''
src = open(sys.argv[1], encoding='utf-8').read()
open(sys.argv[2], 'w', encoding='utf-8', newline='\n').write(head + src)
