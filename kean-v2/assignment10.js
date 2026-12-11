/* A10:BEGIN */
(() => {
  'use strict';
  const metricNames={accuracy:'Accuracy',precision:'Precision',recall:'Recall',f1:'F1-score',roc_auc:'ROC-AUC',pr_auc:'PR-AUC',fpr:'False-positive rate',training_seconds:'Training seconds',inference_seconds:'Inference seconds / test batch',train_f1:'Training F1',validation_f1:'Validation F1',sample_count:'Records'};
  const measured=value=>typeof value==='number'&&Number.isFinite(value);
  const lower=key=>['fpr','training_seconds','inference_seconds'].includes(key);
  function sortModels(models,key) {
    return [...models].sort((a,b)=>{
      const av=a.metrics?.[key],bv=b.metrics?.[key];
      if(!measured(av))return measured(bv)?1:a.name.localeCompare(b.name);
      if(!measured(bv))return -1;
      return (lower(key)?av-bv:bv-av)||a.name.localeCompare(b.name);
    });
  }
  const format=(value,key)=>!measured(value)?'Not measured':key==='sample_count'?value.toLocaleString():key.includes('seconds')?value.toFixed(4):((value*100).toFixed(2)+'%');
  function matrixMetrics(matrix) {
    if(!Array.isArray(matrix)||matrix.length!==2||matrix.some(row=>!Array.isArray(row)||row.length!==2))return null;
    const [[tn,fp],[fn,tp]]=matrix;
    if(![tn,fp,fn,tp].every(v=>Number.isInteger(v)&&v>=0))return null;
    const divide=(a,b)=>b?a/b:0;
    return {accuracy:divide(tp+tn,tp+tn+fp+fn),precision:divide(tp,tp+fp),recall:divide(tp,tp+fn),f1:divide(2*tp,2*tp+fp+fn),fpr:divide(fp,fp+tn)};
  }
  window.Assignment10UI=Object.freeze({sortModels,format,matrixMetrics});
  function boot() {
    const $=id=>document.getElementById(id);
    if(!$('assignment10'))return;
    const make=(tag,text)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;return element;};
    const data=window.Assignment10Data;
    if(!data||!Array.isArray(data.models)||!data.models.length) {
      $('a10-status').textContent='Experimental results are unavailable. Connect the verified Assignment 9 output and regenerate the Assignment 10 artifacts.';
      return;
    }
    const models=data.models,selected=new Set();
    const palette=['#70cbb0','#5a9cdb','#e8aa69','#ba9be7','#df8196','#8caf5e','#65b9cb','#ceaa62'];
    const color=model=>model.color||palette[Math.max(0,models.findIndex(item=>item.id===model.id))%palette.length];
    const dash=model=>models.findIndex(item=>item.id===model.id)>=palette.length?'7 4':'none';
    const metricKeys=['accuracy','precision','recall','f1','roc_auc','pr_auc','fpr','training_seconds','inference_seconds'];
    const datasetLabel='CIC-DDoS2019 · saved Assignment 9 evaluation';
    const curveLabel='Seed 17 test split · actual saved points (display may be downsampled). AUC uses the complete saved scores.';
    function resetSelection() {
      selected.clear();
      const baseline=sortModels(models.filter(model=>model.kind==='traditional'),'validation_f1')[0];
      for(const model of models)if(model.id===baseline?.id||model.kind==='proposed'||/gradient boosting/i.test(model.name)&&!/histogram/i.test(model.name))selected.add(model.id);
      if(!selected.size)models.slice(0,3).forEach(model=>selected.add(model.id));
    }
    resetSelection();
    $('a10-status').textContent=models.length+' evaluated methods · '+models.filter(model=>model.kind==='traditional').length+' traditional classifiers · saved results reused without retraining.';
    const audit=data.audit||{};
    for(const [label,value] of [['Evaluated methods',models.length],['Traditional baselines',models.filter(m=>m.kind==='traditional').length],['Evaluation seeds',audit.seeds||'See configuration']]) {
      const stat=make('article');stat.append(make('span',label),make('strong',String(value)));$('a10-stats').append(stat);
    }
    for(const key of ['dataset','dimensions','cleaned','features','classes','splits','preprocessing','selection','baseline','proposed','advanced','evaluation','limitations'])if(audit[key]!==undefined) {
      const p=make('p');p.append(make('strong',key.charAt(0).toUpperCase()+key.slice(1)+' — '),document.createTextNode(typeof audit[key]==='string'?audit[key]:JSON.stringify(audit[key])));$('a10-audit').append(p);
    }
    $('a10-config').textContent=JSON.stringify(audit,null,2);
    const ns='http://www.w3.org/2000/svg';
    const svgElement=(name,attrs={},text)=>{const e=document.createElementNS(ns,name);for(const [key,value] of Object.entries(attrs))e.setAttribute(key,String(value));if(text!==undefined)e.textContent=text;return e;};
    function svgBase(title,xLabel,yLabel) {
      const svg=svgElement('svg',{viewBox:'0 -55 640 490',role:'img','aria-label':title,xmlns:ns});
      svg.append(svgElement('title',{},title),svgElement('rect',{x:0,y:-55,width:640,height:490,fill:'#fff'}));
      svg.style.color='#15242d';
      svg.append(svgElement('text',{x:66,y:-29,fill:'#15242d','font-size':14,'font-weight':700},title));
      svg.append(svgElement('line',{x1:66,y1:320,x2:616,y2:320,stroke:'#6c7a83'}),svgElement('line',{x1:66,y1:35,x2:66,y2:320,stroke:'#6c7a83'}),svgElement('text',{x:340,y:375,'text-anchor':'middle',fill:'#15242d'},xLabel),svgElement('text',{x:16,y:180,transform:'rotate(-90 16 180)','text-anchor':'middle',fill:'#15242d'},yLabel));
      return svg;
    }
    function chart(hostId,title,caption,draw,legend,series=[]) {
      const host=$(hostId);host.replaceChildren(make('h4',title));
      if(!draw){host.append(make('p',caption));return;}
      const svg=draw();
      const words=caption.split(' '),lines=[''];for(const word of words){const i=lines.length-1;if((lines[i]+' '+word).length>92)lines.push(word);else lines[i]+=(lines[i]?' ':'')+word;}
      lines.slice(0,3).forEach((line,index)=>svg.append(svgElement('text',{x:66,y:399+index*13,fill:'#15242d','font-size':10},line)));
      if(series.length){const key=make('ul');key.className='a10-series-key';key.setAttribute('aria-label','Chart series legend');for(const item of series){const li=make('li'),swatch=make('span');swatch.className='a10-swatch';swatch.style.borderTopColor=item.color;swatch.style.borderTopStyle=item.dash==='none'?'solid':'dashed';swatch.setAttribute('aria-hidden','true');li.append(swatch,document.createTextNode(item.label));key.append(li);}host.append(key);}
      host.append(svg,make('figcaption',caption));
      const values=make('details');values.append(make('summary','Numeric legend and chart values'));
      const list=make('ul');for(const text of legend)list.append(make('li',text));values.append(list);host.append(values);
      const button=make('button','Download SVG');button.type='button';button.className='research-button';
      button.addEventListener('click',()=>{
        const standalone=svg.cloneNode(true),height=510+legend.length*16+series.length*18;
        standalone.setAttribute('viewBox','0 -55 820 '+height);
        standalone.querySelector('rect').setAttribute('width','820');standalone.querySelector('rect').setAttribute('height',String(height));
        let y=455;
        for(const item of series){standalone.append(svgElement('line',{x1:66,y1:y-4,x2:90,y2:y-4,stroke:item.color,'stroke-width':3,'stroke-dasharray':item.dash}),svgElement('text',{x:100,y,fill:'#15242d','font-size':11},item.label));y+=18;}
        for(const line of legend){standalone.append(svgElement('text',{x:66,y,fill:'#15242d','font-size':10},line));y+=16;}
        download(hostId+'.svg',new XMLSerializer().serializeToString(standalone),'image/svg+xml');
      });
      host.append(button);
    }
    function ticks(svg,max=1) {
      for(let i=0;i<=4;i++) {
        const y=320-i*70;svg.append(svgElement('line',{x1:66,y1:y,x2:616,y2:y,stroke:'#dce2e6','stroke-width':1}),svgElement('text',{x:58,y:y+4,'text-anchor':'end',fill:'#15242d'},(max*i/4).toFixed(max<=1?2:3)));
      }
    }
    function bars(hostId,title,list,keys,caption) {
      const valid=list.filter(model=>keys.some(key=>measured(model.metrics[key])));
      const legend=valid.flatMap((model,index)=>keys.filter(key=>measured(model.metrics[key])).map(key=>'Model '+(index+1)+' — '+model.name+' · '+metricNames[key]+' '+format(model.metrics[key],key)));
      if(!valid.length){chart(hostId,title,'Not available — '+caption,null,[]);return;}
      chart(hostId,title,caption,()=>{
        const seconds=keys.some(key=>key.includes('seconds')),counts=keys.includes('sample_count'),maximum=seconds||counts?Math.max(...valid.flatMap(model=>keys.map(key=>model.metrics[key]||0)),0.001)*1.08:1;
        const svg=svgBase(title,'Model number — see numeric legend',counts?'Records':seconds?'Seconds':'Score / rate (0–1)');ticks(svg,maximum);
        const groupWidth=540/valid.length,barWidth=Math.min(48,groupWidth/(keys.length+1));
        valid.forEach((model,index)=>{
          svg.append(svgElement('text',{x:66+groupWidth*(index+.5),y:341,'text-anchor':'middle',fill:'#15242d'},index+1));
          keys.forEach((key,j)=>{
            const value=model.metrics[key];if(!measured(value))return;
            const x=66+groupWidth*index+(groupWidth-keys.length*barWidth)/2+j*barWidth,height=value/maximum*280;
            const bar=svgElement('rect',{x,y:320-height,width:Math.max(1,barWidth-2),height,fill:keys.length===1?color(model):palette[j],tabindex:0,'aria-label':model.name+' '+metricNames[key]+' '+format(value,key)});
            bar.append(svgElement('title',{},model.name+' · '+metricNames[key]+' '+format(value,key)));svg.append(bar);
          });
        });return svg;
      },legend,keys.length>1?keys.map((key,index)=>({label:metricNames[key],color:palette[index],dash:'none'})):valid.map((model,index)=>({label:(index+1)+' — '+model.name,color:color(model),dash:'none'})));
    }
    function curves(hostId,title,list,key,xKey,yKey) {
      const valid=list.filter(model=>Array.isArray(model[key]?.[xKey])&&model[key][xKey].length>1&&model[key][xKey].length===model[key][yKey]?.length);
      if(!valid.length){chart(hostId,title,'No saved curve points are available for the selected models.',null,[]);return;}
      chart(hostId,title,curveLabel,()=>{
        const svg=svgBase(title,key==='roc'?'False-positive rate':'Recall',key==='roc'?'True-positive rate':'Precision');ticks(svg);
        for(let i=0;i<=4;i++)svg.append(svgElement('text',{x:66+i*137.5,y:341,'text-anchor':'middle',fill:'#15242d'},(i/4).toFixed(2)));
        for(const model of valid) {
          const curve=model[key];
          const points=curve[xKey].map((x,index)=>(66+x*550)+','+(320-curve[yKey][index]*280)).join(' ');
          const path=svgElement('polyline',{points,fill:'none',stroke:color(model),'stroke-width':2.5,'stroke-dasharray':dash(model),tabindex:0,'aria-label':model.name+' '+title});
          path.append(svgElement('title',{},model.name+' · '+metricNames[key==='roc'?'roc_auc':'pr_auc']+' (three-seed mean) '+format(model.metrics[key==='roc'?'roc_auc':'pr_auc'],'f1')));svg.append(path);
        }return svg;
      },valid.map((model,index)=>'Series '+(index+1)+' — '+model.name+' · '+metricNames[key==='roc'?'roc_auc':'pr_auc']+' (3-seed mean) '+format(model.metrics[key==='roc'?'roc_auc':'pr_auc'],'f1')),valid.map((model,index)=>({label:'S'+(index+1)+' — '+model.name,color:color(model),dash:dash(model)})));
    }
    function renderCharts() {
      const chosen=models.filter(model=>selected.has(model.id));
      $('a10-selection-status').textContent=chosen.length+' of '+models.length+' models selected. Select rows in the leaderboard to change these comparisons.';
      bars('a10-grouped','Accuracy, precision, recall and F1',chosen,['accuracy','precision','recall','f1'],datasetLabel+' · three-seed mean test scores. Legend order: accuracy, precision, recall, F1.');
      curves('a10-roc','ROC curves',chosen,'roc','fpr','tpr');curves('a10-pr','Precision-recall curves',chosen,'pr','recall','precision');
      for(const [id,key,title] of [['a10-auc','roc_auc','ROC-AUC comparison'],['a10-pr-auc','pr_auc','PR-AUC comparison'],['a10-fpr','fpr','False-positive rates'],['a10-train-time','training_seconds','Training cost'],['a10-infer-time','inference_seconds','Inference cost']])bars(id,title,chosen,[key],datasetLabel+' · three-seed mean. '+(key.includes('seconds')?'Measured for the original experiment workload.':'Rates use a full 0–1 scale.'));
      const proposedComparison=models.filter(model=>model.kind==='proposed'||model.id===sortModels(models.filter(model=>model.kind==='traditional'),'validation_f1')[0]?.id);
      bars('a10-baseline-proposed','Proposed algorithm versus validation-selected baseline',proposedComparison,['f1','recall','fpr'],datasetLabel+' · three-seed test means. Legend order: F1, recall, FPR. Lower FPR is better.');
      bars('a10-validation-test','Validation versus testing F1',chosen,['validation_f1','f1'],datasetLabel+' · three-seed means. Legend order: validation, test. This comparison is not a training–testing gap.');
      bars('a10-train-test','Training versus testing performance',chosen,['train_f1','f1'],'Training scores were not saved. Test scores alone cannot establish a training–testing generalization gap.');
      if(!chosen.some(model=>measured(model.metrics.train_f1)))chart('a10-train-test','Training versus testing performance','Unavailable — Assignment 9 did not save training-set performance. No training/test gap or overfitting claim is inferred.',null,[]);
      $('a10-model-notes').replaceChildren(...chosen.map(model=>{
        const article=make('article');article.append(make('h4',model.name),make('p','Test F1 '+format(model.metrics.f1,'f1')+' · recall '+format(model.metrics.recall,'recall')+' · FPR '+format(model.metrics.fpr,'fpr')+'. Training '+format(model.metrics.training_seconds,'training_seconds')+' seconds and inference '+format(model.metrics.inference_seconds,'inference_seconds')+' seconds per test batch.'));
        if(model.notes)article.append(make('p',Array.isArray(model.notes)?model.notes.join(' '):model.notes));return article;
      }));
    }
    function renderTable() {
      const key=$('a10-sort').value,family=$('a10-family').value,query=$('a10-search').value.trim().toLowerCase();
      const visible=sortModels(models.filter(model=>(family==='all'||model.kind===family)&&model.name.toLowerCase().includes(query)),key);
      $('a10-models').replaceChildren(...visible.map(model=>{
        const row=make('tr'),selection=make('td'),check=make('input');check.type='checkbox';check.checked=selected.has(model.id);check.setAttribute('aria-label','Compare '+model.name);
        check.addEventListener('change',()=>{check.checked?selected.add(model.id):selected.delete(model.id);renderCharts();});selection.append(check);row.append(selection,make('td',model.name+' · '+model.kind));
        for(const metric of metricKeys)row.append(make('td',format(model.metrics[metric],metric)));return row;
      }));
      for(const th of $('a10-table').querySelectorAll('th'))th.removeAttribute('aria-sort');
      $('a10-table').querySelector('[data-a10-sort="'+key+'"]')?.parentElement.setAttribute('aria-sort',lower(key)?'ascending':'descending');
      $('a10-sort-status').textContent=visible.length+' matching models · sorted by '+metricNames[key]+', '+(lower(key)?'lowest':'highest')+' first. Missing values appear last.';
    }
    function renderConfusion() {
      const model=models.find(model=>model.id===$('a10-confusion-model').value);
      $('a10-confusion-cells').replaceChildren();
      if(!matrixMetrics(model?.confusion)){$('a10-confusion-note').textContent='No saved prediction matrix for this model.';return;}
      for(const [index,label] of ['Benign','Attack'].entries()) {
        const row=make('tr'),heading=make('th',label);heading.scope='row';row.append(heading,...model.confusion[index].map(value=>make('td',value.toLocaleString())));$('a10-confusion-cells').append(row);
      }
      $('a10-confusion-caption').textContent=model.name+' · seed 17 test counts · actual rows / predicted columns';
      const values=matrixMetrics(model.confusion);$('a10-confusion-note').textContent='Single-seed matrix F1 '+format(values.f1,'f1')+' and FPR '+format(values.fpr,'fpr')+'. These counts need not equal three-seed mean metrics in the leaderboard.';
    }
    const matrixModels=sortModels(models,'f1').filter(model=>matrixMetrics(model.confusion));
    for(const model of matrixModels){const option=make('option',model.name);option.value=model.id;$('a10-confusion-model').append(option);}
    $('a10-confusion-model').addEventListener('change',renderConfusion);renderConfusion();
    for(const id of ['a10-sort','a10-family'])$(id).addEventListener('change',renderTable);
    $('a10-search').addEventListener('input',renderTable);
    for(const button of $('a10-table').querySelectorAll('[data-a10-sort]'))button.addEventListener('click',()=>{$('a10-sort').value=button.dataset.a10Sort;renderTable();});
    $('a10-select-all').addEventListener('click',()=>{models.forEach(model=>selected.add(model.id));renderTable();renderCharts();});
    $('a10-select-reset').addEventListener('click',()=>{resetSelection();renderTable();renderCharts();});
    for(const finding of data.findings||[])$('a10-findings').append(make('li',typeof finding==='string'?finding:JSON.stringify(finding)));
    for(const gap of data.unavailable||[]){const p=make('p',typeof gap==='string'?gap:JSON.stringify(gap));p.className='a10-empty';$('a10-unavailable').append(p);}
    $('a10-generalization-notes').append(make('p','Overfitting and underfitting require additional training and learning-curve evidence. Validation–test differences, class prevalence, false-positive rates and measured runtime are considered in the findings above; they do not establish unseen-network generalization.'));
    const distribution=data.distribution||data.class_distribution;
    if(Array.isArray(distribution)&&distribution.length) {
      const list=distribution.map((entry,index)=>({id:'class'+index,name:entry.name||entry.label,color:palette[index%palette.length],metrics:{sample_count:entry.count}}));
      bars('a10-distribution','Dataset class distribution',list,['sample_count'],'Counts from the saved dataset audit. See numeric legend for exact class counts.');
    } else chart('a10-distribution','Dataset class distribution',typeof audit.classes==='string'?audit.classes:'See the verified dataset audit for class counts.',null,[]);
    for(const artifact of data.artifacts||[]) {
      if(typeof artifact.href!=='string'||!/^a10-research\/[A-Za-z0-9_./-]+$/.test(artifact.href)||artifact.href.includes('..'))continue;
      const item=make('li'),link=make('a',artifact.label||artifact.href);link.href=artifact.href;link.download='';item.append(link);$('a10-artifact-list').append(item);
    }
    function download(filename,content,type) {
      const url=URL.createObjectURL(new Blob([content],{type})),anchor=make('a');anchor.href=url;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('a10-download-status').textContent='Local download requested — '+filename;
    }
    $('a10-download-json').addEventListener('click',()=>download('assignment10-dashboard-evidence.json',JSON.stringify(data,null,2),'application/json'));
    $('a10-download-csv').addEventListener('click',()=>{
      const escape=value=>'"'+String(value).replaceAll('"','""')+'"';
      const rows=[['model','family',...metricKeys],...models.map(model=>[model.name,model.kind,...metricKeys.map(key=>measured(model.metrics[key])?model.metrics[key]:'')])];
      download('assignment10-model-comparison.csv',rows.map(row=>row.map(escape).join(',')).join('\r\n'),'text/csv;charset=utf-8');
    });
    renderTable();renderCharts();
    window.keanCommandRegistry?.register('Open Assignment 10',['open assignment 10','open assignment ten','open evaluation dashboard','open model evaluation'],say=>{window.switchTab('tab-13');say('Opened Assignment 10. Visualization and evaluation.');},'Navigate',$('tab-btn-13'));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* A10:END */
