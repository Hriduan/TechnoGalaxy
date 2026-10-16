#!/usr/bin/env python3
"""Prepare a complete, validated source update in a separate Git worktree. Never deploy or force-push."""
import hashlib, json, os, pathlib, re, stat, subprocess, sys, zipfile
from urllib.parse import urlsplit
P = pathlib.Path
PREFIX = 'TechnoGalaxy/'
DEST = P.home() / 'technogalaxy-mobile-update'

def run(args, cwd, capture=False):
    return subprocess.check_output(args, cwd=cwd, text=True).strip() if capture else subprocess.run(args, cwd=cwd, check=True)

def read_config(p):
    if not p.exists(): return None
    try: return json.loads(p.read_text())
    except Exception: raise ValueError('Cannot read the existing wrangler.jsonc. Stop; do not delete it or reset accounts.')

def merged_config(new, old):
    if not old: return new
    if old.get('name') != new['name']: raise ValueError('Unexpected existing Worker name. Stop and review it.')
    for key, expected in new['vars'].items():
        if key in old.get('vars', {}) and old['vars'][key] != expected:
            raise ValueError('Existing site/repository/branch settings differ. Stop and review them before uploading.')
    if 'account_id' in old:
        if not re.fullmatch(r'[a-fA-F0-9]{32}', old['account_id']): raise ValueError('Unexpected Cloudflare account ID.')
        new['account_id'] = old['account_id']
    bindings = old.get('d1_databases', [])
    if len(bindings) != 1 or bindings[0].get('binding') != 'DB': raise ValueError('Unexpected existing database binding. Stop and review it.')
    db = bindings[0]
    if db.get('database_name') != new['d1_databases'][0]['database_name']: raise ValueError('Unexpected database name. No database was changed.')
    value = db.get('database_id', 'REPLACE_WITH_D1_DATABASE_ID')
    if value != 'REPLACE_WITH_D1_DATABASE_ID' and not re.fullmatch(r'[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}', value): raise ValueError('Unexpected database UUID.')
    new['d1_databases'][0]['database_id'] = value
    return new

def fingerprint_catalog(root):
    return {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in (root/'blogposts').rglob('*') if p.is_file() and p.name != 'index.html'}

def apply_archive(archive, work, local_config):
    catalog_existed = (work/'blogposts').exists()
    before = fingerprint_catalog(work)
    live_config = read_config(work/'cloudflare-admin/wrangler.jsonc')
    # Prefer a real local UUID over a checked-in placeholder. Otherwise keep a real remote UUID.
    selected = local_config
    if live_config and (not selected or selected['d1_databases'][0].get('database_id') == 'REPLACE_WITH_D1_DATABASE_ID'):
        selected = live_config
    preserve_dirs = [x for x in ['drafts', 'automation/state'] if (work/x).exists()]
    approved = set()
    with zipfile.ZipFile(archive) as z:
        if len(z.infolist()) > 10000 or sum(i.file_size for i in z.infolist()) > 500_000_000: raise ValueError('Unexpected archive size.')
        chosen = []; seen = set()
        for i in z.infolist():
            p = pathlib.PurePosixPath(i.filename)
            if p.is_absolute() or '..' in p.parts or '\\' in i.filename or not i.filename.startswith(PREFIX): raise ValueError('Unsafe or unexpected ZIP layout.')
            if stat.S_ISLNK(i.external_attr >> 16): raise ValueError('ZIP symlinks are not allowed.')
            if i.is_dir(): continue
            rel = i.filename[len(PREFIX):]; parts = pathlib.PurePosixPath(rel).parts
            if not parts or rel in seen: raise ValueError('Duplicate/empty archive path.')
            seen.add(rel)
            if any(x in {'.git','node_modules','.wrangler','__pycache__','.venv','.cache'} for x in parts): raise ValueError('Unexpected private/cache path.')
            if any(x.startswith(('.dev.vars','.account-secrets')) or (x.startswith('.env') and x != '.env.example') for x in parts): raise ValueError('Credential files cannot be uploaded.')
            if rel.startswith('dist/') or rel.endswith(('.zip','.pyc')): continue
            if catalog_existed and rel.startswith('blogposts/'): continue
            if any(rel.startswith(x+'/') for x in preserve_dirs): continue
            target = work/rel
            if target.is_symlink() or not target.resolve().is_relative_to(work): raise ValueError('Unsafe target path.')
            chosen.append((i, rel))
        config = merged_config(json.loads(z.read(PREFIX+'cloudflare-admin/wrangler.jsonc')), selected)
        for info, rel in chosen:
            target=work/rel; target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes((json.dumps(config, indent=2)+'\n').encode() if rel=='cloudflare-admin/wrangler.jsonc' else z.read(info))
            approved.add(rel)
    run(['node','automation/build.mjs'],work)
    run(['node','automation/check.mjs'],work)
    run(['node','automation/stage-public.mjs','--check-only'],work)
    run([sys.executable,'automation/scan_secrets.py'],work)
    if catalog_existed and fingerprint_catalog(work) != before: raise ValueError('Live article preservation check failed. Nothing was pushed.')
    approved.update(json.loads((work/'automation/public-files.json').read_text()))
    approved.add('automation/public-files.json')
    paths=sorted(approved)
    for i in range(0,len(paths),80): run(['git','add','--all','--',*paths[i:i+80]],work)
    # Retain compatibility when a previous web upload tracked generated dist files.
    if run(['git','ls-files','dist'],work,True): run(['git','add','-u','--','dist'],work)
    run(['git','diff','--cached','--stat'],work)
    return len(before)

