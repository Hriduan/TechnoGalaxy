import json,unittest
from pathlib import Path
R=Path(__file__).resolve().parents[1]
class AdDeliveryTests(unittest.TestCase):
 def setUp(self):self.cfg=json.loads((R/'src/config.json').read_text())['ads'];self.js=(R/'src/client/consent.js').read_text()
 def test_auto_ads_without_invented_units(self):self.assertTrue(self.cfg['adsense']['autoAds']);self.assertEqual(set(self.cfg['adsense']['slots'].values()),{'7642305346'});self.assertTrue(self.cfg['adsense']['enabled'])
 def test_paused_bootstrap_before_request(self):
  start=self.js[self.js.index('function startGoogle()'):self.js.index('function resumeGoogle()')];self.assertLess(start.index('pauseAdRequests=1'),start.index("script('https://pagead2"));self.assertIn('CONSENT_API_READY',start);self.assertIn('CONSENT_DATA_READY',start)
 def test_real_permission_not_geography_guess(self):
  self.assertIn("tc.gdprApplies===false",self.js);self.assertIn("tc.vendor?.consents?.[755]===true",self.js);self.assertIn("tc.purpose?.consents?.[1]===true",self.js);self.assertNotIn('ipapi',self.js);self.assertNotIn('navigator.language',self.js);self.assertNotIn('cmpApprovedId',self.js)
 def test_auto_ads_resumes_independently_of_manual_slots(self):
  resume=self.js[self.js.index('function resumeGoogle()'):self.js.index('function refreshState()')];self.assertIn('pauseAdRequests=0',resume);self.assertNotIn('slots',resume);self.assertIn('requestNonPersonalizedAds',resume)
 def test_adsterra_separate_explicit_permission(self):self.assertEqual(self.cfg['adsterra']['consentIntegration'],'publisher-explicit-opt-in');self.assertIn("localAllowed(network)",self.js)
 def test_original_tag_no_unapproved_wrapper(self):self.assertNotIn("createElement('iframe')",self.js);self.assertNotIn('srcdoc',self.js);self.assertIn("script(unit.scriptUrl,mount,'adsterra')",self.js);self.assertIn("window.atOptions=",self.js)
 def test_once_per_page_and_unconfigured_hidden(self):self.assertIn('adsterraKeys.has(unit.key)',self.js);self.assertIn('data-ad-unconfigured',(R/'automation/build.mjs').read_text());self.assertIn('data-ad-duplicate',(R/'src/client/styles.css').read_text())
 def test_no_intrusive_tags_enabled(self):
  self.assertTrue(self.cfg['adsterra']['slots']['article-after-reading']['enabled']);self.assertFalse(self.cfg['adsterra']['socialBar']['enabled']);self.assertFalse(self.cfg['adsterra']['smartlink']['enabled']);self.assertNotIn('bicea.org/14',self.js);self.assertNotIn('arwf.org',self.js)
 def test_policy_and_status_present(self):self.assertIn('function diagnostic()',self.js);self.assertIn('No consent strings or personal identifiers',self.js);self.assertEqual(self.cfg['consentVersion'],'ad-delivery-v3');self.assertTrue((R/'docs/AD-DELIVERY-FIX.md').exists())
if __name__=='__main__':unittest.main()
