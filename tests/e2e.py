"""Повний прогін у Chromium: моки сайту, iframe-плеєр, native-міст, фейковий Discord, popup.
python tests/e2e.py   (потрібні playwright + chromium: pip install playwright && playwright install chromium)"""
import json, mimetypes, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import shoot  # noqa: E402

EID = "cfamphkneajpcfjbgeacdilamhehkkbf"
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)


def player(route):
    f = ROOT / "tests/mock" / route.request.url.split("player.example/", 1)[1].split("?")[0]
    route.fulfill(body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or "text/html")


def main():
    subprocess.run([sys.executable, ROOT / "build.py"], check=True)
    tmp = Path(tempfile.mkdtemp())
    ext, home, xdg, ud = tmp / "ext", tmp / "home", tmp / "xdg", tmp / "profile"
    shutil.copytree(ROOT / "dist/chromium", ext)
    m = json.loads((ext / "manifest.json").read_text())
    m["host_permissions"].append("<all_urls>")
    (ext / "manifest.json").write_text(json.dumps(m))
    home.mkdir()
    subprocess.run([sys.executable, ROOT / "bridge/anitube_bridge.py"], env={**os.environ, "HOME": str(home)}, check=True, stdout=subprocess.DEVNULL)
    (ud / "NativeMessagingHosts").mkdir(parents=True)
    shutil.copy(home / ".config/chromium/NativeMessagingHosts/anitube_plus.bridge.json", ud / "NativeMessagingHosts")
    log = tmp / "discord.log"
    fake = subprocess.Popen([sys.executable, ROOT / "tests/fake_discord.py"], env={**os.environ, "FAKE_XDG": str(xdg), "FAKE_LOG": str(log)})
    time.sleep(0.5)
    ok = True
    try:
        with sync_playwright() as p:
            ctx = p.chromium.launch_persistent_context(str(ud), channel="chromium", headless=True,
                env={**os.environ, "XDG_RUNTIME_DIR": str(xdg), "HOME": str(home)},
                args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}", "--autoplay-policy=no-user-gesture-required"],
                viewport={"width": 1600, "height": 1000})
            ctx.route("https://anitube.in.ua/**", shoot.serve)
            ctx.route("https://player.example/**", player)
            pp = ctx.new_page()
            pp.goto(f"chrome-extension://{EID}/popup/popup.html")
            pp.evaluate("chrome.storage.local.set({discord:true, discordClientId:'123456789012345678'})")
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto("https://anitube.in.ua/watch.html")
            pg.wait_for_timeout(9000)
            checks = {s: pg.locator(s).count() for s in [".atp-slot-status .st-btn", ".atp-slot-together .tg-go", ".atp-fr-item", ".atp-rate", ".atp-badge.is-age", ".atp-crumbs a"]}
            print("віджети:", checks)
            pg.locator(".atp-watch-hero").screenshot(path=str(OUT / "watch-hero.png"))
            pp.bring_to_front()
            pp.set_viewport_size({"width": 360, "height": 600})
            pp.reload(); pp.wait_for_timeout(400); pp.click("[data-tab=discord]"); pp.wait_for_timeout(3000)
            pp.screenshot(path=str(OUT / "popup-discord.png"))
            h = pp.evaluate("document.documentElement.scrollHeight")
            st = pp.locator("#dcStatus").text_content()
            print("popup:", h, "px |", st)
            ctx.close()
        acts = [json.loads(l)["d"].get("args", {}).get("activity") for l in log.read_text().splitlines() if '"SET_ACTIVITY"' in l]
        print("останні активності Discord:", json.dumps([a and a.get("state") for a in acts[-3:]], ensure_ascii=False))
        ok = all(checks.values()) and h <= 600 and "Підключено" in st and acts and acts[-1] is None and not errs
        if errs:
            print("помилки сторінки:", errs)
    finally:
        fake.kill()
    print("OK ✓" if ok else "FAIL ✗")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