def main():
    if len(sys.argv)!=2: raise ValueError('Pass the downloaded ZIP path.')
    archive=P(sys.argv[1]).resolve()
    if not archive.is_file(): raise ValueError('ZIP not found. Upload TechnoGalaxy-Mobile-Setup.zip beside package.json first.')
    repo=P(run(['git','rev-parse','--show-toplevel'],P.cwd(),True)).resolve()
    remote=run(['git','config','--get','remote.origin.url'],repo,True)
    address=re.sub(r'^git@github\.com:', 'https://github.com/',remote)
    u=urlsplit(address)
    if u.hostname!='github.com' or u.path.rstrip('/').removesuffix('.git').lower()!='/hriduan/technogalaxy': raise ValueError('This helper is only for Hriduan/TechnoGalaxy. Nothing was pushed.')
    if DEST.exists(): raise ValueError('The prepared update folder already exists: '+str(DEST)+'. Do not delete it. Review your previous prepared update there; ask for help if needed.')
    local=read_config(repo/'cloudflare-admin/wrangler.jsonc')
    # Validate config and archive before making any worktree, using the same strict settings merge.
    with zipfile.ZipFile(archive) as z: merged_config(json.loads(z.read(PREFIX+'cloudflare-admin/wrangler.jsonc')),local)
    run(['git','fetch','origin','main'],repo)
    run(['git','worktree','add','--detach',str(DEST),'origin/main'],repo)
    count=apply_archive(archive,DEST,local)
    print('\nREADY: full website source update built, checked and staged. No commit, push, Cloudflare deployment, DNS or passwords changed.')
    print('Your original Codespace folder and its uncommitted work were left untouched.')
    print('Existing GitHub article/image files preserved: '+str(count))
    print('Review the changed-file summary above. Then run these lines:')
    print('cd "$HOME/technogalaxy-mobile-update"\ngit diff --cached --stat\ngit commit -m "Update private admin access and responsive website"\ngit push origin HEAD:main')
    print('Use a normal push only. If rejected, STOP; never force-push. The published site changes after GitHub Actions succeeds.')
    print('After upload, use this prepared folder for backend commands: cd "$HOME/technogalaxy-mobile-update/cloudflare-admin"')

if __name__=='__main__':
    try: main()
    except (ValueError,KeyError,IndexError,subprocess.CalledProcessError,zipfile.BadZipFile) as e:
        print('\nSTOP: '+str(e)+'\nNothing was automatically pushed or deployed. Keep your existing folders/database and ask for help; do not use reset --hard or force-push.',file=sys.stderr)
        sys.exit(1)
