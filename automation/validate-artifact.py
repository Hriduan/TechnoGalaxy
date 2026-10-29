#!/usr/bin/env python3
"""Dependency-free XML + HTML audit of the exact GitHub Pages artifact. No network requests."""
import json,re,sys
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,urljoin,unquote
from xml.etree import ElementTree as ET

ORIGIN='https://technogalaxy.tech'
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'dist'
NS={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
class Head(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.canon=[];self.robots=[];self.redirect=False;self.links=[];self.in_head=True
    def handle_endtag(self,tag):
        if tag=='head':self.in_head=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and a.get('href'):self.links.append(a['href'])
        if not self.in_head:return
        if tag=='link' and a.get('rel')=='canonical':self.canon.append(a.get('href'))
        if tag=='meta':
            if a.get('name','').lower() in ('robots','googlebot'):self.robots.append(a.get('content','').lower())
            if a.get('http-equiv','').lower()=='refresh':self.redirect=True

def check():
    errors=[]; docs={};eligible=set();links={}
    def fail(msg):errors.append(msg)
    for file in OUT.rglob('*.html'):
        rel=file.relative_to(OUT).as_posix();route='/'+rel.removesuffix('index.html')
        doc=Head();doc.feed(file.read_text());docs[route]=doc;links[route]=doc.links
        if len(doc.canon)!=1:fail(f'{rel}: expected one canonical');continue
        u=urlsplit(doc.canon[0])
        if f'{u.scheme}://{u.netloc}'!=ORIGIN or u.query or u.fragment:fail(f'{rel}: noncanonical URL {doc.canon[0]}')
        noindex=any(re.search(r'\b(noindex|none)\b',x) for x in doc.robots)
        if rel in ('404.html','404/index.html'):
            if not noindex:fail(f'{rel}: missing intentional noindex')
        elif not doc.redirect:
            if doc.canon[0]!=ORIGIN+route:fail(f'{rel}: incorrect self canonical')
            if not noindex:eligible.add(ORIGIN+route)
        # The generated canonical never depends on contact/search parameters.
        for href in doc.links:
            u=urlsplit(urljoin(ORIGIN+route,href))
            if u.hostname in ('technogalaxy.tech','www.technogalaxy.tech') and (u.scheme!='https' or u.netloc!='technogalaxy.tech'):fail(f'{rel}: redirecting internal origin {href}')
    try:
        xml=ET.parse(OUT/'sitemap.xml'); tree=xml.getroot()
        if tree.tag!='{'+NS['s']+'}urlset':fail('sitemap.xml: invalid namespace/root')
        urls=[n.findtext('s:loc',namespaces=NS) for n in tree]
        if len(urls)!=len(set(urls)):fail('sitemap.xml: duplicate URLs')
        if set(urls)!=eligible:fail(f'sitemap.xml: eligible-page mismatch; missing={sorted(eligible-set(urls))}; extra={sorted(set(urls)-eligible)}')
        if len(urls)>50000 or (OUT/'sitemap.xml').stat().st_size>50*1024*1024:fail('sitemap.xml: exceeds protocol size limits')
        for node in tree:
            url=node.findtext('s:loc',namespaces=NS);u=urlsplit(url or '')
            if f'{u.scheme}://{u.netloc}'!=ORIGIN or u.query or u.fragment or not u.path.endswith('/'):fail(f'sitemap.xml: malformed URL {url}')
            file=OUT/unquote(u.path.lstrip('/'))/'index.html'
            if not file.is_file():fail(f'sitemap.xml: missing route {url}')
            lastmod=node.findtext('s:lastmod',namespaces=NS)
            if lastmod:
                # Validate against published structured data, not the build clock.
                schemas=[json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>',file.read_text(),re.S)]
                article=next((x for x in schemas if x.get('@type')=='NewsArticle'),{})
                if lastmod!=article.get('dateModified'):fail(f'{url}: unreliable lastmod')
        news=ET.parse(OUT/'news-sitemap.xml').getroot()
        for loc in news.findall('s:url/s:loc',NS):
            if loc.text not in eligible:fail(f'news-sitemap.xml: noncanonical/unpublished article {loc.text}')
    except (ET.ParseError,OSError,ValueError) as e:fail(f'sitemap parsing: {e}');urls=[]
    robots=(OUT/'robots.txt').read_text()
    if 'Sitemap: '+ORIGIN+'/sitemap.xml' not in robots:fail('robots.txt: missing canonical sitemap')
    if (OUT/'CNAME').read_text().strip()!='technogalaxy.tech':fail('CNAME: wrong custom domain')
    if not (OUT/'.nojekyll').exists():fail('Missing .nojekyll')
    # Crawl normal HTML anchors from the homepage; queries do not create new route identities.
    visited=set();queue=['/']
    while queue:
        route=queue.pop()
        if route in visited or route not in docs:continue
        visited.add(route)
        for href in links[route]:
            u=urlsplit(urljoin(ORIGIN+route,href))
            if f'{u.scheme}://{u.netloc}'==ORIGIN and u.path in docs:queue.append(u.path)
    orphaned=sorted(url for url in eligible if urlsplit(url).path not in visited)
    if orphaned:fail('Indexable pages without an HTML discovery path: '+', '.join(orphaned))
    if errors:print('\n'.join('FAIL: '+x for x in errors));return 1
    print(f'PASS: XML namespaces, {len(urls)} unique eligible sitemap URLs, real lastmod, News subset, {len(docs)} HTML documents, canonical origins, discovery paths, CNAME and .nojekyll.')
    return 0
if __name__=='__main__':sys.exit(check())
