# Assignment 10 reproduction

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
