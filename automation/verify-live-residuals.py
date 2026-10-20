#!/usr/bin/env python3
"""Read-only post-deployment verification: exact bare URLs, XML semantics, portrait.
Does not authenticate, upload, publish, purge caches or change any database.
"""
import base64,datetime,io,json,re,sys,urllib.request,urllib.error
from pathlib import Path
from defusedxml import ElementTree as ET
from PIL import Image
ORIGIN='https://technogalaxy.tech';ROOT=Path(__file__).resolve().parents[1]
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(NoRedirect)
def get(url):
    try:
        with opener.open(urllib.request.Request(url,headers={'User-Agent':'TechnoGalaxy-readonly-verification','Cache-Control':'no-cache'}),timeout=25) as r:return r.status,r.headers,r.read()
    except urllib.error.HTTPError as e:return e.code,e.headers,e.read()
def instant(v):return datetime.datetime.fromisoformat(v.replace('Z','+00:00'))
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','n':'http://www.google.com/schemas/sitemap-news/0.9'}
index=json.loads((ROOT/'assets/news-index.json').read_text())
for i in range(10):
    before=datetime.datetime.now(datetime.timezone.utc);status,headers,body=get(ORIGIN+'/news-sitemap.xml');after=datetime.datetime.now(datetime.timezone.utc)
    print(f'Bare News sitemap {i+1}/10: HTTP {status}, release={headers.get("X-TG-Residual-Release")}')
    assert status==200 and headers.get('X-TG-Residual-Release')=='v2.5','Wrong status or old Worker deployment/cache'
    assert headers.get('X-TG-News-Catalog')!='degraded-empty','Upstream catalog unavailable; empty degraded XML is not a completeness pass'
    # Expat omits unused namespace declarations in the parsed tree, so verify the declaration too.
    assert b'xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"' in body
    root=ET.fromstring(body);assert root.tag=='{'+ns['s']+'}urlset'
    got=set()
    for u in root.findall('s:url',ns):
        loc=u.findtext('s:loc',namespaces=ns);news=u.find('n:news',ns);assert news is not None
        assert news.findtext('n:publication/n:name',namespaces=ns)=='TechnoGalaxy'
        assert news.findtext('n:publication/n:language',namespaces=ns)=='en'
        title=news.findtext('n:title',namespaces=ns);published=news.findtext('n:publication_date',namespaces=ns)
        assert title and published and loc.startswith(ORIGIN+'/blogposts/')
        t=instant(published);assert before-datetime.timedelta(hours=48)<t<=after
        got.add((loc,title,published))
    # Allow a few seconds at the rolling cutoff; require all unambiguously recent catalog entries.
    expected={(p['url'],p['title'],p['datePublished']) for p in index if before-datetime.timedelta(hours=48)+datetime.timedelta(seconds=5)<instant(p['datePublished'])<=before}
    assert expected<=got,'Recent source catalog entries are missing; fetch current main before verification'
    assert len(got)<=1000
for p in ['/topics','/topics/']:
    status,h,b=get(ORIGIN+p);print(p,status,h.get('Location'));assert status==301 and h.get('Location')==ORIGIN+'/articles/#topics'
status,h,b=get(ORIGIN+'/topics/ai/');assert status==200,'Individual topic archive changed'
status,h,b=get(ORIGIN+'/muser_faw/');assert h.get('X-TG-Desk-Release')=='v2.5','Private desk not on this release (404 without invitation is normal)'
status,h,b=get(ORIGIN+'/author/hriduan-omor-siam/');assert status==200
profile=json.loads((ROOT/'src/author.json').read_text())
if profile.get('image'):
    m=re.search(rb'src="data:image/jpeg;base64,([A-Za-z0-9+/=]+)" data-author-image-path="([^"]+)"',b);assert m,'New inline portrait not deployed'
    im=Image.open(io.BytesIO(base64.b64decode(m[1])));im.verify()
    status,h,image=get(ORIGIN+'/'+m[2].decode());assert status==200,'Canonical portrait URL is not public'
    im=Image.open(io.BytesIO(image));im.verify()
print('PASS: 10/10 bare News requests, XML fields/window/completeness, real 301, desk marker and public portrait. Authenticated C/D/E still require desk UI checks.')
