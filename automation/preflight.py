#!/usr/bin/env python3
"""Offline readiness report. Reads presence/flags only; never prints keys or calls providers."""
import argparse,json,os
from pathlib import Path
from datetime import datetime,timezone,timedelta
from free_ai import ready
from runner_policy import report as runner_report
ROOT=Path(__file__).resolve().parents[1]
def report():
 cfg=json.loads((ROOT/'src/config.json').read_text());issues=[];warnings=[]
 text={p:bool(os.getenv(k)) and os.getenv(f)=='true' for p,k,f in [('gemini','GEMINI_API_KEY','GEMINI_FREE_PLAN'),('groq','GROQ_API_KEY','GROQ_FREE_PLAN')]}
 if not ready():issues.append('Confirm genuinely nonbillable free plans, add secrets and renew TG_FREE_VERIFIED_AT (UTC date, at most 30 days old).')
 if not text['gemini']:issues.append('Gemini free-plan credentials are required for the current mandatory vision-review routes. Text-only Groq cannot complete publication alone.')
 if os.getenv('AUTO_PUBLISH_ENABLED','false').lower()!='true':issues.append('Set AUTO_PUBLISH_ENABLED=true only after verifying accounts, quotas and a reviewed manual test run.')
 runner=runner_report();issues.extend(runner['blockers']);warnings.extend(runner['warnings'])
 if not cfg['automation'].get('enabled'):issues.append('Generator disabled in src/config.json.')
 if cfg['automation'].get('mode') not in ['auto','review']:issues.append('Publication mode must be auto or review.')
 try:
  stamp=datetime.fromisoformat(os.getenv('TG_FREE_VERIFIED_AT','')).replace(tzinfo=timezone.utc);days=30-(datetime.now(timezone.utc)-stamp).days
  if 0<=days<=7:warnings.append('Free-plan verification expires in at most '+str(days)+' days; recheck actual plan and quotas before renewing.')
 except ValueError:pass
 if not(os.getenv('CLOUDFLARE_API_TOKEN') and os.getenv('CLOUDFLARE_ACCOUNT_ID') and os.getenv('CLOUDFLARE_FREE_PLAN')=='true'):warnings.append('Cloudflare image generation is unavailable; local source-grounded graphics remain subject to mandatory vision review.')
 if not text['groq']:warnings.append('Groq fallback is not configured. Gemini routes still share one provider quota.')
 warnings.extend(['Local counters are conservative ceilings, not proof of account billing tier or available free quota.','DNS, GitHub Pages domain/HTTPS, provider approvals and real ad/CMP settings are external manual steps.'])
 return {'runnerPolicy':runner,'revision':'evidence-first-v3','offlineOnly':True,'siteUrl':cfg['siteUrl'],'publicationMode':cfg['automation'].get('mode'),'configuredFreeTextProviders':text,'readyForAttempt':not issues,'blockers':issues,'warnings':warnings,'credentialsPrinted':False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--strict',action='store_true');a=p.parse_args();result=report();print(json.dumps(result,indent=2));raise SystemExit(1 if a.strict and not result['readyForAttempt'] else 0)
