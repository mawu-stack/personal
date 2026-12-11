"""Derive Assignment 10 artifacts from verified Assignment 9 evidence, without training."""
import csv
import hashlib
import json
import os
import shutil
import zipfile
from pathlib import Path

os.environ['MPLBACKEND'] = 'Agg'
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[1]
A9 = ROOT.parent / 'assignment9'
SITE = REPO / 'kean-v2'


def save_json(path, data):
    path.write_text(json.dumps(data, indent=2, allow_nan=False) + '\n', encoding='utf-8')


def tex(text):
    return str(text).replace('&', r'\&').replace('%', r'\%').replace('_', r'\_')


def main():
    source = A9 / 'results/results.json'
    result = json.loads(source.read_text(encoding='utf-8'))
    assert result['meta']['demo'] is False and not result['failures']
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    rows = result['summary']
    runs = result['runs']
    config = result['meta']['config']
    audit = result['meta']['dataset_audit']
    seeds = config['seeds']
    first = {row['name']: row for row in runs if row['seed'] == seeds[0]}
    metric = lambda row, key: row['metrics'][key]['mean']
    by_name = {row['name']: row for row in rows}
    baseline = by_name[result['strongest_baseline']]
    proposed = by_name['Proposed Hybrid']
    traditional = [r for r in rows if r['name'] not in ['MLP', 'Balanced RF', 'Selected Balanced RF', 'Proposed Hybrid']]
    assert len(traditional) == 11 and len(runs) == 45
    assert max(traditional, key=lambda r:r['validation_f1_mean'])['name'] == baseline['name']

    for directory in ['figures', 'evidence', 'source']:
        (ROOT / directory).mkdir(exist_ok=True)
    # Preserve the original project and package its exact evaluation source separately.
    for filename in ['experiment.py', 'verify.py', 'artifacts.py', 'protocol.json', 'environment.txt', 'dataset.md']:
        shutil.copyfile(A9 / filename, ROOT / 'source' / filename)
    shutil.copyfile(A9 / 'references.bib', ROOT / 'references.bib')
    shutil.copyfile(source, ROOT / 'evidence/results.json')
    shutil.copyfile(A9 / 'results/dataset-audit.json', ROOT / 'evidence/dataset-audit.json')
    shutil.copytree(A9 / 'results/predictions', ROOT / 'evidence/predictions', dirs_exist_ok=True)
    shutil.copyfile(A9 / 'protocol.json', ROOT / 'experimental-config.json')
    shutil.copyfile(A9 / 'environment.txt', ROOT / 'environment.txt')
    (ROOT / 'requirements.txt').write_text('\n'.join((A9/'environment.txt').read_text().splitlines()[1:])+'\n',encoding='utf-8')
    missing = [
        'Training-versus-testing performance: training predictions and training scores were not saved. Validation-versus-test F1 is shown separately and cannot establish an overfitting diagnosis.',
        'Learning curves: no repeated fits across training sample sizes were recorded.',
        'Validation curves: candidate-level sweep scores were not retained. Selected validation F1 values are available, but they are not a hyperparameter sensitivity curve.',
        'XGBoost, LightGBM and CatBoost were unavailable in the completed experiment. No packages or models were installed for this update.',
        'No additional methods were fitted. Eleven traditional classifiers already exceed the requested minimum. Two ablations are not counted as distinct traditional algorithms.'
    ]
    winners = {}
    findings = []
    for key in ['accuracy','precision','recall','f1','roc_auc','pr_auc','fpr','train_seconds','inference_seconds']:
        target = min if key in ['fpr','train_seconds','inference_seconds'] else max
        best = target(metric(r,key) for r in rows)
        names = [r['name'] for r in rows if abs(metric(r,key)-best) < 1e-12]
        winners[key] = {'names':names, 'value':best}
        units = f'{best:.6f} s' if key.endswith('seconds') else f'{best*100:.4f}%'
        findings.append(f'{key.replace("_", " ")} leader(s): {", ".join(names)} at {units}, using mean held-out test results across seeds {seeds}. Timings are measured batch costs, not live latency guarantees.')
    delta = 100*(metric(proposed,'f1')-metric(baseline,'f1'))
    findings.append(f'The baseline was selected by mean validation F1: {baseline["name"]}. Its test F1 is {metric(baseline,"f1")*100:.2f}%. Proposed Hybrid test F1 is {metric(proposed,"f1")*100:.2f}%, a {delta:.2f} percentage-point change. The proposed method is not superior on test F1.')
    findings.append(f'Proposed FPR {metric(proposed,"fpr")*100:.4f}% versus baseline {metric(baseline,"fpr")*100:.4f}%. Mean training/candidate-fit cost {metric(proposed,"train_seconds"):.4f} s versus {metric(baseline,"train_seconds"):.4f} s. Proposed timing reuses the selected balanced-forest fit and excludes a separately measured threshold-search cost.')
    gaps = {r['name']:r['validation_f1_mean']-metric(r,'f1') for r in rows}
    closest = min(gaps,key=lambda name:abs(gaps[name]))
    findings.append(f'The smallest absolute validation-to-test F1 gap is {closest} ({gaps[closest]*100:+.2f} percentage points). This descriptive gap does not prove the best generalization. Training scores are missing, and no external host/time-independent test was performed.')
    findings.append(f'The sampled test set contains 999 benign and 5,001 attack flows per seed (attack prevalence {5001/6000*100:.2f}%). Precision and PR-AUC reflect that prevalence. Only three overlapping sampled repeats were evaluated; standard deviations are not confidence intervals.')
    findings.append('Hyperparameter sensitivity, overfitting and underfitting cannot be diagnosed conclusively from the saved selected validation/test scores. Future work should save training scores, full validation sweeps, learning curves and grouped temporal/host tests, and study feature correlations and calibration.')
    model_payload = []
    for row in rows:
        run = first[row['name']]
        def sampled(points):
            # Retain actual recorded points including endpoints. Never integrate simplified paths.
            indexes = np.unique(np.linspace(0,len(points)-1,min(350,len(points)),dtype=int))
            return [points[index] for index in indexes]
        roc, pr = sampled(run['curves']['roc']), sampled(run['curves']['pr'])
        kind = 'traditional' if row in traditional else 'advanced' if row['name']=='MLP' else 'proposed' if row['name']=='Proposed Hybrid' else 'ablation'
        metrics = {key:value['mean'] for key,value in row['metrics'].items()}
        metrics.update(training_seconds=metrics['train_seconds'], train_f1=None, validation_f1=row['validation_f1_mean'])
        model_payload.append(dict(id=row['name'].lower().replace(' ','-'),name=row['name'],kind=kind,metrics=metrics,
            std={key:value['std'] for key,value in row['metrics'].items()},confusion=run['metrics']['confusion'],
            roc=dict(fpr=[p[0] for p in roc],tpr=[p[1] for p in roc]),pr=dict(recall=[p[0] for p in pr],precision=[p[1] for p in pr]),
            validation_f1=row['validation_f1_mean'],curve_seed=seeds[0],parameters=run['parameters'],warnings=run['warnings']))
    raw_total = audit['raw']['training']['rows'] + audit['raw']['testing']['rows']
    payload = dict(audit=dict(
        problem='Offline binary classification of attack versus benign CIC-DDoS2019 flow records. Flow labels do not demonstrate website availability or live prevention.',
        dataset=f'{audit["source"]} — third-party Parquet mirror; original source {audit["original_source"]}',
        dimensions=f'{raw_total:,} raw rows in 17 local files; 77 input features plus Label. Filename partitions: 125,170 training and 306,201 testing rows.',
        cleaned=f'Cleaned pools: {audit["clean_train_rows"]:,} training and {audit["clean_test_rows"]:,} testing rows. Conflicting exact patterns, duplicates and {audit["test_overlap_rows_removed"]:,} training-overlapping test rows removed.',
        features='All 77 numeric input flow features, with Protocol one-hot encoded; constant features removed using training only. First-seed standard pipeline retains 67 transformed features. Proposed selector retains 20. Exact per-run names and parameters are in results.json.',
        classes='Raw training: 46,427 benign / 78,743 attack. Raw testing: 51,404 benign / 254,797 attack. Sampled test: 999 benign / 5,001 attack in each repeat.',
        splits='Per seed: 6,000 training / 2,000 validation / 6,000 testing. Original family-label stratification and mirror filename pools retained. Exact feature hashes disjoint; host/campaign independence unproven.',
        seeds=', '.join(map(str,seeds)),preprocessing=config['preprocessing'],selection=config['model_selection']+'; traditional baseline chosen by mean validation F1, never test rank.',
        baseline=baseline['name'],proposed=config['proposed'],advanced=config['advanced'],
        evaluation='Leaderboard means use three seeds. Confusion matrices and curves use predefined seed 17 with 6,000 test rows. Curve display retains up to 350 original points; AUC uses full scores. PR-AUC is trapezoidal, not average precision. Training timing includes candidate fits; inference timing includes labels and scores for one full test batch.',
        limitations='; '.join(result['meta']['limitations'])
    ), models=model_payload,findings=findings,unavailable=missing,winners=winners,
        paper_status='pending',results_sha256=digest,model_count=len(rows),traditional_count=len(traditional),experiment_count=len(runs),
        distribution=[dict(name='Sampled test benign / seed',count=999),dict(name='Sampled test attack / seed',count=5001)],
        class_distribution=[dict(split='Raw training',benign=46427,attack=78743),dict(split='Raw testing',benign=51404,attack=254797),dict(split='Sampled test / seed',benign=999,attack=5001)],
        artifacts=[dict(label=label,href='a10-research/'+path) for label,path in [
            ('Model comparison CSV','model-comparison.csv'),('Shared dashboard results JSON','dashboard-results.json'),('Complete experimental results','evidence/results.json'),
            ('Research support archive','research-support.zip'),('Evaluation source','source/experiment.py'),
            ('Verification source','verify.py'),('Visualization source','generate.py'),('Reproduction instructions','README.md'),('Dependencies','requirements.txt'),
            ('Experimental configuration','experimental-config.json'),('Scientific figures (SVG / PNG / PDF)','figures.zip')]])
    save_json(ROOT/'dashboard-results.json',payload)
    (SITE/'assignment10-data.js').write_text('/* Generated from verified Assignment 9 evidence. */\nwindow.Assignment10Data = '+json.dumps(payload,allow_nan=False).replace('<',r'\u003c')+';\n',encoding='utf-8')
    keys=['accuracy','precision','recall','f1','roc_auc','pr_auc','fpr','train_seconds','inference_seconds']
    with (ROOT/'model-comparison.csv').open('w',newline='',encoding='utf-8') as file:
        writer=csv.writer(file);writer.writerow(['model','kind','seeds','validation_f1_mean']+[k+'_mean' for k in keys]+[k+'_sample_std' for k in keys])
        for row, public in zip(rows,model_payload):
            writer.writerow([row['name'],public['kind'],'17|42|73',row['validation_f1_mean']]+[metric(row,k) for k in keys]+[row['metrics'][k]['std'] for k in keys])
    plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'axes.spines.top':False,'axes.spines.right':False})
    figure_manifest=[]
    def save(name,title,caption):
        plt.gcf().suptitle(title,fontsize=11)
        plt.gcf().text(.01,.008,'CIC-DDoS2019 mirror | '+caption,fontsize=7)
        plt.tight_layout(rect=(0,.035,1,.95))
        for extension in ['svg','pdf','png']:
            plt.savefig(ROOT/'figures'/f'{name}.{extension}',dpi=300,bbox_inches='tight')
        plt.close()
        figure_manifest.append(dict(name=name,title=title,caption=caption))
    labels=[r['name'] for r in rows]; y=np.arange(len(rows))
    plt.figure(figsize=(11,8))
    for i,key in enumerate(['accuracy','precision','recall','f1']):plt.barh(y+(i-1.5)*.19,[metric(r,key) for r in rows],.19,label=key)
    plt.yticks(y,labels);plt.xlim(0,1);plt.xlabel('Attack-positive metric (0–1)');plt.legend(ncol=4);plt.gca().invert_yaxis()
    save('grouped-performance','Accuracy, precision, recall and F1','Held-out test means over seeds 17, 42, 73.')
    for key,title in [('roc_auc','ROC-AUC'),('pr_auc','PR-AUC (trapezoidal)'),('fpr','False-positive rate'),('train_seconds','Training / candidate-fit time'),('inference_seconds','Test-batch inference time')]:
        plt.figure(figsize=(10,7));plt.barh(labels,[metric(r,key) for r in rows],xerr=[r['metrics'][key]['std'] for r in rows],color='#247a71');plt.gca().invert_yaxis();plt.xlabel('Seconds' if key.endswith('seconds') else 'Rate / area (0–1)');plt.xlim(left=0)
        save(key,title,'Test metrics or measured batch costs, three-seed means ± sample SD; not confidence intervals.')
    chosen=[baseline['name'],'Proposed Hybrid','MLP']
    for kind,title,xlabel,ylabel in [('roc','Receiver operating characteristic','False-positive rate','True-positive rate'),('pr','Precision–recall','Recall','Precision')]:
        plt.figure(figsize=(8,6))
        for name in chosen:
            points=np.array(first[name]['curves'][kind]);plt.plot(points[:,0],points[:,1],label=name)
        if kind=='roc':plt.plot([0,1],[0,1],'--',color='gray',label='Chance diagonal')
        else:plt.axhline(5001/6000,linestyle='--',color='gray',label='Test attack prevalence')
        plt.xlabel(xlabel);plt.ylabel(ylabel);plt.xlim(0,1);plt.ylim(0,1.01);plt.legend(fontsize=8)
        save(kind,title,'Held-out test seed 17; full recorded curve points; no test-based model selection.')
    plt.figure(figsize=(6,5));cm=np.array(first[baseline['name']]['metrics']['confusion']);plt.imshow(cm,cmap='Blues');plt.colorbar(label='Flow count')
    for i in range(2):
        for j in range(2):plt.text(j,i,str(cm[i,j]),ha='center',va='center',color='white' if cm[i,j]>cm.max()/2 else 'black')
    plt.xticks([0,1],['Benign','Attack']);plt.yticks([0,1],['Benign','Attack']);plt.xlabel('Predicted class');plt.ylabel('Actual class')
    save('confusion-baseline','Confusion matrix — '+baseline['name'],'Validation-selected baseline, test seed 17; 6,000 flows.')
    plt.figure(figsize=(10,7));plt.barh(y-.18,[r['validation_f1_mean'] for r in rows],.36,label='Selected validation F1');plt.barh(y+.18,[metric(r,'f1') for r in rows],.36,label='Held-out test F1');plt.yticks(y,labels);plt.xlim(0,1);plt.xlabel('F1 (0–1)');plt.legend();plt.gca().invert_yaxis()
    save('validation-test','Validation versus held-out test performance','Three-seed means. Training F1 unavailable; this is not a training/test plot.')
    plt.figure(figsize=(8,5));dist=payload['class_distribution'];x=np.arange(3);plt.bar(x,[d['benign'] for d in dist],label='Benign');plt.bar(x,[d['attack'] for d in dist],bottom=[d['benign'] for d in dist],label='Attack');plt.xticks(x,[d['split'] for d in dist]);plt.ylabel('Flow records');plt.legend()
    save('class-distribution','Class distribution across distinct populations','Raw source pools and one sampled test set; populations are not interchangeable.')
    plt.figure(figsize=(8,5));x=np.arange(4)
    for i,row in enumerate([baseline,proposed]):plt.bar(x+(i-.5)*.35,[metric(row,k) for k in ['precision','recall','f1','fpr']],.35,label=row['name'])
    plt.xticks(x,['Precision','Recall','F1','FPR']);plt.ylim(0,1);plt.ylabel('Rate (0–1)');plt.legend(fontsize=8)
    save('baseline-proposed','Proposed method versus selected traditional baseline','Held-out test means across three seeds. Lower FPR trades off against missed attacks.')
    save_json(ROOT/'figure-manifest.json',figure_manifest)
    readme='''# Assignment 10 reproduction

This is an evidence-only extension of Assignment 9. No classifier was retrained.
The shared source is ../assignment9/results/results.json. dashboard-results.json,
CSV and figures are derived together by generate.py.
Research paper status is PENDING. The student will prepare it separately in
Overleaf. This script does not generate a paper or LaTeX document.
The complete evidence snapshot and per-seed predictions are under evidence/.
The original evaluation implementation is unchanged under source/.

Run from the website repository root using the existing environment

    ./phishguard-ai/.venv/Scripts/python.exe research/assignment9/verify.py
    ./phishguard-ai/.venv/Scripts/python.exe research/assignment10/generate.py
    ./phishguard-ai/.venv/Scripts/python.exe research/assignment10/verify.py
    node kean-v2/consolidate.mjs
    node kean-v2/build.mjs

Match requirements.txt for scientific dependencies and environment.txt for Python.
No installation is needed in the existing workspace.
To rerun training, use the original Assignment 9 README and protocol with the
same separately obtained 17 dataset files. The raw dataset is not redistributed.
Assignment 10's generator intentionally refuses incomplete or demo evidence.

research-support.zip contains the evidence, code, figures, configuration and
references for later use in the student-authored paper. No paper or LaTeX
document is included. Vector figure PDFs are supporting charts, not a paper.

Metrics are three-seed means. Selected-model confusion matrices and curves are
seed 17 only. SVG/PNG/PDF exports use full stored curves. Interactive curves
retain up to 350 original points for responsiveness, without recomputing AUC.
PNG figures are 300 DPI; SVG and PDF are vector exports.
Training metrics, learning curves and candidate-level validation sweeps are not
available. Validation/test comparisons cannot diagnose overfitting on their own.
Selected-Balanced-RF and Proposed Hybrid share the same fitted estimator.
The proposed training time reuses the underlying fit and does not separately
measure threshold-search overhead. Inference times describe a 6,000-flow batch.

The dashboard is workbench.html#tab-13. Nothing is pushed or deployed.
'''
    (ROOT/'README.md').write_text(readme,encoding='utf-8')
    # Curated source archive includes all inputs needed to audit existing results.
    with zipfile.ZipFile(ROOT/'figures.zip','w',zipfile.ZIP_DEFLATED) as archive:
        for path in sorted((ROOT/'figures').glob('*')):archive.write(path,'figures/'+path.name)
    package(ROOT)
    print(f'PASS generated {len(rows)} methods / {len(runs)} runs, {len(figure_manifest)} scientific figure sets and shared website data; research paper pending; no training.')


def package(root):
    with zipfile.ZipFile(root/'research-support.zip','w',zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(root.rglob('*')):
            if path.is_file() and path.suffix not in ['.zip','.pyc','.log','.aux','.bbl','.blg','.tex'] and '__pycache__' not in path.parts:
                archive.write(path,path.relative_to(root))


if __name__=='__main__':
    main()
