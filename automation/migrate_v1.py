#!/usr/bin/env python3
"""Owner-run removal of known legacy generated/source paths after backup and extraction."""
import argparse,subprocess,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LEGACY=['assets','content','tools','templates','site','data','articles','posts','topics','about','editorial','privacy','contact','404','scripts','tests','_site','site.config.json','index.html','404.html','feed.xml','sitemap.xml','robots.txt','build.json']
p=argparse.ArgumentParser();p.add_argument('--confirm-backed-up',action='store_true');p.add_argument('--stage-only',action='store_true');args=p.parse_args()
if not (ROOT/'src/config.json').exists() or not (ROOT/'blogposts').is_dir():raise SystemExit('Extract the new release into the clone before migrating.')
if not args.confirm_backed_up and not args.stage_only:raise SystemExit('Back up local work and read docs/MIGRATION.md first, then pass --confirm-backed-up.')
if args.stage_only:
 for name in LEGACY:
  subprocess.run(['git','add','--all','--',name],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=False)
else:
 import json
 for old in (ROOT/'content/posts').glob('*.json'):
  slug=json.loads(old.read_text()).get('slug')
  if not slug or not (ROOT/'blogposts'/slug/'article.json').is_file():raise SystemExit('STOP: preserve and convert extra legacy articles before removing old content.')
 for name in LEGACY:
  path=ROOT/name
  if path.is_symlink():path.unlink()
  elif path.is_dir():shutil.rmtree(path)
  else:path.unlink(missing_ok=True)
 (ROOT/'.tg-migrate-v1').touch()
 print('Removed the documented legacy paths. Inspect git status/diff before running the reviewed, allowlisted Git commit/push steps in docs/STUDENT-OFFERS-REPAIR.md.')
