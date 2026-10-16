from test_support import enable_legacy_fixture
import unittest,sys,json,copy
from pathlib import Path
from datetime import datetime,timezone,timedelta
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).parent))
from publish import validate_claims,accepted_review,feed_items,candidates,Reject,canonical,Fetcher,run
class PublisherTests(unittest.TestCase):
 def setUp(self):
  enable_legacy_fixture(self)
  text='The new system provides an open interface for developers to retrieve relevant documents with source links.'
  self.sources=[{'id':1,'text':text,'publisher':'Publisher A','url':'https://alpha.example/a'},{'id':2,'text':text,'publisher':'Publisher B','url':'https://beta.example/b'}]
  self.claims={'claims':[{'id':f'C{i}','text':f'The system provides interface feature number {i} for retrieving documents.','evidence':[{'sourceId':1,'quote':text},{'sourceId':2,'quote':text}]} for i in range(1,13)]}
 def test_quotes_must_exist(self):
  obj=copy.deepcopy(self.claims);obj['claims'][0]['evidence'][0]['quote']='Invented material about a newly released feature that the source never states.'
  with self.assertRaises(Reject):validate_claims(obj,self.sources,2)
 def test_unknown_source_rejected(self):
  obj=copy.deepcopy(self.claims);obj['claims'][0]['evidence'][0]['sourceId']=99
  with self.assertRaises(Reject):validate_claims(obj,self.sources,2)
 def test_single_publisher_rejected(self):
  sources=copy.deepcopy(self.sources);sources[1]['publisher']='Publisher A'
  with self.assertRaises(Reject):validate_claims(self.claims,sources,2)
 def test_same_domain_not_independent(self):
  sources=copy.deepcopy(self.sources);sources[1]['url']='https://alpha.example/b'
  with self.assertRaises(Reject):validate_claims(self.claims,sources,2)
 def test_valid_quotes_pass_structural_gate(self):self.assertEqual(len(validate_claims(self.claims,self.sources,2)),12)
 def test_review_requires_all_flags(self):
  review={'approved':True,'allClaimsSupported':True,'headlineAccurate':True,'originalWriting':True,'sameStory':True,'keywordStuffing':False,'unsupportedClaims':[],'issues':[]};self.assertTrue(accepted_review(review))
  for key in ['approved','allClaimsSupported','headlineAccurate','originalWriting','sameStory']:
   wrong=review|{key:False};self.assertFalse(accepted_review(wrong))
  self.assertFalse(accepted_review(review|{'keywordStuffing':True}));self.assertFalse(accepted_review(review|{'issues':['Uncertain']}))
 def test_rss_age_and_rumor_filters(self):
  now=datetime.now(timezone.utc);fresh=(now-timedelta(hours=2)).strftime('%a, %d %b %Y %H:%M:%S GMT');old=(now-timedelta(days=10)).strftime('%a, %d %b %Y %H:%M:%S GMT')
  feed=f'<rss><channel><item><title>New GPU interface</title><link>https://alpha.example/new</link><pubDate>{fresh}</pubDate></item><item><title>Old story</title><link>https://alpha.example/old</link><pubDate>{old}</pubDate></item><item><title>Leaked phone rumors</title><link>https://alpha.example/rumor</link><pubDate>{fresh}</pubDate></item></channel></rss>'
  self.assertEqual(len(feed_items(feed.encode(),'Publisher A',now,72)),1)
 def test_candidates_skip_seen_urls(self):self.assertEqual(candidates([{'title':'GPU update','url':'https://a.example/x','publisher':'A','sourcePublishedAt':'2026-10-13'}],{'https://a.example/x'},6),[])
 def test_url_tracking_removed(self):self.assertEqual(canonical('https://example.com/a/?utm_source=feed#x'),'https://example.com/a')
 def test_missing_key_makes_no_api_call(self):
  with patch.dict('os.environ',{'TG_FREE_ONLY_CONFIRMED':'false'},clear=True),patch('free_ai.requests.Session') as request:self.assertIn('not-configured',run());request.assert_not_called()
 def test_missing_vision_stops_before_research_or_inference(self):
  with patch.dict('os.environ',{'GROQ_API_KEY':'fixture-only','GROQ_FREE_PLAN':'true'},clear=True),patch('publish.free_ready',return_value=True),patch('publish.Fetcher') as fetch,patch('publish.FreeRouter') as router:
   self.assertIn('mandatory vision',run());fetch.assert_not_called();router.assert_not_called()
 def test_private_url_rejected(self):
  f=Fetcher({'sourceUserAgent':'Test'},{'allowedDomains':['127.0.0.1']})
  with self.assertRaises(Reject):f.safe('https://127.0.0.1/x')
 def test_external_publisher_url_rejected(self):
  f=Fetcher({'sourceUserAgent':'Test'},{'allowedDomains':['example.com']})
  with self.assertRaises(Reject):f.safe('https://evil.example/x')
if __name__=='__main__':unittest.main()
