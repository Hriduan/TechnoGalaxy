#!/usr/bin/env python3
"""Explicit manual diagnostics only. Free-policy guarded, quota-reserved, no publication."""
import argparse,io,json,os,re
from datetime import datetime,timezone
from pathlib import Path
from PIL import Image,ImageDraw
from free_ai import FreeRouter,FreeOnlyError,ready,failure_code,MODELS,IMAGE_MODELS
from preflight import report as readiness_report
from runner_policy import allowed as runner_allowed
ROOT=Path(__file__).resolve().parents[1]

def result_for(router,task,provider,operation):
 before=len(router.failures)
 try:
  result=operation()
  if not result:raise FreeOnlyError('Diagnostic output did not match its small expected shape')
  return {'status':'passed','attempts':router.failures[before:],'scope':'Request and expected response shape succeeded; not a billing/accuracy guarantee.'}
 except Exception as error:
  return {'status':'failed','code':failure_code(error),'attempts':router.failures[before:],'scope':'Check fixed HTTP/quota codes; do not assume every failure means an invalid API key.'}

def run(output,allow_api=False):
 output=Path(output).resolve()
 if output==ROOT or ROOT in output.parents:raise ValueError('Diagnostic output must be outside the source repository')
 cfg=readiness_report()
 report={'version':1,'checkedAt':datetime.now(timezone.utc).isoformat(),'status':'not-run','publicationPerformed':False,'credentialsPrinted':False,'freeOnlyEligibility':'Owner-confirmed flags; actual billing tier cannot be proven by this diagnostic.','readiness':cfg,'providers':{},'scope':'Small API/response checks only. Not proof of a complete generation, factual accuracy, daily output, ad delivery or future reliability.'}
 if not allow_api:
  report['status']='offline-only';report['instruction']='No provider calls. Select diagnose in the manual workflow to explicitly request bounded API tests.'
 elif not runner_allowed():
  report['status']='blocked';report['instruction']='Runner eligibility not confirmed; inspect readiness.runnerPolicy blockers. Private repositories are supported after owner verification.'
 elif not ready():
  report['status']='blocked';report['instruction']='Free-plan confirmation, current verification date and configured free credentials are required before any API calls.'
 else:
  router=FreeRouter(output/'free-usage.json');original=json.loads(json.dumps(router.config));router.config['maxVisionOutputTokens']=512
  for provider,key,flag in [('gemini','GEMINI_API_KEY','GEMINI_FREE_PLAN'),('groq','GROQ_API_KEY','GROQ_FREE_PLAN')]:
   if not(os.getenv(key) and os.getenv(flag)=='true'):
    report['providers'][provider+'Text']={'status':'not-configured'};continue
   router.config['textOrder']=[route for route in original['textOrder'] if route['provider']==provider and route['model'] in MODELS.get(provider,set())]
   report['providers'][provider+'Text']=result_for(router,'text',provider,lambda:router.json('Return exactly the JSON object {"ok":true}. No other fields or prose.',{'task':'credential-and-model-response-check'},max_tokens=512).get('ok') is True)
  if os.getenv('GEMINI_API_KEY') and os.getenv('GEMINI_FREE_PLAN')=='true':
   image=Image.new('RGB',(160,100),'#edf8f2');ImageDraw.Draw(image).rectangle((35,25,125,75),fill='#2255bb');buffer=io.BytesIO();image.save(buffer,'WEBP')
   router.config['visionOrder']=[route for route in original['visionOrder'] if route['provider']=='gemini' and route['model'] in MODELS['gemini']]
   report['providers']['geminiVision']=result_for(router,'vision','gemini',lambda:router.json('Inspect the supplied simple image. Return JSON {"ok":true} if a blue rectangle is visible, otherwise {"ok":false}. No prose.',{'task':'vision-input-response-check'},vision=buffer.getvalue()).get('ok') is True)
  else:report['providers']['geminiVision']={'status':'not-configured'}
  if os.getenv('CLOUDFLARE_API_TOKEN') and os.getenv('CLOUDFLARE_FREE_PLAN')=='true':
   if not re.fullmatch(r'[a-fA-F0-9]{32}',os.getenv('CLOUDFLARE_ACCOUNT_ID','')):
    report['providers']['cloudflareImage']={'status':'failed','code':'invalid-account-id','attempts':[]}
   else:
    # A local fallback cannot falsely pass a Cloudflare diagnostic.
    router.config['imageOrder']=[m for m in original['imageOrder'] if m in IMAGE_MODELS];router.config['localFallback']=False
    report['providers']['cloudflareImage']=result_for(router,'image','cloudflare',lambda:bool(router.image('A single blue rectangular metal block on a neutral surface. Nonliving objects only. No text, people, animals or plants.',{}, {'role':'hero'},{})))
  else:report['providers']['cloudflareImage']={'status':'not-configured'}
  required=all(report['providers'].get(name,{}).get('status')=='passed' for name in ['geminiText','geminiVision'])
  optional=all(report['providers'].get(name,{}).get('status')=='passed' for name in ['groqText','cloudflareImage'])
  report['status']=('passed' if optional else 'passed-with-optional-warnings') if required else 'needs-attention'
  report['requiredProviderChecksPassed']=required;report['providerTrace']=router.events
 output.mkdir(parents=True,exist_ok=True);temporary=output/'diagnostic.tmp';temporary.write_text(json.dumps(report,indent=2)+'\n');temporary.replace(output/'diagnostic.json')
 return report

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--allow-api',action='store_true',help='Explicitly request bounded free-policy API/vision/image tests; consumes provider quota.');args=parser.parse_args()
 try:result=run(os.getenv('TG_OUTPUT_DIR',str(ROOT.parent/'technogalaxy-diagnostics')),args.allow_api)
 except Exception as error:result={'status':'diagnostic-failed','code':failure_code(error),'credentialsPrinted':False,'publicationPerformed':False}
 print(json.dumps(result,indent=2));raise SystemExit(1 if result['status'] in ['blocked','needs-attention','diagnostic-failed'] else 0)
