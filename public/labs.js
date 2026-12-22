import {fullscreenButton,fullscreenControl} from './viewer-controls.js';
import {labActions} from './lab-actions.js';
import {experiments,defaults,validParameters} from './science.js';
import {scene} from './apparatus.js';
export {experiments};

const html = value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const format=(v,d)=>Number(v).toLocaleString('en-US',{useGrouping:false,minimumFractionDigits:d,maximumFractionDigits:d});
const cameraControls='<div class="lab-camera" role="group" aria-label="Apparatus view controls"><small data-camera-hint>Drag to orbit</small><button type="button" data-pan aria-pressed="false">Pan</button><button type="button" data-cam="turn">Rotate</button><button type="button" data-cam="above">View from above</button><button type="button" data-cam="below">View from below</button><button type="button" data-cam="minus">Zoom out</button><button type="button" data-cam="plus">Zoom in</button><button type="button" data-cam="reset">Reset view</button>'+fullscreenButton+'</div>';
function attachCamera(host,viewer){
 const pan=host.querySelector('[data-pan]'),hint=host.querySelector('[data-camera-hint]');
 const toggle=enabled=>{pan.setAttribute('aria-pressed',String(enabled));viewer.setPan(enabled);hint.textContent=enabled?'Drag or use arrow keys to pan':'Drag to orbit';};
 toggle(false);
 pan.onclick=()=>toggle(pan.getAttribute('aria-pressed')!=='true');
 const actions={turn:()=>viewer.turn(),above:()=>viewer.tilt(1),below:()=>viewer.tilt(-1),minus:()=>viewer.zoom(-.2),plus:()=>viewer.zoom(.2),reset:()=>{viewer.reset();toggle(false);}};
 for(const button of host.querySelectorAll('[data-cam]'))button.onclick=actions[button.dataset.cam];
 return fullscreenControl(host,host.querySelector('[data-view-fullscreen]'));
}
function makeGraph(exp,rows,xKey,yKey){
  if(!rows.length)return '<p class="lab-muted">Record a reading to plot your first point.</p>';
  const xp=exp.parameters.find(p=>p.key===xKey),yp=exp.outputs.find(p=>p.key===yKey);
  const pts=rows.map(row=>[row[xKey],exp.solve(row)[yKey]]);
  let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  let loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);
  if(loX===hiX){loX=Math.max(xp.min,loX-xp.step);hiX=Math.min(xp.max,hiX+xp.step);}
  if(loY===hiY){const delta=Math.max(.01,Math.abs(loY)*.05);loY-=delta;hiY+=delta;}
  const px=v=>65+408*(v-loX)/(hiX-loX),py=v=>153-125*(v-loY)/(hiY-loY);
  const axis=v=>Number(v.toPrecision(4)).toString();
  let lines='';
  for(let i=0;i<5;i++){
    const y=28+i*125/4, val=hiY-(hiY-loY)*i/4;
    lines+='<path d="M65 '+y+'H473" stroke="#ced9d3"/><text x="57" y="'+(y+4)+'" text-anchor="end">'+axis(val)+'</text>';
  }
  // Separate scatter points avoid implying a continuous curve when another
  // parameter was changed between measurements.
  return '<svg class="lab-plot" viewBox="0 0 500 205" role="img" aria-label="'+html(yp.label+' versus '+xp.label+' for '+rows.length+' observations')+'"><g font-family="system-ui" font-size="11" fill="#42564e">'+lines+
    '<text x="65" y="16">'+html(yp.label+(yp.unit?' ('+yp.unit+')':''))+'</text><path d="M65 28V153H473" fill="none" stroke="#62776d"/>'+
    pts.map(([x,y])=>'<circle cx="'+px(x)+'" cy="'+py(y)+'" r="4" fill="#216955"><title>'+html(axis(x)+', '+axis(y))+'</title></circle>').join('')+
    '<text x="65" y="171">'+axis(loX)+'</text><text x="473" y="171" text-anchor="end">'+axis(hiX)+'</text><text x="268" y="194" text-anchor="middle">'+html(xp.label+' ('+xp.unit+')')+'</text></g></svg>';
}
function table(exp,rows) {
  const columns=[...exp.parameters,...exp.outputs];
  const headings='<thead><tr><th scope="col">Trial</th>'+columns.map(p=>'<th scope="col">'+html(p.label+(p.unit?' ('+p.unit+')':''))+'</th>').join('')+'</tr></thead>';
  const body=rows.map((params,i)=>{const values={...params,...exp.solve(params)};
    return '<tr><th scope="row">'+(i+1)+'</th>'+columns.map(p=>'<td>'+html(p.decimals===undefined?values[p.key]:format(values[p.key],p.decimals))+'</td>').join('')+'</tr>';}).join('');
  return '<div class="lab-scroll"><table>'+headings+'<tbody>'+body+'</tbody></table></div>';
}
function download(filename,content,mime){
  const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a');
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function labReport(exp,rows,xKey,yKey,notes){
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+html(exp.title)+' laboratory report</title><style>body{font:16px/1.55 system-ui;max-width:850px;margin:6vw auto;padding:1rem;color:#213e36}h1{font-family:Georgia}table{width:100%;border-collapse:collapse}td,th{padding:.5rem;border-bottom:1px solid #bbb;text-align:left}.lab-plot{width:100%;max-height:320px}p{white-space:pre-wrap}.lab-scroll{overflow:auto}</style><body><p>OmniBoard · Laboratory report</p><h1>'+html(exp.title)+'</h1><p>'+html(exp.description)+'</p><h2>Apparatus and model</h2><p>'+html(exp.apparatus)+'</p><p>'+html(exp.formula)+'</p><p>'+html(exp.assumption)+'</p><h2>Calculated observations</h2>'+table(exp,rows)+makeGraph(exp,rows,xKey,yKey)+'<h2>Conclusion</h2><p>'+html(notes||'No conclusion entered.')+'</p><p><a href="'+html(exp.reference)+'">Scientific reference</a></p></body></html>';
}
export async function mountLab(container,{id,save,load}) {
  const exp=experiments.find(e=>e.id===id);
  if(!exp)throw Error('Unknown experiment');
  const host=document.createElement('section');host.className='ob-lab';container.replaceChildren(host);
  let params=defaults(exp),rows=[],notes='',xKey=exp.parameters[0].key,yKey=exp.outputs[0].key,loadError='';
  const key='lab-'+exp.id;
  try{
    const stored=load?await load(key):null;
    if(stored){
      if(validParameters(exp,stored.params))params={...stored.params};
      if(Array.isArray(stored.rows))rows=stored.rows.filter(r=>validParameters(exp,r)).slice(0,500);
      notes=typeof stored.notes==='string'?stored.notes.slice(0,4000):'';
      if(exp.parameters.some(p=>p.key===stored.xKey))xKey=stored.xKey;
      if(exp.outputs.some(p=>p.key===stored.yKey))yKey=stored.yKey;
    }
  }catch{loadError='Saved work could not be loaded. Reopen the experiment to retry.';}
  if(!container.contains(host))return ()=>{};
  host.innerHTML='<header class="lab-title"><div><span class="lab-subject">'+html(exp.subject)+' / '+html(exp.topic)+'</span><h1>'+html(exp.title)+'</h1><p>'+html(exp.description)+'</p></div><button data-action="report">Download report</button></header>'+
    '<div class="lab-layout"><div class="lab-stage"><canvas tabindex="0" aria-label="'+html(exp.apparatus)+'. Drag or use arrow keys to orbit, plus and minus to zoom."></canvas>'+cameraControls+'</div>'+
    '<section class="lab-console"><h2>Instrument settings</h2>'+exp.parameters.map(p=>'<label class="lab-field">'+html(p.label)+' <output data-param="'+p.key+'"></output><input type="range" data-field="'+p.key+'" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+params[p.key]+'"></label>').join('')+
    '<h2>Live readings</h2><dl class="lab-readings">'+exp.outputs.map(p=>'<div><dt>'+p.label+'</dt><dd data-reading="'+p.key+'"></dd></div>').join('')+'</dl>'+
    (id==='pendulum'?'<button data-action="release">Release bob</button>':'')+'<button class="lab-primary" data-action="record">Record reading</button><button data-action="save">Save setup</button>'+
    '<p class="lab-status" role="status"></p></section></div>'+
    '<details class="lab-guide" open><summary>Experiment guide</summary><p><strong>'+html(exp.apparatus)+'</strong></p><ol>'+exp.steps.map(s=>'<li>'+html(s)+'</li>').join('')+'</ol><p class="lab-formula">'+html(exp.formula)+'</p><p>'+html(exp.assumption)+'</p><small>Reference · '+html(exp.reference)+'</small></details>'+
    '<section class="lab-records"><h2>Observation notebook</h2><div data-table></div><div class="lab-graph-controls"><label>Horizontal axis <select data-axis="x">'+exp.parameters.map(p=>'<option value="'+p.key+'">'+p.label+'</option>').join('')+'</select></label><label>Vertical axis <select data-axis="y">'+exp.outputs.map(p=>'<option value="'+p.key+'">'+p.label+'</option>').join('')+'</select></label></div><div data-graph></div><label class="lab-note">Conclusion<textarea rows="3" maxlength="4000" placeholder="What did your readings show?"></textarea></label><div class="lab-row"><button data-action="undo">Remove last reading</button><button data-action="csv">Export CSV</button></div></section>';
  const q=selector=>host.querySelector(selector),action=name=>q('[data-action="'+name+'"]');
  q('textarea').value=notes;q('[data-axis="x"]').value=xKey;q('[data-axis="y"]').value=yKey;
  const viewer=scene(q('canvas'),id,()=>({params,readings:exp.solve(params)}));
  const closeCamera=attachCamera(host,viewer);
  function refresh(){
    const computed=exp.solve(params);
    for(const p of exp.parameters)q('[data-param="'+p.key+'"]').textContent=params[p.key]+' '+p.unit;
    for(const o of exp.outputs)q('[data-reading="'+o.key+'"]').textContent=format(computed[o.key],o.decimals)+' '+o.unit;
    viewer.draw();
  }
  const updateActions=labActions(host,exp,()=>rows,save,load,()=>labReport(exp,rows,xKey,yKey,notes));
  function observations(){
    updateActions();
    q('[data-table]').innerHTML=rows.length?table(exp,rows):'<p class="lab-muted">Your recorded instrument settings and readings will appear here.</p>';
    q('[data-graph]').innerHTML=makeGraph(exp,rows,xKey,yKey);
    action('undo').disabled=!rows.length;action('csv').disabled=!rows.length;action('report').disabled=!rows.length;
  }
  let queue=Promise.resolve(),version=0;
  function persist(message){
    if(!save||loadError){q('.lab-status').textContent=loadError||'This session is stored in memory.';return;}
    const snapshot=structuredClone({version:1,params,rows,notes,xKey,yKey}),current=++version;
    q('.lab-status').textContent='Saving…';
    queue=queue.then(()=>save(key,snapshot)).then(()=>{if(version===current)q('.lab-status').textContent=message||'Setup saved.';},
      error=>{if(version===current)q('.lab-status').textContent='Could not save. '+(error?.message||'Try Save setup again.');});
  }
  for(const input of host.querySelectorAll('[data-field]')){
    input.oninput=()=>{params[input.dataset.field]=Number(input.value);refresh();};input.onchange=()=>persist();
  }
  q('textarea').oninput=e=>{notes=e.target.value;};q('textarea').onchange=()=>persist();
  for(const select of host.querySelectorAll('[data-axis]'))select.onchange=()=>{xKey=q('[data-axis="x"]').value;yKey=q('[data-axis="y"]').value;observations();persist();};
  if(id==='pendulum'){
    let running=false;
    action('release').onclick=()=>{running=!running;if(running)viewer.play();else viewer.stop();action('release').textContent=running?'Pause bob':'Resume bob';};
  }
  action('record').onclick=()=>{if(rows.length>=500){q('.lab-status').textContent='The notebook contains 500 readings. Export it before removing readings.';return;}
    rows.push({...params});observations();persist('Reading '+rows.length+' saved.');};
  action('save').onclick=()=>persist();
  action('undo').onclick=()=>{rows.pop();observations();persist();};
  action('csv').onclick=()=>{
    const columns=[...exp.parameters,...exp.outputs],csv=[['Trial',...columns.map(c=>c.label+(c.unit?' ('+c.unit+')':''))],...rows.map((p,i)=>{const values={...p,...exp.solve(p)};return [i+1,...columns.map(c=>values[c.key])];})];
    download(id+'-observations.csv',csv.map(row=>row.map(cell=>'\"'+String(cell).replaceAll('\"','\"\"')+'\"').join(',')).join('\r\n'),'text/csv;charset=utf-8');
  };
  action('report').onclick=()=>download(id+'-report.html',labReport(exp,rows,xKey,yKey,notes),'text/html;charset=utf-8');
  q('.lab-status').textContent=loadError;refresh();observations();
  return ()=>{closeCamera();viewer.dispose();};
}

export function mountModels(container){
  const host=document.createElement('section');host.className='ob-lab';container.replaceChildren(host);
  host.innerHTML='<header class="lab-title"><div><h1>Apparatus library</h1><p>Inspect the equipment used in each virtual experiment.</p></div></header><label class="lab-model-picker">Subject <select data-subject><option value="">All subjects</option></select></label><label class="lab-model-picker">Apparatus <select data-apparatus>'+experiments.map(e=>'<option value="'+e.id+'">'+html(e.apparatus)+'</option>').join('')+'</select></label><div class="lab-stage"><canvas tabindex="0" aria-label="Three-dimensional apparatus. Use the arrow keys to orbit and plus or minus to zoom."></canvas>'+cameraControls+'</div><p class="lab-model-info"></p>';
  let viewer,closeCamera;
  function select(){
    closeCamera?.();viewer?.dispose();const exp=experiments.find(e=>e.id===host.querySelector('[data-apparatus]').value),params=defaults(exp);
    host.querySelector('.lab-model-info').textContent=exp.title+' · '+exp.description;
    viewer=scene(host.querySelector('canvas'),exp.id,()=>({params,readings:exp.solve(params)}));closeCamera=attachCamera(host,viewer);
  }
  const subjects=host.querySelector('[data-subject]'),apparatus=host.querySelector('[data-apparatus]');
  for(const subject of new Set(experiments.map(e=>e.subject)))subjects.add(new Option(subject,subject));
  subjects.onchange=()=>{apparatus.replaceChildren(...experiments.filter(e=>!subjects.value||e.subject===subjects.value).map(e=>new Option(e.apparatus,e.id)));select();};
  apparatus.onchange=select;select();return ()=>{closeCamera?.();viewer?.dispose();};
}
