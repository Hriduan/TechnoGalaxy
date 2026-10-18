import copy,random,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from editorial_policy import originality,PolicyReject,accepted_quality,accepted_image,daily_capacity,content_contract,closest_topics

def sample(seed,words=1600):
 rng=random.Random(seed);vocab=[''.join(rng.choices('abcdefghijklmnopqrstuvwxyz',k=9)) for _ in range(words)]
 return {'slug':'topic-'+str(seed),'title':'A distinct technical question '+str(seed),'sections':[{'heading':'Section '+str(i),'paragraphs':[{'text':' '.join(vocab[i*80:(i+1)*80])}]} for i in range(20)],'datePublished':'2026-10-14T07:00:00+06:00'}
class EditorialPolicyTests(unittest.TestCase):
 def test_distinct_body_passes(self):self.assertEqual(originality(sample(2),[sample(1)])['checkedArticles'],1)
 def test_renamed_repost_rejected(self):
  p=sample(1);q=copy.deepcopy(p);q.update(slug='new-name',title='Renaming does not establish a new article')
  with self.assertRaises(PolicyReject):originality(q,[p])
 def test_copied_paragraph_rejected(self):
  p=sample(1);q=sample(2);q['sections'][2]['paragraphs']=copy.deepcopy(p['sections'][2]['paragraphs'])
  with self.assertRaises(PolicyReject):originality(q,[p])
 def test_exact_title_rejected(self):
  p=sample(1);q=sample(2);q['title']=p['title']
  with self.assertRaises(PolicyReject):originality(q,[p])
 def test_short_body_cannot_use_headings_to_fill_quota(self):
  q=sample(1,1499);q['title']='word '*100;q['description']='word '*100
  with self.assertRaises(PolicyReject):originality(q,[])
 def test_boilerplate_rejected(self):
  q=sample(1);q['sections'][0]['paragraphs'][0]['text']="In today's rapidly evolving world, "+q['sections'][0]['paragraphs'][0]['text']
  with self.assertRaises(PolicyReject):originality(q,[])
 def test_internal_recycling_rejected(self):
  q=sample(1);q['sections'][2]=copy.deepcopy(q['sections'][1])
  with self.assertRaises(PolicyReject):originality(q,[])
 def test_quality_requires_novel_question_and_all_flags(self):
  flags=['approved','naturalProfessionalVoice','noFabricatedExperience','substantive1500Words','newCentralQuestion','noRecycledSections','factsPreserved','clearLimitations'];r={k:True for k in flags}|{'issues':[]};self.assertTrue(accepted_quality(r))
  for k in flags:self.assertFalse(accepted_quality(r|{k:False}))
 def test_image_review_rejects_creatures_or_unrelated_subjects(self):
  flags=['approved','subjectMatchesArticle','informative','noLivingCreatures','noUnsupportedText','noMisleadingDiagram'];r={k:True for k in flags}|{'issues':[],'alt':'A precise technical subject'};self.assertTrue(accepted_image(r))
  for k in flags:self.assertFalse(accepted_image(r|{k:False}))
 def test_cap_counts_manual_and_automated_posts(self):
  p=sample(1);posts=[p,p,p]
  with self.assertRaises(PolicyReject):daily_capacity(posts,[p],maximum=99)
 def test_capacity_uses_local_not_utc_day(self):
  a=sample(1);b=sample(2);a['datePublished']='2026-10-13T20:00:00+00:00';b['datePublished']='2026-10-14T07:00:00+06:00';self.assertEqual(daily_capacity([a],[b],timezone_name='Asia/Dhaka'),{'2026-10-14':2})
 def test_capacity_defaults_to_utc_day(self):
  a=sample(1);b=sample(2);a['datePublished']='2026-10-13T20:00:00+00:00';b['datePublished']='2026-10-14T07:00:00+06:00';self.assertEqual(daily_capacity([a],[b]),{'2026-10-13':1,'2026-10-14':1})
 def test_three_allowed_four_rejected(self):
  p=sample(1);self.assertEqual(daily_capacity([p,p],[p]),{'2026-10-14':3})
  with self.assertRaises(PolicyReject):daily_capacity([p,p],[p,p])
class GeneratorV3Tests(unittest.TestCase):
 def test_distinct_paragraphs_pass(self):self.assertTrue(content_contract(sample(3))['uniqueHeadings'])
 def test_repeated_headings_rejected(self):
  p=sample(3);p['sections'][1]['heading']=p['sections'][0]['heading']
  with self.assertRaises(PolicyReject):content_contract(p)
 def test_wall_of_text_rejected(self):
  p=sample(3);p['sections'][0]['paragraphs'][0]['text']='substantive '*181
  with self.assertRaises(PolicyReject):content_contract(p)
 def test_repeated_sentence_rejected(self):
  p=sample(3);sentence='A measured interface needs a documented boundary before the result can be interpreted correctly.'
  p['sections'][0]['paragraphs'][0]['text']=sentence;p['sections'][1]['paragraphs'][0]['text']=sentence
  with self.assertRaises(PolicyReject):content_contract(p)
 def test_full_source_copy_rejected_beyond_evidence_quotes(self):
  p=sample(3);text=p['sections'][0]['paragraphs'][0]['text']
  with self.assertRaises(PolicyReject):content_contract(p,[{'text':text}])
 def test_topical_full_article_selection(self):
  p={'title':'Sampling aliasing filters','description':'ADC sample rate and analog filter','sections':[]}
  archive=[{'slug':'unrelated','title':'Browser cookies','sections':[]},{'slug':'relevant','title':'ADC aliasing sample rate filter','sections':[]}]
  self.assertEqual(closest_topics(p,archive,1),['relevant'])
if __name__=='__main__':unittest.main()
