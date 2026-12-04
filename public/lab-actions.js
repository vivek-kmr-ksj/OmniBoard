import {api,dialog,esc,toast} from './ui.js';
import {newNotebook,newPage,uid} from './board-model.js';

export function trialSheet(exp,rows){
  return rows.map((params,index)=>({
    trial:index+1,
    settings:exp.parameters.map(p=>({name:p.label,value:params[p.key],unit:p.unit})),
    readings:exp.outputs.map(o=>({name:o.label,value:Number(exp.solve(params)[o.key].toFixed(o.decimals)),unit:o.unit}))
  }));
}
function lineText(value,y,fontSize=19){
  return {id:uid(),kind:'text',x:42,y,w:1080,h:32,angle:0,opacity:1,width:2,color:'#243b32',font:'sans-serif',fontSize,value};
}
export async function notebookFromTrials(exp,rows,save,load){
  const doc=newNotebook(),trials=trialSheet(exp,rows);
  doc.pages=[];
  for(const trial of trials){
    const page=newPage('Trial '+trial.trial);
    const lines=[...trial.settings,...trial.readings].map(p=>p.name+' = '+p.value+' '+p.unit);
    page.objects=[lineText(exp.title,42,32),lineText('Trial '+trial.trial,100),...lines.map((s,i)=>lineText(s,150+i*40))];
    doc.pages.push(page);
  }
  const key=uid(),title=exp.title+' · observations';
  await save('board-'+key,doc);
  await save('notebooks',[...await load('notebooks')||[],{id:key,title}]);return key;
}
export function labActions(host,exp,rows,save,load,report){
  const controls=document.createElement('div');controls.className='lab-row';
  controls.innerHTML='<button data-transfer>Add trials to whiteboard</button><button data-print>Print / save PDF</button><button data-ai>Discuss readings</button>';
  host.querySelector('.lab-records').append(controls);
  controls.querySelector('[data-transfer]').onclick=async()=>{const id=await notebookFromTrials(exp,rows(),save,load);location.hash='board/'+id;};
  controls.querySelector('[data-print]').onclick=()=>{const w=window.open('','_blank');if(!w)return toast('Allow the report window to print.');w.opener=null;w.document.open();w.document.write(report());w.document.close();w.focus();w.print();};
  controls.querySelector('[data-ai]').onclick=()=>{
    const values=trialSheet(exp,rows().slice(-5));
    const d=dialog('Discuss your readings','<p>The tutor will receive these '+values.length+' recorded trials, the equation and model assumptions.</p><form><label class="field">Explanation language<select><option>English</option><option>Hindi</option><option>Hinglish</option></select></label><button class="primary">Explain readings</button></form><p class="message" role="status"></p>');
    d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=d.querySelector('.primary'),out=d.querySelector('.message');b.disabled=true;out.textContent='Reading the lab guide…';try{const message='Explain these simulated measurements in '+d.querySelector('select').value+'. Quote only supplied measurements. State limitations. '+JSON.stringify({experiment:exp.title,equation:exp.formula,assumptions:exp.assumption,trials:values});const r=await api('assistant','POST',{messages:[{role:'user',content:message}]});out.textContent=r.answer;}catch(err){out.textContent=err.message;}finally{b.disabled=false;}};
  };
  const guide=host.querySelector('.lab-guide');guide.insertAdjacentHTML('beforeend','<h3>Viva questions</h3><ol><li>How does '+esc(exp.parameters[0].label)+' enter the model equation?</li><li>Which assumption limits your interpretation of '+esc(exp.outputs[0].label)+'?</li></ol>');
  const full=document.createElement('button');full.textContent='Fullscreen';full.onclick=()=>document.fullscreenElement?document.exitFullscreen():host.requestFullscreen();if(host.requestFullscreen)host.querySelector('.lab-camera').append(full);
  return ()=>controls.querySelectorAll('button').forEach(b=>b.disabled=!rows().length);
}
