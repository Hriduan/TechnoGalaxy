#!/usr/bin/env python3
"""Guard public source artifacts. Does not print detected secret values."""
import re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PATTERNS=[re.compile(r'\bAIza[0-9A-Za-z_-]{35}'),re.compile(r'\bgsk_[A-Za-z0-9]{40,}'),re.compile(r'\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}'),re.compile(r'\bgh[pousr]_[A-Za-z0-9]{30,}'),re.compile(r'\bgithub_pat_[A-Za-z0-9_]{30,}'),re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')]
def scan():
 findings=[]
 for p in ROOT.rglob('*'):
  if not p.is_file() or any(x in p.parts for x in ['.git','.venv','node_modules','__pycache__']):continue
  if (p.name.startswith('.env') and p.name!='.env.example') or p.name.startswith('.dev.vars') or p.name.startswith('.account-secrets'):findings.append(str(p.relative_to(ROOT)));continue
  if p.suffix.lower() in ['.jpg','.jpeg','.webp','.png','.woff','.woff2','.zip','.pyc']:continue
  if p.stat().st_size>5_000_000:continue
  text=p.read_text(errors='replace')
  if any(pattern.search(text) for pattern in PATTERNS):findings.append(str(p.relative_to(ROOT)))
 return sorted(set(findings))
if __name__=='__main__':
 hits=scan()
 if hits:print('STOP: potential secrets/private environment files in: '+', '.join(hits));sys.exit(1)
 print('PASS: no recognized API keys, GitHub tokens or private environment files found. This scanner supplements, not replaces, careful secret handling.')
