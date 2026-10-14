import json,unittest
from pathlib import Path
R=Path(__file__).resolve().parents[1]
class AdsTxtTests(unittest.TestCase):
 def test_exact_authorized_seller_line(self):
  self.assertIn('google.com, pub-1892650351429755, DIRECT, f08c47fec0942fa0',(R/'src/ads.txt').read_text().splitlines());self.assertNotIn('http',(R/'src/ads.txt').read_text());self.assertTrue((R/'src/ads.txt').read_text().endswith('\n'))
 def test_publisher_configured_without_inventing_live_units_or_consent(self):
  ads=json.loads((R/'src/config.json').read_text())['ads'];self.assertEqual(ads['adsense']['clientId'],'ca-pub-1892650351429755');self.assertFalse(ads['adsense']['enabled']);self.assertEqual(ads['adsense']['slots'],{});self.assertIsNone(ads['cmpApprovedId']);self.assertFalse(ads['cmpCertificationVerified'])
 def test_generated_file_is_preserved_and_staged(self):
  build=(R/'automation/build.mjs').read_text();self.assertIn("read('src/ads.txt')",build);self.assertIn("write('ads.txt',adsTxt)",build);self.assertIn('ads\\.txt',(R/'automation/stage-public.mjs').read_text())
 def test_public_checker_requires_authorization(self):self.assertIn('Missing or incorrect ads.txt publisher record',(R/'automation/check.mjs').read_text())
if __name__=='__main__':unittest.main()
