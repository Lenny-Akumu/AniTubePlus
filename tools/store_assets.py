import base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).resolve().parent))
import shoot
from shoot import ROOT, EXT, page_shot, shim

OUT = ROOT / "store/assets"; OUT.mkdir(parents=True, exist_ok=True)
shoot.OUT = OUT
ICON = base64.b64encode((EXT / "icons/icon128.png").read_bytes()).decode()
BASE = {"enabled": True, "theme": "midnight", "accent": "", "layout": "grid", "pos": "right", "showSeason": True, "showSidebar": True, "compact": False, "sticky": True}

SHOTS = [
    ("1-midnight", {}),
    ("2-light", {"theme": "light"}),
    ("3-sakura-list", {"theme": "sakura", "layout": "list"}),
    ("4-amoled-nav-left", {"theme": "amoled", "nav": "left", "island": True}),
    ("5-table", {"pos": "table"}),
]

def promo(b, name, w, h, big):
    html = f"""<body style="margin:0;width:{w}px;height:{h}px;display:flex;align-items:center;justify-content:center;gap:{28 if big else 18}px;
background:radial-gradient(120% 140% at 0% 0%,#0e7490 0%,#06121c 60%);font-family:system-ui,sans-serif;color:#fff">
<img src="data:image/png;base64,{ICON}" width="{150 if big else 84}">
<div><div style="font-size:{84 if big else 46}px;font-weight:800;letter-spacing:-1px">AniTube+</div>
<div style="font-size:{30 if big else 17}px;opacity:.8;margin-top:6px">Сучасний дизайн для AniTube</div></div></body>"""
    ctx = b.new_context(viewport={"width": w, "height": h}); pg = ctx.new_page()
    pg.set_content(html); pg.screenshot(path=str(OUT / f"{name}.png")); ctx.close()

def popup_frame(b):
    ctx = b.new_context(viewport={"width": 360, "height": 600}, device_scale_factor=2)
    ctx.add_init_script(shim(BASE)); pg = ctx.new_page()
    pg.goto((EXT / "popup/popup.html").as_uri()); pg.wait_for_timeout(300)
    png = base64.b64encode(pg.screenshot()).decode(); ctx.close()
    ctx = b.new_context(viewport={"width": 1280, "height": 800}); pg = ctx.new_page()
    pg.set_content(f"""<body style="margin:0;height:800px;display:flex;align-items:center;justify-content:center;gap:70px;background:radial-gradient(120% 140% at 0% 0%,#0e7490,#06121c 65%);font-family:system-ui;color:#fff">
<div style="max-width:480px"><div style="font-size:54px;font-weight:800;letter-spacing:-1px">Усе під рукою</div><div style="font-size:24px;opacity:.8;margin-top:14px">Теми, акценти, розкладки, меню з будь-якого боку та статус у Discord. Налаштування в один клік.</div></div>
<img src="data:image/png;base64,{png}" height="640" style="border-radius:16px;box-shadow:0 30px 80px #000a"></body>""")
    pg.screenshot(path=str(OUT / "6-popup.png")); ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args=["--no-sandbox"])
    for name, extra in SHOTS:
        page_shot(b, name, {**BASE, **extra}, w=1280, h=800)
    popup_frame(b)
    promo(b, "promo-small-440x280", 440, 280, False)
    promo(b, "promo-marquee-1400x560", 1400, 560, True)
    b.close()
print(sorted(x.name for x in OUT.iterdir()))
