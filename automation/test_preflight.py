from test_support import enable_legacy_fixture
import json,os,unittest
from datetime import datetime,timezone
from unittest.mock import patch
from preflight import report
class ReadinessTests(unittest.TestCase):
 def setUp(self):enable_legacy_fixture(self)
 def env(self):return {'TG_FREE_ONLY_CONFIRMED':'true','TG_FREE_VERIFIED_AT':datetime.now(timezone.utc).date().isoformat(),'GEMINI_API_KEY':'secret-never-print-me','GEMINI_FREE_PLAN':'true','AUTO_PUBLISH_ENABLED':'true'}
 def test_no_secrets_or_network_in_report(self):
  with patch.dict(os.environ,self.env(),clear=True),patch('free_ai.requests.Session') as session:
   result=report();self.assertTrue(result['readyForAttempt']);self.assertNotIn('secret-never-print-me',json.dumps(result));session.assert_not_called()
 def test_groq_alone_cannot_satisfy_vision(self):
  e=self.env();e.pop('GEMINI_API_KEY');e.pop('GEMINI_FREE_PLAN');e.update(GROQ_API_KEY='fixture-only',GROQ_FREE_PLAN='true')
  with patch.dict(os.environ,e,clear=True):self.assertFalse(report()['readyForAttempt'])
 def test_disabled_automation_not_ready(self):
  with patch.dict(os.environ,self.env()|{'AUTO_PUBLISH_ENABLED':'false'},clear=True):self.assertFalse(report()['readyForAttempt'])
 def test_private_unconfirmed_not_ready(self):
  with patch.dict(os.environ,self.env()|{'GITHUB_REPOSITORY_VISIBILITY':'private'},clear=True):self.assertFalse(report()['readyForAttempt'])
 def test_private_confirmed_ready(self):
  with patch.dict(os.environ,self.env()|{'GITHUB_REPOSITORY_VISIBILITY':'private','TG_ACTIONS_FREE_ONLY_CONFIRMED':'true'},clear=True):
   r=report();self.assertTrue(r['readyForAttempt']);self.assertEqual(r['runnerPolicy']['repositoryVisibility'],'private')
if __name__=='__main__':unittest.main()
