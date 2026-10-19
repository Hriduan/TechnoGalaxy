#!/usr/bin/env python3
"""Owner-triggered draft approval after actual source and article review."""
import argparse,json,re,shutil
from pathlib import Path
from datetime import datetime,timezone
from build import ROOT,validate_post
p=argparse.ArgumentParser();p.add_argument('slug');p.add_argument('--reviewed-by',required=True);p.add_argument('--confirm-reviewed',action='store_true');args=p.parse_args()
if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',args.slug):raise SystemExit('Invalid slug')
if not args.confirm_reviewed:raise SystemExit('Review the article and original sources before passing --confirm-reviewed.')
source=ROOT/'drafts'/args.slug;target=ROOT/'blogposts'/args.slug
if target.exists():raise SystemExit('Refusing to overwrite an existing article')
post=json.loads((source/'article.json').read_text());validate_post(post,bundle_dir=source)
now=datetime.now(timezone.utc).isoformat();post['datePublished']=now;post['dateModified']=now
post['editorial']=post.get('editorial',{})|{'humanReviewed':True,'reviewedBy':args.reviewed_by,'status':'owner-reviewed'}
(source/'article.json').write_text(json.dumps(post,ensure_ascii=False,indent=2)+'\n');source.rename(target)
print('Approved locally. Build, inspect and use the reviewed, allowlisted Git commit/push steps in docs/STUDENT-OFFERS-REPAIR.md to publish.')
