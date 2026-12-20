"""Assemble only public application assets into dist/site."""
import json, hashlib, zipfile, shutil
from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = root / "pwa"
site = root / "dist/site"
if site.exists():
    shutil.rmtree(site)
site.mkdir(parents=True)
for path in (root / "web").iterdir():
    if path.suffix in {".js", ".css", ".woff2", ".txt", ".html"}:
        shutil.copy(path, site)
for name in ("browser.js", "mobile.css", "manifest.webmanifest"):
    shutil.copy(src / name, site)
shutil.copytree(src / "icons", site / "icons")
for name in ("index.html", "quick.html"):
    path = site / name
    head = """<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#17232d">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Promptly">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'self'">
    <link rel="icon" href="icons/32.png">
    <link rel="apple-touch-icon" href="icons/180.png">
    <link rel="manifest" href="manifest.webmanifest">
    <link rel="stylesheet" href="mobile.css">
    <script defer src="browser.js"></script>"""
    path.write_text(path.read_text().replace('<script defer src="icons.js">',head+'\n    <script defer src="icons.js">'))
with zipfile.ZipFile(site / 'Promptly-Quick-Copy.zip','w',zipfile.ZIP_DEFLATED) as z:
    for source in [root/'extension'/n for n in ('launcher.js','manifest.json')]+[src/'icons'/f'{n}.png' for n in (16,32,48,128)]:
        meta=zipfile.ZipInfo(source.name)
        z.writestr(meta,source.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
files = sorted(p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file())
sw=(src/'sw.js').read_text()
digest=hashlib.sha256(sw.encode())
for f in files:
    digest.update(f.encode())
    digest.update((site/f).read_bytes())
(site/'sw.js').write_text(sw.replace('__REVISION__',digest.hexdigest()[:16]).replace('__FILES__',json.dumps(files)))
print(site, digest.hexdigest()[:16])
