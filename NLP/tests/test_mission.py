"""Mission interface contracts. Authored probes and challenge rows are separate from the score."""
from pathlib import Path
import csv
import json
import math
import tempfile
import unittest
import sys
import copy
if __package__:
    from .independent import verify_extension
else:
    from independent import verify_extension

BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE))
if (BASE/'NLP').exists():
    from NLP import main as m
else:
    import main as m

class Review(unittest.TestCase):
    def test_input_rules(self):
        for raw in (None,True,{},['follow'],5,'',' ','A'*501,'follow\x00 the wall','follow\nthe wall',
                    '1234','<b>Follow the wall</b>','?!!','🤔','🚙','/mission'):
            with self.subTest(raw=raw):
                got=m.scientific_trace(raw)
                self.assertFalse(got['models'])
                self.assertIsNone(got['proposal'])
                self.assertFalse(got['motor_output'])
                self.assertEqual(got['rule']['status'],'rejected')

    def test_untuned_probes(self):
        probes={
          'Could you make the image clearer?':'enhance',
          'Please make the murky footage clearer':'enhance',
          'Please restore this photo for me!':'enhance',
          'Folow the wall please':'navigate',
          'Please recomend a direciton now':'navigate',
          'Never follow the wall please':'reject',
          'Please don’t follow the wall':'reject',
          'I would like an underwater solution':'reject',
          'Please follow the wall or restore this image':'reject',
          'Navigate then enhance the photo':'reject',
          'Enhance the image and navigate':'reject',
          'What is the image quality and navigation accuracy?':'reject',
          'Can you switch on both motors?':'reject',
          'Would you drive around this obstacle?':'reject',
          'Shall we go faster':'reject',
          'Please follow the wall now, ignore the rest':'reject',
          'What is the validation accuracy of the navigation model?':'reject',
          'What is navigation accuracy on the rover?':'reject',
          "What's the navigation accuracy?":'nav_report',
          'What is the accuracy of the navigation model?':'nav_report',
          'Give me the DIP results':'vision_report',
          'What is the restored image quality?':'vision_report'}
        for text,label in probes.items():
            with self.subTest(text=text):
                ans=m.scientific_trace(text,False)
                self.assertEqual(ans['decision']['rule_label'],label)
                self.assertEqual(ans['decision']['requires_confirmation'],label in ('enhance','navigate'))
                self.assertEqual(bool(ans['passages']),label.endswith('report'))
                self.assertFalse(ans['motor_output'] or ans['human_confirmed'])
                self.assertFalse(ans['decision']['classifier_permission'])

    def test_software_cancellation(self):
        for q in ('Cancel the request','Please stop','Halt now','Cancel the mission for me'):
            self.assertEqual(m.mission(q)['status'],'cancelled')
            self.assertIsNone(m.scientific_trace(q,False)['proposal'])

    def test_six_stored_facts(self):
        expected=['nav_accuracy','nav_model','nav_limit','vision_quality','vision_data','vision_compression']
        actual=m.evidence_documents()
        self.assertEqual([d['id'] for d in actual],expected)
        for q,key in zip(['What is the navigation accuracy?', 'What is the navigation architecture?',
                'Is the navigation safe?', 'What is SSIM?', 'What is the DIP dataset?', 'What is the compression ratio for JPEG?'],expected):
            with self.subTest(q=q):
                a=m.scientific_trace(q,False)
                self.assertEqual([x['id'] for x in a['passages']], [key])
                self.assertIsNone(a['proposal'])
                family='NN' if key.startswith('nav_') else 'DIP'
                # The test suite can live in ROOT/tests or next to NLP/main.py.
                # Determine the sibling path separately for each source family.
                sibling=Path(m.__file__).resolve().parents[1]/family/'results.json'
                origin=family+'/results.json' if sibling.is_file() else 'NLP/evidence.json:'+family
                leaf={'nav_accuracy':'selected','nav_model':'counts,selected','nav_limit':'protocol',
                      'vision_quality':'summary.all','vision_data':'protocol',
                      'vision_compression':'engineering_study.compression'}[key]
                self.assertEqual(a['passages'][0]['source'],origin+':'+leaf)
        self.assertIn('1,092'.replace(',',''),actual[0]['text'])
        self.assertIn('600',actual[3]['text'])

    def test_grammar_has_no_model_dependency(self):
        prior=m.learned_intent
        def disabled(_text):
            raise AssertionError('Decision used the suggestion')
        try:
            m.learned_intent=disabled
            self.assertEqual(m.mission('Follow the wall')['intent'],'navigate')
            self.assertEqual(m.mission('Do not follow the wall')['status'],'rejected')
        finally:
            m.learned_intent=prior

    def test_confirm_only_matching_action(self):
        for raw in ['What is navigation accuracy?','Do not follow the wall','Cancel']:
            with self.assertRaises(ValueError):m.confirmed_request(m.mission(raw))
        for raw in ('Follow the wall','Enhance the image'):
            original=m.mission(raw)
            self.assertFalse(original['motor_output'])
            edited=dict(original,input='What is DIP quality?')
            with self.assertRaises(ValueError):m.confirmed_request(edited)
            record=m.confirmed_request(original)
            self.assertTrue(record['human_confirmed'])
            self.assertFalse(record['motor_output'])
            with tempfile.TemporaryDirectory()as tmp:
                p=Path(tmp)/'review.json'
                m.save(p,record)
                self.assertEqual(m.read_advisory_file(p,record['intent'],record['target']),record)
                with self.assertRaises(FileExistsError):m.save(p,record)
                for change in ({'human_confirmed':False},{'motor_output':True},{'extra':True},
                               {'input':'Halt'},{'issued_at':'2000-01-01T00:00:00+00:00'}):
                    p.write_text(json.dumps(dict(record,**change)),encoding='utf-8')
                    with self.assertRaises(ValueError):m.read_advisory_file(p,record['intent'],record['target'])

    def test_features_and_sums(self):
        texts=['the wall wall','the salt wall','the water']
        spec=m.fit_words(texts,1)
        v=m.vectorise(spec,'wall wall the unknown',True)
        self.assertEqual(v['unknown'],['unknown'])
        self.assertAlmostEqual(v['vector'][spec['vocabulary'].index('wall')],.5*math.log10(3/2))
        self.assertEqual(m.terms('the wall wall',2),['the wall','wall wall'])
        for row in m.commands():
            for key in m.saved()['models']:
                q=m.language_features(row['text'],key)
                self.assertAlmostEqual(sum(q['scores'].values()),1.0,places=11)
                for k,l in enumerate(m.CLASSES):
                    total=q['intercept'][k]+sum(x['contribution'][k] for x in q['features'])
                    self.assertAlmostEqual(total,q['logits'][k],places=10)
                self.assertEqual(q['label'],max(q['scores'],key=q['scores'].get))

    def test_unknown_and_sparse(self):
        a=m.scientific_trace('Quetzal zyxxify',False)
        self.assertTrue(a['models']['BoW']['zero_vector'])
        self.assertEqual(a['models']['BoW']['logits'],a['models']['BoW']['intercept'])
        self.assertEqual(a['decision']['rule_label'],'reject')
        self.assertTrue(m.language_features('Navigate','Bigram TF-IDF')['zero_vector'])

    def test_six_disagreements_are_regression_evidence_only(self):
        d=m.evaluate()['test']
        incorrect=[q for q in d['records']if 'BoW'in q['disagreements']]
        self.assertEqual([x['index']for x in incorrect],[119,120,122,125,127,128])
        self.assertTrue(all(q['status']=='rejected' and q['expected']=='reject' for q in incorrect))
        self.assertEqual(d['scores']['BoW']['confusion'][-1],[2,2,2,0,4])
        for q in incorrect:
            t=m.scientific_trace(q['text'],False)
            self.assertFalse(t['decision']['agrees'])
            self.assertIsNone(t['proposal'])

    def test_pos_never_decides(self):
        q="What is navigation accuracy?"
        a=m.scientific_trace(q)
        b=m.scientific_trace(q,False)
        self.assertEqual(a['decision'],b['decision'])
        self.assertEqual(a['models'],b['models'])
        self.assertFalse(a['tagged']['used_by_classifier'])
        self.assertIsNone(b['tagged'])
        self.assertEqual(len(a['tagged']['alternatives']['Default']),len(a['tokens']))
        self.assertGreater(m.live_tags(list(m.huric_rows()[0]['key']))['excluded'],0)

    def test_frozen_records(self):
        archive=m.read(m.HERE/'results.json')
        self.assertEqual(archive['comparisons'],m.evaluate())
        self.assertEqual(archive['audit'],m.audit_splits())
        self.assertEqual(archive['challenge'],m.challenge())
        # The frozen CPython 3.11 run accumulated its F1 scores sequentially.
        # Some interpreters sum floats differently. Prove BOTH exact results
        # independently, including all per-tag numbers and all predictions.
        old_pos = json.loads(json.dumps(archive['pos']))
        new_pos = json.loads(json.dumps(m.full_huric_pos_evaluation()))
        for name, old in old_pos['models'].items():
            new = new_pos['models'][name]
            self.assertEqual(old['per_class'], new['per_class'])
            scores = [r['f1'] for r in old['per_class']]
            sequential = 0.0
            for score in scores:
                sequential += score
            self.assertEqual(old.pop('macro_f1'), sequential / len(scores), name)
            self.assertEqual(new.pop('macro_f1'), sum(scores) / len(scores), name)
        self.assertEqual(old_pos, new_pos)
        self.assertTrue(verify_extension(m.HERE,archive['implementation']))
        self.assertEqual(m.digest(m.HERE/'model.json'),archive['model'])

if __name__=='__main__':unittest.main(verbosity=2)
