"""Free/nonbillable-account-only routing. No paid endpoint or billing escalation.
Local counters reserve before requests. Actual account quotas/terms remain authoritative.
"""
import base64,copy,hashlib,io,json,math,os,re,time,fcntl
from datetime import datetime,timezone,timedelta
from pathlib import Path
import requests
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1]
class FreeOnlyError(Exception):pass
class MinuteBudget(FreeOnlyError):
 def __init__(self,seconds):self.seconds=seconds;super().__init__('Wait for local free minute budget')
def failure_code(error):
 """Fixed diagnostic codes only: never print provider bodies, prompts or secrets."""
 if isinstance(error,FreeOnlyError):
  message=str(error)
  status=re.search(r'HTTP (\d{3})',message)
  if status:return 'http-'+status.group(1)
  for prefix,code in [('Local daily free budget','local-daily-budget'),('Local minute','local-minute-budget'),('Request is larger','request-too-large'),('Provider unavailable or quota','provider-blocked-for-day'),('Provider is not configured','provider-not-configured'),('Free-only plan','verification-missing-or-expired'),('Invalid Cloudflare account','invalid-account-id'),('Provider request failed','network-failure'),('Quota state unreadable','quota-state-unreadable'),('Invalid quota','invalid-quota-state'),('Incomplete or blocked','incomplete-model-output'),('Model did not return','invalid-json-output')]:
   if message.startswith(prefix):return code
 return 'invalid-response-or-policy-rejection'
MODELS={'gemini':{'gemini-3.1-flash-lite','gemini-2.5-flash'},'groq':{'openai/gpt-oss-120b','openai/gpt-oss-20b'}}
IMAGE_MODELS={'@cf/black-forest-labs/flux-1-schnell','@cf/bytedance/stable-diffusion-xl-lightning'}
def utcnow():return datetime.now(timezone.utc)
def has_vision_credentials():
 return bool(os.getenv('GEMINI_API_KEY')) and os.getenv('GEMINI_FREE_PLAN')=='true'
def ready():
 if os.getenv('TG_FREE_ONLY_CONFIRMED')!='true':return False
 try:
  stamp=datetime.fromisoformat(os.getenv('TG_FREE_VERIFIED_AT','')).replace(tzinfo=timezone.utc)
  if not timedelta(0)<=utcnow()-stamp<=timedelta(days=30):return False
 except ValueError:return False
 return any(os.getenv(k) and os.getenv(p)=='true' for k,p in [('GEMINI_API_KEY','GEMINI_FREE_PLAN'),('GROQ_API_KEY','GROQ_FREE_PLAN')])
