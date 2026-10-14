import copy,json,os,tempfile,unittest
from pathlib import Path
from datetime import datetime,timezone,timedelta
from unittest.mock import patch,Mock
from diagnose import run
from free_ai import failure_code,FreeOnlyError
ROOT=Path(__file__).resolve().parents[1]
class DiagnosticTests(unittest.TestCase):
 def env(self):return {'TG_FREE_ONLY_CONFIRMED':'true','TG_FREE_VERIFIED_AT':datetime.now(timezone.utc).date().isoformat(),'GEMINI_API_KEY':'private-gemini-fixture','GEMINI_FREE_PLAN':'true','GROQ_API_KEY':'private-groq-fixture','GROQ_FREE_PLAN':'true','CLOUDFLARE_API_TOKEN':'private-cloudflare-fixture','CLOUDFLARE_ACCOUNT_ID':'a'*32,'CLOUDFLARE_FREE_PLAN':'true','AUTO_PUBLISH_ENABLED':'true','GITHUB_REPOSITORY_VISIBILITY':'public'}
 def router(self):
  router=Mock();router.config=json.loads((ROOT/'src/free-providers.json').read_text());router.failures=[];router.events=[];router.json.return_value={'ok':True};router.image.return_value=b'fixture-image-tested-separately';return router
 def test_offline_default_never_constructs_router(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('diagnose.FreeRouter') as router:
   self.assertEqual(run(t)['status'],'offline-only');router.assert_not_called()
 def test_expired_confirmation_makes_no_provider_call(self):
  env=self.env();env['TG_FREE_VERIFIED_AT']=(datetime.now(timezone.utc)-timedelta(days=31)).date().isoformat()
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,env,clear=True),patch('diagnose.FreeRouter') as router:
   self.assertEqual(run(t,True)['status'],'blocked');router.assert_not_called()
 def test_private_unconfirmed_cannot_start_probe(self):
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env()|{'GITHUB_REPOSITORY_VISIBILITY':'private'},clear=True),patch('diagnose.FreeRouter') as router:
   self.assertEqual(run(t,True)['status'],'blocked');router.assert_not_called()
 def test_success_is_not_publication_and_contains_no_keys(self):
  mock=self.router()
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('diagnose.FreeRouter',return_value=mock):
   result=run(t,True);self.assertEqual(result['status'],'passed');self.assertFalse(result['publicationPerformed']);self.assertEqual(mock.json.call_count,3);self.assertEqual(mock.image.call_count,1);self.assertEqual([p.name for p in Path(t).iterdir()],['diagnostic.json'])
   encoded=json.dumps(result)
   for name in ['GEMINI_API_KEY','GROQ_API_KEY','CLOUDFLARE_API_TOKEN']:self.assertNotIn(self.env()[name],encoded)
   self.assertNotIn('local-evidence-graphic',mock.config['imageOrder']);self.assertFalse(mock.config['localFallback'])
 def test_gemini_failure_is_not_hidden_by_groq_success(self):
  mock=self.router();mock.json.side_effect=[FreeOnlyError('Private error text must never be copied'),{'ok':True},{'ok':True}]
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('diagnose.FreeRouter',return_value=mock):
   result=run(t,True);self.assertEqual(result['status'],'needs-attention');self.assertEqual(result['providers']['geminiText']['status'],'failed');self.assertNotIn('Private error text',json.dumps(result))
 def test_unavailable_optional_provider_is_warning(self):
  env=self.env();env.pop('GROQ_API_KEY');env.pop('CLOUDFLARE_API_TOKEN');mock=self.router()
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,env,clear=True),patch('diagnose.FreeRouter',return_value=mock):
   result=run(t,True);self.assertEqual(result['status'],'passed-with-optional-warnings');mock.image.assert_not_called()
 def test_bad_cloudflare_account_never_calls_image_api(self):
  mock=self.router()
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env()|{'CLOUDFLARE_ACCOUNT_ID':'invalid'},clear=True),patch('diagnose.FreeRouter',return_value=mock):
   result=run(t,True);self.assertEqual(result['providers']['cloudflareImage']['code'],'invalid-account-id');mock.image.assert_not_called()
 def test_never_writes_inside_source(self):
  with self.assertRaises(ValueError):run(ROOT/'diagnostic-test-should-not-exist',False)
 def test_false_response_cannot_pass(self):
  mock=self.router();mock.json.return_value={'ok':False}
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env(),clear=True),patch('diagnose.FreeRouter',return_value=mock):self.assertEqual(run(t,True)['status'],'needs-attention')
 def test_failure_codes_do_not_disclose_arbitrary_messages(self):
  self.assertEqual(failure_code(FreeOnlyError('Free provider unavailable (HTTP 429); private-value')),'http-429')
  self.assertEqual(failure_code(ValueError('private-value')),'invalid-response-or-policy-rejection')
 def test_workflow_diagnostics_opt_in_and_no_promotion(self):
  workflow=(ROOT/'.github/workflows/publish.yml').read_text();self.assertIn('      diagnose:',workflow);self.assertIn('inputs.generate && !inputs.diagnose',workflow);self.assertIn('entry=(/app/automation/diagnose.py --allow-api)',workflow);self.assertIn('outcome=${PIPESTATUS[0]}',workflow);self.assertIn('GITHUB_REPOSITORY_VISIBILITY',workflow);self.assertIn('retention-days: 1',workflow)
 def test_private_confirmed_can_test_same_provider_routes(self):
  mock=self.router()
  with tempfile.TemporaryDirectory() as t,patch.dict(os.environ,self.env()|{'GITHUB_REPOSITORY_VISIBILITY':'private','TG_ACTIONS_FREE_ONLY_CONFIRMED':'true'},clear=True),patch('diagnose.FreeRouter',return_value=mock):
   r=run(t,True);self.assertEqual(r['status'],'passed');self.assertEqual(mock.json.call_count,3);self.assertEqual(mock.image.call_count,1);self.assertFalse(r['publicationPerformed'])
if __name__=='__main__':unittest.main()
