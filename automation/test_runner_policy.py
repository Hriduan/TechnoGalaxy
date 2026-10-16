from test_support import enable_legacy_fixture
import json,os,unittest
from pathlib import Path
from datetime import datetime,timezone,timedelta
from unittest.mock import patch
from runner_policy import report
R=Path(__file__).resolve().parents[1]
class RunnerPolicyTests(unittest.TestCase):
 def setUp(self):enable_legacy_fixture(self)
 def env(self):return {'GITHUB_REPOSITORY_VISIBILITY':'private','TG_ACTIONS_FREE_ONLY_CONFIRMED':'true','TG_FREE_VERIFIED_AT':datetime.now(timezone.utc).date().isoformat()}
 def result(self,env):
  with patch.dict(os.environ,env,clear=True):return report()
 def test_local_supported(self):self.assertTrue(self.result({})['allowed'])
 def test_public_requires_no_private_confirmation(self):self.assertTrue(self.result({'GITHUB_REPOSITORY_VISIBILITY':'public'})['allowed'])
 def test_private_confirmed_supported(self):self.assertTrue(self.result(self.env())['allowed'])
 def test_internal_confirmed_supported(self):self.assertTrue(self.result(self.env()|{'GITHUB_REPOSITORY_VISIBILITY':'internal'})['allowed'])
 def test_private_without_confirmation_blocked(self):self.assertFalse(self.result(self.env()|{'TG_ACTIONS_FREE_ONLY_CONFIRMED':'false'})['allowed'])
 def test_confirmation_is_exact_true(self):self.assertFalse(self.result(self.env()|{'TG_ACTIONS_FREE_ONLY_CONFIRMED':'TRUE'})['allowed'])
 def test_private_expired_blocked(self):self.assertFalse(self.result(self.env()|{'TG_FREE_VERIFIED_AT':(datetime.now(timezone.utc)-timedelta(days=31)).date().isoformat()})['allowed'])
 def test_private_future_blocked(self):self.assertFalse(self.result(self.env()|{'TG_FREE_VERIFIED_AT':(datetime.now(timezone.utc)+timedelta(days=1)).date().isoformat()})['allowed'])
 def test_private_invalid_date_blocked(self):self.assertFalse(self.result(self.env()|{'TG_FREE_VERIFIED_AT':'not-a-date'})['allowed'])
 def test_actions_unknown_visibility_blocked(self):self.assertFalse(self.result({'GITHUB_ACTIONS':'true'})['allowed'])
 def test_unrecognized_visibility_blocked(self):self.assertFalse(self.result({'GITHUB_REPOSITORY_VISIBILITY':'unknown'})['allowed'])
 def test_no_billing_guarantee_or_secret_disclosure(self):
  r=self.result(self.env()|{'GEMINI_API_KEY':'secret-not-in-report'});self.assertFalse(r['billingVerifiedByCode']);self.assertNotIn('secret-not-in-report',json.dumps(r))
 def test_workflow_supports_private_and_separates_deploy(self):
  s=(R/'.github/workflows/publish.yml').read_text();self.assertIn("github.event.repository.private == false || vars.TG_ACTIONS_FREE_ONLY_CONFIRMED == 'true'",s);self.assertIn('python3 automation/runner_policy.py --strict',s);self.assertIn('-e TG_ACTIONS_FREE_ONLY_CONFIRMED',s);self.assertIn('  deploy:',s);self.assertIn('    needs: publish',s);self.assertIn("vars.TG_PAGES_DEPLOY_ENABLED != 'false'",s);self.assertNotIn('environment:',s.split('  deploy:')[0])
 def test_publisher_private_unconfirmed_stops_before_router(self):
  from publish import run
  with patch.dict(os.environ,self.env()|{'TG_ACTIONS_FREE_ONLY_CONFIRMED':'false','AUTO_PUBLISH_ENABLED':'true'},clear=True),patch('publish.FreeRouter') as router:
   self.assertIn('runner eligibility',run());router.assert_not_called()
if __name__=='__main__':unittest.main()
