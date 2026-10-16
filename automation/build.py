#!/usr/bin/env python3
"""Deterministic static build. No API keys or private workflow data are exported."""
import json,html,hashlib,shutil,os,re,math
from pathlib import Path
from datetime import datetime,timezone
from string import Template
from urllib.parse import urlparse
from xml.sax.saxutils import escape as xml
ROOT=Path(__file__).resolve().parents[1]
def esc(x): return html.escape(str(x),quote=True)
def load_config(): return json.loads((ROOT/'src/config.json').read_text())
def word_count(p):
 return len(' '.join(x['text'] for section in p['sections'] for x in section['paragraphs']).split())

def validate_post(p,bundle_dir=None):
 assert re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',p['slug']) and len(p['slug'])<=110,'Invalid slug'
 assert p['category'] in load_config()['categories'],'Unknown category'
 assert 15<=len(p['title'])<=100 and 90<=len(p['description'])<=180,'Invalid title/description'
 assert p['kind'] in ['explainer','reported-update'],'Unknown article type'
 for date in ['datePublished','dateModified']:assert datetime.fromisoformat(p[date]).tzinfo,'Timestamps require timezones'
 bundle=Path(bundle_dir) if bundle_dir else ROOT/'blogposts'/p['slug']
 prefix='blogposts/'+p['slug']+'/images/'
 def media(path):
  assert isinstance(path,str) and path.startswith(prefix) and '..' not in path and len(Path(path).parts)==4,'Image must stay inside its own article bundle'
  name=Path(path).name;file=bundle/'images'/name
  assert not file.is_symlink() and file.is_file() and file.suffix in ['.webp','.png','.jpg','.svg'],'Missing or unsafe image'
 media(p['image']);media(p['thumbnail'])
 preserved_diagram=(p.get('coverDesign')=='mint-prism-v1' and len(p.get('images',[]))==4 and all(im.get('kind')=='explanatory-diagram' for im in p['images']) and p.get('editorial',{}).get('preMintCover',{}).get('image') in [im['src'] for im in p['images']])
 assert len(p.get('images',[]))==(4 if preserved_diagram else 3),'Require one hero and three inline images; only a preserved original lead diagram may add a fourth inline image'
 seen={p['image']}
 for image in p['images']:
  media(image['src']);
  if image.get('mobileSrc'):media(image['mobileSrc'])
  if image.get('darkSrc'):media(image['darkSrc'])
  assert image['src'] not in seen,'Repeated image';seen.add(image['src'])
  assert image['alt'] and image['caption'] and 0<=image['afterSection']<len(p['sections']),'Invalid inline image placement'
 assert word_count(p)>=1500,'Body must contain at least 1500 words; navigation and FAQ do not count'
 assert word_count(p)<=5000,'Article exceeds safety limit'
 paragraphs=[x['text'].strip().lower() for section in p['sections'] for x in section['paragraphs']]
 assert len(set(paragraphs))==len(paragraphs),'Repeated paragraph'

 sources=p['sources'];assert sources and len({s['id'] for s in sources})==len(sources),'Invalid sources'
 ids={s['id'] for s in sources}
 for s in sources:assert urlparse(s['url']).scheme=='https' and urlparse(s['url']).hostname,'Sources must use HTTPS'
 assert len(p['sections'])>=3 and 2<=len(p['takeaways'])<=5,'Insufficient article structure'
 for s in p['sections']:
  assert s['heading'] and s['paragraphs'],'Empty section'
  for paragraph in s['paragraphs']:assert len(paragraph['text'])>=50 and paragraph.get('sourceIds') and set(paragraph['sourceIds'])<=ids,'Unlinked paragraph'
 for faq in p.get('faq',[]):assert faq['sourceIds'] and set(faq['sourceIds'])<=ids,'Unlinked FAQ'
 assert len(p['keywords'])<=10 and all(isinstance(k,str) and len(k)<=65 for k in p['keywords']),'Invalid keyword list'
 return p


