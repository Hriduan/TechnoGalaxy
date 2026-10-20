#!/usr/bin/env python3
"""Read-only local/live verification. Does not publish articles or change configuration."""
import argparse,datetime,hashlib,json,pathlib,re,sys,urllib.request,urllib.error,xml.etree.ElementTree as ET
from html.parser import HTMLParser
from html import unescape
ROOT=pathlib.Path(__file__).resolve().parents[1]
ORIGIN='https://technogalaxy.tech'
AUTHOR=ORIGIN+'/author/hriduan-omor-siam/'
NS={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','n':'http://www.google.com/schemas/sitemap-news/0.9'}
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__(convert_charrefs=True);self.robots=[];self.schemas=[];self.canonical=None;self._json=False;self._data='';self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='meta' and a.get('name','').lower()=='robots':self.robots.append(a.get('content',''))
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href')
  if tag=='script' and a.get('type')=='application/ld+json':self._json=True;self._data=''
 def handle_data(self,data):
  if self._json:self._data+=data
 def handle_endtag(self,tag):
  if tag=='script' and self._json:self.schemas.append(json.loads(self._data));self._json=False

def digest(schema):
 value={k:v for k,v in schema.items() if k not in ['@type','author']}
 return hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def instant(s):return datetime.datetime.fromisoformat(s.replace('Z','+00:00'))
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--base',default=ORIGIN);ap.add_argument('--all',action='store_true',help='Fetch every pre-update HTML route and check robots/canonical URLs');ap.add_argument('--new-url',help='A real article first published after deployment');ap.add_argument('--old-url',help='An existing article URL');ap.add_argument('--deployed-after',help='ISO 8601 timestamp after successful deployment; required with --new-url');ap.add_argument('--robots-before',type=pathlib.Path);ap.add_argument('--output',type=pathlib.Path);args=ap.parse_args()
 results=[];cache={}
 def check(name,fn):
  try:detail=fn();results.append({'check':name,'status':'PASS','detail':detail});print('PASS:',name,detail or '')
  except Exception as e:results.append({'check':name,'status':'FAIL','detail':str(e)});print('FAIL:',name,str(e))
 def get(url):
  if url in cache:return cache[url]
  requesturl=args.base.rstrip('/')+url.removeprefix(ORIGIN) if url.startswith(ORIGIN) else url
  req=urllib.request.Request(requesturl,headers={'User-Agent':'TechnoGalaxy-Readiness-Verification/1.0','Cache-Control':'no-cache'})
  with urllib.request.urlopen(req,timeout=30) as r:
   assert r.status==200,f'{requesturl}: HTTP {r.status}';value=(r.read().decode('utf-8'),dict(r.headers));cache[url]=value;return value
 baseline=json.loads((ROOT/'automation/readiness-baseline.json').read_text());profile=json.loads((ROOT/'src/author.json').read_text());now=datetime.datetime.now(datetime.timezone.utc)
 def article(url,old=False):
  text,_=get(url);p=Page(text);assert len(p.robots)==1,f'{len(p.robots)} robots tags';assert p.robots[0]=='max-image-preview:large, max-snippet:-1, max-video-preview:-1',p.robots
  schema=next(x for x in p.schemas if x.get('@type')=='NewsArticle')
  sources=[json.loads(f.read_text()) for f in (ROOT/'blogposts').glob('*/article.json')];source=next((s for s in sources if ORIGIN+'/blogposts/'+s.get('publicSlug',s['slug'])+'/'==url),{})
  byline=source.get('byline') or {};name=byline.get('name') or profile['name'];organization=byline.get('organization') or profile.get('organizationName','TechnoGalaxy')
  expected={'@type':'Person','name':name}
  if name==profile['name']:expected['url']=AUTHOR
  if byline.get('organization') or organization!='TechnoGalaxy':expected['affiliation']={'@type':'Organization','name':organization}
  assert schema['author']==expected;assert p.canonical==url
  images=schema['image'] if isinstance(schema['image'],list) else [schema['image']];assert images and all(x.startswith('https://') for x in images);assert images[0] in text
  for key in ['datePublished','dateModified']:assert instant(schema[key]).tzinfo is not None,f'{key}: timezone absent'
  if name==profile['name']:assert re.search(r'<a[^>]+rel="author"[^>]+href="[^"]*author/hriduan-omor-siam/"',text),'Linked byline absent'
  if url in baseline['articles']:assert digest(schema)==baseline['articles'][url]['schemaHash'],'An existing non-author schema field changed'
  return url
 old=args.old_url or sorted(baseline['articles'],key=lambda u:baseline['articles'][u]['published'])[0]
 check('OLD article: robots, NewsArticle, Person, cover, dates, stable fields',lambda:article(old,True))
 if args.new_url:
  def new_article():
   assert args.deployed_after,'Supply --deployed-after with the successful deployment timestamp'
   result=article(args.new_url);html,_=get(args.new_url);schema=next(x for x in Page(html).schemas if x.get('@type')=='NewsArticle');assert instant(schema['datePublished'])>=instant(args.deployed_after),'Article was published before the deployment cutoff';return result
  check('NEW article after deployment',new_article)
 else:results.append({'check':'NEW live article after deployment','status':'PENDING','detail':'Supply --new-url after publishing a real article through the normal admin workflow.'});print('PENDING: no real post-deployment article URL supplied; no test article was published.')
 def news():
  text,headers=get(ORIGIN+'/news-sitemap.xml');
  if args.base.startswith('https://'):assert {k.lower():v for k,v in headers.items()}.get('x-tg-news')=='rolling-48h-v1','Dynamic Worker not serving this sitemap; deploy Worker and check routes/cache rules'
  tree=ET.fromstring(text);assert tree.tag=='{'+NS['s']+'}urlset'
  urls=tree.findall('s:url',NS);assert len(urls)<=1000
  for row in urls:
   dt=instant(row.findtext('n:news/n:publication_date',namespaces=NS));assert dt.tzinfo is not None;assert now-datetime.timedelta(hours=48)<dt<=now,(dt,now)
   assert row.findtext('n:news/n:publication/n:name',namespaces=NS)=='TechnoGalaxy';assert row.findtext('n:news/n:publication/n:language',namespaces=NS)=='en';assert row.findtext('n:news/n:title',namespaces=NS)
   url=row.findtext('s:loc',namespaces=NS);html,_=get(url);schema=next(x for x in Page(html).schemas if x.get('@type')=='NewsArticle');assert instant(schema['datePublished'])==dt;assert schema['headline']==row.findtext('n:news/n:title',namespaces=NS)
  return f'HTTP 200; valid namespaced XML; {len(urls)} articles within 48h (empty is valid)'
 check('News sitemap',news)
 def author():
  html,_=get(AUTHOR);p=Page(html);assert profile['bio'] in unescape(html);assert 'class="section author-articles"' in html;schema=next(x for x in p.schemas if x.get('@type')=='Person');assert schema['url']==AUTHOR;assert schema['name']==profile['name'];assert schema['sameAs']==profile['sameAs'];assert 'author-monogram' in html
  return 'HTTP 200; exact configured bio, article list, TG monogram and Person schema'
 check('Author page',author)
 def sitemap():
  xml,_=get(ORIGIN+'/sitemap.xml');t=ET.fromstring(xml);urls=[x.text for x in t.findall('s:url/s:loc',NS)];assert AUTHOR in urls
  return f'Author URL present; {len(urls)} sitemap entries'
 check('Standard sitemap retained and expanded',sitemap)
 def robots():
  text,_=get(ORIGIN+'/robots.txt');assert 'Sitemap: '+ORIGIN+'/sitemap.xml' in text;assert 'Sitemap: '+ORIGIN+'/news-sitemap.xml' in text;assert '.xmld' not in text
  prior=args.robots_before.read_text() if args.robots_before else (ROOT/'src/robots.txt').read_text()
  for line in prior.splitlines():assert line in text.splitlines(),'Pre-existing robots line absent: '+line
  return 'Both Sitemap lines; all captured pre-existing lines retained'+(' including live edge rules' if args.robots_before else ' (source rules; use --robots-before to include Cloudflare edge rules)')
 check('robots.txt',robots)
 if args.all:
  def allroutes():
   for path,canonical in baseline['htmlRoutes'].items():
    text,_=get(ORIGIN+'/'+path);p=Page(text);assert len(p.robots)<=1,f'{path}: duplicate robots';assert p.canonical==canonical,f'{path}: canonical changed'
   for url in baseline['articles']:article(url,True)
   return f"{len(baseline['htmlRoutes'])} existing HTML paths kept; no duplicate robots; all {len(baseline['articles'])} old article schema payloads preserved except requested type/author"
  check('Existing URL and robots sweep',allroutes)
 if args.output:args.output.write_text(json.dumps({'base':args.base,'checkedAt':now.isoformat(),'results':results},ensure_ascii=False,indent=2)+'\n')
 return 1 if any(x['status']=='FAIL' for x in results) else (2 if args.base.startswith('https://') and not args.new_url else 0)
if __name__=='__main__':sys.exit(main())
