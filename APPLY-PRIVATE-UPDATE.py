#!/usr/bin/env python3
"""Apply the backend-only private-entry repair; keep live website content untouched."""
import datetime, json, pathlib, shutil, subprocess, sys, zipfile
if len(sys.argv) != 2:
    raise SystemExit('Usage: python3 APPLY-PRIVATE-UPDATE.py path-to-update.zip')
repo = pathlib.Path(subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], text=True).strip()).resolve()
archive = pathlib.Path(sys.argv[1]).resolve()
if not archive.is_file(): raise SystemExit('ZIP not found. Upload it to the repository root first.')
root = 'TechnoGalaxy/'
guides = {'ROUTING-FIX-START-HERE.md', 'ADMIN-START-HERE.md', 'APPLY-PRIVATE-UPDATE.py', 'ADMIN-VALIDATION.json'}
with zipfile.ZipFile(archive) as z:
    chosen = []
    for info in z.infolist():
        if info.is_dir(): continue
        p = pathlib.PurePosixPath(info.filename)
        if p.is_absolute() or '..' in p.parts or '\\' in info.filename: raise SystemExit('Unsafe ZIP path; stopped.')
        if not info.filename.startswith(root): raise SystemExit('Unexpected ZIP layout; stopped.')
        relative = info.filename[len(root):]
        if relative.startswith('cloudflare-admin/') or relative in guides:
            if any(x in pathlib.PurePosixPath(relative).parts for x in ('.git','node_modules','.wrangler')): raise SystemExit('Unexpected private/cache path; stopped.')
            if any(x.startswith(('.env', '.dev.vars', '.account-secrets')) for x in pathlib.PurePosixPath(relative).parts): raise SystemExit('Unexpected credential file; stopped without changing local secrets.')
            target = repo / relative
            if target.is_symlink() or not target.resolve().is_relative_to(repo): raise SystemExit('Unsafe target path; stopped.')
            chosen.append((info, relative))
    version = json.loads(z.read(root + 'cloudflare-admin/package.json'))['version']
    if version != '2.1.0': raise SystemExit('This is not the expected private-entry repair archive.')
    config_path = repo / 'cloudflare-admin/wrangler.jsonc'
    old = json.loads(config_path.read_text()) if config_path.exists() else None
    new = json.loads(z.read(root + 'cloudflare-admin/wrangler.jsonc'))
    if old:
        for field in ('name', 'account_id'):
            if field in old: new[field] = old[field]
        new['vars'].update(old.get('vars', {}))
        if len(old.get('d1_databases', [])) != 1: raise SystemExit('Unexpected old database bindings. Stop and review manually.')
        for field in ('database_id', 'database_name'):
            if field in old['d1_databases'][0]: new['d1_databases'][0][field] = old['d1_databases'][0][field]
        if new['vars'].get('SITE_ORIGIN') != 'https://technogalaxy.tech': raise SystemExit('Unexpected site origin; review routes manually before updating.')
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%S-%f')
    backup = pathlib.Path.home() / ('technogalaxy-private-update-backup-' + stamp)
    backup.mkdir(mode=0o700)
    for info, relative in chosen:
        target = repo / relative
        if target.exists():
            copy = backup / relative; copy.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(target, copy)
    for info, relative in chosen:
        target = repo / relative; target.parent.mkdir(parents=True, exist_ok=True)
        data = (json.dumps(new, indent=2) + '\n').encode() if relative == 'cloudflare-admin/wrangler.jsonc' else z.read(info)
        target.write_bytes(data)
print('Updated backend and setup guides to 2.1.0. Backup: ' + str(backup))
print('Kept existing database/repository settings. No article, draft, public website file, credential, commit or branch was changed.')
print('Next: cd cloudflare-admin ; npm ci ; npm run repair')