def export_root_homepage(out):
 """Keep a root-level homepage while preserving the dist/ deployment artifact."""
 homepage=(out/'index.html').read_text()
 def relocate(match):
  attr,quote,url=match.groups()
  parsed=urlparse(url)
  if not url or url.startswith(('#','/')) or parsed.scheme or parsed.netloc:
   return match.group(0)
  # The homepage brand links stay in the main project directory.
  if attr=='href' and url in ('.','./','index.html','./index.html'):
   return match.group(0)
  path=url[2:] if url.startswith('./') else url
  return attr+'='+quote+'./dist/'+path+quote
 homepage=re.sub(r"\b(href|src)=([\"'])(.*?)\2",relocate,homepage)
 homepage=homepage.replace("window.TG_ROOT=new URL('./',location.href);",
                           "window.TG_ROOT=new URL('./dist/',location.href);")
 (ROOT/'index.html').write_text(homepage)

def main():
 cfg=load_config();origin=(os.getenv('SITE_URL') or cfg['siteUrl']).rstrip('/')
 assert urlparse(origin).scheme=='https' and urlparse(origin).hostname,'Set a valid HTTPS siteUrl'
 posts=[validate_post(json.loads(p.read_text())) for p in sorted((ROOT/'blogposts').glob('*/article.json'))]
 assert posts and len({p['slug'] for p in posts})==len(posts),'Empty or duplicate catalog'
 posts.sort(key=lambda p:(p['datePublished'],p['slug']),reverse=True)
 # Feature AI explainer on first launch; later a newly generated article leads automatically.
 generated=[p for p in posts if p.get('automation')]
 feature=generated[0] if generated else next((p for p in posts if p['category']=='ai'),posts[0])
 out=ROOT/'dist';shutil.rmtree(out,ignore_errors=True);out.mkdir()
 shutil.copytree(ROOT/'src/assets',out/'assets')
 for p in posts:
  dest=out/'blogposts'/p['slug'];dest.mkdir(parents=True)
  shutil.copytree(ROOT/'blogposts'/p['slug']/'images',dest/'images')
 media_hashes=''.join(hashlib.sha256(path.read_bytes()).hexdigest() for path in sorted((ROOT/'blogposts').glob('*/images/*')) if path.is_file())
 revision=hashlib.sha256(((ROOT/'src/pages.json').read_text()+media_hashes+(ROOT/'automation/build.py').read_text()+(ROOT/'src/assets/css/styles.css').read_text()+(ROOT/'src/assets/js/app.js').read_text()+json.dumps(posts,sort_keys=True)+json.dumps(cfg,sort_keys=True)+(ROOT/'src/templates/layout.html').read_text()).encode()).hexdigest()[:12]
 layout=Template((ROOT/'src/templates/layout.html').read_text());routes=[];cats=cfg['categories']
 def relative(route):return '../'*len([x for x in route.split('/') if x]) or './'
 def link(root,path):return root+path
 def refs(ids):return ' '+''.join(f'<a class="source-ref" href="#source-{esc(i)}" aria-label="Source {esc(i)}">[{esc(i)}]</a>' for i in ids)
 def readtime(p):return max(1,math.ceil(word_count(p)/220))
 def date(p):return datetime.fromisoformat(p['datePublished']).strftime('%d %b %Y').lstrip('0')
 def tag(p):return f'<span class="tag" style="--post-accent:{cats[p["category"]]["accent"]}">{esc(cats[p["category"]]["short"])}</span>'
 def ad(side=False):return '' if not cfg['ads']['enabled'] else f'<aside class="ad-slot{" side" if side else ""}" data-ad-placeholder aria-label="Advertisement placeholder"><strong>ADVERTISEMENT</strong><span>{"300 × 250" if side else "RESPONSIVE BANNER"} · RESERVED SPACE</span><p>No ad requests are made.</p></aside>'
 def card(p,root):
  return f'''<article class="story-card" data-story data-category="{p['category']}" data-slug="{p['slug']}"><a class="story-image" href="{root}blogposts/{p['slug']}/"><img src="{root}{p.get('thumbnail',p['image'])}" alt="{esc(p['imageAlt'])}" loading="lazy" width="688" height="384"></a><button class="save-button" data-save="{p['slug']}" aria-label="Save {esc(p['title'])}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z"/></svg></button><div class="story-copy">{tag(p)}<h3><a href="{root}blogposts/{p['slug']}/">{esc(p['title'])}</a></h3><p>{esc(p['description'])}</p><div class="meta"><time datetime="{p['datePublished']}">{date(p)}</time><span class="dot"></span><span>{readtime(p)} min read</span></div></div></article>'''
 def grid(items,root):return '<div class="card-grid'+(' single' if len(items)==1 else '')+'">'+''.join(card(p,root) for p in items)+'</div>'
 def topics(root):return '<div class="topics-grid">'+''.join(f'<a class="topic-card" href="{root}topics/{k}/" style="--post-accent:{v["accent"]}"><span aria-hidden="true">{['<svg viewBox="0 0 24 24"><path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/></svg>','<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/></svg>','<svg viewBox="0 0 24 24"><path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Z"/></svg>','<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="10"/></svg>','<svg viewBox="0 0 24 24"><path d="M5 19 19 5M9 5h10v10"/></svg>'][i%5]}</span><h3>{esc(v["label"])}</h3><p>{len([p for p in posts if p["category"]==k])} source-linked {"article" if len([p for p in posts if p["category"]==k])==1 else "articles"} ↗</p></a>' for i,(k,v) in enumerate(cats.items()))+'</div>'
 def follow(root):return f'<section class="follow-panel"><div><span class="eyebrow">STAY CURIOUS</span><h2>A quieter way to stay ahead.</h2><p>Get new perspectives in your RSS reader. No inbox noise, invented urgency or account required.</p></div><div class="follow-actions"><a class="button" href="{root}feed.xml">Follow via RSS ↗</a><a class="button ghost" href="{root}editorial/">Our standards</a></div></section>'
 def page(route,title,description,content,page_type='page',accent='#a7c7ff',image=None,schema=None):
  root=relative(route);full_title=title if title.endswith('TechnoGalaxy') else title+' | TechnoGalaxy'
  default_schema={'@context':'https://schema.org','@type':'WebPage','name':title,'url':origin+'/'+route,'description':description,'isPartOf':{'@type':'WebSite','name':'TechnoGalaxy','url':origin+'/'}}
  data={'root':root,'revision':revision,'title':esc(full_title),'description':esc(description),'canonical':origin+'/'+route,'ogtype':'article' if page_type=='article' else 'website','ogimage':origin+'/'+(image or feature['image']),'schema':json.dumps(schema or default_schema,ensure_ascii=False).replace('<','\\u003c'),'page':page_type,'accent':accent,'content':ad().replace('ad-slot','ad-slot masthead',1)+content+ad(),'repository':cfg['repository']}
  dest=out/route/'index.html' if route else out/'index.html';dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(layout.substitute(data));routes.append(route)
 # Home.
 root='./';other=[p for p in posts if p is not feature][:3]
 home=f'''<section class="intro"><div><div class="eyebrow">THE TECHNOLOGY JOURNAL / EST. 2026</div><h1>Signal.<br><span>Not noise.</span></h1></div><div class="intro-copy"><p>Explore the technology shaping tomorrow—with the context you need today.</p><a class="text-link" href="editorial/">A clearer perspective <span>↗</span></a></div></section><section class="hero-grid" aria-label="Featured perspectives"><a class="feature" href="blogposts/{feature['slug']}/"><div class="feature-image"><img src="{feature['image']}" alt="{esc(feature['imageAlt'])}" width="1376" height="768" fetchpriority="high"></div><div class="feature-copy">{tag(feature)}<h2>{esc(feature['title'])}</h2><p>{esc(feature['description'])}</p><div class="meta"><span>{'Reported update' if feature['kind']=='reported-update' else 'The essential explainer'}</span><span class="dot"></span><span>{readtime(feature)} min read</span><span class="arrow-circle" aria-hidden="true">↗</span></div></div></a><aside class="index-panel"><div class="panel-heading"><span>THE EDITOR’S INDEX</span><span>01—03</span></div>{''.join(f'<a class="index-item" href="blogposts/{p["slug"]}/"><span class="index-number">0{i+1}</span><div>{tag(p)}<h3>{esc(p["title"])}</h3><div class="meta"><span>{readtime(p)} min read</span><span class="dot"></span><span>Source-linked</span></div></div></a>' for i,p in enumerate(other))}<p class="index-note">Built around evidence, not the attention cycle.<br><a class="text-link" href="articles/">View the journal ↗</a></p></aside></section><div class="ethos-strip"><span><strong>Source-linked</strong> explanations</span><span><strong>AI-assisted</strong> · transparent by design</span><span><strong>Three daily publishing windows</strong> · quality comes first</span></div><section><div class="section-head"><div><span class="eyebrow">LATEST PERSPECTIVES</span><h2>Expand your orbit.</h2></div><a class="text-link" href="articles/">The full journal ↗</a></div><div class="tabs" data-filters aria-label="Filter perspectives"><button data-filter="all" aria-pressed="true">All perspectives</button>{''.join(f'<button data-filter="{k}" aria-pressed="false">{v["short"]}</button>' for k,v in cats.items())}</div>{grid(posts[:6],root)}<p class="empty-state" data-filter-empty hidden>No articles in this view yet.</p></section>{ad()}<section><div class="section-head"><div><span class="eyebrow">FIND YOUR FREQUENCY</span><h2>One galaxy. Many perspectives.</h2></div></div>{topics(root)}</section>{follow(root)}'''
 page('', 'TechnoGalaxy — Technology in clear focus','Source-linked explainers and AI-assisted technology reporting. Explore artificial intelligence, computing, security, connected devices and the web.',home,'home')
 def archive(route,items,cat=None,index=1,total=1):
  root=relative(route);label=cats[cat]['label'] if cat else 'The journal';desc=cats[cat]['description'] if cat else 'A considered look at the systems, tools and ideas moving technology forward.'
  tabs='<div class="tabs" data-filters><button data-filter="all" aria-pressed="true">All on this page</button><button data-filter="saved" aria-pressed="false">Saved</button></div>'
  nav='<nav class="pagination" aria-label="Archive pages">'+''.join(f'<span aria-current="page">{i}</span>' if i==index else f'<a href="{root}{("topics/"+cat+"/" if cat else "articles/")}{("page/"+str(i)+"/" if i>1 else "")}">{i}</a>' for i in range(1,total+1))+'</nav>'
  content=f'<section class="page-intro"><span class="eyebrow">{("EXPLORE / "+label.upper()) if cat else "THE TECHNOLOGY JOURNAL"}</span><h1>{esc(label)}.</h1><p>{esc(desc)}</p></section><div class="archive-tools">{tabs}<span class="count-label">{len(items)} {'article' if len(items)==1 else 'articles'} on this page</span></div>{grid(items,root)}<p class="empty-state" data-filter-empty hidden>No saved articles on this page. Save a story using its bookmark button.</p>{nav}{ad()}{follow(root)}'
  page(route,label,desc,content,'archive',cats[cat]['accent'] if cat else '#a7c7ff')
 size=cfg.get('articlesPerPage',12)
 for cat in [None,*cats]:
  items=[p for p in posts if not cat or p['category']==cat];total=max(1,math.ceil(len(items)/size));base='topics/'+cat+'/' if cat else 'articles/'
  for i in range(total):archive(base+('page/'+str(i+1)+'/' if i else ''),items[i*size:(i+1)*size],cat,i+1,total)
 page('topics/','Explore the technology landscape','Explore source-linked perspectives on AI, computing, security, connected devices and the web.',f'<section class="page-intro"><span class="eyebrow">FIND YOUR FREQUENCY</span><h1>Explore the<br>technology landscape.</h1><p>Follow your curiosity. Every topic shares the same commitment to useful context and visible sources.</p></section>{topics("../")}{follow("../")}')
 # Individual posts share one template with category accents and dynamic sources, TOC and related stories.
 for p in posts:
  root='../../';route='blogposts/'+p['slug']+'/';anchors=[f'section-{i+1}' for i in range(len(p['sections']))]
  body=''.join(f'<section id="{anchors[i]}"><h2>{esc(s["heading"])}</h2>'+''.join('<p>'+esc(x['text'])+refs(x['sourceIds'])+'</p>' for x in s['paragraphs'])+'</section>'+''.join(f'<figure class="inline-figure"><picture>{f'<source media="(max-width:760px)" width="600" height="1250" srcset="{root}{esc(im["mobileSrc"])}">' if im.get('mobileSrc') else ''}<img src="{root}{esc(im["src"])}" alt="{esc(im["alt"])}" width="1376" height="768" loading="lazy"></picture><figcaption>{esc(im["caption"])}</figcaption></figure>' for im in p['images'] if im['afterSection']==i)+(ad() if i in [3,7] else '') for i,s in enumerate(p['sections']))
  faq='<section class="faq"><h2>Questions, answered.</h2>'+''.join(f'<details><summary>{esc(x["question"])}</summary><p>{esc(x["answer"])}{refs(x["sourceIds"])}</p></details>' for x in p.get('faq',[]))+'</section>'
  source_html='<section class="sources" id="sources"><h2>Read the sources.</h2><ol>'+''.join(f'<li id="source-{s["id"]}"><a href="{esc(s["url"])}" target="_blank" rel="noopener noreferrer">{esc(s["title"])} ↗</a><small>{esc(s.get("publisher","Source"))} · Accessed {esc(s.get("accessedAt",p["datePublished"][:10]))}</small></li>' for s in p['sources'])+'</ol></section>'
  related=[q for q in posts if q['slug']!=p['slug']];related.sort(key=lambda q:q['category']!=p['category'])
  content=f'''<nav class="breadcrumb" aria-label="Breadcrumb"><a href="{root}">Home</a><span>/</span><a href="{root}topics/{p['category']}/">{esc(cats[p['category']]['label'])}</a><span>/</span><span>{'Explainer' if p['kind']=='explainer' else 'Reported update'}</span></nav><header class="article-head">{tag(p)}<h1>{esc(p['title'])}</h1><p class="dek">{esc(p['description'])}</p><div class="meta"><span>{esc(p['author'])}</span><span class="dot"></span><time datetime="{p['datePublished']}">{date(p)}</time><span class="dot"></span><span>{readtime(p)} min read</span><span class="dot"></span><span>AI-assisted · source-linked</span></div><div class="article-tools"><button class="save-button" data-save="{p['slug']}" aria-pressed="false" aria-label="Save article"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z"/></svg><span>Save article</span></button><button data-share>Share perspective ↗</button><a class="text-link" href="#sources">Inspect sources ↓</a></div></header><figure class="article-figure"><img src="{root}{p['image']}" alt="{esc(p['imageAlt'])}" width="1376" height="768" fetchpriority="high"><figcaption>{esc(p['imageCaption'])}</figcaption></figure><div class="article-layout"><article class="article-body" data-article-body><details class="article-outline"><summary>Navigate this guide · {word_count(p):,} words</summary><nav aria-label="Article outline">{''.join(f'<a href="#{anchors[i]}">{esc(section["heading"])}</a>' for i,section in enumerate(p['sections']))}</nav></details><div class="takeaways"><h2>The essential signal</h2><ul>{''.join('<li>'+esc(t)+'</li>' for t in p['takeaways'])}</ul></div>{body}{faq}{source_html}<div class="corrections-note">Something needs a closer look? <a href="{root}contact/">Request a correction ↗</a><br>AI assistance and source checks reduce risk; they do not guarantee error-free reporting. See <a href="{root}editorial/">our editorial policy</a>.</div></article><aside class="reading-aside"><span class="eyebrow">IN THIS PERSPECTIVE</span><nav class="toc" aria-label="Table of contents">{''.join(f'<a href="#{anchors[i]}">{esc(s["heading"])}</a>' for i,s in enumerate(p['sections']))}</nav><div class="source-note"><h3>Context, not clickbait.</h3><p>Evidence stays visible. This {'explainer' if p['kind']=='explainer' else 'reported update'} links to {len(p['sources'])} {'source' if len(p['sources'])==1 else 'sources'} and labels AI-generated artwork as illustrative.</p><a class="text-link" href="{root}editorial/">How we publish ↗</a></div>{ad(True)}</aside></div><section class="article-end"><div class="section-head"><div><span class="eyebrow">CONTINUE EXPLORING</span><h2>A wider perspective.</h2></div><a class="text-link" href="{root}articles/">The journal ↗</a></div>{grid(related[:3],root)}</section>{ad()}{follow(root)}'''
  schema={'@context':'https://schema.org','@type':'NewsArticle' if p['kind']=='reported-update' else 'Article','headline':p['title'],'description':p['description'],'datePublished':p['datePublished'],'dateModified':p['dateModified'],'image':[origin+'/'+p['image'],*[origin+'/'+im['src'] for im in p['images']]],'wordCount':word_count(p),'author':{'@type':'Organization','name':'TechnoGalaxy editorial','url':origin+'/about/'},'publisher':{'@type':'Organization','name':'TechnoGalaxy','url':origin+'/','logo':{'@type':'ImageObject','url':origin+'/assets/icons/mark.svg'}},'mainEntityOfPage':origin+'/'+route,'articleSection':cats[p['category']]['label'],'keywords':', '.join(p['keywords']),'citation':[s['url'] for s in p['sources']]}
  page(route,p['title'],p['description'],content,'article',cats[p['category']]['accent'],p['image'],schema)
  # Preserve incoming links from the first release without duplicating article text.
  page('posts/'+p['slug']+'/',p['title']+' — moved',p['description'],f'<section class="page-intro"><h1>This guide has moved.</h1><p>The article now lives in its self-contained blogpost folder.</p><a class="button" href="../../blogposts/{p["slug"]}/">Open the guide ↗</a></section>','redirect')
  redirect=out/'posts'/p['slug']/'index.html';text=redirect.read_text();text=text.replace('</head>',f'<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../../blogposts/{p["slug"]}/"></head>').replace(origin+'/posts/'+p['slug']+'/',origin+'/blogposts/'+p['slug']+'/');redirect.write_text(text)
 pages=json.loads((ROOT/'src/pages.json').read_text())
 for route,p in pages.items():
  root='../';content=f'<section class="page-intro"><span class="eyebrow">{esc(p["eyebrow"])}</span><h1>{p["heading"]}</h1><p>{esc(p["description"])}</p></section><div class="prose-layout"><article class="prose">{p["body"].replace("{{ROOT}}",root)}</article><aside class="principle-card"><span class="eyebrow">THE TECHNOLOGY JOURNAL</span><h3>Useful perspective.<br>Visible evidence.</h3><p>Technology deserves a closer look. Follow the sources and judge the claims—not the hype.</p><a class="text-link" href="{root}articles/">Explore the journal ↗</a></aside></div>{follow(root)}'
  page(route+'/',p['title'],p['description'],content)
 page('404/','A little off orbit','The page you requested could not be found. Return to the TechnoGalaxy journal.', '<section class="error-page"><span class="error-code">404 / OFF ORBIT</span><h1>A little off orbit.</h1><p>This page is not in our galaxy. Head back to the journal or search for a topic that interests you.</p><a class="button" href="../">Back to the signal ↗</a></section>')
 # GitHub Pages serves root 404.html at arbitrary route depths. Absolute project paths avoid broken assets.
 content=(out/'404/index.html').read_text().replace('href="../','href="'+urlparse(origin).path.rstrip('/')+'/').replace('src="../','src="'+urlparse(origin).path.rstrip('/')+'/').replace("new URL('../',location.href)","new URL('"+origin+"/',location.href)")
 (out/'404.html').write_text(content.replace('<meta name="description"','<meta name="robots" content="noindex"><meta name="description"'))
 public=[{'slug':p['slug'],'title':p['title'],'description':p['description'],'category':p['category'],'categoryLabel':cats[p['category']]['label'],'keywords':p['keywords'],'datePublished':p['datePublished']} for p in posts]
 (out/'assets/js/public-data.js').write_text('window.TG_POSTS='+json.dumps(public,ensure_ascii=False).replace('<','\\u003c')+';\n')
 (out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+xml(origin+'/'+r)+'</loc></url>' for r in routes if r!='404/' and not r.startswith('posts/'))+'</urlset>')
 rss='<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>TechnoGalaxy</title><link>'+xml(origin)+'</link><description>Signal. Not noise. Source-linked technology perspectives.</description>'
 from email.utils import format_datetime
 for p in posts[:50]:rss+='<item><title>'+xml(p['title'])+'</title><link>'+xml(origin+'/blogposts/'+p['slug']+'/')+'</link><guid isPermaLink="true">'+xml(origin+'/blogposts/'+p['slug']+'/')+'</guid><description>'+xml(p['description'])+'</description><pubDate>'+format_datetime(datetime.fromisoformat(p['datePublished']))+'</pubDate></item>'
 (out/'feed.xml').write_text(rss+'</channel></rss>');(out/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
 (out/'.nojekyll').touch();(out/'build.json').write_text(json.dumps({'revision':revision,'postCount':len(posts),'routeCount':len(routes),'siteUrl':origin}))
 export_root_homepage(out)
 print(f'Built {len(posts)} source-linked posts, {len(routes)} routes into dist/; release {revision}.')
if __name__=='__main__':main()
