#!/usr/bin/env python3
import json,time,urllib.request,xml.etree.ElementTree as ET
ORIGIN='https://technogalaxy.tech'; NS={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','n':'http://www.google.com/schemas/sitemap-news/0.9'}
def fetch(url):
 req=urllib.request.Request(url,headers={'User-Agent':'TechnoGalaxy-Live-Verification/1.0','Cache-Control':'no-cache'})
 with urllib.request.urlopen(req,timeout=20) as r:return r.status,dict(r.headers),r.read()
seen=[]
for i in range(10):
 status,h,body=fetch(ORIGIN+'/news-sitemap.xml');assert status==200;assert 'xml' in h.get('Content-Type','').lower();assert h.get('X-TG-News')=='rolling-48h-v3'
 root=ET.fromstring(body);rows=[];now=time.time()
 for u in root.findall('s:url',NS):
  loc=u.findtext('s:loc',namespaces=NS);published=u.findtext('n:news/n:publication_date',namespaces=NS);name=u.findtext('n:news/n:publication/n:name',namespaces=NS)
  assert loc and published and name=='TechnoGalaxy'
  from datetime import datetime
  p=datetime.fromisoformat(published.replace('Z','+00:00')).timestamp();assert now-48*3600 < p <= now+60,(loc,published);rows.append((loc,published,p))
 assert rows==sorted(rows,key=lambda x:x[2],reverse=True);seen.append(rows);print(i+1,status,len(rows),h.get('X-TG-News-Catalog'))
assert all(x==seen[0] for x in seen),'Canonical responses differed during the 10-request run'
status,h,body=fetch(ORIGIN+'/api/ad-policy');policy=json.loads(body);assert status==200 and isinstance(policy.get('enabled'),bool) and isinstance(policy.get('revision'),int);print('ads policy',policy)
print('PASS: 10 canonical News sitemap responses and public ad policy endpoint verified.')
