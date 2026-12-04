import {anatomyView} from './anatomy-view.js'
import {esc} from './ui.js'

const studies=[
 ['respiratory','Lungs and trachea','Respiratory','Compare the lobes of the right and left lungs.','lung lobes windpipe breathing'],
 ['digestive','Upper digestive organs','Digestive','Explore the positions of the liver, stomach and gallbladder.','stomach liver gallbladder'],
 ['urinary','Kidneys and bladder','Urinary','Locate both kidneys and the bladder below them.','left right urinary bladder kidney'],
 ['aorta','Course of the aorta','Cardiovascular','Trace the ascending aorta, arch and descending aorta.','artery blood heart aortic arch'],
 ['arm','Bones of the right arm','Skeletal','Compare the humerus with the two bones of the forearm.','humerus radius ulna elbow'],
 ['leg','Bones of the right leg','Skeletal','Follow the femur, tibia and fibula from thigh to ankle.','femur tibia fibula knee']
]
const credits='<small class="atlas-credit">Geometry adapted from BodyParts3D, © The Database Center for Life Science. Meshes simplified and coloured for teaching. Licensed under CC BY 4.0.</small>'

export async function mountAnatomy(host,id,store){
 const response=await fetch('/anatomy/systems-index.json')
 if(!response.ok)throw Error('Could not load the body system index.')
 const systems=await response.json()
 const collections=systems.map(s=>[s.id,s.title+' anatomy',s.title,'Explore '+s.parts.length+' anatomical structures.',s.parts.join(' ')])
 const library=[...studies,...collections];host.className='atlas'
 if(id){
  const study=library.find(x=>x[0]===id);if(!study)throw Error('Anatomy study not found.')
  const data=await fetch('/anatomy/'+id+'.json');if(!data.ok)throw Error('Unable to load this anatomy model.')
  const parts=await data.json();if(!host.isConnected)return
  host.innerHTML='<a class="textlink" href="#anatomy">‹ Anatomy explorer</a><h1>'+study[1]+'</h1><div class="atlas-layout"><section class="atlas-stage"><canvas tabindex="0" aria-label="3D anatomy. Drag to rotate or use left and right arrow keys."></canvas><div class="atlas-camera">'+[['left','Rotate left'],['right','Rotate right'],['out','Zoom out'],['in','Zoom in'],['reset','Reset view']].map(([k,s])=>'<button data-camera="'+k+'">'+s+'</button>').join('')+'</div></section><aside><h2>Structures</h2><p>'+study[3]+'</p><label>Find a structure<input type="search" data-part-search></label><div class="atlas-parts"></div><button data-solo disabled>Isolate selected</button><p role="status">Select a structure in the list or on the model.</p></aside></div>'+credits
  let selected=-1,solo=false,viewer
  const list=host.querySelector('.atlas-parts'),toggle=host.querySelector('[data-solo]'),output=host.querySelector('[role=status]')
  function select(i){selected=i;for(const [k,b] of [...list.children].entries())b.setAttribute('aria-pressed',String(k===i));toggle.disabled=!viewer;output.textContent=parts[i].name;viewer?.select(i,solo)}
  parts.forEach(({name,color},i)=>{const b=document.createElement('button');b.innerHTML='<i></i>'+esc(name);b.firstChild.style.background=color;b.onclick=()=>select(i);list.append(b)})
  host.querySelector('[data-part-search]').oninput=e=>{const term=e.target.value.trim().toLowerCase();[...list.children].forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(term))}
  toggle.onclick=()=>{solo=!solo;toggle.textContent=solo?'Show all structures':'Isolate selected';toggle.setAttribute('aria-pressed',String(solo));select(selected)}
  try{viewer=anatomyView(host.querySelector('canvas'),parts,select)}catch(e){const stage=host.querySelector('.atlas-stage');stage.innerHTML='<img src="/anatomy/'+id+'.webp" alt="'+study[1]+'"><p>3D drawing is unavailable on this device. Showing the model preview.</p>'}
  host.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>viewer.adjust(b.dataset.camera))
  return ()=>viewer?.dispose()
 }
 let fav=await store.load('anatomy-favourites')||[],topic='',saved=false
 host.innerHTML='<div class="heading"><div><h1>Anatomy explorer</h1><p>Browse the human body by system.</p></div></div><div class="atlas-controls"><input type="search" aria-label="Search anatomy" placeholder="Search organs, bones or systems"><select aria-label="Body system"><option value="">All systems</option>'+[...new Set(library.map(s=>s[2]))].map(t=>'<option>'+t+'</option>').join('')+'</select><button data-saved aria-pressed="false">Saved studies</button></div><div class="atlas-grid"></div>'+credits
 const search=host.querySelector('[type=search]'),grid=host.querySelector('.atlas-grid')
 function render(){
  const found=library.filter(s=>(!saved||fav.includes(s[0]))&&(!topic||s[2]===topic)&&s.join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
  grid.innerHTML=found.map(([id,title,system])=>'<article><a href="#anatomy/'+id+'"><img loading="lazy" src="/anatomy/'+id+'.webp" alt=""><small>'+system+'</small><h2>'+title+'</h2></a><button data-bookmark="'+id+'" aria-label="Save '+title+'" aria-pressed="'+fav.includes(id)+'">'+(fav.includes(id)?'Saved':'Save')+'</button></article>').join('')||'<p>No matching studies.</p>'
 }
 search.oninput=render;host.querySelector('select').onchange=e=>{topic=e.target.value;render()}
 host.querySelector('[data-saved]').onclick=e=>{saved=!saved;e.currentTarget.setAttribute('aria-pressed',String(saved));render()}
 let saves=Promise.resolve()
 grid.onclick=e=>{const id=e.target.closest('[data-bookmark]')?.dataset.bookmark;if(!id)return;fav=fav.includes(id)?fav.filter(k=>k!==id):[...fav,id];const snapshot=fav;saves=saves.catch(()=>{}).then(()=>store.save('anatomy-favourites',snapshot));saves.catch(()=>{host.querySelector('[data-saved]').title='Could not save changes on this device'});render()}
 render()
}
