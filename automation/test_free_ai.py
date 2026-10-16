import io,json,os,tempfile,unittest,copy
from pathlib import Path
from datetime import datetime,timezone,timedelta
from unittest.mock import patch,Mock
from PIL import Image
from free_ai import Ledger,FreeOnlyError,MinuteBudget,FreeRouter,structured,evidence_graphic,ready,utcnow
from persist_free_usage import validate,prune_expired
class FreeTests(unittest.TestCase):
 def env(self):return {'TG_FREE_ONLY_CONFIRMED':'true','TG_FREE_VERIFIED_AT':utcnow().date().isoformat(),'GEMINI_API_KEY':'unit-test-only','GEMINI_FREE_PLAN':'true','GROQ_API_KEY':'unit-test-only','GROQ_FREE_PLAN':'true'}
 def budget(self):return {'gemini':{'requestsPerDay':2,'requestsPerMinute':1,'reservedTokensPerDay':100,'reservedTokensPerMinute':100}}
 def response(self,obj,status=200,content=None):
  m=Mock();m.status_code=status;m.json.return_value=obj;m.content=content or json.dumps(obj).encode();m.headers={'Content-Type':'application/json'};return m
 def test_expired_verification_blocks_activation(self):
  e=self.env();e['TG_FREE_VERIFIED_AT']=(utcnow()-timedelta(days=31)).date().isoformat()
  with patch.dict(os.environ,e,clear=True):self.assertFalse(ready())
 def test_future_verification_rejected(self):
  e=self.env();e['TG_FREE_VERIFIED_AT']=(utcnow()+timedelta(days=1)).date().isoformat()
  with patch.dict(os.environ,e,clear=True):self.assertFalse(ready())
 def test_no_implicit_activation_with_only_key(self):
  with patch.dict(os.environ,{'GEMINI_API_KEY':'unit-test-only'},clear=True):self.assertFalse(ready())
 def test_reservations_persist_before_requests(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'usage.json';Ledger(p,self.budget()).reserve('gemini',40);entry=json.loads(p.read_text())['days'][utcnow().date().isoformat()]['gemini'];self.assertEqual(entry['tokens'],40);self.assertEqual(entry['requests'],1)
 def test_minute_limit_does_not_increment(self):
  with tempfile.TemporaryDirectory() as t:
   ledger=Ledger(Path(t)/'usage.json',self.budget());ledger.reserve('gemini',40)
   with self.assertRaises(MinuteBudget):ledger.reserve('gemini',40)
   self.assertEqual(json.loads(ledger.path.read_text())['days'][utcnow().date().isoformat()]['gemini']['requests'],1)
 def test_daily_limit_does_not_increment(self):
  with tempfile.TemporaryDirectory() as t:
   b=self.budget();b['gemini']['requestsPerMinute']=3;ledger=Ledger(Path(t)/'usage.json',b);ledger.reserve('gemini',20);ledger.reserve('gemini',20)
   with self.assertRaises(FreeOnlyError):ledger.reserve('gemini',20)
 def test_oversized_request_rejected_before_reserve(self):
  with tempfile.TemporaryDirectory() as t:
   ledger=Ledger(Path(t)/'usage.json',self.budget())
   with self.assertRaises(FreeOnlyError):ledger.reserve('gemini',101)
   self.assertFalse(ledger.path.exists())
 def test_corrupt_state_is_not_reset(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'usage.json';p.write_text('broken')
   with self.assertRaises(FreeOnlyError):Ledger(p,self.budget()).reserve('gemini',1)
   self.assertEqual(p.read_text(),'broken')
 def test_negative_counters_fail_closed(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'usage.json';p.write_text(json.dumps({'version':1,'days':{utcnow().date().isoformat():{'gemini':{'requests':-1,'tokens':0,'neurons':0,'events':[],'blocked':False}}}}))
   with self.assertRaises(FreeOnlyError):Ledger(p,self.budget()).reserve('gemini',1)
 def test_shared_provider_block_applies_to_all_models(self):
  with tempfile.TemporaryDirectory() as t:
   ledger=Ledger(Path(t)/'usage.json',self.budget());ledger.reserve('gemini',1);ledger.block('gemini')
   with self.assertRaises(FreeOnlyError):ledger.reserve('gemini',1)
 def test_gemini_routes_only_to_fixed_free_api(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('free_ai.requests.Session') as session:
   session.return_value.post.return_value=self.response({'candidates':[{'finishReason':'STOP','content':{'parts':[{'text':'{"approved":true}'}]}}]})
   router=FreeRouter(Path(t)/'usage.json');self.assertTrue(router.json('Review this',{'x':'test'},max_tokens=100)['approved']);args=session.return_value.post.call_args;self.assertTrue(args.args[0].startswith('https://generativelanguage.googleapis.com/'));self.assertFalse(args.kwargs['allow_redirects']);self.assertNotIn('tools',args.kwargs['json'])
 def test_429_falls_back_to_other_provider_not_same_account(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('free_ai.requests.Session') as session:
   session.return_value.post.side_effect=[self.response({},429),self.response({'choices':[{'finish_reason':'stop','message':{'content':'{"ok":true}'}}]})]
   router=FreeRouter(Path(t)/'usage.json');self.assertTrue(router.json('Small review',{'x':'test'},max_tokens=100)['ok']);self.assertEqual(session.return_value.post.call_count,2);self.assertIn('api.groq.com',session.return_value.post.call_args.args[0]);self.assertEqual(router.events[-1]['provider'],'groq')
 def test_failures_retain_reserved_usage(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('free_ai.requests.Session') as session:
   session.return_value.post.return_value=self.response({},403);router=FreeRouter(Path(t)/'usage.json')
   with self.assertRaises(FreeOnlyError):router.json('Small review',{},max_tokens=100)
   records=json.loads(router.ledger.path.read_text())['days'][utcnow().date().isoformat()];self.assertGreater(records['gemini']['tokens'],0)
 def test_unknown_models_never_called(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('free_ai.requests.Session') as session:
   router=FreeRouter(Path(t)/'usage.json');router.config['textOrder']=[{'provider':'gemini','model':'paid-premium-model'}]
   with self.assertRaises(FreeOnlyError):router.json('x',{})
   session.return_value.post.assert_not_called()
 def test_overrides_only_reduce_limits(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,{'TG_GEMINI_REQUESTS_PER_DAY':'99999','TG_GROQ_REQUESTS_PER_DAY':'3'},clear=True):
   r=FreeRouter(Path(t)/'usage.json');self.assertEqual(r.budgets['gemini']['requestsPerDay'],20);self.assertEqual(r.budgets['groq']['requestsPerDay'],3)
 def test_local_fallback_is_informative_and_distinct(self):
  draft={'title':'Documented interface changes and their supported boundaries','category':'computing'};claims={f'C{i}':{'text':f'Documented supported statement {i} about this interface and its published limitations.'} for i in range(1,13)};images=[]
  for role in ['hero','context','mechanism','perspective']:
   raw,plan=evidence_graphic(draft,{'role':role},claims);images.append(raw);self.assertEqual(len(plan['claimIds']),3)
   with Image.open(io.BytesIO(raw)) as im:self.assertEqual(im.size,(1600,900))
  self.assertEqual(len(set(images)),4)
 def test_oversize_claim_is_not_silently_truncated(self):
  claims={f'C{i}':{'text':'A long supported statement '*200} for i in range(1,13)}
  with self.assertRaises(FreeOnlyError):evidence_graphic({'title':'A precise supported article title','category':'ai'},{'role':'hero'},claims)
 def test_image_provider_falls_back_locally_without_credentials(self):
  claims={f'C{i}':{'text':f'Documented supported statement {i} about a source-linked interface limitation.'} for i in range(1,13)}
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('free_ai.requests.Session') as session:
   router=FreeRouter(Path(t)/'usage.json');raw=router.image('A precise nonliving illustration',{'title':'A source-linked interface with documented limits','category':'computing'},{'role':'hero'},claims);self.assertTrue(raw);self.assertEqual(router.last_image_method,'local-evidence-graphic');self.assertEqual(len(router.last_image_plan['claimIds']),3);session.return_value.post.assert_not_called()
 def test_cloudflare_only_uses_approved_direct_endpoint(self):
  import base64
  image=io.BytesIO();Image.new('RGB',(100,100),'blue').save(image,'PNG');env=self.env()|{'CLOUDFLARE_API_TOKEN':'unit-test-only','CLOUDFLARE_FREE_PLAN':'true','CLOUDFLARE_ACCOUNT_ID':'a'*32}
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,env,clear=True),patch('free_ai.requests.Session') as session:
   session.return_value.post.return_value=self.response({'success':True,'result':{'image':base64.b64encode(image.getvalue()).decode()}});router=FreeRouter(Path(t)/'usage.json');raw=router.image('A source-grounded nonliving illustration',{}, {'role':'hero'},{});self.assertTrue(raw);self.assertIn('https://api.cloudflare.com/client/v4/accounts/',session.return_value.post.call_args.args[0]);entry=json.loads(router.ledger.path.read_text())['days'][utcnow().date().isoformat()]['cloudflare'];self.assertEqual(entry['neurons'],1024)
 def test_usage_persistence_rejects_unknown_fields(self):
  with self.assertRaises(AssertionError):validate({'version':1,'days':{},'secret':'must-not-store'})
 def test_idle_persistence_prunes_expired_days(self):
  old=(utcnow()-timedelta(days=5)).date().isoformat()
  self.assertEqual(validate(prune_expired({'version':1,'days':{old:{}}})),{'version':1,'days':{}})
 def test_persistence_does_not_prune_future_or_malformed_dates(self):
  for day in [(utcnow()+timedelta(days=1)).date().isoformat(),'bad-date']:
   with self.assertRaises((AssertionError,ValueError)):prune_expired({'version':1,'days':{day:{}}})
 def test_invalid_structured_result_rejected(self):
  with self.assertRaises(FreeOnlyError):structured('not a JSON object')
  with self.assertRaises(FreeOnlyError):structured('[]')
if __name__=='__main__':unittest.main()
