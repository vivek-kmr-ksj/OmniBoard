import {browserMeasurements,relatedActivities} from './legacy-browser.js'
import {esc} from './ui.js'
const physics=['Motion','Sound & Waves','Work, Energy & Power','Heat & Thermo','Quantum Phenomena','Light & Radiation','Electricity, Magnets & Circuits']
export async function mountSimLibrary(host,id,store){
 const response=await fetch('/simulations/library.json');if(!response.ok)throw Error('Simulation library could not load.')
 const all=await response.json();host.className='simlib';const q=s=>host.querySelector(s)
 if(id){
  const sim=all.find(s=>s.id===id);if(!sim)throw Error('Unknown simulation.')
  document.title=sim.title+' · Omni Lab';
  if(quantitativeLabs[id]&&!location.hash.endsWith('?edition=classic')){
   mountMeasurement(host,sim,quantitativeLabs[id]);return
  }
  if(sim.format==='Java'){
   const model=browserMeasurements[id],related=all.find(row=>row.id===relatedActivities[id]);
   if(model)mountMeasurement(host,sim,model,false);
   else if(related){
    await mountSimLibrary(host,related.id,store);
    const note=document.createElement('p');note.textContent=sim.title+' · Related browser activity: '+related.title;
    host.prepend(note);document.title=sim.title+' · Omni Lab';
   }else throw Error('Browser activity is unavailable.');
   const desktop=location.hostname==='localhost'||location.hostname==='127.0.0.1';
   if(!desktop)return;
   const available=await fetch('/api/desktop-labs').then(r=>r.json()).catch(()=>null);
   if(!available?.desktop)return;
   host.insertAdjacentHTML('beforeend','<button data-native>Launch original on this Mac</button><p data-native-status role="status"></p>');
   q('[data-native]').onclick=async()=>{const status=q('[data-native-status]');try{const r=await fetch('/api/desktop-labs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});if(!r.ok){const data=await r.json();throw Error(r.status===500?'The Mac player could not open a window. Use the launcher in Legacy Labs.':data.error||'Use the local launcher below.')}status.textContent='Omni Lab · Desktop player started.'}catch(err){status.textContent=err.message||'Use the local launcher below.'}}
   return
  }
  const saved=await store.load('phet-options-'+id)||{}
  host.innerHTML='<a class="textlink" href="#simulations">‹ Omni Lab</a><div class="heading"><h1>'+esc(sim.title)+'</h1></div><div class="sim-options"><label>Sound <select name="sound"><option value="enabled">Enabled</option><option value="muted">Start muted</option><option value="disabled">Disabled</option></select></label><label><input type="checkbox"> First screen only</label><button>Apply and restart</button><button data-save>Save launch settings</button><span role="status"></span></div><button data-standalone>Expand experiment</button><div data-player></div><details class="sim-credits"><summary>Simulation credits</summary><small>Simulation by PhET Interactive Simulations, University of Colorado Boulder, licensed under '+esc(sim.license)+'.</small></details>'
  if(sim.format==='Flash'||sim.original)q('.sim-options').style.display='none'
  if(sim.original)q('.sim-credits small').textContent='OmniBoard classroom adaptation.'
  const sound=q('select'),first=q('[type=checkbox]');sound.value=saved.sound||'enabled';first.checked=saved.first===true
  function play(){const options=new URLSearchParams({audio:sound.value,allowLinks:'false'});if(first.checked)options.set('screens','1');const source=sim.format==='Flash'?'/simulations/classic-player.html?sim='+id:'/simulations/'+id+'.html?'+options;q('[data-standalone]').onclick=()=>{const expanded=host.classList.toggle('studio-expanded');q('[data-standalone]').textContent=expanded?'Return to workspace':'Expand experiment';};
   const player=q('[data-player]'),loading=document.createElement('p');loading.setAttribute('role','status');loading.textContent='Omni Lab · Loading '+sim.title+'…';
   const frame=document.createElement('iframe');frame.addEventListener('load',()=>loading.remove(),{once:true});frame.setAttribute('sandbox','allow-scripts');frame.allowFullscreen=true;frame.title=sim.title;frame.src=source;player.replaceChildren(loading,frame)}
  q('button').onclick=play;q('[data-save]').onclick=async()=>{try{await store.save('phet-options-'+id,{sound:sound.value,first:first.checked});play();q('[role=status]').textContent='Settings saved.'}catch(e){q('[role=status]').textContent=e.message}};play();return
 }
 const input=(group,label)=>'<label><input type="checkbox" data-group="'+group+'" value="'+esc(label)+'">'+esc(label)+'</label>'
 const section=(title,content,open='')=>'<details '+open+'><summary>'+title+'</summary>'+content+'</details>'
 const top=['Physics','Math & Statistics','Chemistry','Earth & Space','Biology']
 const subjects=top.map(t=>input('subject',t)+(t==='Physics'?'<div class="subtopics">'+physics.map(x=>input('subject',x)).join('')+'</div>':'')).join('')
 host.innerHTML='<header class="sim-banner"><div><h1>Omni Physics Lab</h1><small data-offline role="status"></small></div></header><nav aria-label="Simulation catalog"><button data-tab="browse">Browse</button><button data-tab="filter">Filter</button><button data-tab="customize" aria-pressed="true">Customize</button></nav><div class="sim-body"><aside>'+section('Subject',subjects,'open')+section('Grade level',['Elementary School','Middle School','High School','University'].map(x=>input('grade',x)).join(''))+section('Inclusive features',[...new Set(all.flatMap(x=>x.features))].map(x=>input('features',x)).join(''))+section('Locale',input('locale','English'))+'<button data-clear>Clear filters</button></aside><section><div class="sim-bar"><h2 aria-live="polite"></h2><button data-grid aria-label="Grid view" aria-pressed="true">▦</button><button data-list aria-label="List view" aria-pressed="false">☰</button><label>Sort by <select><option>Newest</option><option>A–Z</option><option>Z–A</option></select></label></div><button data-download>Save matching activities offline</button><p data-progress role="status"></p><div class="sim-results"></div></section></div>'
 const offline=q('[data-offline]')
 offline.textContent=all.length+' activities · Installed editions include the local library.'
 const download=q('[data-download]'),progress=q('[data-progress]');
 let results=[],downloading=false,cancelled=false;
 download.onclick=async()=>{
  if(downloading){cancelled=true;return}
  if(!navigator.serviceWorker||!window.caches){progress.textContent='Offline saving needs HTTPS or localhost.';return}
  const paths=new Set(['/simulations/library.json','/legacy-browser.js','/molecule.js']);
  for(const lesson of results){
   paths.add('/simulations/'+lesson.id+'.png');
   const id=relatedActivities[lesson.id]||lesson.id;
   if(lesson.format==='Flash')paths.add('/simulations/classic-player.html');
   else if(lesson.format==='HTML5'||relatedActivities[lesson.id])paths.add('/simulations/'+id+'.html');
  }
  downloading=true;cancelled=false;download.textContent='Stop download';
  let count=0;
  try{
   const registration=await navigator.serviceWorker.getRegistration();
   if(!registration)throw Error('Reload OmniBoard online to enable offline saving.');
   const active=await navigator.serviceWorker.ready;
   const channel=new MessageChannel();
   const cacheName=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('Reload to update the offline library.'))},5000);
    channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};
    active.active.postMessage('offline-cache-name',[channel.port2]);
   });
   const cache=await caches.open(cacheName);
   for(const path of paths){
    if(cancelled||!download.isConnected)break;
    progress.textContent='Saving '+count+' of '+paths.size+' files…';
    if(!await cache.match(path))await cache.add(path);
    count++;
   }
   progress.textContent=count===paths.size?'Selected activities are ready offline.':'Download stopped. Saved files are kept.';
  }catch(e){progress.textContent='Offline download incomplete. '+e.message}
  finally{downloading=false;download.textContent='Save matching activities offline'}
 };
 const cards=q('.sim-results')
 function render(){
  const groups={}
  for(const el of host.querySelectorAll('input:checked'))(groups[el.dataset.group]??=[]).push(el.value)
  const matches=(key,values)=>!groups[key]||groups[key].some(v=>values.includes(v))
  const found=all.filter(s=>{const topics=s.subjects;return matches('subject',topics)&&matches('grade',s.grade)&&matches('features',s.features)})
  results=found;download.disabled=!found.length&&!downloading;
  const sort=q('select').selectedIndex;if(sort)found.sort((a,b)=>(sort===1?1:-1)*a.title.localeCompare(b.title))
  q('.sim-bar h2').textContent=found.length+' results'
  cards.innerHTML=found.map(s=>'<a href="#simulations/'+s.id+'"><img loading="lazy" src="/simulations/'+s.id+'.png" alt=""><strong>'+esc(s.title)+'</strong><small>'+esc(s.format==='Java'?(browserMeasurements[s.id]?'Browser measurement lab':'Related browser activity'):s.format)+' · '+esc(s.topic)+'</small></a>').join('')||'<p>No simulations match these filters.</p>'
 }
 host.onchange=render;q('[data-clear]').onclick=()=>{host.querySelectorAll('input:checked').forEach(e=>e.checked=false);render()}
 for(const b of host.querySelectorAll('[data-tab]'))b.onclick=()=>{host.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));q('.sim-body').classList.toggle('browse',b.dataset.tab==='browse');if(b.dataset.tab==='browse')q('[data-clear]').click();if(b.dataset.tab==='filter')q('details').open=true}
 for(const b of host.querySelectorAll('[data-grid],[data-list]'))b.onclick=()=>{cards.classList.toggle('as-list',b.hasAttribute('data-list'));q('[data-grid]').setAttribute('aria-pressed',String(b===q('[data-grid]')));q('[data-list]').setAttribute('aria-pressed',String(b===q('[data-list]')))}
 render()
}

