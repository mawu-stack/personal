"""Bounded, offline Assignment 9 study on existing CIC-DDoS2019 flow files."""

import os

for variable in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[variable] = "1"

import argparse
import hashlib
import importlib.metadata
import json
import platform
import re
import time
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.compose import ColumnTransformer
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis
from sklearn.ensemble import (
    AdaBoostClassifier, ExtraTreesClassifier, GradientBoostingClassifier,
    HistGradientBoostingClassifier, RandomForestClassifier,
)
from sklearn.exceptions import ConvergenceWarning
from sklearn.feature_selection import SelectKBest, VarianceThreshold, f_classif
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, auc, average_precision_score, confusion_matrix, f1_score,
    precision_recall_curve, precision_score, recall_score, roc_auc_score, roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parent
METRICS = ("accuracy", "precision", "recall", "f1", "roc_auc", "pr_auc", "average_precision", "fpr", "train_seconds", "inference_seconds")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(value, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    temporary.replace(path)


def clean_sources(folder):
    frames, sources, raw = {}, [], {}
    for split in ("training", "testing"):
        parts = []
        for path in sorted(folder.glob("*-" + split + ".parquet")):
            frame = pd.read_parquet(path)
            frame.columns = frame.columns.str.strip()
            if "Label" not in frame or frame.columns.duplicated().any():
                raise ValueError("Missing label or ambiguous columns in " + path.name)
            sources.append({"file": path.name, "rows": len(frame), "sha256": sha(path)})
            parts.append(frame)
        if not parts:
            raise ValueError("No existing " + split + " Parquet files found")
        frame = pd.concat(parts, ignore_index=True)
        frame["Label"] = frame["Label"].astype(str).str.strip()
        numeric = frame.drop(columns="Label").apply(pd.to_numeric, errors="coerce")
        identifier_columns = [name for name in numeric if re.search(
            r"\b(ip|address|ports?|timestamps?|flow id)\b",
            re.sub(r"[^a-z0-9]+", " ", name.lower()))]
        raw[split] = {
            "rows": len(frame), "features": len(numeric.columns),
            "labels": frame["Label"].value_counts().to_dict(),
            "missing_cells_before_coercion": int(frame.isna().sum().sum()),
            "missing_cells_after_numeric_coercion": int(numeric.isna().sum().sum()),
            "infinite_cells": int(np.isinf(numeric.to_numpy(dtype=float)).sum()),
            "exact_duplicate_rows": int(frame.duplicated().sum()),
            "removed_identifier_columns": identifier_columns,
        }
        numeric = numeric.drop(columns=identifier_columns).replace([np.inf, -np.inf], np.nan)
        frame = numeric.assign(Label=frame["Label"], target=(frame["Label"].str.casefold() != "benign").astype(int))
        frames[split] = frame
    features = frames["training"].columns.drop(["Label", "target"]).tolist()
    if set(features) != set(frames["testing"].columns.drop(["Label", "target"])):
        raise ValueError("Training and testing feature schemas differ")
    hashes = pd.util.hash_pandas_object(frames["training"][features], index=False)
    conflicts = frames["training"]["target"].groupby(hashes).transform("nunique").gt(1)
    train = frames["training"].loc[~conflicts].drop_duplicates(features).copy()
    train_hashes = set(pd.util.hash_pandas_object(train[features], index=False))
    test_hashes = pd.util.hash_pandas_object(frames["testing"][features], index=False)
    overlap = test_hashes.isin(train_hashes)
    test = frames["testing"].loc[~overlap].copy()
    test_pattern = pd.util.hash_pandas_object(test[features], index=False)
    test_conflicts = test["target"].groupby(test_pattern).transform("nunique").gt(1)
    test = test.loc[~test_conflicts].drop_duplicates(features).copy()
    if train.isna().all().drop(["Label", "target"]).any():
        raise ValueError("All-missing training feature requires an explicit protocol revision")
    audit = {
        "source": "https://www.kaggle.com/datasets/dhoogla/cicddos2019",
        "original_source": "https://www.unb.ca/cic/datasets/ddos-2019.html",
        "sources": sources, "raw": raw, "feature_columns": features,
        "training_conflict_rows_removed": int(conflicts.sum()),
        "test_overlap_rows_removed": int(overlap.sum()),
        "test_conflict_rows_removed": int(test_conflicts.sum()),
        "clean_train_rows": len(train), "clean_test_rows": len(test),
        "clean_train_labels": train["Label"].value_counts().to_dict(),
        "clean_test_labels": test["Label"].value_counts().to_dict(),
        "protocol_note": "Keep third-party filename partitions; they are not an independently verified temporal or host split.",
    }
    return train, test, features, audit


def bounded_sample(frame, cap, seed):
    if len(frame) <= cap:
        return frame.copy()
    if cap < frame["Label"].nunique() * 2 or frame["Label"].value_counts().min() < 2:
        raise ValueError("Too few records for family-stratified sampling")
    selected, _ = train_test_split(frame, train_size=cap, stratify=frame["Label"], random_state=seed)
    return selected


def preprocessing(features, selected=False):
    numeric = [name for name in features if name != "Protocol"]
    transformer = ColumnTransformer([
        ("numeric", Pipeline([("impute", SimpleImputer(strategy="median")),
                              ("scale", StandardScaler())]), numeric),
        ("protocol", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["Protocol"]),
    ], verbose_feature_names_out=False)
    steps = [("prepare", transformer), ("variance", VarianceThreshold())]
    if selected:
        steps.append(("select", SelectKBest(f_classif, k=20)))
    return steps


def candidates(seed):
    forest = dict(n_estimators=80, max_depth=12, min_samples_leaf=3, n_jobs=1, random_state=seed)
    return {
        "Logistic Regression": [LogisticRegression(C=c, max_iter=600) for c in (.1, 1)],
        "Decision Tree": [DecisionTreeClassifier(max_depth=d, min_samples_leaf=3, random_state=seed) for d in (5, 12)],
        "Random Forest": [RandomForestClassifier(**forest)],
        "Support Vector Machine": [SVC(C=c, gamma="scale", probability=False, cache_size=128) for c in (.1, 1)],
        "K-Nearest Neighbors": [KNeighborsClassifier(n_neighbors=k, n_jobs=1) for k in (5, 15)],
        "Gaussian Naive Bayes": [GaussianNB(var_smoothing=value) for value in (1e-9, 1e-6)],
        "Gradient Boosting": [GradientBoostingClassifier(n_estimators=60, max_depth=2, random_state=seed)],
        "Histogram Gradient Boosting": [HistGradientBoostingClassifier(max_iter=80, max_leaf_nodes=15, early_stopping=False, random_state=seed)],
        "AdaBoost": [AdaBoostClassifier(n_estimators=60, learning_rate=.5, random_state=seed)],
        "Extra Trees": [ExtraTreesClassifier(**forest)],
        "Linear Discriminant Analysis": [LinearDiscriminantAnalysis(solver="lsqr", shrinkage="auto")],
        "MLP": [MLPClassifier(hidden_layer_sizes=(32, 16), early_stopping=True, validation_fraction=.15, max_iter=150, n_iter_no_change=12, random_state=seed)],
        "Balanced RF": [RandomForestClassifier(**forest, class_weight="balanced")],
        "Selected Balanced RF": [RandomForestClassifier(**forest, class_weight="balanced")],
    }


def score(model, x):
    if hasattr(model, "predict_proba"):
        return model.predict_proba(x)[:, 1]
    return model.decision_function(x)


def metric_values(y, predicted, scores):
    matrix = confusion_matrix(y, predicted, labels=[0, 1])
    tn, fp, fn, tp = matrix.ravel()
    precision, recall, _ = precision_recall_curve(y, scores)
    return {
        "accuracy": accuracy_score(y, predicted),
        "precision": precision_score(y, predicted, zero_division=0),
        "recall": recall_score(y, predicted, zero_division=0),
        "f1": f1_score(y, predicted, zero_division=0),
        "roc_auc": roc_auc_score(y, scores), "pr_auc": auc(recall, precision),
        "average_precision": average_precision_score(y, scores),
        "fpr": float(fp / (fp + tn)), "confusion": matrix.tolist(),
    }


def choose_threshold(y, scores, thresholds, fpr_target):
    options = []
    for threshold in thresholds:
        predicted = (scores >= threshold).astype(int)
        tn, fp, _, _ = confusion_matrix(y, predicted, labels=[0, 1]).ravel()
        options.append((threshold, f1_score(y, predicted), fp / (fp + tn)))
    feasible = [row for row in options if row[2] <= fpr_target]
    if feasible:
        chosen = max(feasible, key=lambda row: (row[1], -abs(row[0] - .5)))
    else:
        chosen = min(options, key=lambda row: (row[2], -row[1]))
    return chosen[0], bool(feasible)


def fitted_names(pipeline):
    names = pipeline.named_steps["prepare"].get_feature_names_out()
    names = names[pipeline.named_steps["variance"].get_support()]
    if "select" in pipeline.named_steps:
        names = names[pipeline.named_steps["select"].get_support()]
    return names


def curves(y, scores):
    fpr, tpr, _ = roc_curve(y, scores)
    precision, recall, _ = precision_recall_curve(y, scores)
    return {"roc": np.column_stack([fpr, tpr]).tolist(),
            "pr": np.column_stack([recall, precision]).tolist()}


def evaluate(name, model, train_x, validation_x, test_x, y_train, y_validation, y_test, features, seed, out, config):
    selected = name == "Selected Balanced RF"
    best, best_validation, train_seconds, captured = None, -1, 0, []
    for candidate in model:
        pipeline = Pipeline([*preprocessing(features, selected), ("model", clone(candidate))])
        with warnings.catch_warnings(record=True) as notes:
            warnings.simplefilter("always")
            start = time.perf_counter()
            pipeline.fit(train_x, y_train)
            train_seconds += time.perf_counter() - start
        captured.extend(sorted({str(note.message) for note in notes}))
        validation_f1 = f1_score(y_validation, pipeline.predict(validation_x))
        if validation_f1 > best_validation:
            best, best_validation = pipeline, validation_f1
    start = time.perf_counter()
    predicted = best.predict(test_x)
    scores = score(best, test_x)
    inference = time.perf_counter() - start
    metrics = metric_values(y_test, predicted, scores)
    metrics.update(train_seconds=train_seconds, inference_seconds=inference)
    result = {
        "name": name, "seed": seed, "metrics": metrics,
        "validation_f1": best_validation,
        "parameters": {key: str(value) for key, value in best.named_steps["model"].get_params().items()},
        "warnings": sorted(set(captured)),
        "feature_count": len(fitted_names(best)), "features": fitted_names(best).tolist(),
        "curves": curves(y_test, scores),
    }
    estimator = best.named_steps["model"]
    if hasattr(estimator, "feature_importances_"):
        result["feature_importance"] = dict(zip(fitted_names(best), map(float, estimator.feature_importances_)))
    stem = re.sub("[^a-z0-9]+", "-", name.lower()).strip("-") + "-" + str(seed)
    np.savez_compressed(out / "predictions" / (stem + ".npz"), y=y_test, predicted=predicted, scores=scores)
    result["prediction_file"] = "predictions/" + stem + ".npz"
    outputs = [result]
    if selected:
        threshold, feasible = choose_threshold(y_validation, score(best, validation_x), config["thresholds"], config["validation_fpr_target"])
        start = time.perf_counter()
        proposed_scores = score(best, test_x)
        proposed_prediction = (proposed_scores >= threshold).astype(int)
        inference = time.perf_counter() - start
        metrics = metric_values(y_test, proposed_prediction, proposed_scores)
        metrics.update(train_seconds=train_seconds, inference_seconds=inference)
        proposed = {**result, "name": "Proposed Hybrid", "metrics": metrics, "threshold": threshold,
                    "validation_constraint_met": feasible,
                    "validation_f1": f1_score(y_validation, (score(best, validation_x) >= threshold).astype(int))}
        stem = "proposed-hybrid-" + str(seed)
        np.savez_compressed(out / "predictions" / (stem + ".npz"), y=y_test, predicted=proposed_prediction, scores=proposed_scores)
        proposed["prediction_file"] = "predictions/" + stem + ".npz"
        outputs.append(proposed)
    return outputs


def summarize(runs):
    summaries = []
    for name in dict.fromkeys(row["name"] for row in runs):
        rows = [row for row in runs if row["name"] == name]
        summary = {"name": name, "completed_seeds": len(rows), "metrics": {}}
        for key in METRICS:
            values = [row["metrics"][key] for row in rows]
            summary["metrics"][key] = {"mean": float(np.mean(values)), "std": float(np.std(values, ddof=1)) if len(values) > 1 else None}
        summary["validation_f1_mean"] = float(np.mean([row["validation_f1"] for row in rows]))
        summaries.append(summary)
    return summaries


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=ROOT / "protocol.json")
    parser.add_argument("--output", type=Path, default=ROOT / "results")
    args = parser.parse_args()
    config = json.loads(args.config.read_text(encoding="utf-8"))
    out = args.output
    (out / "predictions").mkdir(parents=True, exist_ok=True)
    train, test, features, audit = clean_sources(Path(config["data"]))
    environment = {"python": platform.python_version(), "system": platform.platform(),
                   "packages": {name: importlib.metadata.version(name) for name in ("numpy", "pandas", "scikit-learn", "pyarrow", "matplotlib", "threadpoolctl")}}
    save(out / "dataset-audit.json", audit)
    runs, splits, failures = [], [], []
    with threadpool_limits(limits=1):
        for seed in config["seeds"]:
            train_part, validation = train_test_split(train, test_size=config["validation_fraction"], stratify=train["Label"], random_state=seed)
            train_part = bounded_sample(train_part, config["train_cap"], seed)
            validation = bounded_sample(validation, config["validation_cap"], seed)
            held_out = bounded_sample(test, config["test_cap"], seed)
            hashes = [set(pd.util.hash_pandas_object(frame[features], index=False)) for frame in (train_part, validation, held_out)]
            assert not (hashes[0] & hashes[1] or hashes[0] & hashes[2] or hashes[1] & hashes[2])
            split = {"seed": seed, "counts": {}, "feature_hash_overlap": 0}
            for label, frame in (("train", train_part), ("validation", validation), ("test", held_out)):
                split["counts"][label] = {"rows": len(frame), "labels": frame["Label"].value_counts().to_dict()}
                split[label + "_hash_digest"] = hashlib.sha256(" ".join(map(str, sorted(pd.util.hash_pandas_object(frame[features], index=False)))).encode()).hexdigest()
            splits.append(split)
            for name, choices in candidates(seed).items():
                print(f"Seed {seed}: {name}", flush=True)
                try:
                    runs.extend(evaluate(name, choices, train_part[features], validation[features], held_out[features],
                                         train_part.target.to_numpy(), validation.target.to_numpy(), held_out.target.to_numpy(),
                                         features, seed, out, config))
                except Exception as error:
                    failures.append({"name": name, "seed": seed, "error": str(error)})
                save(out / "progress.json", {"runs_completed": len(runs), "failures": failures})
    summary = summarize(runs)
    baseline = [row for row in summary if row["name"] not in ("MLP", "Balanced RF", "Selected Balanced RF", "Proposed Hybrid") and row["completed_seeds"] == len(config["seeds"])]
    strongest = max(baseline, key=lambda row: row["validation_f1_mean"])["name"] if baseline else None
    result = {"meta": {"demo": False, "status": "partial" if failures else "complete", "target": "binary, attack positive",
                       "config": config, "config_sha256": sha(args.config), "experiment_sha256": sha(Path(__file__)),
                       "environment": environment, "dataset_audit": audit,
                       "unavailable_models": ["XGBoost", "LightGBM", "CatBoost"],
                       "timing": "Training includes validation candidate fits. Inference includes predict and score for each test batch.",
                       "limitations": ["One cleaned third-party mirror", "One filename split with sampled repeats", "No proof of host or campaign independence", "Scores uncalibrated", "Limited hyperparameter search", "Offline flow labels do not establish live service impact"]},
              "splits": splits, "runs": runs, "summary": summary, "failures": failures, "strongest_baseline": strongest}
    save(out / "results.json", result)
    pd.json_normalize([{**{"name": row["name"], "seed": row["seed"]}, **row["metrics"]} for row in runs]).drop(columns="confusion").to_csv(out / "metrics.csv", index=False)
    print("Finished:", len(runs), "model/seed evaluations;", len(failures), "failures; strongest validation baseline:", strongest, flush=True)


if __name__ == "__main__":
    main()