class Ledger:
 def __init__(self,path,budgets):self.path=Path(path);self.budgets=budgets;self.path.parent.mkdir(parents=True,exist_ok=True)
 def reserve(self,provider,tokens=0,neurons=0):
  if provider not in self.budgets:raise FreeOnlyError('Unknown free provider')
  now=utcnow();day=now.date().isoformat();timestamp=now.timestamp();budget=self.budgets[provider]
  with open(str(self.path)+'.lock','a') as lock:
   fcntl.flock(lock,fcntl.LOCK_EX)
   try:state=json.loads(self.path.read_text()) if self.path.exists() else {'version':1,'days':{}}
   except (ValueError,OSError):raise FreeOnlyError('Quota state unreadable; stop rather than reset it')
   if state.get('version')!=1 or not isinstance(state.get('days'),dict):raise FreeOnlyError('Invalid quota state')
   state['days']={d:v for d,v in state['days'].items() if d>=str(now.date()-timedelta(days=2))};records=state['days'].setdefault(day,{})
   entry=records.setdefault(provider,{'requests':0,'tokens':0,'neurons':0,'events':[],'blocked':False})
   if any(type(entry.get(k)) is not int or entry[k]<0 for k in ['requests','tokens','neurons']) or not isinstance(entry.get('events'),list):raise FreeOnlyError('Invalid quota counters; stop rather than reset them')
   recent=[e for e in entry['events'] if timestamp-e['at']<60]
   if entry.get('blocked'):raise FreeOnlyError('Provider unavailable or quota exhausted for UTC day')
   if entry['requests']+1>budget['requestsPerDay'] or entry['tokens']+tokens>budget.get('reservedTokensPerDay',0) or entry['neurons']+neurons>budget.get('neuronsPerDay',0):raise FreeOnlyError('Local daily free budget exhausted')
   if tokens>budget.get('reservedTokensPerMinute',0):raise FreeOnlyError('Request is larger than the conservative free minute budget')
   if len(recent)+1>budget['requestsPerMinute'] or sum(e['tokens'] for e in recent)+tokens>budget.get('reservedTokensPerMinute',0):raise MinuteBudget(max(1,61-(timestamp-min(e['at'] for e in recent))))
   entry.update(requests=entry['requests']+1,tokens=entry['tokens']+tokens,neurons=entry['neurons']+neurons,events=recent+[{'at':timestamp,'tokens':tokens}]);self._write(state)
 def block(self,provider):
  with open(str(self.path)+'.lock','a') as lock:
   fcntl.flock(lock,fcntl.LOCK_EX)
   state=json.loads(self.path.read_text());state['days'][utcnow().date().isoformat()][provider]['blocked']=True;self._write(state)
 def _write(self,state):
  temporary=self.path.with_suffix('.tmp');temporary.write_text(json.dumps(state,indent=2)+'\n');temporary.replace(self.path)

def structured(text):
 if not isinstance(text,str) or len(text)>350000:raise FreeOnlyError('Invalid model response size')
 text=text.strip()
 if text.startswith('```'):text=re.sub(r'^```(?:json)?\s*|\s*```$','',text)
 try:obj=json.loads(text)
 except ValueError:raise FreeOnlyError('Model did not return valid JSON')
 if not isinstance(obj,dict):raise FreeOnlyError('Structured response must be an object')
 return obj
