#!/usr/bin/env python3
"""AniTube+ → Discord Rich Presence bridge. Stdlib only, Python 3.8+.

python anitube_bridge.py            встановити (браузер далі сам запускає міст)
python anitube_bridge.py --remove   видалити
python anitube_bridge.py --server   старий режим: HTTP на 127.0.0.1:6473
"""
import json
import os
import shutil
import socket
import struct
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST, PORT = "127.0.0.1", int(os.environ.get("ATP_PORT", "6473"))
IDLE_CLEAR = 45
MIN_GAP = 4.0
WIN = sys.platform == "win32"
MAC = sys.platform == "darwin"
HOST_NAME = "anitube_plus.bridge"
FIREFOX_ID = "anitube-plus@lenny.dev"
DEFAULT_CLIENT_ID = "1582268036214423685"
CHROME_IDS = ["cfamphkneajpcfjbgeacdilamhehkkbf"]
LOG_FILE = None


def log(*a):
    line = " ".join([time.strftime("[%H:%M:%S]")] + [str(x) for x in a])
    if LOG_FILE:
        try:
            if os.path.exists(LOG_FILE) and os.path.getsize(LOG_FILE) > 200_000:
                os.replace(LOG_FILE, LOG_FILE + ".old")
            with open(LOG_FILE, "a", encoding="utf-8") as f:
                f.write(line + "\n")
        except OSError:
            pass
    else:
        print(line, flush=True)


