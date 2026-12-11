/* A6:BEGIN */
(() => {
  'use strict';
  const target = document.getElementById('a6-results');
  if (!target) return;
  const el = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const section = el('section');
  section.className = 'a6-section';
  section.id = 'a6-ablation';
  target.after(section);
  const metrics = { precision: 'Precision', recall: 'Recall', f1: 'F1', pr_auc: 'PR-AUC', fpr: 'False-positive rate', accuracy: 'Accuracy' };
  section.append(el('h3', 'DDoS detection across unseen attack families'));
  const nav = document.querySelector('.a6-subnav');
  const link = el('a', 'Family ablation');
  link.href = '#a6-ablation';
  nav?.append(link);
  const draftLabel = el('label', 'Research question and method draft');
  const draft = el('textarea');
  draft.id = 'a6-ablation-draft';
  draftLabel.htmlFor = draft.id;
  draft.rows = 6;
  draft.style.width = '100%';
  draft.value = 'Do removing identifier-like features, balancing classes and selecting features improve detection of an unseen DDoS family without raising false positives? Compare logistic regression and random forest on a stratified split and on one held-out attack family at a time. Report precision, recall, F1, PR-AUC and false-positive rate. Report accuracy as a secondary metric.';
  const source = el('a', 'CIC-DDoS2019 dataset on Kaggle');
  source.href = 'https://www.kaggle.com/datasets/dhoogla/cicddos2019';
  section.append(draftLabel, draft, source);
  const status = el('p', 'No results loaded for the family ablation.');
  status.setAttribute('role', 'status');
  section.append(status);

  let A6_RESULTS = null;
  try {
    A6_RESULTS = JSON.parse(document.getElementById('a6-ablation-json')?.textContent || 'null');
  } catch {
    status.textContent = 'The family ablation results file could not be read.';
  }
  if (A6_RESULTS?.meta?.demo === true) {
    status.textContent = 'DEMO DATA - NOT REAL RESULTS';
    status.style.color = '#ff7777';
  } else if (A6_RESULTS?.meta?.demo === false && Array.isArray(A6_RESULTS.rows)) {
    status.textContent = A6_RESULTS.meta.dataset + ' · ' + A6_RESULTS.meta.rows + ' retained flows · ' + A6_RESULTS.meta.features + ' numeric features.';
    const counts = el('ul');
    for (const [label, count] of Object.entries(A6_RESULTS.meta.label_counts || {})) counts.append(el('li', label + ': ' + count));
    section.append(counts);
    for (const skip of A6_RESULTS.skipped || []) section.append(el('p', 'Skipped ' + skip.family + ': ' + skip.reason));
    const select = el('select');
    select.id = 'a6-ablation-metric';
    for (const [key, label] of Object.entries(metrics)) {
      const option = el('option', label);
      option.value = key;
      select.append(option);
    }
    select.value = 'f1';
    const label = el('label', 'Chart metric');
    label.htmlFor = select.id;
    const output = el('div');
    section.append(label, select, output);
    const table = (title, rows, keys) => {
      const wrap = el('div');
      wrap.className = 'a8-table';
      const grid = el('table');
      grid.append(el('caption', title + ' (mean ± sample standard deviation)'));
      const head = el('tr');
      for (const text of ['Split', 'Model', 'Setting', ...keys.map(key => metrics[key])]) {
        const cell = el('th', text);
        cell.scope = 'col';
        head.append(cell);
      }
      const thead = el('thead');
      thead.append(head);
      const body = el('tbody');
      for (const row of rows) {
        const tr = el('tr');
        const values = keys.map(key => {
          const value = row.metrics?.[key];
          return value && Number.isFinite(value.mean) && Number.isFinite(value.std)
            ? value.mean.toFixed(3) + ' ± ' + value.std.toFixed(3) : 'Unavailable';
        });
        tr.append(...[row.family || 'Stratified', row.model, row.setting, ...values].map(value => el('td', value)));
        body.append(tr);
      }
      grid.append(thead, body);
      wrap.append(grid);
      return wrap;
    };
    const stratified = A6_RESULTS.rows.filter(row => row.family === null);
    const heldOut = A6_RESULTS.rows.filter(row => row.family !== null);
    const chart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chart.setAttribute('viewBox', '0 0 420 220');
    chart.setAttribute('width', '420');
    chart.style.maxWidth = '100%';
    chart.setAttribute('role', 'img');
    function renderChart() {
      const key = select.value;
      chart.replaceChildren();
      chart.setAttribute('aria-label', 'Stratified ' + metrics[key] + ' by model and setting. Values are also in the table.');
      stratified.forEach((row, i) => {
        const mean = row.metrics?.[key]?.mean;
        if (!Number.isFinite(mean)) return;
        const y = 14 + i * 25;
        const name = document.createElementNS(chart.namespaceURI, 'text');
        name.setAttribute('x', '0');
        name.setAttribute('y', String(y + 11));
        name.setAttribute('fill', 'currentColor');
        name.setAttribute('font-size', '11');
        name.textContent = row.model + ' · ' + row.setting;
        const bar = document.createElementNS(chart.namespaceURI, 'rect');
        bar.setAttribute('x', '135');
        bar.setAttribute('y', String(y));
        bar.setAttribute('width', String(Math.max(0, Math.min(1, mean)) * 265));
        bar.setAttribute('height', '14');
        bar.setAttribute('fill', 'var(--lab-accent, #55baff)');
        chart.append(name, bar);
      });
    }
    select.addEventListener('change', renderChart);
    renderChart();
    output.append(chart, table('In-distribution', stratified, Object.keys(metrics)),
      table('Unseen families', heldOut, ['recall', 'fpr', 'f1', 'pr_auc']));
  }

  section.append(el('h4', 'Discussion'), el('p', '[Write after reviewing the real results]'),
    el('h4', 'Conclusions'), el('p', '[Write after reviewing the real results]'),
    el('h4', 'Limitations'));
  const list = el('ul');
  for (const item of ['One dataset', 'Classical models only', 'Exact duplicate detection only',
    'Heuristic identifier list', 'One held-out family per evaluation', 'The detector does not enforce a security boundary']) {
    list.append(el('li', item));
  }
  section.append(list, el('h4', 'Reproducibility'));
  const commands = 'python research/ddos_experiment.py --demo --output research/demo-results.json\npython research/ddos_experiment.py --data research/data\nnode kean-v2/consolidate.mjs\nnode kean-v2/build.mjs';
  const copy = el('button', 'Copy commands');
  copy.type = 'button';
  copy.className = 'stride-action-btn';
  const copied = el('p');
  copied.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(commands);
      copied.textContent = 'Commands copied.';
    } catch {
      copied.textContent = 'Clipboard unavailable. Select the commands to copy them.';
    }
  });
  section.append(el('pre', commands), copy, copied);
})();
/* A6:END */
