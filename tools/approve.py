#!/usr/bin/env python3
"""Explicit owner review step, not an automated declaration of human review."""
import argparse,json,sys
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tools'));from build import validate_post
p=argparse.ArgumentParser();p.add_argument('slug');p.add_argument('--reviewed-by',required=True);p.add_argument('--confirm-reviewed',action='store_true');args=p.parse_args()
import re
if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',args.slug):raise SystemExit('Invalid draft slug')
if not args.confirm_reviewed:raise SystemExit('Read the draft and original sources first. Pass --confirm-reviewed only after actual editorial review.')
source=ROOT/'content/drafts'/f'{args.slug}.json';target=ROOT/'content/posts'/source.name
if target.exists():raise SystemExit('An article with this slug is already published')
post=json.loads(source.read_text());validate_post(post)
now=datetime.now(timezone.utc).isoformat();post['datePublished']=now;post['dateModified']=now;post['editorial']['humanReviewed']=True;post['editorial']['reviewedBy']=args.reviewed_by;post['editorial']['status']='owner-reviewed';target.write_text(json.dumps(post,ensure_ascii=False,indent=2)+'\n');source.unlink();print('Approved locally. Build, inspect and use ./update to publish.')
