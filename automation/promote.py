#!/usr/bin/env python3
"""Trusted, add-only promotion of validated publisher output. No git token is needed."""
import argparse,json,re,shutil,stat,os
from pathlib import Path
from PIL import Image
from build import ROOT,validate_post
from editorial_policy import originality,daily_capacity,content_contract
NAMES={'hero.webp','context.webp','mechanism.webp','perspective.webp','thumbnail.webp'}
def inspect_bundle(bundle):
 assert bundle.is_dir() and not bundle.is_symlink(),'Unsafe bundle directory'
 assert re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',bundle.name) and len(bundle.name)<=110,'Unsafe bundle name'
 files=[];total=0
 for path in bundle.rglob('*'):
  assert not path.is_symlink(),'Symlink rejected'
  assert path.is_file() or path.is_dir(),'Special file rejected'
  relative=path.relative_to(bundle).as_posix()
  if path.is_dir():assert relative=='images','Unknown directory';continue
  assert relative=='article.json' or relative.startswith('images/') and path.name in NAMES and len(path.relative_to(bundle).parts)==2,'Unexpected output file'
  assert not path.stat().st_mode&0o111,'Executable file rejected'
  size=path.stat().st_size;total+=size;assert size<15_000_000,'File too large';files.append(relative)
  if path.suffix=='.webp':
   with Image.open(path) as im:
    assert im.format=='WEBP' and 1<=im.width<=4096 and 1<=im.height<=4096,'Unexpected image';im.verify()
 assert total<50_000_000 and set(files)=={'article.json',*('images/'+name for name in NAMES)},'Incomplete bundle'
 assert (bundle/'article.json').stat().st_size<300_000,'JSON too large'
 post=json.loads((bundle/'article.json').read_text());assert post['slug']==bundle.name,'Slug and folder differ'
 validate_post(post,bundle_dir=bundle);return post

def promote(output):
 output=Path(output).resolve();assert output!=ROOT and ROOT not in output.parents,'Output must be outside source'
 staged=[]
 archive=[json.loads(p.read_text()) for p in (ROOT/'blogposts').glob('*/article.json')]
 config=json.loads((ROOT/'src/config.json').read_text());pending=[]
 for kind in ['blogposts','drafts']:
  parent=output/kind
  if not parent.exists():continue
  assert not parent.is_symlink(),'Symlink rejected'
  for bundle in sorted(parent.iterdir()):
   post=inspect_bundle(bundle);target=ROOT/kind/bundle.name
   originality(post,archive+[p for _,p in pending])
   if post.get('kind')=='reported-update':
    content_contract(post)
    assert post.get('editorial',{}).get('generatorRevision')=='evidence-first-v3','Missing current generator checks'
    assert post.get('automation',{}).get('costPolicy')=='free-only-v1','Automatic reported updates must carry the current free-only cost policy'
    review=post.get('editorial',{}).get('imageReview',{})
    assert post.get('editorial',{}).get('policyVersion')=='natural-editorial-v2' and review.get('allApproved') is True and review.get('reviewedImages')==4,'Missing current editorial and visual review'
   pending.append((kind,post))
   assert not target.exists(),'Overwrite prohibited';assert not (ROOT/'blogposts'/bundle.name).exists(),'Already published'
   staged.append((bundle,target))
 daily_capacity(archive,[p for kind,p in pending if kind=='blogposts'],config.get('timezone','Asia/Dhaka'),config['automation'].get('maxPostsPerDay',3))
 # Validate ALL output before copying any bundle. Shared source paths are never destinations.
 for bundle,target in staged:target.parent.mkdir(exist_ok=True);shutil.copytree(bundle,target)
 print(f'Promoted {len(staged)} add-only article bundles; no shared source files changed.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('output');args=p.parse_args();promote(args.output)
