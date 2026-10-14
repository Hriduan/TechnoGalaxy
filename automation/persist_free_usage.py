"""Trusted persistence of counter-only free usage. Never stores keys, prompts or sources."""
import json,re,sys
from pathlib import Path
from datetime import date,datetime,timezone,timedelta
R=Path(__file__).resolve().parents[1]
def prune_expired(state):
 assert set(state)=={'version','days'} and state['version']==1 and isinstance(state['days'],dict)
 today=datetime.now(timezone.utc).date()
 # Parse every date first: malformed or future state must never be silently reset.
 parsed={day:date.fromisoformat(day) for day in state['days']}
 assert all(d<=today for d in parsed.values())
 return {'version':1,'days':{day:entry for day,entry in state['days'].items() if today-parsed[day]<=timedelta(days=2)}}
def validate(state):
 assert set(state)=={'version','days'} and state['version']==1 and isinstance(state['days'],dict)
 assert len(state['days'])<=3
 caps=json.loads((R/'src/free-providers.json').read_text())['budgets'];today=datetime.now(timezone.utc).date()
 for day,providers in state['days'].items():
  d=date.fromisoformat(day);assert timedelta(0)<=today-d<=timedelta(days=2)
  assert isinstance(providers,dict) and set(providers)<=set(caps)
  for name,entry in providers.items():
   assert set(entry)=={'requests','tokens','neurons','events','blocked'} and type(entry['blocked']) is bool
   cap=caps[name]
   for k,limit in [('requests',cap['requestsPerDay']),('tokens',cap.get('reservedTokensPerDay',0)),('neurons',cap.get('neuronsPerDay',0))]:assert type(entry[k]) is int and 0<=entry[k]<=limit
   assert isinstance(entry['events'],list) and len(entry['events'])<=cap['requestsPerMinute']
   for event in entry['events']:assert set(event)=={'at','tokens'} and type(event['at']) in (int,float) and type(event['tokens']) is int and event['tokens']>=0
 return state
if __name__=='__main__':
 source=Path(sys.argv[1]);dest=R/'automation/state/free-usage.json'
 if source.exists():
  assert source.stat().st_size<50000 and not source.is_symlink()
  state=validate(prune_expired(json.loads(source.read_text())));old=json.loads(dest.read_text())
  for day,providers in old['days'].items():
   if day not in state['days']:continue
   for provider,entry in providers.items():
    current=state['days'][day].get(provider,{})
    for key in ['requests','tokens','neurons']:assert current.get(key,0)>=entry[key],'Usage counters must not decrease'
    if entry['blocked']:assert current.get('blocked') is True,'Provider blocks must remain in force for the day'
  dest.write_text(json.dumps(state,indent=2)+'\n');print('Saved counter-only free usage. No prompts, source excerpts or credentials.')
 else:print('No paid/free API calls made; no new quota state.')
