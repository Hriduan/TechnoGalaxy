#!/usr/bin/env python3
import json,re,sys
from pathlib import Path
from urllib.parse import urlparse,unquote
from bs4 import BeautifulSoup
from defusedxml import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'dist';errors=[];count=0
for p in OUT.rglob('*.html'):
 count+=1;soup=BeautifulSoup(p.read_text(),'html.parser')
 for field in ['title','meta[name="description"]','link[rel="canonical"]','main','header','footer','script[type="application/ld+json"]']:
  if not soup.select_one(field):errors.append(f'{p.relative_to(OUT)}: missing {field}')
 if len(soup.select('h1'))!=1:errors.append(f'{p.relative_to(OUT)}: expected one h1')
 for node in soup.select('[href],[src]'):
  url=node.get('href') or node.get('src')
  if not url or url.startswith(('#','http:','https:','mailto:','data:')):continue
  parsed=urlparse(url);path=unquote(parsed.path)
  if path.startswith('/'):
   # Root 404 uses the configured project prefix; normalize it to artifact root.
   prefix=urlparse(json.loads((ROOT/'src/config.json').read_text())['siteUrl']).path.rstrip('/')
   if path.startswith(prefix+'/'):path=path[len(prefix)+1:]
   dest=OUT/path.lstrip('/')
  else:dest=p.parent/path
  if dest.is_dir():dest=dest/'index.html'
  if not dest.exists():errors.append(f'{p.relative_to(OUT)}: missing local asset/link {url}')
 for script in soup.select('script[type="application/ld+json"]'):
  try:json.loads(script.string or script.text)
  except ValueError:errors.append(f'{p}: invalid JSON-LD')
 for img in soup.select('img'):
  if not img.has_attr('alt') or not img.get('width') or not img.get('height'):errors.append(f'{p}: image needs alt and reserved dimensions')
 for a in soup.select('a[target="_blank"]'):
  if 'noopener' not in a.get('rel',[]):errors.append(f'{p}: external link lacks noopener')
for name in ['feed.xml','sitemap.xml']:
 try:ET.parse(OUT/name)
 except Exception:errors.append(f'{name}: invalid XML')
for private in ['src','automation','drafts','.github','article.json']:
 if any(p.name==private for p in OUT.rglob('*')):errors.append('Authoring files leaked: '+private)
public=(OUT/'assets/js/public-data.js').read_text()
if any(secret in public for secret in ['OPENAI_API_KEY','Bearer sk-','sourceHashes','humanReviewed']):errors.append('Private workflow metadata leaked into client index')
if errors:print('\n'.join(errors));sys.exit(1)
print(f'PASS: {count} HTML pages, local links/assets, headings, image dimensions, metadata, JSON-LD, RSS, sitemap and public-index boundary.')
