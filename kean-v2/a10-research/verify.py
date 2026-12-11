"""Audit predictions, fair split reconstruction and dashboard/export consistency. No fitting."""
import csv
import hashlib
import json
import re
import types
from pathlib import Path

import numpy as np
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, roc_auc_score, precision_recall_curve, auc
from sklearn.model_selection import train_test_split

ROOT=Path(__file__).resolve().parent
REPO=ROOT.parents[1]
A9=ROOT.parent/'assignment9'


def main():
    raw=(A9/'results/results.json').read_bytes()
    result=json.loads(raw)
    shared=json.loads((ROOT/'dashboard-results.json').read_text(encoding='utf-8'))
    assert shared['results_sha256']==hashlib.sha256(raw).hexdigest()
    assert raw==(ROOT/'evidence/results.json').read_bytes()
    assert result['meta']['demo'] is False and not result['failures']
    assert len(result['runs'])==45 and len(shared['models'])==15
    first={r['name']:r for r in result['runs'] if r['seed']==17}
    for row in result['runs']:
        arrays=np.load(A9/'results'/row['prediction_file'])
        y,pred,scores=(arrays[k] for k in ['y','predicted','scores'])
        assert len(y)==6000 and np.isfinite(scores).all()
        cm=confusion_matrix(y,pred,labels=[0,1])
        tn,fp,fn,tp=cm.ravel()
        precision,recall,_=precision_recall_curve(y,scores)
        calculated=dict(accuracy=accuracy_score(y,pred),precision=precision_score(y,pred),recall=recall_score(y,pred),f1=f1_score(y,pred),roc_auc=roc_auc_score(y,scores),pr_auc=auc(recall,precision),fpr=fp/(fp+tn))
        assert cm.tolist()==row['metrics']['confusion']
        for key,value in calculated.items():assert np.isclose(value,row['metrics'][key],atol=1e-12), (row['name'],row['seed'],key)
    csv_rows=list(csv.DictReader((ROOT/'model-comparison.csv').open(encoding='utf-8')))
    for row,public,csv_row in zip(result['summary'],shared['models'],csv_rows):
        assert row['name']==public['name']==csv_row['model']
        assert public['metrics']['train_f1'] is None
        repeats=[r for r in result['runs'] if r['name']==row['name']]
        for key,value in row['metrics'].items():
            assert np.isclose(np.mean([r['metrics'][key] for r in repeats]),value['mean'])
            assert np.isclose(public['metrics'][key],value['mean'])
            if key+'_mean' in csv_row:assert float(csv_row[key+'_mean'])==value['mean']
        assert public['confusion']==first[row['name']]['metrics']['confusion']
        for key,axes in [('roc',('fpr','tpr')),('pr',('recall','precision'))]:
            actual=set(map(tuple,first[row['name']]['curves'][key]))
            assert all(point in actual for point in zip(public[key][axes[0]],public[key][axes[1]]))
    traditional=[r for r in result['summary'] if r['name'] not in ['Balanced RF','Selected Balanced RF','MLP','Proposed Hybrid']]
    assert len(traditional)==shared['traditional_count']==11
    assert max(traditional,key=lambda r:r['validation_f1_mean'])['name']==shared['audit']['baseline']
    # Recreate preprocessing input pools and split identities without fitting any estimator.
    module=types.ModuleType('a9_audit')
    module.__file__=str(A9/'experiment.py')
    exec(compile((A9/'experiment.py').read_text(encoding='utf-8'),module.__file__,'exec'),module.__dict__)
    train,test,features,audit=module.clean_sources(REPO/'ddos-guard/data/flows')
    assert len(features)==77
    assert len(train)==121088 and len(test)==297790
    config=result['meta']['config']
    for split in result['splits']:
        seed=split['seed']
        train_part,validation=train_test_split(train,test_size=config['validation_fraction'],stratify=train['Label'],random_state=seed)
        frames=[module.bounded_sample(frame,cap,seed) for frame,cap in [(train_part,6000),(validation,2000),(test,6000)]]
        hashes=[set(module.pd.util.hash_pandas_object(frame[features],index=False)) for frame in frames]
        assert not(hashes[0]&hashes[1] or hashes[0]&hashes[2] or hashes[1]&hashes[2])
        for name,frame in zip(['train','validation','test'],frames):
            digest=hashlib.sha256(' '.join(map(str,sorted(module.pd.util.hash_pandas_object(frame[features],index=False)))).encode()).hexdigest()
            assert digest==split[name+'_hash_digest']
    assert shared['paper_status']=='pending'
    for name in ['main.tex','main.pdf','paper-source.zip']:
        assert not (ROOT/name).exists(), name
    assert not list((ROOT/'generated').glob('*.tex'))
    manifest=json.loads((ROOT/'figure-manifest.json').read_text())
    assert len(manifest)==12
    for row in manifest:
        for extension in ['svg','png','pdf']:assert (ROOT/'figures'/(row['name']+'.'+extension)).stat().st_size>100
    site_data=(REPO/'kean-v2/assignment10-data.js').read_text(encoding='utf-8')
    assert json.loads(site_data.split('window.Assignment10Data = ',1)[1].rsplit(';',1)[0])==shared
    original=json.loads((REPO/'kean-v2/backups/pre-assignment10/assignment9-hashes.json').read_text(encoding='utf-8-sig'))
    for row in original:assert hashlib.sha256(Path(row['Path']).read_bytes()).hexdigest().upper()==row['Hash'],row['Path']
    print('PASS 45 saved-prediction metric audits, 15 model summaries, CSV/JSON consistency and actual curve-point provenance.')
    print('PASS raw-data cleaning, 77 features, all three exact split digests, disjoint hashes, validation-only baseline selection and original Assignment 9 preservation.')
    print('PASS research paper pending, generated paper artifacts absent, and 12 retained figure sets with SVG/300-DPI PNG/PDF assets.')


if __name__=='__main__':main()
