import { workspaceId } from './workspace-id.js';
import {experiments,defaults,validParameters} from './science.js'
import {mountLab} from './labs.js'
import {esc} from './ui.js'

export function readPreset(data){
 const experiment=experiments.find(e=>e.id===data?.experiment)
 if(!experiment||typeof data.title!=='string'||!data.title.trim()||data.title.length>100||!validParameters(experiment,data.params))throw Error('Choose a valid OmniBoard simulation setup.')
 return {experiment:experiment.id,title:data.title.trim(),params:Object.fromEntries(experiment.parameters.map(p=>[p.key,data.params[p.key]])),guide:data.guide!==false,controls:data.controls!==false}
}
export async function simulationStudio(region,id,store){
 const records=await store.load('simulation-presets')||[]
 if(!region.isConnected)return
 const saved=records.find(r=>r.id===id)
 if(id&&!saved)throw Error('This preset is unavailable in this workspace.')
 let dispose,version=0,dead=false,active=saved?.id,exp,launch=false
 region.innerHTML='<div class="heading"><div><h1>Customize simulations</h1><p>Set up a simulation for your class and save its starting conditions.</p></div><a href="#labs" class="btn">Virtual labs</a></div><div class="studio-controls"><label>Simulation<select data-experiment></select></label><label>Preset name<input maxlength="100" data-title></label><label><input type="checkbox" data-guide> Show experiment guide</label><label><input type="checkbox" data-controls> Keep controls available while presenting</label><div class="row"><button data-save>Save preset</button><button data-copy>Save as copy</button><button data-preview>Classroom presentation</button></div><div class="row"><label>Saved presets<select data-library></select></label><button data-open>Open</button><button data-export>Export setup</button><button data-import>Import setup</button><input type="file" accept=".json,application/json" hidden></div><p role="status"></p></div><div data-simulation></div>'
 const q=s=>region.querySelector(s),picker=q('[data-experiment]'),library=q('[data-library]'),status=q('[role=status]')
 picker.innerHTML=experiments.map(e=>'<option value="'+esc(e.id)+'">'+esc(e.subject)+' · '+esc(e.title)+'</option>').join('')
 function libraries(){library.innerHTML=records.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.title)+'</option>').join('');library.value=active||'';q('[data-open]').disabled=!records.length}
 function snapshot(){const params=Object.fromEntries([...q('[data-simulation]').querySelectorAll('[data-field]')].map(el=>[el.dataset.field,+el.value]));return readPreset({experiment:exp.id,title:q('[data-title]').value,params,guide:q('[data-guide]').checked,controls:q('[data-controls]').checked})}
 function preview(on){launch=on;const block=q('[data-simulation]');block.querySelectorAll('[data-field]').forEach(i=>i.disabled=on&&!q('[data-controls]').checked);const guide=block.querySelector('.lab-guide');if(guide)guide.hidden=on&&!q('[data-guide]').checked;q('[data-preview]').textContent=on?'Back to editing':'Classroom presentation';q('[data-preview]').setAttribute('aria-pressed',String(on))}
 async function show(preset){
  const generation=++version;dispose?.();dispose=null;const expId=preset?.experiment||picker.value
  exp=experiments.find(e=>e.id===expId);picker.value=expId;q('[data-title]').value=preset?.title||exp.title;q('[data-guide]').checked=preset?.guide!==false;q('[data-controls]').checked=preset?.controls!==false
  const child=document.createElement('div');q('[data-simulation]').replaceChildren(child)
  const initial={params:preset?.params||defaults(exp)},session=new Map([['lab-'+expId,initial]])
  const release=await mountLab(child,{id:expId,load:async key=>session.get(key),save:async(key,val)=>{session.set(key,val)}})
  if(dead||version!==generation){release?.();return}
  dispose=release;preview(false);libraries()
 }
 picker.onchange=()=>{active=null;show();status.textContent=''}
 async function save(copy){
  try{const setup=snapshot(),key=(!copy&&active)||workspaceId();if(copy)setup.title=(setup.title.slice(0,93)+' (copy)')
   const updated={...setup,id:key},next=[updated,...records.filter(r=>r.id!==key)];await store.save('simulation-presets',next);records.splice(0,records.length,...next);active=key;q('[data-title]').value=updated.title;libraries();status.textContent='Preset saved.'}
  catch(e){status.textContent=e.message}
 }
 q('[data-save]').onclick=()=>save(false);q('[data-copy]').onclick=()=>save(true)
 q('[data-preview]').onclick=()=>preview(!launch);q('[data-guide]').onchange=q('[data-controls]').onchange=()=>preview(launch)
 q('[data-open]').onclick=()=>{const r=records.find(r=>r.id===library.value);if(r){active=r.id;show(r);status.textContent=''}}
 q('[data-export]').onclick=()=>{try{const p=snapshot(),a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));a.href=url;a.download=p.title+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){status.textContent=e.message}}
 const file=q('[type=file]');q('[data-import]').onclick=()=>file.click();file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>32000)throw Error('Choose an OmniBoard preset file under 32 KB.');const preset=readPreset(JSON.parse(await f.text()));active=null;await show(preset);status.textContent='Imported. Save this setup to keep it in your library.'}catch(e){status.textContent=e.message}finally{file.value=''}}
 libraries();await show(saved)
 return ()=>{dead=true;version++;dispose?.()}
}
