import json,unittest
from pathlib import Path
R=Path(__file__).resolve().parents[1]
class MultipleAdsTests(unittest.TestCase):
 def setUp(self):self.a=json.loads((R/'src/config.json').read_text())['ads'];self.js=(R/'src/client/consent.js').read_text()
 def test_supplied_unit_only(self):self.assertEqual(set(self.a['adsense']['slots'].values()),{'7642305346'});self.assertEqual(self.a['adsense']['clientId'],'ca-pub-1892650351429755');self.assertEqual(self.a['adsense']['slots']['default'],'7642305346')
 def test_four_manual_article_positions(self):
  for pos in ['article-after-cover','article-section-8','article-after-reading','page-close']:self.assertEqual(self.a['adsense']['slots'][pos],'7642305346')
  self.assertEqual(self.a['placementNetworks']['article-section-4'],'adsterra')
 def test_responsive_code_attributes(self):
  for text in ["ad.style.cssText='display:block'","ad.dataset.adFormat='auto'","ad.dataset.fullWidthResponsive='true'","ad.dataset.adSlot=String(unit)"]:self.assertIn(text,self.js)
 def test_responsive_container_not_fixed_height(self):
  css=(R/'src/client/styles.css').read_text();self.assertIn('width:100%;height:auto;min-height:280px;max-height:none;overflow:visible',css)
 def test_no_repeat_for_requested_or_filled_units(self):self.assertIn("attempted(slot,network)",self.js);self.assertIn("slot.dataset.adAttempted",self.js);self.assertIn("attributeFilter:['data-ad-status']",self.js)
 def test_noncontent_routes_excluded(self):self.assertIn('404/',self.a['excludedRoutes']);self.assertIn('contact/',self.a['excludedRoutes']);self.assertIn("type!=='redirect'",(R/'automation/build.mjs').read_text())
 def test_auto_ads_and_manual_can_coexist(self):self.assertTrue(self.a['adsense']['autoAds']);self.assertIn('Object.values(cfg.adsense?.slots||{}).some',self.js)
 def test_content_breaks_remain_limited(self):self.assertEqual(self.a['maxInArticleBody'],2);self.assertEqual(self.a['bodyBreaksAfterSections'],[4,8]);self.assertFalse(self.a['autoRefresh']);self.assertFalse(self.a['sticky'])
if __name__=='__main__':unittest.main()
