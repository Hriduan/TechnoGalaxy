#!/usr/bin/env python3
"""Read-only post-deployment verification; no sign-in, writes or publication."""
import argparse,datetime,json,pathlib,re,sys,urllib.request,urllib.error,xml.etree.ElementTree as ET
from html.parser import HTMLParser
ROOT=pathlib.Path(__file__).resolve().parents[1];ORIGIN='https://technogalaxy.tech'
NS={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','n':'http://www.google.com/schemas/sitemap-news/0.9'}
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__();self.can=[];self.desc=[];self.title='';self.schemas=[];self.robots=[];self._title=False;self._json=False;self._data='';self.feed(text)
 def handle_starttag(self,t,a):
  a=dict(a)
  if t=='link' and a.get('rel')=='canonical':self.can.append(a.get('href'))
  if t=='meta' and a.get('name')=='description':self.desc.append(a.get('content'))
  if t=='meta' and a.get('name')=='robots':self.robots.append(a.get('content'))
  if t=='title':self._title=True
  if t=='script' and a.get('type')=='application/ld+json':self._json=True;self._data=''
 def handle_data(self,d):
  if self._title:self.title+=d
  if self._json:self._data+=d
 def handle_endtag(self,t):
  if t=='title':self._title=False
  if t=='script' and self._json:self.schemas.append(json.loads(self._data));self._json=False

def instant(t):
 d=datetime.datetime.fromisoformat(t.replace('Z','+00:00'));assert d.tzinfo,'Missing timezone';return d

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--output',type=pathlib.Path);args=ap.parse_args();results=[];cache={};opener=urllib.request.build_opener(NoRedirect)
 def get(url):
  if url in cache:return cache[url]
  req=urllib.request.Request(url,headers={'User-Agent':'TechnoGalaxy-v22-Verification','Cache-Control':'no-cache'})
  try:r=opener.open(req,timeout=30)
  except urllib.error.HTTPError as e:r=e
  with r:v=(r.code,dict((k.lower(),v) for k,v in r.headers.items()),r.read().decode())
  cache[url]=v;return v
 def check(name,fn):
  try:detail=fn();state='PASS'
  except Exception as e:detail=str(e);state='FAIL'
  results.append({'check':name,'status':state,'detail':detail});print(state+': '+name+' — '+str(detail))
 def news():
  status,h,text=get(ORIGIN+'/news-sitemap.xml');assert status==200,f'HTTP {status}';assert h.get('x-tg-news')=='rolling-48h-v2','Worker v2 route missing';assert h.get('x-tg-news-catalog')=='repository','DEGRADED catalog; check Worker GitHub token access, repository, branch and API status'
  t=ET.fromstring(text);assert t.tag=='{'+NS['s']+'}urlset';now=datetime.datetime.now(datetime.timezone.utc);rows=t.findall('s:url',NS);assert len(rows)<=1000
  for row in rows:
   n=row.find('n:news',NS);dt=instant(n.findtext('n:publication_date',namespaces=NS));assert now-datetime.timedelta(hours=48)<dt<=now
   assert n.findtext('n:publication/n:name',namespaces=NS)=='TechnoGalaxy';assert n.findtext('n:publication/n:language',namespaces=NS)=='en';assert n.findtext('n:title',namespaces=NS)
   url=row.findtext('s:loc',namespaces=NS);st,_,html=get(url);assert st==200,url;data=next(x for x in Page(html).schemas if x.get('@type')=='NewsArticle');assert instant(data['datePublished'])==dt
  # Completeness uses current deployed public catalog, not stale ZIP article inventory.
  st,_,catalog=get(ORIGIN+'/assets/news-index.json');assert st==200;expected={x['url'] for x in json.loads(catalog) if now-datetime.timedelta(hours=48)<instant(x['datePublished'])<=now};actual={r.findtext('s:loc',namespaces=NS) for r in rows};assert actual==expected,'News index/deployed page mismatch; wait for Pages build, then recheck'
  return f'HTTP 200; valid XML; {len(rows)} current articles; healthy source catalog'
 check('1. Rolling News sitemap',news)
 def redirect():
  s,h,_=get(ORIGIN+'/topics/');assert s==301,f'HTTP {s}';assert h.get('location')==ORIGIN+'/articles/#topics',h.get('location');return 'HTTP 301; exact Location'
 check('2. Topics redirect',redirect)
 def author():
  st,_,h=get(ORIGIN+'/author/hriduan-omor-siam/');assert st==200;p=Page(h);a=next(x for x in p.schemas if x.get('@type')=='Person');assert a['name']=='Hriduan Omor Siam';assert a['jobTitle']=='CEO and Founder';assert a['worksFor']['name']=='TechnoGalaxy';assert len(a['knowsAbout'])==4
  for text in ['GameVerse','Role &amp; ventures','The mission','Dhaka, Bangladesh','Digital portfolio']:assert text in h,text
  return 'Visible requested facts; Person fields and four knowsAbout topics'
 check('6. Author page',author)
 def seo():
  st,_,xml=get(ORIGIN+'/sitemap.xml');assert st==200;t=ET.fromstring(xml);urls=[r.text for r in t.findall('s:url/s:loc',NS)];titles={};descs={};count=0
  for url in urls:
   st,_,h=get(url);assert st==200,(url,st);p=Page(h);assert p.can==[url],(url,p.can);assert p.title and p.title not in titles,('duplicate title',url);titles[p.title]=url;assert len(p.desc)==1 and p.desc[0] not in descs,('duplicate description',url);descs[p.desc[0]]=url
   data=next((s for s in p.schemas if s.get('@type')=='NewsArticle'),None)
   if data:
    count+=1;assert data['author']['@type']=='Person';assert p.robots==['max-image-preview:large, max-snippet:-1, max-video-preview:-1'];assert any(s.get('@type')=='BreadcrumbList' for s in p.schemas);assert instant(data['dateModified'])>=instant(data['datePublished'])
    # Every source date/URL supplied with this update must remain original.
    for f in (ROOT/'blogposts').glob('*/article.json'):
     source=json.loads(f.read_text())
     if ORIGIN+'/blogposts/'+source.get('publicSlug',source['slug'])+'/'==url:assert data['datePublished']==source['datePublished'],'Original publication date changed: '+url
  st,_,catalog=get(ORIGIN+'/assets/news-index.json');assert st==200;published={x['url'] for x in json.loads(catalog)};assert {u for u in urls if '/blogposts/' in u}==published
  assert ORIGIN+'/author/hriduan-omor-siam/' in urls
  return f'{len(urls)} live canonical pages; {count} articles; unique metadata, BreadcrumbList, dates, robots and sitemap completeness'
 check('8. Public SEO and regression audit',seo)
 for name in ['3. New/Update editor labels and confirmation','4. Authenticated article edit and admin modification date','5. Editable and persistently clearable author fields','7. GitHub README image rendering']:
  results.append({'check':name,'status':'MANUAL','detail':'Requires authenticated operator verification; this read-only script never edits or publishes.'});print('MANUAL: '+name)
 if args.output:args.output.write_text(json.dumps(results,indent=2)+'\n')
 return 1 if any(r['status']=='FAIL' for r in results) else 0
if __name__=='__main__':sys.exit(main())