class FreeRouter:
 def __init__(self,ledger_path):
  self.config=json.loads((ROOT/'src/free-providers.json').read_text());self.budgets=copy.deepcopy(self.config['budgets']);self.events=[];self.failures=[];self.last_image_plan=None;self.last_image_method=None
  # Owner-supplied lower limits may reduce, never increase, checked-in ceilings.
  for provider,budget in self.budgets.items():
   for k,v in list(budget.items()):
    if k=='reservedNeuronsPerImage':continue
    override=os.getenv('TG_'+provider.upper()+'_'+re.sub(r'(?<!^)(?=[A-Z])','_',k).upper())
    if override:
     try:budget[k]=min(v,max(0,int(override)))
     except ValueError:raise FreeOnlyError('Invalid local budget override')
  self.ledger=Ledger(ledger_path,self.budgets)
 def _credentials(self,provider):
  if not ready():raise FreeOnlyError('Free-only plan/quota verification missing or expired')
  env={'gemini':('GEMINI_API_KEY','GEMINI_FREE_PLAN'),'groq':('GROQ_API_KEY','GROQ_FREE_PLAN'),'cloudflare':('CLOUDFLARE_API_TOKEN','CLOUDFLARE_FREE_PLAN')}
  key,flag=env[provider]
  if os.getenv(flag)!='true' or not os.getenv(key):raise FreeOnlyError('Provider is not configured as a verified nonbillable free account')
  return os.environ[key]
 def _post(self,provider,url,headers,payload,tokens=0,neurons=0):
  for attempt in range(3):
   try:self.ledger.reserve(provider,tokens,neurons);break
   except MinuteBudget as wait:
    if attempt==2:raise FreeOnlyError('Local minute capacity unavailable')
    time.sleep(min(61,wait.seconds))
  session=requests.Session();session.trust_env=False
  try:response=session.post(url,headers=headers,json=payload,timeout=(10,self.config['providerTimeoutSeconds']),allow_redirects=False)
  except requests.RequestException:raise FreeOnlyError('Provider request failed; reservation retained')
  finally:session.close()
  if response.status_code in [401,402,403,429]:self.ledger.block(provider)
  if response.status_code!=200:raise FreeOnlyError('Free provider unavailable (HTTP '+str(response.status_code)+'); no upgrade or paid retry')
  if len(response.content)>16000000:raise FreeOnlyError('Provider response exceeds size limit')
  return response
 def json(self,system,payload,vision=None,max_tokens=None):
  last='No eligible free model'
  text=json.dumps(payload,ensure_ascii=False,separators=(',',':'));out=self.config['maxVisionOutputTokens'] if vision else min(max_tokens or self.config['maxOutputTokens'],self.config['maxOutputTokens'])
  # A UTF-8-byte reservation deliberately overestimates normal text token counts.
  reserve=len((system+text).encode())+out+(self.config['visionReservedInputTokens'] if vision else 0)
  for route in self.config['visionOrder'] if vision else self.config['textOrder']:
   provider,model=route['provider'],route['model'];route_out=min(out,5000) if provider=='groq' else out;route_reserve=reserve-out+route_out
   if model not in MODELS.get(provider,set()):continue
   try:
    key=self._credentials(provider)
    if provider=='gemini':
     parts=[{'text':text}]
     if vision:parts.append({'inlineData':{'mimeType':'image/webp','data':base64.b64encode(vision).decode()}})
     body={'systemInstruction':{'parts':[{'text':system}]},'contents':[{'role':'user','parts':parts}],'generationConfig':{'responseMimeType':'application/json','maxOutputTokens':route_out,'temperature':0.35}}
     if model=='gemini-2.5-flash':body['generationConfig']['thinkingConfig']={'thinkingBudget':0}
     response=self._post(provider,'https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{'x-goog-api-key':key,'Content-Type':'application/json'},body,tokens=route_reserve)
     data=response.json();candidate=data.get('candidates',[{}])[0]
     if candidate.get('finishReason') not in [None,'STOP']:raise FreeOnlyError('Incomplete or blocked model output')
     answer=''.join(x.get('text','') for x in candidate.get('content',{}).get('parts',[]) if not x.get('thought'))
    else:
     body={'model':model,'messages':[{'role':'system','content':system},{'role':'user','content':text}],'response_format':{'type':'json_object'},'max_completion_tokens':route_out,'temperature':0.35}
     response=self._post(provider,'https://api.groq.com/openai/v1/chat/completions',{'Authorization':'Bearer '+key,'Content-Type':'application/json'},body,tokens=route_reserve)
     data=response.json();choice=data['choices'][0]
     if choice.get('finish_reason') not in [None,'stop']:raise FreeOnlyError('Incomplete model output')
     answer=choice['message']['content']
    result=structured(answer);self.events.append({'task':'vision' if vision else 'text','provider':provider,'model':model});return result
   except (FreeOnlyError,ValueError,KeyError,IndexError,TypeError) as error:
    last=failure_code(error);self.failures.append({'task':'vision' if vision else 'text','provider':provider,'model':model,'code':last})
  raise FreeOnlyError('All eligible free models unavailable, rate-limited, too small for the request or invalid ('+last+'); skip')
 def image(self,prompt,draft,item,claims):
  self.last_image_plan=item;self.last_image_method=None
  for model in self.config['imageOrder']:
   if model=='local-evidence-graphic':
    if self.config.get('localFallback'):
     raw,plan=evidence_graphic(draft,item,claims);self.last_image_plan=plan;self.last_image_method=model;self.events.append({'task':'image','provider':'local','model':model});return raw
    continue
   if model not in IMAGE_MODELS:continue
   try:
    key=self._credentials('cloudflare');account=os.getenv('CLOUDFLARE_ACCOUNT_ID','')
    if not re.fullmatch(r'[a-fA-F0-9]{32}',account):raise FreeOnlyError('Invalid Cloudflare account ID')
    # FLUX schema allows at most 2048 prompt characters. No arbitrary API origin/model overrides.
    body={'prompt':prompt[:2048],'steps':4} if 'flux-' in model else {'prompt':prompt[:2048],'width':1024,'height':1024,'num_steps':4,'negative_prompt':'people, faces, hands, animals, plants, text, logos'}
    response=self._post('cloudflare','https://api.cloudflare.com/client/v4/accounts/'+account+'/ai/run/'+model,{'Authorization':'Bearer '+key,'Content-Type':'application/json'},body,neurons=self.budgets['cloudflare']['reservedNeuronsPerImage'])
    if 'json' in response.headers.get('Content-Type',''):
     data=response.json()
     if data.get('success') is False:raise FreeOnlyError('Image generation did not succeed')
     raw=base64.b64decode(data.get('result',data)['image'],validate=True)
    else:raw=response.content
    with Image.open(io.BytesIO(raw)) as im:
     if im.width>4096 or im.height>4096:raise FreeOnlyError('Image dimensions exceed limit')
     im.verify()
    self.last_image_method=model;self.events.append({'task':'image','provider':'cloudflare','model':model});return raw
   except (FreeOnlyError,ValueError,KeyError,OSError) as error:
    self.failures.append({'task':'image','provider':'cloudflare','model':model,'code':failure_code(error)});continue
  raise FreeOnlyError('No free, accurate visual is available')

def evidence_graphic(draft,item,claims):
 """A claim-linked original infographic, NOT an invented circuit or simulated photo."""
 roles=['hero','context','mechanism','perspective'];index=roles.index(item['role']);ids=list(claims)[index*3:index*3+3]
 if len(ids)!=3:raise FreeOnlyError('Insufficient distinct supported claims for local artwork')
 im=Image.new('RGB',(1600,900),'#0e3028');draw=ImageDraw.Draw(im)
 def font(size,bold=False):
  options=['/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf','/usr/share/fonts/dejavu-sans-fonts/DejaVuSans'+('-Bold' if bold else '')+'.ttf']
  for p in options:
   if Path(p).exists():return ImageFont.truetype(p,size)
  return ImageFont.load_default(size=size)
 def wrap(text,x,y,width,size,line,max_lines,bold=False,fill='#f0fff5'):
  f=font(size,bold);words=str(text).split();lines=[];s=''
  for w in words:
   test=(s+' '+w).strip()
   if draw.textlength(test,font=f)>width and s:lines.append(s);s=w
   else:s=test
  if s:lines.append(s)
  if len(lines)>max_lines:raise FreeOnlyError('Evidence text does not fit the accurate local graphic')
  for row in lines:draw.text((x,y),row,font=f,fill=fill);y+=line
  return y
 draw.rounded_rectangle((24,24,1576,876),radius=28,outline='#5caa8c',width=2)
 draw.text((75,70),'TECHNOGALAXY / EVIDENCE NOTES',font=font(23,True),fill='#a9ebcc')
 wrap(draft['title'],75,190,605,50,64,5,True)
 draw.text((75,630),item['role'].upper()+' / '+str(index+1).zfill(2),font=font(25,True),fill='#edc78d')
 wrap('Supported statements, not a schematic or a measured result.',75,690,590,26,37,3,fill='#bad8c8')
 for n,cid in enumerate(ids):
  y=140+n*218;draw.rounded_rectangle((740,y,1515,y+195),radius=18,fill='#194738',outline='#508c72',width=2)
  draw.text((765,y+15),cid+' / SOURCE-LINKED',font=font(20,True),fill='#edc78d');wrap(claims[cid]['text'],765,y+55,720,25,31,4)
 draw.text((75,820),'Original illustrated summary. Read the sources in the article.',font=font(23),fill='#bad8c8')
 buf=io.BytesIO();im.save(buf,'WEBP',quality=92,method=6)
 plan={'role':item['role'],'subject':'A legible original evidence-note graphic about '+draft['title'],'prompt':'Original typeset claim cards, not a photo, plot or buildable diagram.','whyRelevant':'Shows three distinct supported statements for this article, with their claim identifiers.','claimIds':ids,'alt':'Three source-linked evidence cards about '+draft['category']}
 return buf.getvalue(),plan
