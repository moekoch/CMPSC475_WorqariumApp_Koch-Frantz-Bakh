"""Render an SVG from scripts/art/out to a JPG with headless Chrome or Edge.

Run:  python scripts/art/render.py libraryPortrait assets/images/backgrounds/libraryPortrait.jpg
"""
import os
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
BROWSERS = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]


def render(name, target, width=900, height=1800):
    svg = os.path.join(HERE, 'out', f'{name}.svg')
    browser = next((b for b in BROWSERS if os.path.exists(b)), None)
    if not browser:
        raise SystemExit('No Chrome or Edge found to render with.')
    with tempfile.TemporaryDirectory() as tmp:
        page, png = os.path.join(tmp, 'page.html'), os.path.join(tmp, 'shot.png')
        with open(svg, encoding='utf-8') as f:
            art = f.read()
        with open(page, 'w', encoding='utf-8') as f:
            f.write(f'<!doctype html><html><body style="margin:0;overflow:hidden">{art}</body></html>')
        subprocess.run([browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                        f'--window-size={width},{height}', f'--screenshot={png}', 'file:///' + page.replace('\\', '/')],
                       check=True, capture_output=True, timeout=120)
        image = Image.open(png).convert('RGB')
        if image.size != (width, height):
            image = image.crop((0, 0, width, height))
        image.save(target, quality=90, optimize=True, progressive=True)
    print(target, image.size, os.path.getsize(target) // 1024, 'KB')


if __name__ == '__main__':
    render(sys.argv[1], sys.argv[2])
