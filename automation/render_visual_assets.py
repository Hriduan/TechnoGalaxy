"""Optional rebuild of editable SVG artwork; pip install pillow playwright. Not used by production build."""
from pathlib import Path
import io,argparse
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',required=True,help='Path to a Chromium executable');a=p.parse_args()
r=Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1600,'height':900})
 for f in r.glob('blogposts/*/images/*.svg'):
  page.goto(f.as_uri());page.wait_for_function('document.fonts.status === "loaded"');im=Image.open(io.BytesIO(page.screenshot())).convert('RGB');im.save(f.with_suffix('.webp'),'WEBP',quality=93,method=6)
  if f.name=='cover.svg':
   im.thumbnail((800,450));im.save(f.with_name('cover-thumb.webp'),'WEBP',quality=91,method=6)
 b.close()
print('Rendered cover and diagram WebPs. Run npm run build && npm run check afterwards.')
