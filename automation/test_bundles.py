from test_support import enable_legacy_fixture
import copy,json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from PIL import Image
import io
sys.path.insert(0,str(Path(__file__).parent))
from build import ROOT,validate_post,word_count,main as build
from publish import run,Reject
from promote import inspect_bundle,promote
from check_changes import allowed
class BundleTests(unittest.TestCase):
 def setUp(self):
  enable_legacy_fixture(self)
  self.post=json.loads((ROOT/'blogposts/dns-how-domain-names-find-websites/article.json').read_text())
 def test_all_articles_meet_depth_and_image_gate(self):
  files=list((ROOT/'blogposts').glob('*/article.json'));self.assertGreaterEqual(len(files),10)
  for file in files:
   post=json.loads(file.read_text());validate_post(post);self.assertGreaterEqual(word_count(post),1500);self.assertEqual(len(post['images'])+1,5 if post.get('coverDesign')=='mint-prism-v1' and all(im.get('kind')=='explanatory-diagram' for im in post['images']) else 4)
 def test_short_article_rejected(self):
  p=copy.deepcopy(self.post);p['sections']=p['sections'][:3]
  with self.assertRaises(AssertionError):validate_post(p)
 def test_missing_image_rejected(self):
  p=copy.deepcopy(self.post);p['images']=p['images'][:2]
  with self.assertRaises(AssertionError):validate_post(p)
 def test_cross_bundle_image_rejected(self):
  p=copy.deepcopy(self.post);p['image']='blogposts/other/images/hero.webp'
  with self.assertRaises(AssertionError):validate_post(p)
 def test_path_traversal_rejected(self):
  p=copy.deepcopy(self.post);p['image']='blogposts/'+p['slug']+'/images/../../src/config.json'
  with self.assertRaises(AssertionError):validate_post(p)
 def test_duplicate_paragraph_rejected(self):
  p=copy.deepcopy(self.post);p['sections'][1]['paragraphs'][0]=p['sections'][0]['paragraphs'][0]
  with self.assertRaises(AssertionError):validate_post(p)
 def test_commit_guard_add_only(self):
  self.assertTrue(allowed('A','blogposts/new-post/article.json'));self.assertTrue(allowed('A','blogposts/new-post/images/hero.webp'))
  for status,path in [('M','blogposts/new-post/article.json'),('D','blogposts/new-post/article.json'),('A','src/config.json'),('A','blogposts/new-post/run.py'),('A','.github/workflows/publish.yml'),('A','blogposts/new-post/images/payload.svg')]:self.assertFalse(allowed(status,path))
 def test_unknown_file_and_symlink_rejected(self):
  with tempfile.TemporaryDirectory() as temp:
   folder=Path(temp)/'new-post';folder.mkdir();(folder/'bad.py').write_text('print(1)')
   with self.assertRaises(AssertionError):inspect_bundle(folder)
   (folder/'bad.py').unlink();(folder/'link').symlink_to(ROOT/'src/config.json')
   with self.assertRaises(AssertionError):inspect_bundle(folder)
 def test_build_does_not_modify_authoring_files(self):
  import hashlib
  def hashes():return {str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for top in ['src','blogposts','drafts'] for p in (ROOT/top).rglob('*') if p.is_file()}
  before=hashes();build();self.assertEqual(before,hashes())
 def test_mocked_generation_is_atomic_and_output_only(self):
  p=copy.deepcopy(self.post);p['slug']='isolated-publishing-example';p['title']='An evidence-backed publishing example with clear boundaries';p['kind']='reported-update';p['titleClaimIds']=['C1'];p['imagePrompt']='An abstract industrial technology scene in dark graphite with restrained lighting, no logos or text.'
  for section in p['sections']:
   for paragraph in section['paragraphs']:paragraph.pop('sourceIds');paragraph['claimIds']=['C1']
  for item in p['faq']:item.pop('sourceIds');item['claimIds']=['C1']
  p['takeaways']=[{'text':t,'claimIds':['C1']} for t in p['takeaways']]
  p['imagePlan']=[{'role':role,'subject':'A distinct explanatory fixture subject '+str(i),'prompt':'An informative nonliving equipment composition for fixture '+str(i),'alt':'A documented nonliving technical fixture','whyRelevant':'Explains a distinct documented relationship for fixture '+str(i),'claimIds':['C1']} for i,role in enumerate(['hero','context','mechanism','perspective'])]
  draft_original=copy.deepcopy(p)
  text='This evidence passage concerns a test fixture and has no claim to be a real published technology announcement.'
  sources=[{'id':i,'text':text,'publisher':pub,'url':url,'title':'Test fixture','sourcePublishedAt':'2026-10-13T00:00:00+00:00','fetchedAt':'2026-10-13T00:00:00+00:00','sha256':'0'*64} for i,pub,url in [(1,'A','https://alpha.example/a'),(2,'B','https://beta.example/b')]]
  claims={'claims':[{'id':f'C{i}','text':f'Test fixture claim number {i} about the documented test interface.','evidence':[{'sourceId':1,'quote':text},{'sourceId':2,'quote':text}]} for i in range(1,13)]}
  claims.update(centralQuestion='A genuinely distinct fixture question for atomic integration testing.',novelAngle='An explicit fixture angle not used to evaluate semantic originality.',whyDistinctFromArchive='Fixture bypasses overlap only to exercise the atomic output boundary.')
  quality={k:True for k in ['approved','naturalProfessionalVoice','noFabricatedExperience','substantive1500Words','newCentralQuestion','noRecycledSections','factsPreserved','clearLimitations']}|{'issues':[],'distinctContribution':'A separate regression fixture for the atomic staging boundary; not an actual publishable story.'}
  vision={k:True for k in ['approved','subjectMatchesArticle','informative','noLivingCreatures','noUnsupportedText','noMisleadingDiagram']}|{'issues':[],'alt':'Nonliving technical fixture rendered for atomic testing'}
  approved={'approved':True,'allClaimsSupported':True,'headlineAccurate':True,'originalWriting':True,'sameStory':True,'keywordStuffing':False,'unsupportedClaims':[],'issues':[]}
  data=io.BytesIO();Image.new('RGB',(80,50),'blue').save(data,format='WEBP')
  variants=[]
  for color in ['blue','green','red','yellow']:
   b=io.BytesIO();Image.new('RGB',(80,50),color).save(b,format='WEBP');variants.append(b.getvalue())
  import hashlib
  before={str(f):hashlib.sha256(f.read_bytes()).hexdigest() for f in (ROOT/'src').rglob('*') if f.is_file()}
  with tempfile.TemporaryDirectory() as temp,patch('publish.free_ready',return_value=True),patch.dict('os.environ',{'GEMINI_API_KEY':'test-fixture-only','GEMINI_FREE_PLAN':'true','TG_OUTPUT_DIR':temp,'AUTO_PUBLISH_ENABLED':'true','GITHUB_RUN_ID':'test-fixture'}),patch('publish.Fetcher') as fetch,patch('publish.feed_items',return_value=[]),patch('publish.candidates',return_value=sources),patch('publish.originality',return_value={'largestMatches':[]}),patch('publish.review_image',return_value=vision),patch('publish.ai_json',side_effect=[claims,copy.deepcopy(p),copy.deepcopy(p),quality,approved]),patch('publish.image_bytes',side_effect=variants) as images:
   fetch.return_value.article.side_effect=lambda item,limit:item
   self.assertIn('published:',run());bundle=Path(temp)/'blogposts/isolated-publishing-example';inspect_bundle(bundle);self.assertEqual(images.call_count,4);self.assertFalse((ROOT/'blogposts/isolated-publishing-example').exists())
  with tempfile.TemporaryDirectory() as temp,patch('publish.free_ready',return_value=True),patch.dict('os.environ',{'GEMINI_API_KEY':'test-fixture-only','GEMINI_FREE_PLAN':'true','TG_OUTPUT_DIR':temp,'AUTO_PUBLISH_ENABLED':'true','GITHUB_RUN_ID':'test-failure'}),patch('publish.Fetcher') as fetch,patch('publish.feed_items',return_value=[]),patch('publish.candidates',return_value=sources),patch('publish.originality',return_value={'largestMatches':[]}),patch('publish.review_image',return_value=vision),patch('publish.ai_json',side_effect=[claims,copy.deepcopy(draft_original),copy.deepcopy(draft_original),quality,approved]),patch('publish.image_bytes',side_effect=[data.getvalue(),Reject('Image fixture unavailable')]):
   fetch.return_value.article.side_effect=lambda item,limit:item
   with self.assertRaises(Reject):run()
   self.assertEqual(list((Path(temp)/'blogposts').iterdir()),[],'Failed second image left a partial bundle')
  self.assertEqual(before,{str(f):hashlib.sha256(f.read_bytes()).hexdigest() for f in (ROOT/'src').rglob('*') if f.is_file()})
 def test_mocked_full_bundle_pipeline_private_confirmed(self):
  from datetime import datetime,timezone
  with patch.dict('os.environ',{'GITHUB_REPOSITORY_VISIBILITY':'private','TG_ACTIONS_FREE_ONLY_CONFIRMED':'true','TG_FREE_VERIFIED_AT':datetime.now(timezone.utc).date().isoformat()}):self.test_mocked_generation_is_atomic_and_output_only()
 def test_mocked_full_bundle_pipeline_public(self):
  with patch.dict('os.environ',{'GITHUB_REPOSITORY_VISIBILITY':'public','TG_ACTIONS_FREE_ONLY_CONFIRMED':'false'}):self.test_mocked_generation_is_atomic_and_output_only()
if __name__=='__main__':unittest.main()