class DiscordIPC:
    def __init__(self):
        self.sock = None
        self.client_id = None
        self.user = None

    def _paths(self):
        if WIN:
            return [rf"\\?\pipe\discord-ipc-{i}" for i in range(10)]
        bases = [os.environ.get(k) for k in ("XDG_RUNTIME_DIR", "TMPDIR", "TMP", "TEMP")] + ["/tmp"]
        subs = ["", "app/com.discordapp.Discord", "app/com.discordapp.DiscordCanary", "snap.discord",
                "app/dev.vencord.Vesktop", ".flatpak/dev.vencord.Vesktop/xdg-run"]
        out = []
        for b in filter(None, bases):
            for s in subs:
                for i in range(10):
                    out.append(os.path.join(b, s, f"discord-ipc-{i}"))
        return out

    def connect(self, client_id):
        self.close()
        for p in self._paths():
            try:
                if WIN:
                    self.sock = open(p, "r+b", buffering=0)
                else:
                    if not os.path.exists(p):
                        continue
                    s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
                    s.settimeout(5)
                    s.connect(p)
                    self.sock = s
                self._send(0, {"v": 1, "client_id": client_id})
                _, data = self._recv()
                if data.get("evt") == "READY":
                    self.client_id = client_id
                    self.user = (data.get("data") or {}).get("user") or {}
                    log(f"Discord підключено ({self.user.get('global_name') or self.user.get('username') or '?'})")
                    return True
                log("Discord відмовив:", data.get("data", {}).get("message", data))
            except (OSError, ValueError):
                pass
            self.close()
        return False

    def close(self):
        if self.sock:
            try:
                self.sock.close()
            except OSError:
                pass
        self.sock = None
        self.client_id = None

    def _send(self, op, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode()
        frame = struct.pack("<II", op, len(raw)) + raw
        if WIN:
            self.sock.write(frame)
            self.sock.flush()
        else:
            self.sock.sendall(frame)

    def _read(self, n):
        buf = b""
        while len(buf) < n:
            chunk = self.sock.read(n - len(buf)) if WIN else self.sock.recv(n - len(buf))
            if not chunk:
                raise OSError("pipe closed")
            buf += chunk
        return buf

    def _recv(self):
        op, ln = struct.unpack("<II", self._read(8))
        return op, json.loads(self._read(ln) or b"{}")

    def set_activity(self, activity):
        self._send(1, {"cmd": "SET_ACTIVITY", "args": {"pid": os.getpid(), "activity": activity}, "nonce": str(uuid.uuid4())})
        _, data = self._recv()
        if data.get("evt") == "ERROR":
            raise ValueError(data.get("data", {}).get("message", "SET_ACTIVITY error"))


def clip(s, n=128):
    s = " ".join(str(s or "").split())
    if len(s) > n:
        s = s[: n - 1] + "…"
    return s if len(s) >= 2 else (s + "  ")[:2] if s else None


def build_activity(p):
    title = clip(p.get("title")) or "AniTube"
    ep = (p.get("episode") or "").strip()
    total = p.get("total") or 0
    team = (p.get("team") or "").strip()
    kind = (p.get("kind") or "").strip()
    if ep and total and "з" not in ep:
        ep = f"{ep} з {total}"
    bits = [ep] if ep else []
    if team:
        bits.append(team + (f" ({kind})" if kind else ""))
    elif kind:
        bits.append(kind.capitalize())
    state = " · ".join(bits) or "Обирає серію"
    paused = p.get("paused")
    if paused:
        state = "⏸ " + state
    act = {
        "type": 3,
        "details": title,
        "state": clip(state),
        "assets": {"large_text": clip(title)},
        "status_display_type": 2 if p.get("display") == "details" else 0,
    }
    poster = p.get("poster") or ""
    if poster.startswith("https://"):
        act["assets"]["large_image"] = poster
    act["assets"]["small_image"] = "logo"
    act["assets"]["small_text"] = "AniTube+"
    pos, dur = p.get("position"), p.get("duration")
    now = int(time.time())
    if not paused and isinstance(pos, (int, float)) and isinstance(dur, (int, float)) and dur > 0:
        start = now - int(pos)
        act["timestamps"] = {"start": start, "end": start + int(dur)}
    elif not paused:
        act["timestamps"] = {"start": p.get("_since", now)}
    url = p.get("url") or ""
    if p.get("showButton", True) and url.startswith("https://"):
        act["buttons"] = [{"label": "Дивитись на AniTube", "url": url[:512]}]
    return act


class Presence:
    def __init__(self):
        self.ipc = DiscordIPC()
        self.lock = threading.Lock()
        self.want = None
        self.last_beat = 0
        self.sent_key = None
        self.sent_at = 0
        self.since = {}
        self.ipc_lock = threading.Lock()
        self.client_id = os.environ.get("ATP_CLIENT_ID", "").strip()
        self.next_try = 0
        threading.Thread(target=self.loop, daemon=True).start()

    def update(self, payload):
        with self.lock:
            cid = str(payload.get("clientId") or "").strip() or DEFAULT_CLIENT_ID
            if cid.isdigit():
                self.client_id = cid
            key = (payload.get("url"), payload.get("episode"))
            if key not in self.since:
                self.since = {key: int(time.time())}
            payload["_since"] = self.since[key]
            self.want = payload
            self.last_beat = time.time()

    def clear(self):
        with self.lock:
            self.want = None
            self.last_beat = 0

    def shutdown(self):
        with self.lock:
            self.want = None
        if self.ipc.sock and self.sent_key:
            try:
                with self.ipc_lock:
                    self.ipc.set_activity(None)
            except (OSError, ValueError):
                pass
        self.ipc.close()

    def status(self):
        u = self.ipc.user or {}
        return {"connected": bool(self.ipc.sock), "user": u.get("global_name") or u.get("username"),
                "clientId": self.client_id or None, "watching": (self.want or {}).get("title")}

    def loop(self):
        while True:
            time.sleep(1)
            with self.lock:
                want = self.want if time.time() - self.last_beat < IDLE_CLEAR else None
                cid = self.client_id
            if not cid:
                continue
            if not self.ipc.sock or self.ipc.client_id != cid:
                if time.time() < self.next_try:
                    continue
                if not self.ipc.connect(cid):
                    self.next_try = time.time() + 10
                    continue
                self.sent_key = None
            act = build_activity(dict(want)) if want else None
            key = json.dumps(act, sort_keys=True, ensure_ascii=False) if act else None
            if act and "timestamps" in act and self.sent_key:
                try:
                    old = json.loads(self.sent_key)
                    if old.get("timestamps", {}).get("end") and abs(old["timestamps"]["start"] - act["timestamps"]["start"]) <= 3 \
                            and {k: v for k, v in old.items() if k != "timestamps"} == {k: v for k, v in act.items() if k != "timestamps"}:
                        continue
                except (ValueError, KeyError, TypeError):
                    pass
            if key == self.sent_key or time.time() - self.sent_at < MIN_GAP:
                continue
            try:
                with self.ipc_lock:
                    self.ipc.set_activity(act)
                self.sent_key, self.sent_at = key, time.time()
                log(("▶ " + act["details"] + " — " + act["state"]) if act else "статус очищено")
            except (OSError, ValueError) as e:
                log("Discord помилка:", e)
                self.ipc.close()
                self.next_try = time.time() + 5


PRESENCE = None


class Handler(BaseHTTPRequestHandler):
    def _out(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._out(204, {})

    def do_GET(self):
        if self.path.startswith("/status"):
            return self._out(200, {"bridge": "anitube-plus", "version": 1, **PRESENCE.status()})
        self._out(404, {"error": "not found"})

    def do_POST(self):
        try:
            ln = min(int(self.headers.get("Content-Length") or 0), 65536)
            data = json.loads(self.rfile.read(ln) or b"{}")
        except (ValueError, OSError):
            return self._out(400, {"error": "bad json"})
        if self.path.startswith("/presence"):
            PRESENCE.update(data)
            return self._out(200, {"ok": True})
        if self.path.startswith("/clear"):
            PRESENCE.clear()
            return self._out(200, {"ok": True})
        self._out(404, {"error": "not found"})

    def log_message(self, *a):
        pass


def serve_http():
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    log(f"AniTube+ міст слухає http://{HOST}:{PORT}")
    if not PRESENCE.client_id:
        log("Application ID візьметься з налаштувань розширення (вкладка Discord)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass



# --- native messaging: браузер сам запускає і гасить процес ---
def native_loop():
    inp, out = sys.stdin.buffer, sys.stdout.buffer
    if WIN:
        import msvcrt
        msvcrt.setmode(inp.fileno(), os.O_BINARY)
        msvcrt.setmode(out.fileno(), os.O_BINARY)
    wlock = threading.Lock()

    def send(obj):
        raw = json.dumps(obj, ensure_ascii=False).encode()
        with wlock:
            out.write(struct.pack("=I", len(raw)) + raw)
            out.flush()

    log("старт від браузера")
    while True:
        head = inp.read(4)
        if len(head) < 4:
            break
        (ln,) = struct.unpack("=I", head)
        try:
            msg = json.loads(inp.read(ln) or b"{}")
        except ValueError:
            continue
        t = msg.get("type")
        if t == "presence":
            PRESENCE.update(msg.get("data") or {})
        elif t == "clear":
            PRESENCE.clear()
        if t == "status" or msg.get("id"):
            send({"id": msg.get("id"), "bridge": "anitube-plus", "mode": "native", "version": 2, **PRESENCE.status()})
    log("браузер закрив з'єднання")
    PRESENCE.shutdown()


# --- встановлення ---
def home_dir():
    if WIN:
        return os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "AniTubePlus")
    if MAC:
        return os.path.expanduser("~/Library/Application Support/AniTubePlus")
    return os.path.join(os.environ.get("XDG_DATA_HOME") or os.path.expanduser("~/.local/share"), "anitube-bridge")


CHROMIUM_DIRS = ["google-chrome", "google-chrome-beta", "google-chrome-unstable", "chromium", "opera", "opera-beta",
                 "opera-developer", "BraveSoftware/Brave-Browser", "microsoft-edge", "vivaldi", "yandex-browser", "thorium", "google-chrome-for-testing"]
MAC_CHROMIUM = ["Google/Chrome", "Chromium", "com.operasoftware.Opera", "com.operasoftware.OperaGX",
                "BraveSoftware/Brave-Browser", "Microsoft Edge", "Vivaldi"]
FIREFOX_DIRS = ["~/.mozilla/native-messaging-hosts", "~/.librewolf/native-messaging-hosts", "~/.waterfox/native-messaging-hosts", "~/.zen/native-messaging-hosts", "~/.floorp/native-messaging-hosts"]
WIN_KEYS = [r"Software\Google\Chrome", r"Software\Chromium", r"Software\Opera Software", r"Software\BraveSoftware\Brave-Browser",
            r"Software\Microsoft\Edge", r"Software\Vivaldi"]


def manifests(launcher):
    base = {"name": HOST_NAME, "description": "AniTube+ Discord bridge", "path": launcher, "type": "stdio"}
    return ({**base, "allowed_origins": [f"chrome-extension://{i}/" for i in CHROME_IDS]},
            {**base, "allowed_extensions": [FIREFOX_ID]})


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)


def install():
    dest = home_dir()
    os.makedirs(dest, exist_ok=True)
    me = os.path.abspath(__file__)
    script = os.path.join(dest, "anitube_bridge.py")
    if os.path.abspath(script) != me:
        shutil.copyfile(me, script)
    py = sys.executable
    if WIN and os.path.basename(py).lower() == "pythonw.exe":
        py = os.path.join(os.path.dirname(py), "python.exe")
    if WIN:
        launcher = os.path.join(dest, "anitube_bridge.bat")
        with open(launcher, "w", encoding="utf-8", newline="\r\n") as f:
            f.write(f'@echo off\n"{py}" -u "{script}" %*\n')
    else:
        launcher = os.path.join(dest, "anitube_bridge.sh")
        with open(launcher, "w", encoding="utf-8") as f:
            f.write(f'#!/bin/sh\nexec "{py}" -u "{script}" "$@"\n')
        os.chmod(launcher, 0o755)
    chrome, firefox = manifests(launcher)
    done = []
    if WIN:
        import winreg
        cpath, fpath = os.path.join(dest, "chrome.json"), os.path.join(dest, "firefox.json")
        write_json(cpath, chrome)
        write_json(fpath, firefox)
        for k in WIN_KEYS:
            with winreg.CreateKey(winreg.HKEY_CURRENT_USER, k + "\\NativeMessagingHosts\\" + HOST_NAME) as key:
                winreg.SetValueEx(key, "", 0, winreg.REG_SZ, cpath)
        with winreg.CreateKey(winreg.HKEY_CURRENT_USER, "Software\\Mozilla\\NativeMessagingHosts\\" + HOST_NAME) as key:
            winreg.SetValueEx(key, "", 0, winreg.REG_SZ, fpath)
        done = ["Chrome / Opera / Opera GX / Edge / Brave / Vivaldi", "Firefox"]
    else:
        if MAC:
            sup = os.path.expanduser("~/Library/Application Support")
            cdirs = [os.path.join(sup, d) for d in MAC_CHROMIUM]
            fdirs = [os.path.join(sup, "Mozilla/NativeMessagingHosts")]
        else:
            conf = os.environ.get("XDG_CONFIG_HOME") or os.path.expanduser("~/.config")
            cdirs = [os.path.join(conf, d) for d in CHROMIUM_DIRS]
            fdirs = [os.path.expanduser(d) for d in FIREFOX_DIRS]
        for d in cdirs:
            if os.path.isdir(d) or d.endswith(("google-chrome", "chromium", "opera")):
                write_json(os.path.join(d, "NativeMessagingHosts", HOST_NAME + ".json"), chrome)
                done.append(d)
        for d in fdirs:
            if os.path.isdir(os.path.dirname(d)) or d.startswith(os.path.expanduser("~/.mozilla")):
                write_json(os.path.join(d, HOST_NAME + ".json"), firefox)
                done.append(d)
    if "--from-cmd" in sys.argv:
        return
    print("\n  AniTube+ міст встановлено ✓\n")
    print("  Папка:", dest)
    for d in done:
        print("   •", d)
    print("\n  Більше нічого запускати не треба: браузер сам вмикає міст,")
    print("  коли ти дивишся аніме з увімкненим статусом Discord.\n")


def remove():
    dest = home_dir()
    if WIN:
        import winreg
        for k in WIN_KEYS + [r"Software\Mozilla"]:
            try:
                winreg.DeleteKey(winreg.HKEY_CURRENT_USER, k + "\\NativeMessagingHosts\\" + HOST_NAME)
            except OSError:
                pass
    else:
        if MAC:
            sup = os.path.expanduser("~/Library/Application Support")
            files = [os.path.join(sup, d, "NativeMessagingHosts", HOST_NAME + ".json") for d in MAC_CHROMIUM + ["Mozilla"]]
        else:
            conf = os.environ.get("XDG_CONFIG_HOME") or os.path.expanduser("~/.config")
            files = [os.path.join(conf, d, "NativeMessagingHosts", HOST_NAME + ".json") for d in CHROMIUM_DIRS]
            files += [os.path.join(os.path.expanduser(d), HOST_NAME + ".json") for d in FIREFOX_DIRS]
        for f in files:
            if os.path.exists(f):
                os.remove(f)
    shutil.rmtree(dest, ignore_errors=True)
    print("\n  AniTube+ міст видалено.\n")


def from_browser(argv):
    return any(a.startswith("chrome-extension://") or a == FIREFOX_ID or a.endswith(".json") for a in argv)


def main():
    global PRESENCE, LOG_FILE
    argv = sys.argv[1:]
    if from_browser(argv):
        os.makedirs(home_dir(), exist_ok=True)
        LOG_FILE = os.path.join(home_dir(), "bridge.log")
        PRESENCE = Presence()
        return native_loop()
    if "--server" in argv:
        PRESENCE = Presence()
        return serve_http()
    try:
        remove() if "--remove" in argv else install()
    except Exception as e:
        print("\n  Помилка:", e, "\n")
        if "--from-cmd" in argv:
            sys.exit(1)
    if WIN and "--from-cmd" not in argv and sys.stdin and sys.stdin.isatty():
        input("  Натисни Enter, щоб закрити…")


if __name__ == "__main__":
    main()
