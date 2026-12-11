"""Recompute metrics, source hashes and paper/figure consistency from saved evidence."""

import argparse
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from sklearn.metrics import average_precision_score, roc_auc_score, auc, precision_recall_curve

ROOT = Path(__file__).resolve().parent


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reproduce", action="store_true", help="Also repeat cleaning, splits and one selected-baseline fit")
    args = parser.parse_args()
    result_file = ROOT / "results/results.json"
    result = json.loads(result_file.read_text(encoding="utf-8"))
    config = result["meta"]["config"]
    assert not result["meta"]["demo"] and not result["failures"]
    assert digest(ROOT / "experiment.py") == result["meta"]["experiment_sha256"]
    assert digest(ROOT / "protocol.json") == result["meta"]["config_sha256"]
    for source in result["meta"]["dataset_audit"]["sources"]:
        assert digest(Path(config["data"]) / source["file"]) == source["sha256"]
    truths = {}
    for row in result["runs"]:
        arrays = np.load(ROOT / "results" / row["prediction_file"])
        y, prediction, scores = (arrays[key] for key in ("y","predicted","scores"))
        assert np.isfinite(scores).all()
        assert len(y) == config["test_cap"]
        assert set(np.unique(y)) == {0,1}
        assert set(np.unique(prediction)).issubset({0,1})
        if row["seed"] in truths:
            assert np.array_equal(y, truths[row["seed"]])
        else:
            truths[row["seed"]] = y
        tp = int(((y == 1) & (prediction == 1)).sum())
        tn = int(((y == 0) & (prediction == 0)).sum())
        fp = int(((y == 0) & (prediction == 1)).sum())
        fn = int(((y == 1) & (prediction == 0)).sum())
        assert row["metrics"]["confusion"] == [[tn,fp],[fn,tp]]
        precision, recall, _ = precision_recall_curve(y,scores)
        expected = {
            "accuracy": (tp+tn)/len(y), "precision": tp/(tp+fp) if tp+fp else 0,
            "recall": tp/(tp+fn), "f1": 2*tp/(2*tp+fp+fn),
            "fpr": fp/(fp+tn), "roc_auc": roc_auc_score(y,scores),
            "pr_auc": auc(recall,precision), "average_precision": average_precision_score(y,scores)
        }
        for key, value in expected.items():
            assert np.isclose(row["metrics"][key],value,rtol=1e-10,atol=1e-12),(row["name"],key)
        if row["name"] == "Proposed Hybrid":
            assert row["threshold"] in config["thresholds"]
            assert np.array_equal(prediction,(scores >= row["threshold"]).astype(int))
    for summary in result["summary"]:
        rows = [row for row in result["runs"] if row["name"] == summary["name"]]
        assert len(rows) == len(config["seeds"]) == summary["completed_seeds"]
        for key, value in summary["metrics"].items():
            values = [row["metrics"][key] for row in rows]
            assert np.isclose(np.mean(values),value["mean"])
            assert np.isclose(np.std(values,ddof=1),value["std"])
    audit = json.loads((ROOT / "artifact-manifest.json").read_text(encoding="utf-8"))
    assert audit["results_sha256"] == digest(result_file)
    for file, expected in audit["files"].items():
        assert digest(ROOT/file) == expected, file
    site = ROOT.parents[1] / "kean-v2"
    assert digest(site/"assignment9-data.js") == audit["website_data_sha256"]
    payload = (site/"assignment9-data.js").read_text(encoding="utf-8").split("window.A9_RESULTS = ",1)[1].split(";\n",1)[0]
    public = json.loads(payload)
    assert public["summary"] == result["summary"]
    assert public["strongest_baseline"] == result["strongest_baseline"]
    table = (ROOT/"generated/results.tex").read_text(encoding="utf-8")
    for summary in result["summary"]:
        assert summary["name"] in table
        assert f'{summary["metrics"]["f1"]["mean"]:.4f}' in table
    paper = (ROOT/"main.tex").read_text(encoding="utf-8")
    bibliography = (ROOT/"references.bib").read_text(encoding="utf-8")
    cited = {key for group in re.findall(r"\\cite\{([^}]+)\}",paper) for key in group.split(",")}
    keys = set(re.findall(r"@\w+\{([^,]+),",bibliography))
    assert cited and cited.issubset(keys)
    for name in re.findall(r"\\input\{([^}]+)\}",paper):
        filename = name if name.endswith(".tex") else name+".tex"
        assert (ROOT/filename).is_file(),name
    latex = paper + "\n" + "\n".join(path.read_text(encoding="utf-8") for path in (ROOT/"generated").glob("*.tex"))
    depth = 0
    for character in re.sub(r"\\[{}%]", "", latex):
        if character == "{":
            depth += 1
        if character == "}":
            depth -= 1
        assert depth >= 0
    assert depth == 0
    for name in re.findall(r"\\includegraphics(?:\[[^\]]+\])?\{([^}]+)\}",latex):
        assert (ROOT/name).is_file(),name
    if args.reproduce:
        sys.path.insert(0,str(ROOT))
        import experiment
        from sklearn.pipeline import Pipeline
        from sklearn.metrics import f1_score
        from threadpoolctl import threadpool_limits
        from sklearn.model_selection import train_test_split
        train, test, features, _ = experiment.clean_sources(Path(config["data"]))
        for split in result["splits"]:
            seed = split["seed"]
            training, validation = train_test_split(train,test_size=config["validation_fraction"],stratify=train["Label"],random_state=seed)
            frames = [experiment.bounded_sample(frame,cap,seed) for frame,cap in
                      [(training,config["train_cap"]),(validation,config["validation_cap"]),(test,config["test_cap"])]]
            hashes = [set(experiment.pd.util.hash_pandas_object(frame[features],index=False)) for frame in frames]
            assert not (hashes[0]&hashes[1] or hashes[0]&hashes[2] or hashes[1]&hashes[2])
            for label, frame in zip(("train","validation","test"),frames):
                actual = hashlib.sha256(" ".join(map(str,sorted(experiment.pd.util.hash_pandas_object(frame[features],index=False)))).encode()).hexdigest()
                assert actual == split[label+"_hash_digest"]
            if seed == config["seeds"][0]:
                name = result["strongest_baseline"]
                training, validation, testing = frames
                best, best_f1 = None,-1
                with threadpool_limits(limits=1):
                    for classifier in experiment.candidates(seed)[name]:
                        fitted = Pipeline([*experiment.preprocessing(features),("model",classifier)])
                        fitted.fit(training[features],training.target)
                        value = f1_score(validation.target,fitted.predict(validation[features]))
                        if value>best_f1:
                            best,best_f1 = fitted,value
                    prediction = best.predict(testing[features])
                row = next(row for row in result["runs"] if row["name"]==name and row["seed"]==seed)
                expected = np.load(ROOT/"results"/row["prediction_file"])["predicted"]
                assert np.array_equal(prediction,expected)
        print("PASS reproduced all split digests, no exact feature overlap and one selected-baseline prediction batch.")
    print("PASS",len(result["runs"]),"prediction audits,",len(result["summary"]),"summary methods, source hashes, paper values, figure hashes and website data.")
    print("PASS LaTeX source structure, input paths, figure paths and citation keys.")
    print("LaTeX compiler available:",shutil.which("pdflatex") or shutil.which("tectonic") or "none")


if __name__ == "__main__":
    main()
