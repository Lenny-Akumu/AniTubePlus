#!/usr/bin/env python3
"""Збірка: python build.py [--version 1.11.0] [--zip] [--store]  →  dist/firefox, dist/chromium, dist/release"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC, DIST, BRIDGE = ROOT / "src", ROOT / "dist", ROOT / "bridge"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--version")
    ap.add_argument("--zip", action="store_true")
    ap.add_argument("--store", action="store_true", help="для магазинів: без key у chromium-маніфесті, zip обов'язково")
    a = ap.parse_args()

    if a.version:
        for f in (ROOT / "manifests").glob("*.json"):
            m = json.loads(f.read_text(encoding="utf-8"))
            m["version"] = a.version
            f.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    shutil.rmtree(DIST, ignore_errors=True)
    for target in ("firefox", "chromium"):
        out = DIST / target
        shutil.copytree(SRC, out, ignore=shutil.ignore_patterns(".DS_Store"))
        shutil.copy(ROOT / "manifests" / f"{target}.json", out / "manifest.json")
        shutil.copy(BRIDGE / "logo-512.png", out / "setup")
        if a.store and target == "chromium":
            mf = out / "manifest.json"
            m = json.loads(mf.read_text(encoding="utf-8"))
            m.pop("key", None)
            mf.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            side = DIST / "chromium-sideload"
            shutil.copytree(SRC, side, ignore=shutil.ignore_patterns(".DS_Store"))
            shutil.copy(ROOT / "manifests" / "chromium.json", side / "manifest.json")
            shutil.copy(BRIDGE / "logo-512.png", side / "setup")
            sv = json.loads((side / "manifest.json").read_text(encoding="utf-8"))["version"]
            shutil.make_archive(str(DIST / f"AniTube-plus-{sv}-chromium-sideload"), "zip", side)
            shutil.rmtree(side)
        if a.zip or a.store:
            ver = json.loads((out / "manifest.json").read_text(encoding="utf-8"))["version"]
            shutil.make_archive(str(DIST / f"AniTube-plus-{ver}-{target}"), "zip", out)
    rel = DIST / "release"
    rel.mkdir(parents=True)
    py = sys.executable
    shutil.copy(BRIDGE / "anitube_bridge.py", rel)
    subprocess.run([py, ROOT / "tools/make_cmd.py", BRIDGE / "anitube_bridge.py", rel / "AniTube-Bridge-Setup.cmd"], check=True)
    subprocess.run([py, ROOT / "tools/make_sh.py", BRIDGE / "anitube_bridge.py", rel / "AniTube-Bridge-Setup.sh"], check=True)
    (rel / "AniTube-Bridge-Setup.sh").chmod(0o755)
    print("готово →", DIST)


if __name__ == "__main__":
    main()
