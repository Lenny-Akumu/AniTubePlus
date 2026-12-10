import json, mimetypes, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
EXT = ROOT / "src"
MOCK = ROOT / "tests/mock"
OUT = ROOT / "shots"; OUT.mkdir(exist_ok=True)
CSS = (EXT / "content/content.css").read_text()
JS = (EXT / "content/content.js").read_text()

def shim(settings):
    return """
(() => {
  const store = %s; const ls = [];
  const local = {
    get: async d => ({...(d||{}), ...store}),
    set: async p => { const ch = {}; for (const k in p) { ch[k] = {oldValue: store[k], newValue: p[k]}; store[k] = p[k]; } ls.forEach(f => f(ch, 'local')); }
  };
  window.browser = { storage: { local, onChanged: { addListener: f => ls.push(f) } } };
})();""" % json.dumps(settings)

def serve(route):
    url = route.request.url.split("anitube.in.ua", 1)[1].split("?")[0]
    f = MOCK / (url.lstrip("/") or "index.html")
    if not f.is_file():
        f = MOCK / "index.html"
    route.fulfill(body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or "text/html")

def page_shot(b, name, settings, w=1440, h=900, full_h=None, raw=False):
    ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
    ctx.route("https://anitube.in.ua/**", serve)
    if not raw:
        ctx.add_init_script(shim(settings) + "\nconst __s=document.createElement('style');__s.textContent=%s;(function a(){document.documentElement?document.documentElement.appendChild(__s):setTimeout(a,0)})();\n" % json.dumps(CSS) + JS)
    pg = ctx.new_page()
    pg.on("console", lambda m: print("  console:", m.text))
    pg.on("pageerror", lambda e: print("  ERROR:", e))
    pg.goto("https://anitube.in.ua/")
    pg.wait_for_timeout(700)
    clip_h = full_h or h
    pg.set_viewport_size({"width": w, "height": max(h, clip_h)})
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / f"{name}.png"), clip={"x": 0, "y": 0, "width": w, "height": clip_h})
    ctx.close()

def popup_shot(b, name, settings, hash=""):
    ctx = b.new_context(viewport={"width": 360, "height": 600}, device_scale_factor=2)
    ctx.add_init_script(shim(settings))
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: print("  ERROR:", e))
    pg.goto((EXT / "popup/popup.html").as_uri() + hash)
    pg.wait_for_timeout(300)
    print("  popup height", pg.evaluate("document.body.scrollHeight"))
    pg.screenshot(path=str(OUT / f"{name}.png"), full_page=True)
    ctx.close()

if __name__ == "__main__":
    base = {"enabled": True, "theme": "midnight", "accent": "", "layout": "grid", "pos": "right", "showSeason": True, "showSidebar": True, "compact": False, "sticky": True}
    with sync_playwright() as p:
        b = p.chromium.launch()
        which = sys.argv[1:] or ["all"]
        if "all" in which or "before" in which:
            page_shot(b, "00-before", base, raw=True, full_h=1500)
        for t in ["midnight", "light", "sakura", "amoled"]:
            if "all" in which or t in which:
                page_shot(b, f"theme-{t}", {**base, "theme": t}, full_h=1500)
        if "all" in which or "list" in which:
            page_shot(b, "layout-list-midnight", {**base, "layout": "list"}, full_h=1300)
        if "all" in which or "popup" in which:
            popup_shot(b, "popup-midnight", base)
            popup_shot(b, "popup-light", {**base, "theme": "light"})
            popup_shot(b, "popup-sakura-custom", {**base, "theme": "sakura", "accent": "#fbbf24", "layout": "list", "compact": True})
        for pos, theme in [("table", "midnight"), ("table", "light")]:
            if "pos" in which or pos in which:
                page_shot(b, f"pos-{pos}-{theme}", {**base, "pos": pos, "theme": theme}, full_h=1700)
        if "pos" in which or "popup2" in which:
            popup_shot(b, "popup4-layout", {**base, "pos": "table"}, "#layout")
            popup_shot(b, "popup3-opts", {**base, "pos": "duo", "theme": "sakura"}, "#opts")
            popup_shot(b, "popup3-look", {**base, "theme": "light"}, "#look")
        if "nav" in which:
            for name, extra in [
                ("nav-top-island", {"nav": "top", "island": True}),
                ("nav-top-compact", {"nav": "top", "navCompact": True}),
                ("nav-bottom-island", {"nav": "bottom", "island": True, "theme": "sakura"}),
                ("nav-left", {"nav": "left"}),
                ("nav-left-island-compact", {"nav": "left", "island": True, "navCompact": True, "theme": "amoled"}),
                ("nav-right-island", {"nav": "right", "island": True, "theme": "light"}),
                ("nav-right-compact", {"nav": "right", "navCompact": True}),
            ]:
                page_shot(b, name, {**base, **extra}, full_h=1000)
            popup_shot(b, "popup5-look", {**base, "nav": "left", "island": True, "navCompact": True}, "#look")
        if "all" in which or "mobile" in which:
            page_shot(b, "mobile-midnight", base, w=390, h=844, full_h=1700)
        b.close()
    print("done")
