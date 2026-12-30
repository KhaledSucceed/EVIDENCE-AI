"""Public CP59 checks. Recompute all counts from the per-item evidence, without fitting any model.
Run python -B -m unittest -v test_feedback from the repository root. No camera, network or sample needed.
"""
from pathlib import Path
import re
import json,unittest,hashlib,math,base64,struct
from collections import Counter
ROOT=Path(__file__).resolve().parent
def data(q):return json.loads((ROOT/q).read_bytes())
def sha(q):return hashlib.sha256((ROOT/q).read_bytes()).hexdigest()

class Reading(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r=data('app/NLP/contrast/results.json')
        cls.pairs=cls.r['pairs']
    def test_frozen_inputs_and_model_files(self):
        lock=data('app/NLP/contrast/lock.json')
        self.assertEqual(self.r['lock'],sha('app/NLP/contrast/lock.json'))
        for name,want in lock['hashes'].items():
            self.assertEqual(sha(Path('app/NLP')/name),want,name)
        self.assertEqual((lock['normalized_overlap'],lock['out_of_vocabulary'],lock['previous_strings'],lock['shared_vocabulary']),(0,0,1024,105))
        self.assertEqual(self.r['splits']['expanded']['not_labels'],{'reject':22})
        self.assertIs(self.r['motor_output'],False)
    def test_vocabulary_and_scope(self):
        self.assertEqual(Counter(q['category'] for q in self.pairs),dict(scope=12,explicit=8,implicit=8,paraphrase=8))
        self.assertEqual(len(set(q['id'] for q in self.pairs)),36)
        self.assertEqual(len(set(s['input']for q in self.pairs for s in q['sides'])),72)
        for q in self.pairs:
            a,b=q['sides']
            self.assertFalse(a['unseen']or b['unseen'])
            if q['category']!='scope':continue
            x,y=[s['input'].split()for s in (a,b)]
            self.assertEqual(Counter(x),Counter(y))
            self.assertEqual(x.count('not'),1)
            self.assertNotEqual(x.index('not'),y.index('not'))
            x.remove('not');y.remove('not')
            self.assertEqual(x,y)
            self.assertNotEqual(a['expected'],'reject')
            self.assertEqual(b['expected'],'reject')
            for m in ('original_counts','paired_counts'):
                self.assertEqual(a['raw'][m],b['raw'][m])
            for side in (a,b):
                for rule in side['gate'].values():
                    self.assertEqual(rule,dict(status='withhold',reason='negation',advisory=None))
    def test_raw_predictions_without_rules(self):
        order=['original_counts','original_encoder','paired_counts','paired_encoder']
        expected={'explicit':[2,1,8,8],'implicit':[1,4,0,1],'paraphrase':[8,4,8,5],'scope':[0,0,0,0],'all':[11,9,16,14]}
        for category,totals in expected.items():
            tested=[q for q in self.pairs if category=='all'or q['category']==category]
            for name,both in zip(order,totals):
                def hit(s):
                    prob=s['raw'][name]['p']
                    self.assertAlmostEqual(sum(prob),1,places=10)
                    self.assertTrue(all(0<=v<=1 for v in prob))
                    pred=self.r['labels'][prob.index(max(prob))]
                    self.assertEqual(pred,s['raw'][name]['label'])
                    return int(pred==s['expected'])
                full=[sum(map(hit,t['sides']))for t in tested]
                actual=self.r['groups'][category]['models'][name]
                self.assertEqual((full.count(2),sum(full)),(both,actual['correct']))
                self.assertEqual(both,actual['pairs'])
                if category=='scope' and name.startswith('paired'):self.assertEqual(sum(full),12)
        self.assertEqual([self.r['groups']['all']['models'][m]['correct']for m in order[2:]],[50,49])
    def test_distinguish_score_from_output(self):
        diag=data('app/NLP/contrast/positions.json')
        self.assertEqual(diag['source'],sha('app/NLP/contrast/results.json'))
        self.assertEqual(diag['lock'],self.r['lock'])
        pairs=[q['sides']for q in self.pairs if q['category']=='scope']
        for model,ref in diag['summary'].items():
            self.assertEqual(sum(a['raw'][model]['label']!=b['raw'][model]['label']for a,b in pairs),ref['changed_label'])
            self.assertEqual(sum(any(abs(x-y)>1e-10 for x,y in zip(a['raw'][model]['p'],b['raw'][model]['p']))for a,b in pairs),ref['changed_distribution'])
            self.assertLess(ref['largest_gap_without_position'],1e-10)
        self.assertEqual([round(100*s['raw']['paired_encoder']['p'][4],2) for s in pairs[0]],[70.59,68.83])

class Locations(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d=data('app/DIP/paired/results.json')
        cls.rows=cls.d['records']
        cls.z=data('app/DIP/paired/fixtures.json')
    def test_all_per_row_checks(self):
        self.assertEqual(self.d['program'],sha('app/DIP/main.py'))
        self.assertFalse(self.d['motor_output'] or self.d['historical_disagreements'])
        self.assertEqual([r['id']for r in self.rows],list(range(900)))
        self.assertEqual(Counter(Counter(r['group']for r in self.rows).values()),{15:60})
        for row in self.rows:
            for k in ('raw','median','unsharp','filtered','point','spatial','corrected','retry'):
                if k not in row:
                    self.assertIn(k,('point','spatial','corrected'))
                    continue
                a=row[k];x=a['x'];y=a['mid']
                self.assertEqual(x is None,y is None)
                bottom=x is not None and abs(x-row['truth'])<25
                middle=y is not None and any(lo<=round(y)<=hi for lo,hi in row['middle_runs'])
                self.assertEqual((middle,bottom,middle and bottom),(a['middle'],a['bottom'],a['both']),(row['id'],k))
    def test_summaries_and_exclusions(self):
        for k,n in [('filters',900),('visibility',600)]:
            d=self.d[k];rows=[r for r in self.rows if k=='filters'or 'corrected' in r]
            self.assertEqual((len(rows),len(set(r['group']for r in rows))),(n,n//15))
            for method,summary in d['totals'].items():
                counted={f:sum(r[method][f]for r in rows)for f in ('middle','bottom','both')}
                counted['issued']=sum(r[method]['x']is not None for r in rows)
                self.assertEqual(counted,summary)
            for name,summary in d['changes'].items():
                a,b=name.split('-')
                for rule in ('middle','bottom','both'):
                    tally=Counter((r[a][rule],r[b][rule])for r in rows)
                    self.assertEqual([tally[k]for k in [(False,True),(True,False),(True,True),(False,False)]],
                      [summary[rule][key]for key in ('gain','loss','pass_twice','fail_twice')])
        higher=[r for r in rows if all(b>a for a,b in zip(r['raw']['quality'][1:],r['corrected']['quality'][1:]))]
        loss=[r for r in higher if r['raw']['both'] and not r['corrected']['both']]
        self.assertEqual((len(higher),len(loss),sum(r['corrected']['x'] is None for r in loss)),(474,14,9))
    def test_retry_does_not_rewrite_a_reading(self):
        held=[r for r in self.rows if r['filtered']['x']is None]
        self.assertEqual((len(held),sum(r['retry']['x']is None for r in held),sum(r['retry']['both']for r in held)),(523,65,285))
        self.assertEqual(sum(r['retry']['both']for r in self.rows),507)
        for r in self.rows:
            if r['filtered']['x']is not None or r['filtered']['reason']=='multiple_regions':
                for field in ['mid','x','middle','bottom','both']:
                    self.assertEqual(r['filtered'][field],r['retry'][field])
    def test_stored_aggregates_and_synthetic_target(self):
        import cv2 as cv, numpy as np
        from app.DIP import main as dip
        self.assertEqual(self.z['source'],sha('app/DIP/paired/results.json'))
        self.assertEqual(len(self.z['photos']),11)
        for record in self.z['photos'].values():
            self.assertNotIn('base64',str(record))
            if 'archive' in record:
                for trial in record['archive']['trials']:
                    self.assertAlmostEqual(691200/trial['bytes'], trial['ratio'])
        book=data('app/DIP/target.json')
        layers=data('app/DIP/target-images.json')['pictures']
        self.assertNotIn('frames',data('app/DIP/paired/team.json'))
        self.assertEqual(len(layers),5)
        self.assertEqual(set(layers),{str(r['id']) for r in book['caseData']})
        presets=data('app/DIP/paired/scores.json')['presets']
        for r in book['caseData']:
            files=layers[str(r['id'])]
            q={}
            for key in files:
                b=base64.b64decode(files[key],validate=True)
                digest=r['source'] if key=='source' else r['png'][key]
                self.assertEqual(hashlib.sha256(b).hexdigest(),digest)
                q[key]=cv.imdecode(np.frombuffer(b,np.uint8),cv.IMREAD_COLOR)
            self.assertTrue(np.array_equal(cv.resize(q['source'],(320,180),interpolation=cv.INTER_AREA),q['input']))
            outputs,clip=dip.stage_outputs(q['input'],presets[r['family']])
            self.assertEqual(clip,r['clip'])
            for k,mat in outputs.items():
                self.assertTrue(np.array_equal(mat,q[k]))
                np.testing.assert_allclose(dip.quality(mat,q['ref']),r['scores'][k],rtol=1e-7)
        files=data('app/DIP/target-storage.json')
        ref=cv.imdecode(np.frombuffer(base64.b64decode(layers['12']['both']),np.uint8),cv.IMREAD_COLOR)
        for a,b in zip(dip.compression(ref),files['trials'],strict=True):
            self.assertEqual(a['bytes'],b['bytes'])
            if not a.get('exact'):self.assertAlmostEqual(a['psnr'],b['psnr'])

    def test_two_strips_and_the_gap(self):
        case=self.z['fixtures']['two'];x=case['fitted']
        self.assertEqual(x,319.5)
        self.assertFalse(any(a<=x<=b for a,b in case['input_runs']))
        self.assertEqual(case['edge_columns'],[155,204,435,484])
        self.assertEqual((case['answer']['reason'],case['answer']['x']),('multiple_regions',None))
    def test_team_segmentation_and_default_edges_are_separate(self):
        s=data('app/DIP/paired/team.json')
        self.assertEqual(s['archive'],self.d['archive'])
        self.assertEqual(s['revision'],data('app/DIP/paired/protocol.json')['upstream'])
        self.assertFalse(s['motor_output'])
        self.assertEqual(Counter(r['edge_stage']for r in s['rows']),dict(no_pixels=886,no_segment=14))
        for r,a in zip(s['rows'],self.rows,strict=True):
            self.assertEqual(r['id'],a['id'])
            self.assertEqual(r['edge_pixels']==0,r['edge_stage']=='no_pixels')
            for name in ('raw','restored'):
                rec=r[name]
                mid=rec['mid']is not None and any(lo<=round(rec['mid'])<=hi for lo,hi in a['middle_runs'])
                bot=rec['x']is not None and abs(rec['x']-a['truth'])<25
                self.assertEqual((mid,bot,mid and bot),(rec['middle'],rec['bottom'],rec['both']))
        for name,expected in [('raw',(899,657,312,281)),('restored',(899,748,413,387))]:
            totals=[sum(r[name]['x']is not None for r in s['rows'])]
            totals.extend(sum(r[name][k]for r in s['rows'])for k in ('middle','bottom','both'))
            self.assertEqual(tuple(totals),expected)
            self.assertEqual(s['totals'][name],dict(zip(('issued','middle','bottom','both'),totals)))
        transitions=Counter((r['raw']['both'],r['restored']['both'])for r in s['rows'])
        self.assertEqual((transitions[False,True],transitions[True,False],transitions[True,True],transitions[False,False]),(201,95,186,418))
        for i,val in [(353,False),(410,True)]:
            self.assertEqual(self.rows[i]['corrected']['both'],not val)
            self.assertEqual(s['rows'][i]['restored']['both'],val)
            self.assertEqual(s['rows'][i]['raw']['both'],val)

class Defence(unittest.TestCase):
    def test_recorded_and_hypothetical(self):
        m=data('review/seminar.json')['nn']
        r,t=m['readings'][:2]
        self.assertEqual((r['record_index'],t['record_index'],t['actual']),(5064,None,None))
        self.assertEqual(r['raw_metres'][1:],t['raw_metres'][1:])
        self.assertAlmostEqual(r['raw_metres'][0]-t['raw_metres'][0],.01)
        self.assertTrue(r['predicted']!=r['actual']==t['predicted'])
        self.assertFalse(t['motor_output'] or r['motor_output'])
        self.assertEqual(sum(row[i]for i,row in enumerate(m['selected']['confusion'])),1071)
        self.assertEqual(min(m['choices'],key=lambda v:v['val_loss'])['epoch'],98)
    def test_public_style_assets(self):
        # A file on the rehearsal computer can still be missing from Pages.
        published = {line[66:] for line in (ROOT / 'SHA256SUMS').read_text('utf8').splitlines()}
        for name in sorted(published):
            if not name.endswith(('.css', '.html')):
                continue
            src = ROOT / name
            text = src.read_text('utf8')
            if name.endswith('.html'):
                with self.subTest(page=name):
                    self.assertIn('seal.svg', published)
                    icon = re.search(r'<link\s+rel="icon" href="([^"]+)"', text)
                    self.assertIsNotNone(icon, 'Missing site icon')
                    href = icon[1]
                    prefix = 'data:image/svg+xml;base64,'
                    seal = ROOT / 'seal.svg'
                    self.assertTrue(seal.is_file())
                    if href.startswith(prefix):
                        embedded = base64.b64decode(href[len(prefix):], validate=True)
                        self.assertEqual(embedded, seal.read_bytes())
                    else:
                        self.assertEqual((src.parent / href).resolve(), seal)
                text = '\n'.join(re.findall(r'<style\b[^>]*>(.*?)</style>', text, re.I | re.S))
            for value in re.findall(r'url\(([^)]+)\)', text, re.I):
                url = value.strip(" \t\n'\"")
                if url.startswith(('data:', '#')):
                    continue
                path = url.split('?', 1)[0].split('#', 1)[0]
                with self.subTest(source=name, url=url):
                    asset = (src.parent / path).resolve().relative_to(ROOT)
                    self.assertTrue(asset.as_posix() in published, f'{name} requests an unpublished file')
                    self.assertTrue((ROOT / asset).is_file())

    def test_presentation_materials(self):
        from zipfile import ZipFile
        from urllib.parse import urlsplit
        published = {line[66:] for line in (ROOT / 'SHA256SUMS').read_text('utf8').splitlines()}
        folder = ROOT / 'materials' / 'CP61'
        page = (folder / 'index.html').read_text('utf8')
        self.assertIn('href="./materials/CP61/"', (ROOT / 'DEFENSE.html').read_text('utf8'))
        # Test both navigation back to the guide and every standalone download.
        links = re.findall(r'<a\b[^>]*\bhref="([^"]+)"', page)
        files = set()
        for link in links:
            path = (folder / urlsplit(link).path).resolve()
            with self.subTest(link=link):
                self.assertIn(path.relative_to(ROOT).as_posix(), published)
                self.assertTrue(path.is_file())
            if path.parent == folder:
                files.add(path)
        self.assertEqual(files, {ROOT / name for name in published
                                 if (ROOT / name).parent == folder and not name.endswith('/index.html')})
        archive = folder / 'EVIDENCE-AI-CP61.zip'
        with ZipFile(archive) as pack:
            start = pack.read('Start here.html').decode('utf-8')
            entries = set(re.findall(r'href="([^"]+)"', start))
            self.assertEqual(entries, set(pack.namelist()) - {'Start here.html'})
            self.assertEqual(len(entries), 13)
            self.assertCountEqual(
                [hashlib.sha256(pack.read(name)).digest() for name in entries],
                [hashlib.sha256(path.read_bytes()).digest() for path in files - {archive}])

    def test_equal_language_turns(self):
        inside=ROOT/'app/Studio/dive/inside/scene'
        source=(inside/'presenter-desk.mjs').read_text('utf8')
        schedule=re.findall(r"\['([a-z]+)','(MI-[A-E])',(\d+)\]",source)
        guide=(inside/'guided.mjs').read_text('utf8').split(' AIE241:[',1)[1].split(' AIE231:[',1)[0]
        cues=re.findall(r"\[(\d+),'([^']+)'",guide)
        self.assertEqual([k for k,_,_ in schedule],[r['id']for r in data('review/seminar.json')['sheets']['AIE241']])
        self.assertEqual([s for _,s,_ in schedule],['MI-A','MI-A','MI-B','MI-C','MI-D','MI-E'])
        self.assertEqual(len(cues),33)
        blocks=re.findall(r'<article id="AIE241-.*?</article>',(ROOT/'DEFENSE.html').read_text('utf8'),re.S)
        self.assertEqual(len(blocks),5)
        cursor=0
        for index,letter in enumerate('ABCDE'):
            elapsed=0
            marks=[]
            for frame,key,duration in schedule:
                if key!='MI-'+letter:continue
                self.assertEqual(cues[cursor][0],'0')
                while True:
                    stamp,title=cues[cursor]
                    self.assertLess(int(stamp),int(duration))
                    marks.append(elapsed+int(stamp))
                    cursor+=1
                    if cursor==len(cues) or cues[cursor][0]=='0': break
                elapsed+=int(duration)
            self.assertEqual(elapsed,60)
            self.assertEqual(sorted(set(marks)),marks)
            self.assertEqual(re.findall(r'<time>(.*?)</time>',blocks[index]),[f'0:{n:02}' for n in marks])
        self.assertEqual(cursor,len(cues))

    def test_talks(self):
        desk=(ROOT/'DEFENSE.html').read_text('utf8')
        self.assertEqual(desk.count('<article id='),18)
        for k,crew in [('AIE241','Islam Kevin Nader Fatma Khaled'),('CSE281','Sama Abdullah Manar Kevin Khaled Omar Fatma'),('AIE231','Fatma Mahmoud Omar Noor TBD Khaled')]:
            cards=re.findall(r'<article id="'+k+r'-([^"]+)" data-speaker="([^"]+)">(.*?)</article>',desk,re.S)
            expected=crew.split()
            self.assertEqual([(name,by) for name,by,_ in cards],[(name,name)for name in expected])
            for i,(name,by,card) in enumerate(cards):
                self.assertIn('<h3>'+name+'</h3>',card)
                self.assertIn('aria-label="Open '+name+' · '+k+'"',card)
                if i+1<len(cards) and expected[i+1]!='TBD':
                    self.assertIn('سلّم لِـ <bdi>'+expected[i+1]+'</bdi>',card)
                self.assertIn('class="lead60"><strong>',card)
            slug={'AIE241':'corpus','AIE231':'observe','CSE281':'return'}[k]
            self.assertIn('?present='+k+'#'+slug+'"',cards[expected.index('Fatma')][2])
        self.assertEqual(desk.count('class="launch"'),18)
        turns=re.findall(r'<article id="AIE241-([^"]+)"[^>]*><span class="time">([^<]+)</span>.*?</article>',desk,re.S)
        crew=['Islam','Kevin','Nader','Fatma','Khaled']
        self.assertEqual(turns,[(name,f'{n}:00–{n+1}:00') for n,name in enumerate(crew)])
        self.assertIn('No vote recorded',desk)
        sess=data('review/seminar.json')
        for key,group in sess['sheets'].items():
            self.assertEqual(sum(slide['seconds'] for slide in group),300)
            for slide in group:
                self.assertIn('?present='+key+'#'+slide['id']+'"',desk)
                self.assertTrue({'pass','demo','script'}.isdisjoint(slide))
        self.assertNotIn('stages',sess['review'])
        t=sess['review']['tile']
        self.assertEqual(t['scores'],data('app/NLP/readback/fixture.json')['scores'])
        self.assertEqual(t['flagged'],sum(v>=t['threshold'] for row in t['scores'] for v in row))

if __name__=='__main__':unittest.main()
