"""Offline execution eligibility. Never queries billing or changes account settings."""
import argparse,json,os
from datetime import datetime,timezone,timedelta

def report():
 visibility=os.getenv('GITHUB_REPOSITORY_VISIBILITY')
 issues=[];warnings=[]
 if visibility not in (None,'public','private','internal'):
  issues.append('Unknown repository visibility; stop rather than infer runner cost eligibility.')
 elif visibility is None and os.getenv('GITHUB_ACTIONS')=='true':
  issues.append('Repository visibility must be supplied in GitHub Actions.')
 elif visibility in ('private','internal'):
  if os.getenv('TG_ACTIONS_FREE_ONLY_CONFIRMED')!='true':
   issues.append('Private/internal execution requires TG_ACTIONS_FREE_ONLY_CONFIRMED=true after checking included Actions allowance and account-level overage blocking.')
  try:
   stamp=datetime.fromisoformat(os.getenv('TG_FREE_VERIFIED_AT','')).replace(tzinfo=timezone.utc)
   if not timedelta(0)<=datetime.now(timezone.utc)-stamp<=timedelta(days=30):raise ValueError()
  except ValueError:
   issues.append('Recheck Actions eligibility and renew TG_FREE_VERIFIED_AT with the actual UTC verification date; maximum age is 30 days.')
  warnings.append('Private/internal runs may consume shared included Actions minutes/storage. This flag is owner attestation, not a billing API check or spending cap.')
 warnings.append('GitHub Pages eligibility is separate from generation. Private-source Pages requires a supported GitHub plan; verify deployment settings and actual usage.')
 return {'policy':'visibility-aware-free-runner-v1','repositoryVisibility':visibility or 'local','allowed':not issues,'blockers':issues,'warnings':warnings,'billingVerifiedByCode':False,'credentialsPrinted':False}

def allowed():return report()['allowed']
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--strict',action='store_true');a=p.parse_args();r=report();print(json.dumps(r,indent=2));raise SystemExit(1 if a.strict and not r['allowed'] else 0)
