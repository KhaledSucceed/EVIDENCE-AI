/* Every dataset the project used, for the hologram on slide 18 and its Evidence sheet.
   The size is what we used, which can be less than what was published.
   name, size, unit, what it was for, how it was split, where it comes from, link, terms */
export const GROUPS=[
 {name:'Image processing',unit:'pictures',sets:[
  ['Underwater_crack',1037,'photos','Cracked concrete, crack model','725 training, 156 validation, 156 test','Shuai Teng, Mendeley Data','https://doi.org/10.17632/g962rbm77b.1','CC BY 4.0'],
  ['AfriCrack',1000,'photos','Cracked walls, crack model','900 training, 100 validation','Zenodo','https://doi.org/10.5281/zenodo.23735697','CC BY 4.0'],
  ['Lpipe',714,'frames','Pipes on the seabed, pipe model','Five blocks, each held out in turn. 609 also trained the crack model','EduardoLawson1, Hugging Face','https://huggingface.co/datasets/EduardoLawson1/Lpipe','CC BY 4.0'],
  ['SeaClear',693,'frames','Seabed with no cracks, crack model','653 training, 40 validation. 247 frames were also tried with the pipe model','4TU.ResearchData, from an unofficial copy','https://doi.org/10.4121/4f1dff25-e157-4399-a5d4-478055461689','CC BY 4.0'],
  ['SubPipeMini',643,'frames','A real pipe inspection, pipe model','All for testing, then 184 for training in a second experiment','OceanScan-MST, Zenodo','https://doi.org/10.5281/zenodo.12666132','CC BY 4.0'],
  ['Cooperamos UJI pipes',349,'photos','Intact pipes, crack model','284 training, 65 held back for checks','Zenodo','https://doi.org/10.5281/zenodo.15792142','CC BY 4.0'],
  ['Diver detection',144,'frames','Divers at work, false alarms','Tried in pipe model training','Zenodo','https://zenodo.org/records/10220989','CC BY 4.0'],
  ['Team photo archive',60,'photos','The four filters','20 development, 40 comparison, from 300 files','Supplied by the team','','Kept private'],
  ['Cracked pipes',46,'photos','Test only, crack model','36 with a crack, 10 with only holes','manjari, Roboflow Universe','https://universe.roboflow.com/manjari/image-segmentation-pipe-crack','Rights unclear, not shown']]},
 {name:'NLP',unit:'sentences',sets:[
  ['Word roles',853,'requests','English and Egyptian Arabic, tagger','681 training, 88 validation, 84 test','Written for this project','./app/NLP/readback/protocol.json',''],
  ['HuRIC 2.1',656,'sentences','Published robot commands in English','449 training, 87 validation, 120 test','Human Robot Interaction Corpus','https://github.com/crux82/huric','Apache 2.0'],
  ['Ground directions',280,'requests','English and Egyptian Arabic','168 training, 56 validation, 56 test','Written for this project','./app/NLP/steering/turns.csv',''],
  ['“Do” and “do not”',256,'requests','Teaching a model to refuse','128 training, 32 validation, 96 test','Written for this project','./app/NLP/DATA.md#paired-supervision',''],
  ['Mission requests',129,'requests','What is the operator asking for?','75 training, 20 validation, 34 test','Written for this project','./app/NLP/commands.csv',''],
  ['Evidence questions',74,'questions','Answer, or refuse to','26 validation, 48 test','Written for this project','./app/NLP/readback/qa-protocol.json',''],
  ['Moving one “not”',72,'sentences','Does word order matter?','36 pairs, all for testing','Written for this project','./app/NLP/contrast/README.md',''],
  ['New wording',36,'requests','Unfamiliar words, stress test','All for testing','Written for this project','./app/NLP/pretrained/README.md','']]},
 {name:'Sensors',unit:'readings',sets:[
  ['UCI wall following',5456,'readings','Four distances, neural network','3,273 training, 1,091 validation, 1,092 test','Freire, Veloso and Barreto, UCI','https://doi.org/10.24432/C57C8W','CC BY 4.0']]}
];
export const total=g=>g.sets.reduce((s,x)=>s+x[1],0);
