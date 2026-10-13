#!/usr/bin/env python3
"""Allow only newly added content bundles in the scheduled publication commit."""
import subprocess,re,json
from pathlib import Path
from build import ROOT

def allowed(status,path):
 parts=Path(path).parts
 if status!='A' or len(parts) not in [3,4] or parts[0] not in ['blogposts','drafts']:return False
 if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',parts[1]):return False
 if len(parts)==3:return parts[2]=='article.json'
 return parts[2]=='images' and parts[3] in ['hero.webp','context.webp','mechanism.webp','perspective.webp','thumbnail.webp']
def main():
 diff=subprocess.check_output(['git','diff','--cached','--name-status','-z','--no-renames'],cwd=ROOT).decode().split('\0')
 for i in range(0,len(diff)-1,2):
  if not allowed(diff[i],diff[i+1]):raise SystemExit('STOP: scheduled publication attempted a change outside new article bundles.')
 # Also require that unstaged tracked source files are unchanged.
 if subprocess.check_output(['git','diff','--name-only'],cwd=ROOT).strip():raise SystemExit('STOP: unexpected unstaged source changes.')
 print('PASS: staged changes contain new article bundles only.')
if __name__=='__main__':main()
