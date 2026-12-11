/* A9:BEGIN */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const node = (tag, text) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const data = window.A9_RESULTS;
  if (!$('assignment9')) return;
  if (!data || data.meta?.demo !== false || !Array.isArray(data.summary)) {
    $('a9-status').textContent = 'Real Assignment 9 results are pending. Run and verify the experiment before loading data.';
    return;
  }
  const format = value => value && Number.isFinite(value.mean)
    ? value.mean.toFixed(4)+' ± '+(value.std === null ? 'unavailable' : value.std.toFixed(4)) : 'Unavailable';
  $('a9-status').textContent = data.experiment_count+' completed real model/seed evaluations. '+data.summary.length+' methods and ablations. Saved-result audit '+data.meta.results_sha256.slice(0,12)+'.';
  const stats = [['Source records',data.meta.rows],['Input flow features',data.meta.features],
    ['Clean training pool',data.meta.clean_train_rows],['Clean testing pool',data.meta.clean_test_rows]];
  for (const [label,value] of stats) {
    const card = node('article');
    card.append(node('span',label),node('strong',value.toLocaleString()));
    $('a9-stats').append(card);
  }
  $('a9-protocol').textContent = data.meta.train_sample.toLocaleString()+' training, '+data.meta.validation_sample.toLocaleString()+
    ' validation and '+data.meta.test_sample.toLocaleString()+' testing records per seed. Seeds '+data.meta.seeds.join(', ')+
    '. Family-stratified samples retain the existing filename partitions. Preprocessing, feature selection and candidate selection use training and validation only.';
  for (const [split,labels] of Object.entries(data.meta.raw_counts)) {
    $('a9-labels').append(node('h4',split));
    const list = node('ul');
    for (const [name,count] of Object.entries(labels)) list.append(node('li',name+' · '+count.toLocaleString()));
    $('a9-labels').append(list);
  }
  const keys = ['accuracy','precision','recall','f1','roc_auc','pr_auc','fpr'];
  for (const row of data.summary) {
    const tr = node('tr');
    tr.append(node('th',row.name),...keys.map(key => node('td',format(row.metrics[key]))));
    tr.firstElementChild.scope = 'row';
    $('a9-model-rows').append(tr);
  }
  function bars() {
    const metric = $('a9-metric').value;
    const maximum = Math.max(...data.summary.map(row => row.metrics[metric]?.mean || 0),.000001);
    $('a9-bars').replaceChildren(...data.summary.map(row => {
      const item = node('div');
      item.className = 'a9-bar';
      const value = row.metrics[metric]?.mean;
      const track = node('div');
      track.className = 'a9-track';
      const fill = node('span');
      fill.style.width = String(100*(value || 0)/maximum)+'%';
      track.append(fill);
      item.append(node('span',row.name),track,node('span',format(row.metrics[metric])));
      return item;
    }));
  }
  $('a9-metric').addEventListener('change',bars);
  bars();
  $('a9-findings').textContent = data.finding;
  $('a9-omissions').textContent = 'The comparison uses the available library. Unavailable optional packages were '+data.meta.unavailable_models.join(', ')+'.';
  const figures = {
    'model-performance':'Mean precision, recall and F1 for all evaluated methods.',
    'roc':'ROC curves for the first predefined seed.',
    'precision-recall':'Precision–recall curves for the first predefined seed.',
    'confusion-all':'Confusion matrices for every method, using the first predefined seed.',
    'feature-importance':'Impurity importance of the proposed selected forest for the first predefined seed.',
    'training-time':'Candidate training time, mean ± sample standard deviation.',
    'ablation':'Forest weighting, feature-selection and threshold ablations.',
    'baseline-proposed':'The validation-selected baseline versus the proposed pipeline.'
  };
  for (const [name,description] of Object.entries(figures)) {
    const option = node('option',description);
    option.value = name;
    $('a9-figure').append(option);
  }
  function figure() {
    const name = $('a9-figure').value;
    if (!Object.hasOwn(figures,name)) return;
    $('a9-figure-image').src = 'a9-research/figures/'+name+'.svg';
    $('a9-figure-image').alt = figures[name];
    $('a9-figure-caption').textContent = figures[name];
  }
  $('a9-figure').addEventListener('change',figure);
  figure();
  for (const row of data.representative) {
    const option = node('option',row.name);
    option.value = row.name;
    $('a9-confusion-model').append(option);
  }
  function confusion() {
    const row = data.representative.find(row => row.name === $('a9-confusion-model').value);
    if (!row) return;
    $('a9-confusion-caption').textContent = row.name+' · seed '+row.seed+' · saved held-out predictions';
    $('a9-confusion').replaceChildren(...row.metrics.confusion.map((values,index) => {
      const tr = node('tr');
      tr.append(node('th',index ? 'Attack' : 'Benign'),...values.map(value => node('td',String(value))));
      tr.firstElementChild.scope = 'row';
      return tr;
    }));
  }
  $('a9-confusion-model').addEventListener('change',confusion);
  confusion();
  for (const limitation of data.meta.limitations) $('a9-limitations').append(node('li',limitation));
  window.keanCommandRegistry?.register('Open Assignment 9',
    ['open assignment 9','open assignment nine','open ddos research','open model comparison'],
    say => {window.switchTab('tab-12');say('Opened Assignment 9 research.');},'Navigate',$('tab-btn-12'));
})();
/* A9:END */
