"""Rebuilds the PDFs and the link preview image after the text changes.

Usage: python tools/make_files.py
Needs Microsoft Edge or Google Chrome, Pillow, and an internet connection (fonts).
"""
import functools, http.server, shutil, subprocess, tempfile, threading
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BROWSER = next(p for p in (
    Path("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"),
    Path("C:/Program Files/Google/Chrome/Application/chrome.exe"),
) if p.exists())

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def serve(folder):
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_address[1]}"

tmp = tempfile.mkdtemp()
try:
    def browser(*args):
        subprocess.run([str(BROWSER), "--headless=new", "--disable-gpu", f"--user-data-dir={tmp}/profile",
                        "--virtual-time-budget=8000", *args], check=True, timeout=50, capture_output=True)
    root = serve(ROOT)
    for name in ("invitation-english", "invitation-arabic"):
        browser("--no-pdf-header-footer", f"--print-to-pdf={ROOT / 'public' / (name + '.pdf')}", f"{root}/tools/{name}.html")
    shot = Path(tmp) / "share.png"
    browser("--window-size=1200,630", "--hide-scrollbars", f"--screenshot={shot}", root + "/tools/share.html")
    with Image.open(shot) as im:
        im.convert("RGB").crop((0, 0, 1200, 630)).save(ROOT / "public/img/share.jpg", quality=90)
finally:
    shutil.rmtree(tmp, ignore_errors=True)
