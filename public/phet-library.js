import {esc} from './ui.js'
const physics=['Motion','Sound & Waves','Work, Energy & Power','Heat & Thermo','Quantum Phenomena','Light & Radiation','Electricity, Magnets & Circuits']
export async function mountSimLibrary(host,id,store){
 const response=await fetch('/simulations/library.json');if(!response.ok)throw Error('Simulation library could not load.')
 const all=await response.json();host.className='simlib';const q=s=>host.querySelector(s)
 if(id){
  const sim=all.find(s=>s.id===id);if(!sim)throw Error('Unknown simulation.')
  if(sim.format==='Java'){
   host.innerHTML='<a class="textlink" href="#simulations">‹ Omni Physics Lab</a><h1>'+esc(sim.title)+'</h1><button data-native>Launch on this Mac</button><p role="status"></p><p>Alternatively, open the <strong>Legacy Labs</strong> folder inside OmniBoard and double-click <strong>'+esc(id)+'.command</strong>. The included Java player runs this experiment offline in its own window.</p><small>Simulation by PhET Interactive Simulations, University of Colorado Boulder · '+esc(sim.license)+'</small>'
   q('[data-native]').onclick=async()=>{const status=q('[role=status]');try{const r=await fetch('/api/desktop-labs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});if(!r.ok){const data=await r.json();throw Error(r.status===500?'The Mac player could not open a window. Use the launcher in Legacy Labs.':data.error||'Use the local launcher below.')}status.textContent='Desktop player started.'}catch(err){status.textContent=err.message||'Use the local launcher below.'}}
   return
  }
  const saved=await store.load('phet-options-'+id)||{}
  host.innerHTML='<a class="textlink" href="#simulations">‹ Omni Physics Lab</a><div class="heading"><h1>'+esc(sim.title)+'</h1></div><div class="sim-options"><label>Sound <select name="sound"><option value="enabled">Enabled</option><option value="muted">Start muted</option><option value="disabled">Disabled</option></select></label><label><input type="checkbox"> First screen only</label><button>Apply and restart</button><button data-save>Save launch settings</button><span role="status"></span></div><button data-standalone>Expand experiment</button><div data-player></div><details class="sim-credits"><summary>Simulation credits</summary><small>Simulation by PhET Interactive Simulations, University of Colorado Boulder, licensed under '+esc(sim.license)+'.</small></details>'
  if(sim.format==='Flash'||sim.original)q('.sim-options').style.display='none'
  if(sim.original)q('.sim-credits small').textContent='OmniBoard classroom adaptation.'
  const sound=q('select'),first=q('[type=checkbox]');sound.value=saved.sound||'enabled';first.checked=saved.first===true
  let launchVersion=0
  async function play(){const version=++launchVersion;const options=new URLSearchParams({audio:sound.value,allowLinks:'false'});if(first.checked)options.set('screens','1');const source=sim.format==='Flash'?'/simulations/classic-player.html?sim='+id:'/simulations/'+id+'.html?'+options;q('[data-standalone]').onclick=()=>{const expanded=host.classList.toggle('studio-expanded');q('[data-standalone]').textContent=expanded?'Return to workspace':'Expand experiment';};
   try{await fetch('/api/me',{method:'HEAD',cache:'no-store'})}catch{
    if(version===launchVersion){q('[data-player]').replaceChildren();q('[role=status]').textContent='Offline mode. Open the full-screen experiment to start.'}
    return
   }
   if(version!==launchVersion)return
   const frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-scripts');frame.allowFullscreen=true;frame.title=sim.title;frame.src=source;q('[data-player]').replaceChildren(frame)}
  q('button').onclick=play;q('[data-save]').onclick=async()=>{try{await store.save('phet-options-'+id,{sound:sound.value,first:first.checked});play();q('[role=status]').textContent='Settings saved.'}catch(e){q('[role=status]').textContent=e.message}};play();return
 }
 const input=(group,label)=>'<label><input type="checkbox" data-group="'+group+'" value="'+esc(label)+'">'+esc(label)+'</label>'
 const section=(title,content,open='')=>'<details '+open+'><summary>'+title+'</summary>'+content+'</details>'
 const top=['Physics','Math & Statistics','Chemistry','Earth & Space','Biology']
 const subjects=top.map(t=>input('subject',t)+(t==='Physics'?'<div class="subtopics">'+physics.map(x=>input('subject',x)).join('')+'</div>':'')).join('')
 host.innerHTML='<header class="sim-banner"><div><h1>Omni Physics Lab</h1><small data-offline role="status"></small></div></header><nav aria-label="Simulation catalog"><button data-tab="browse">Browse</button><button data-tab="filter">Filter</button><button data-tab="customize" aria-pressed="true">Customize</button></nav><div class="sim-body"><aside>'+section('Subject',subjects,'open')+section('Grade level',['Elementary School','Middle School','High School','University'].map(x=>input('grade',x)).join(''))+section('Inclusive features',[...new Set(all.flatMap(x=>x.features))].map(x=>input('features',x)).join(''))+section('Locale',input('locale','English'))+'<button data-clear>Clear filters</button></aside><section><div class="sim-bar"><h2 aria-live="polite"></h2><button data-grid aria-label="Grid view" aria-pressed="true">▦</button><button data-list aria-label="List view" aria-pressed="false">☰</button><label>Sort by <select><option>Newest</option><option>A–Z</option><option>Z–A</option></select></label></div><div class="sim-results"></div></section></div>'
 const offline=q('[data-offline]')
 offline.textContent='Local library · '+all.length+' simulations'
 if('serviceWorker' in navigator){
  function update(){offline.textContent=navigator.serviceWorker.controller?'Available offline on this device':'Preparing offline library…'}
  update();navigator.serviceWorker.ready.then(()=>{if(host.isConnected)update()})
  navigator.serviceWorker.addEventListener('controllerchange',update,{once:true})
 }
 const cards=q('.sim-results')
 function render(){
  const groups={}
  for(const el of host.querySelectorAll('input:checked'))(groups[el.dataset.group]??=[]).push(el.value)
  const matches=(key,values)=>!groups[key]||groups[key].some(v=>values.includes(v))
  const found=all.filter(s=>{const topics=s.subjects;return matches('subject',topics)&&matches('grade',s.grade)&&matches('features',s.features)})
  const sort=q('select').selectedIndex;if(sort)found.sort((a,b)=>(sort===1?1:-1)*a.title.localeCompare(b.title))
  q('.sim-bar h2').textContent=found.length+' results'
  cards.innerHTML=found.map(s=>'<a href="#simulations/'+s.id+'"><img loading="lazy" src="/simulations/'+s.id+'.png" alt=""><strong>'+esc(s.title)+'</strong><small>'+esc(s.format)+' · '+esc(s.topic)+'</small></a>').join('')||'<p>No simulations match these filters.</p>'
 }
 host.onchange=render;q('[data-clear]').onclick=()=>{host.querySelectorAll('input:checked').forEach(e=>e.checked=false);render()}
 for(const b of host.querySelectorAll('[data-tab]'))b.onclick=()=>{host.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));q('.sim-body').classList.toggle('browse',b.dataset.tab==='browse');if(b.dataset.tab==='browse')q('[data-clear]').click();if(b.dataset.tab==='filter')q('details').open=true}
 for(const b of host.querySelectorAll('[data-grid],[data-list]'))b.onclick=()=>{cards.classList.toggle('as-list',b.hasAttribute('data-list'));q('[data-grid]').setAttribute('aria-pressed',String(b===q('[data-grid]')));q('[data-list]').setAttribute('aria-pressed',String(b===q('[data-list]')))}
 render()
}