const quantitativeLabs = {
 'ohms-law': {formula:'I = V / R',inputs:[['Voltage','V',0,12,.1,6],['Resistance','Ω',1,100,1,10]],output:['Current','A'],measure:(v,r)=>v/r},
 'resistance-in-a-wire': {formula:'R = ρL / A',inputs:[['Length','m',.1,10,.1,2],['Area','mm²',.1,3,.1,1],['Resistivity','Ω·mm²/m',.01,1,.01,.02]],output:['Resistance','Ω'],measure:(l,a,rho)=>rho*l/a},
 'hookes-law': {formula:'F = kx (applied force at equilibrium)',inputs:[['Extension','m',0,.4,.01,.1],['Spring constant','N/m',10,300,1,50]],output:['Applied force','N'],measure:(x,k)=>x*k},
 'pendulum-lab': {formula:'T = 2π√(L / g) (small swings)',inputs:[['Length','m',.1,3,.01,1],['Gravity','m/s²',1,25,.01,9.81]],output:['Period','s'],measure:(l,g)=>2*Math.PI*Math.sqrt(l/g)},
 'under-pressure': {formula:'p = ρgh (gauge pressure)',inputs:[['Depth','m',0,10,.1,2],['Fluid density','kg/m³',700,1400,10,1000],['Gravity','m/s²',1,20,.01,9.81]],output:['Pressure','kPa'],measure:(h,rho,g)=>rho*g*h/1000}
};

