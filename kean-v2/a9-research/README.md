# Assignment 9 / 10 public research materials

This release presents existing offline CIC-DDoS2019 mirror experiments: 15 methods, 45 saved model/seed runs, with validation-only model selection. The website does not train classifiers or monitor live traffic.

Source: https://www.kaggle.com/datasets/dhoogla/cicddos2019 and original CIC collection https://www.unb.ca/cic/datasets/ddos-2019.html . Retain original/mirror attribution; the project records the mirror's CC BY-NC-SA 4.0 license. Raw datasets are not redistributed here.

The data audit, protocol, measured CSV/JSON and scientific SVG/PNG/PDF figures are available. Assignment 10 also links an existing research-support archive containing saved predictions, source, configuration and figures. Metrics use binary attack-positive averaging. PR-AUC is trapezoidal area, separate from average precision. Times describe the recorded workload, not a universal hardware benchmark.

The strongest traditional baseline was selected by mean validation F1. The proposed hybrid reduced false positives but had worse recall and F1; no overall superiority is claimed. Filename partitions/exact deduplication do not establish host/campaign independence. The repeated bounded samples do not prove production or unseen-network generalization.

## Reproduction boundaries

The downloaded Python files are source for inspection and full-workspace reproduction, not an automatically runnable backend or self-contained installed application. Obtain the matching dataset separately and use the frozen protocol, recorded environment and original project layout. No packages need to run in a visitor's browser. Existing local verification commands are:

```
python -B research/assignment9/verify.py
python -B research/assignment10/verify.py
```

These require the complete local workspace and saved evidence. The A9 verifier additionally checks retained historical local document artifacts. A public source file download alone does not contain all those inputs. Do not retrain just to view the dashboard.

## Research paper

The paper is pending for the student to complete separately in Overleaf. No paper, LaTeX source, compiled paper PDF or paper generator is offered by this release. Existing local research documents are preserved. Figure PDFs are scientific figures, not a completed paper. Missing training-set metrics, learning curves and validation sweeps remain unavailable rather than fabricated.
