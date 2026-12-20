"""Build the offline site and optional browser launcher without changing desktop assets."""
import hashlib
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PWA = ROOT / "pwa"
SITE = ROOT / "dist/site"
WEB_HEAD = """<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#17232d">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Promptly">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'self'">
    <link rel="icon" href="icons/32.png">
    <link rel="apple-touch-icon" href="icons/180.png">
    <link rel="manifest" href="manifest.webmanifest">
    <link rel="stylesheet" href="mobile.css">
    <script defer src="browser.js"></script>"""


def build_web_ui():
    for path in (ROOT / "web").iterdir():
        if path.suffix in {".js", ".css", ".woff2", ".txt", ".html"}:
            shutil.copy(path, SITE)
    for name in ("browser.js", "mobile.css", "manifest.webmanifest"):
        shutil.copy(PWA / name, SITE)
    shutil.copytree(PWA / "icons", SITE / "icons")

    # The browser adapter must be available before shared.js selects a runtime.
    marker = '<script defer src="icons.js">'
    for name in ("index.html", "quick.html"):
        path = SITE / name
        html = path.read_text(encoding="utf-8")
        if html.count(marker) != 1:
            raise ValueError(f"Expected a single script insertion point in {name}")
        path.write_text(html.replace(marker, WEB_HEAD + "\n    " + marker), encoding="utf-8")


def package_launcher():
    sources = [ROOT / "extension" / name for name in ("launcher.js", "manifest.json")]
    sources.extend(PWA / "icons" / f"{size}.png" for size in (16, 32, 48, 128))
    with zipfile.ZipFile(SITE / "Promptly-Quick-Copy.zip", "w") as archive:
        for source in sources:
            # Fixed ZIP timestamps keep the offline revision stable across builds.
            archive.writestr(zipfile.ZipInfo(source.name), source.read_bytes(),
                             compress_type=zipfile.ZIP_DEFLATED)


def write_service_worker():
    files = sorted(p.relative_to(SITE).as_posix() for p in SITE.rglob("*") if p.is_file())
    worker = (PWA / "sw.js").read_text(encoding="utf-8")
    digest = hashlib.sha256(worker.encode())
    for name in files:
        digest.update(name.encode())
        digest.update((SITE / name).read_bytes())
    revision = digest.hexdigest()[:16]
    worker = worker.replace("__REVISION__", revision).replace("__FILES__", json.dumps(files))
    (SITE / "sw.js").write_text(worker, encoding="utf-8")
    return revision


def main():
    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir(parents=True)
    build_web_ui()
    package_launcher()
    print(SITE, write_service_worker())


if __name__ == "__main__":
    main()