function mountMeasurement(host,sim,lab,classic=true){
 host.innerHTML='<a href="#simulations">‹ Omni Lab</a><h1>'+esc(sim.title)+'</h1><section class="pane"><p></p><div data-controls></div><h2 data-reading></h2><svg class="omni-plot" viewBox="0 0 400 170" role="img"></svg><div class="row"><button data-record>Record reading</button><button data-reset>Reset</button></div><ol></ol></section>'+(classic?'<a href="#simulations/'+sim.id+'?edition=classic">Open full reference simulation</a>':'');
 const q=s=>host.querySelector(s),controls=q('[data-controls]'),plot=q('svg'),values=lab.inputs.map(input=>input[5]);
 q('p').textContent=lab.formula;
 const fmt=n=>Number(n.toPrecision(4)).toString();
 const fields=lab.inputs.map(([name,unit,min,max,step,initial],i)=>{
   const label=document.createElement('label');label.className='field';label.append(name+' ('+unit+') ');
   const reading=document.createElement('output'),range=document.createElement('input');
   range.type='range';range.min=min;range.max=max;range.step=step;range.value=initial;range.setAttribute('aria-label',name);
   label.append(reading,range);controls.append(label);
   range.oninput=()=>{values[i]=range.valueAsNumber;render();};
   return {range,reading};
 });
 function render(){
   fields.forEach(({reading},i)=>reading.textContent=fmt(values[i]));
   const [xName,xUnit,min,max]=lab.inputs[0],[yName,yUnit]=lab.output;
   const result=lab.measure(...values);q('[data-reading]').textContent=yName+' · '+fmt(result)+' '+yUnit;
   const samples=Array.from({length:65},(_,i)=>lab.measure(min+(max-min)*i/64,...values.slice(1)));
   const floor=Math.min(0,...samples),peak=Math.max(...samples,0),y=v=>125-100*(v-floor)/(peak-floor||1);
   const points=samples.map((v,i)=>(58+312*i/64)+','+y(v)).join(' ');
   plot.setAttribute('aria-label',yName+' versus '+xName+'. Current reading '+fmt(result)+' '+yUnit);
   plot.innerHTML=`<path d="M58 20 V125 H370" fill="none" stroke="currentColor"/><polyline points="${points}" fill="none" stroke="#187b71" stroke-width="3"/><circle cx="${58+(values[0]-min)*312/(max-min)}" cy="${y(result)}" r="5" fill="#bd5525"/><g fill="currentColor" font-size="11"><text x="58" y="14">${yName} (${yUnit})</text><text text-anchor="end" x="54" y="29">${fmt(peak)}</text><text text-anchor="end" x="54" y="125">${fmt(floor)}</text><text x="58" y="141">${min}</text><text text-anchor="end" x="370" y="141">${max}</text><text text-anchor="middle" x="214" y="158">${xName} (${xUnit})</text></g>`;
 }
 q('[data-record]').onclick=()=>{
   const li=document.createElement('li');li.textContent=lab.inputs.map(([name,unit],i)=>name+' '+fmt(values[i])+' '+unit).join(', ')+' → '+q('[data-reading]').textContent;q('ol').append(li);
 };
 q('[data-reset]').onclick=()=>{fields.forEach(({range},i)=>{values[i]=lab.inputs[i][5];range.value=values[i];});q('ol').replaceChildren();render();};
 render();
}
