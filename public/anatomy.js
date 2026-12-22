import {anatomyControls,bindAnatomyControls} from './viewer-controls.js'
import {anatomyView} from './anatomy-view.js'
import {download,esc} from './ui.js'
import {anatomyMotions,mountAnatomyMotion} from './anatomy-motion.js'

const studies=[
 ['respiratory','Lungs and trachea','Respiratory','Compare the lobes of the right and left lungs.','lung lobes windpipe breathing'],
 ['digestive','Upper digestive organs','Digestive','Explore the positions of the liver, stomach and gallbladder.','stomach liver gallbladder'],
 ['urinary','Kidneys and bladder','Urinary','Locate both kidneys and the bladder below them.','left right urinary bladder kidney'],
 ['aorta','Course of the aorta','Cardiovascular','Trace the ascending aorta, arch and descending aorta.','artery blood heart aortic arch'],
 ['arm','Bones of the right arm','Skeletal','Compare the humerus with the two bones of the forearm.','humerus radius ulna elbow'],
 ['leg','Bones of the right leg','Skeletal','Follow the femur, tibia and fibula from thigh to ankle.','femur tibia fibula knee']
]
const credits='<small class="atlas-credit">Geometry adapted from BodyParts3D, © The Database Center for Life Science. Meshes simplified and coloured for teaching. Licensed under CC BY 4.0.</small>'

// Each organ uses the original coordinates and part names in the bundled BodyParts3D study.
const organs=[
 ['heart','Heart','system-cardiovascular',/heart|papillary muscle|coronary artery|coronary vein/i],
 ['brain','Brain','system-nervous',/cerebr|midbrain|pons|medulla oblongata|cerebell/i],
 ['lungs','Lungs','system-respiratory',/lung|trachea|main bronchus/i],
 ['liver','Liver','system-digestive',/^liver$|hepatic duct/i],
 ['kidneys','Kidneys','system-urinary',/kidney/i],
 ['eye','Eye','system-skeletal',/^eyeball$/i],
 ['intestine','Intestine','system-digestive',/duodenum|jejunum|ileum|colon|rectum/i],
 ['pancreas','Pancreas','system-digestive',/pancrea/i],
 ['skin','Skin','system-integumentary',/^skin$/i]
]
const femaleStudy=['female-reproductive','Female reproductive anatomy','Reproductive','Explore the uterus, uterine tubes, ovaries and supporting ligaments.','female uterus ovary cervix pelvis']
const femaleCredits='<small class="atlas-credit">HuBMAP Human Reference Atlas 3D Reference Object Library, Kristen Browne, Heidi Schlehlein et al., NIH award OT2OD026671, CC BY 4.0. Adapted by OrganUI and simplified for OmniBoard.</small>'
const blenderStudies=[
 ['blender-heart','Heart cutaway · Blender','Cardiovascular','Explore the septum, chambers and valves. Use Restore structures to show both ventricle walls.','heart cutaway valve chamber'],
 ['blender-knee','Knee joint surfaces · Blender','Skeletal','Inspect the meniscus, articular cartilage and patella. Use Restore structures to show the femur.','knee joint meniscus patella cartilage']
]
const referenceStudies=[
 ...blenderStudies,
 ['hra-eye','Detailed right eye','Sensory','Inspect the cornea, lens, retina and other structures. Use Restore structures to show the outer layers.','vision lens iris retina ciliary'],
 ['hra-knee','Detailed right knee','Skeletal','Inspect the meniscus, cartilage and articular surfaces. Use Restore structures to reveal the full femur.','joint ligament cartilage meniscus patella'],
 ['hra-larynx','Larynx and its cartilages','Respiratory','Locate the epiglottis, thyroid, cricoid and paired arytenoid cartilages.','voice box epiglottis throat cartilage'],
 ['hra-mouth','Mouth, teeth and salivary glands','Digestive','Compare the teeth, tongue, palate and major salivary glands.','oral tongue palate teeth gingiva'],
 ['hra-thymus','Thymus lobes','Lymphoid','Compare the left and right lobes of the thymus.','immune thymus gland'],
 ['hra-lymph-node','Lymph node structure','Lymphoid','Explore the internal regions and lymphatic vessels. Use Restore structures to reveal the capsule.','immune lymph follicle medulla'],
 ['hra-spinal-cord','Spinal cord and nerve roots','Nervous','Compare the cord and the nerve roots that branch from it.','spine nerve roots cauda equina'],
 ['hra-mammary-gland','Right mammary gland','Reproductive','Explore the labeled parts of the mammary gland.','breast mammary gland ducts'],
 ['hra-palatine-tonsil','Right palatine tonsil','Lymphoid','Inspect the shape of the palatine tonsil.','tonsil throat immune lymph tissue'],
 ['hra-placenta','Full-term placenta','Reproductive','Explore the placenta and the structures labeled in the reference model.','placenta pregnancy umbilical cord'],
 ['hra-omentum','Greater omentum','Digestive','Inspect the sheet of tissue that drapes over the abdominal organs.','omentum peritoneum abdominal fat'],
 ['hra-heart','Heart chambers and valves','Cardiovascular','Compare the four chambers, the septum and the four heart valves. Restore the outer ventricular meshes to see the walls.','heart atria ventricles mitral aortic pulmonary tricuspid'],
 ['hra-spleen','Spleen surfaces and hilum','Lymphoid','Rotate to compare the splenic surfaces and locate the hilum.','spleen splenic hilum'],
 ['hra-bronchi','Main bronchi and cartilage','Respiratory','Compare the left and right main bronchi and their cartilage.','bronchi bronchus airways bronchial cartilage'],
 ['hra-renal-pelvis','Right renal pelvis','Urinary','Inspect the collecting region that drains urine toward the ureter.','kidney renal pelvis urine collecting'],
 ['hra-vertebral-discs','Intervertebral discs and internal cores','Skeletal','Compare discs at different spinal levels. Isolate a disc or its central nucleus pulposus.','spine intervertebral discs disc nucleus pulposus'],
 ['hra-trachea','Trachea, cartilage and carina','Respiratory','Inspect the supporting cartilage and the ridge where the trachea divides.','airway windpipe trachea carina'],
 ['hra-pelvis','Pelvic bone tissue','Skeletal','Compare compact and trabecular bone in the pelvis.','pelvis sacrum coccyx cortical cancellous bone'],
 ['hra-liver','Liver lobes, surfaces and ligaments','Digestive','Inspect the exterior landmarks, including the porta hepatis, and compare the caudate and quadrate lobes.','liver hepatic lobes ligaments porta hepatis']
]
const referenceCredits='<small class="atlas-credit">HuBMAP Human Reference Atlas 3D Reference Object Library, CC BY 4.0. Meshes simplified and reoriented for OmniBoard. <a href="/anatomy/hra-sources.json" download>Download model source credits</a></small>'
const initialHidden=new Map([
 [femaleStudy[0],['bladder','broad-ligament']],
 ['hra-eye',['Right sclera','Right cornea','Right bulbar conjunctiva','Humor of right vitreous body','Aqueous humor of right eyeball','Right choroid','Right retina']],
 ['hra-knee',['Right femur']],
 ['blender-knee',['Right femur']],
 ['blender-heart',['Heart left ventricle','Heart right ventricle']],
 ['hra-heart',['Heart left ventricle','Heart right ventricle']],
 ['hra-lymph-node',['Capsule of lymph node']]
])
const regionalModules=[
 ['wrist-hand','Wrist and hand skeleton','Skeletal','Locate the wrist bones, metacarpals and phalanges.',/carpal|scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate|phalanx.*(?:finger|thumb)/i],
 ['brain-ventricles','Brain ventricles','Nervous','Trace the lateral, third and fourth ventricles and the cerebral aqueduct.',/ventricle|cerebral aqueduct|interventricular foramen/i],
 ['pulmonary-vessels','Pulmonary vessels','Cardiovascular','Compare the pulmonary artery and vein.',/pulmonary artery|pulmonary vein/i],
 ['venae-cavae','Superior and inferior vena cava','Cardiovascular','Locate the major veins returning blood to the heart.',/vena cava/i],
 ['urine-path','Ureters and bladder','Urinary','Trace the ureters from the kidneys to the bladder.',/kidney|ureter|bladder/i],
 ['upper-gi-tract','Esophagus, stomach and duodenum','Digestive','Follow food into the first part of the small intestine.',/esophagus|^stomach$|duodenum/i],
 ['pancreatic-biliary','Pancreas and gallbladder','Digestive','Locate the gallbladder and the pancreatic duct.',/pancrea|gallbladder/i],
 ['adrenal-glands','Adrenal glands','Endocrine','Compare the left and right adrenal glands.',/adrenal gland/i],
 ['skull','Bones of the skull','Skeletal','Compare the bones of the cranium and face.',/frontal bone|parietal bone|temporal bone|occipital bone|sphenoid|ethmoid|mandible|maxilla|zygomatic|nasal bone/i],
 ['rib-cage','Rib cage','Skeletal','Follow the ribs towards the sternum.',/\brib\b|sternum|costal cartilage|xiphoid/i],
 ['pelvis','Pelvic bones','Skeletal','Locate the hip bones, sacrum and coccyx.',/hip bone|innominate|ilium|ischium|pubis|sacrum|coccyx/i],
 ['jaw-muscles','Muscles of mastication','Muscular','Locate the masseter, temporalis and pterygoid muscles.',/masseter|temporalis|pterygoid/i],
 ['upper-arm-muscles','Upper arm muscles','Muscular','Compare the muscles at the front and back of the upper arm.',/biceps brachii|triceps brachii|brachialis|coracobrachialis/i],
 ['lower-leg-muscles','Lower leg muscles','Muscular','Compare the muscles of the shin and calf.',/tibialis|gastrocnemius|soleus|fibularis|plantaris/i],
 ['spine','Vertebral column','Skeletal','Compare the cervical, thoracic and lumbar vertebrae.',/vertebra|^atlas$|^axis$|intervertebral disk/i],
 ['hand','Bones of the hand','Skeletal','Follow the metacarpals and phalanges from palm to fingertips.',/metacarpal|phalanx.*(?:finger|thumb)/i],
 ['foot','Bones of the foot','Skeletal','Identify the heel, metatarsals and toe bones.',/calcaneus|metatarsal|phalanx.*toe/i],
 ['shoulder','Muscles of the shoulder','Muscular','Locate the deltoid and rotator cuff muscles.',/deltoid|supraspinatus|infraspinatus|teres minor|subscapularis/i],
 ['thorax','Muscles of breathing','Muscular','Compare the positions of the diaphragm and intercostal muscles.',/diaphragm|intercostal muscle/i],
 ['visual-pathway','Visual pathway structures','Nervous','Locate the optic nerves, optic tracts and lateral geniculate bodies.',/optic nerve|optic tract|lateral geniculate/i]
]
const body=['whole-body','Human body layers','Multiple systems','Show or hide each body system to compare its position.','whole body layers dissection']
const referenceModels=[femaleStudy,...referenceStudies]
const regional=regionalModules.map(([id,title,system,prompt])=>[id,title,system,prompt,'Anatomy by region'])
const previewFor=id=>'/anatomy/'+(id.startsWith('blender-')?id:'blender-atlas/'+id)+'.png'
const motionAsset=id=>id.startsWith('blender-')?id:'blender-atlas/motion-'+id
const atlasCard=(route,preview,title)=>'<article><a href="#anatomy/'+route+'"><img loading="lazy" src="'+preview+'" alt=""><h2>'+esc(title)+'</h2></a></article>'

export function anatomyCatalog(systems){
 const collections=systems.map(s=>[s.id,(s.id==='system-reproductive'?'Male reproductive':s.title)+' anatomy',s.title,'Explore '+s.parts.length+' anatomical structures.',s.parts.join(' ')])
 const library=[body,...referenceModels,...studies,...collections,...regional]
 const entries=library.map(([id,title,system])=>{
  const region=regionalModules.find(row=>row[0]===id)
  return {id,title,sources:id===body[0]?systems.map(s=>s.id):[region?'system-'+system.toLowerCase():id],pattern:region?.[4],hidden:initialHidden.get(id)||[]}
 })
 entries.push(...organs.map(([key,title,source,pattern])=>({id:'organ-'+key,title:'Organ atlas · '+title,sources:[source],pattern,hidden:[]})))
 return {library,collections,entries}
}

export async function mountAnatomy(host,id,store){
 if(id==='motion'||id?.startsWith('motion-'))return mountAnatomyMotion(host,id.slice(7))
 if(id==='biodigital'||id==='public-models'){
  location.replace('#anatomy')
  return
 }
 host.innerHTML='<p class="pane" role="status">Loading Anatomy Explorer…</p>'
 const response=await fetch('/anatomy/systems-index.json',{signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error('Could not load the body system index.')
 const systems=await response.json()
 const {library,collections,entries}=anatomyCatalog(systems)
 host.className='atlas'
 if(id==='blender'){
  host.innerHTML='<a class="textlink" href="#anatomy">‹ Anatomy explorer</a><h1>Blender anatomy</h1>'+
   '<h2>Muscle and joint animations</h2><div class="atlas-grid">'+anatomyMotions.map(({id,title})=>atlasCard('motion-'+id,'/anatomy/'+motionAsset(id)+'.png',title)).join('')+'</div>'+
   '<h2>Interactive anatomy diagrams</h2><div class="atlas-grid">'+entries.map(({id,title})=>atlasCard(id,previewFor(id),title)).join('')+'</div>'+credits
  return
 }
 if(id==='atelier'||id==='organs'){
  host.innerHTML='<a href="#anatomy">‹ Anatomy explorer</a><h1>Offline organ atlas</h1><div class="atlas-grid">'+organs.map(([key,title])=>'<article><a href="#anatomy/organ-'+key+'"><img src="'+previewFor('organ-'+key)+'" alt=""><h2>'+title+'</h2></a></article>').join('')+'</div>'+credits
  return
 }
 if(id){
  const organ=organs.find(([key])=>id==='organ-'+key)
  const region=regionalModules.find(row=>row[0]===id)
  const entry=entries.find(item=>item.id===id)
  const wholeBody=id===body[0]
  const study=organ?[id,organ[1],'Organ','Select a structure to locate it in the organ.']:library.find(x=>x[0]===id)
  if(!study)throw Error('Anatomy study not found.')
  async function loadGeometry(name){
   const data=await fetch('/anatomy/'+(name.startsWith('blender-')?name:'blender-atlas/'+name)+'.json',{signal:AbortSignal.timeout(30000)})
   if(!data.ok)throw Error('Unable to load this anatomy model.')
   return data.json()
  }
  const pattern=organ?.[3]||region?.[4]
  const primary=wholeBody&&(systems.find(system=>system.title==='Skeletal')||systems[0])
  async function loadSystem(system,overview=false){
   if(overview&&system.id==='system-skeletal'){
    const simple=await fetch('/anatomy/whole-body-skeleton.json',{signal:AbortSignal.timeout(20000)})
    if(simple.ok)return (await simple.json()).map(part=>({...part,system:system.title}))
   }
   return (await loadGeometry(system.id)).map(part=>({...part,system:system.title}))
  }
  const parts=wholeBody?await loadSystem(primary,true)
   :(await loadGeometry(entry.sources[0])).filter(part=>!pattern||pattern.test(part.name))
  if(!host.isConnected)return
  const isFemale=id===femaleStudy[0]
  const isReference=referenceStudies.some(item=>item[0]===id)
  const preview=previewFor(id).slice('/anatomy/'.length)
  host.innerHTML='<a class="textlink" href="'+(organ?'#anatomy/organs':'#anatomy')+'">‹ '+(organ?'Organ atlas':'Anatomy explorer')+'</a><h1>'+study[1]+'</h1><div class="atlas-layout"><section class="atlas-stage"><canvas tabindex="0" aria-label="3D anatomy. Drag to rotate, or select Pan to move the view."></canvas><output class="structure-label" data-model-label hidden></output>'+anatomyControls+'</section><aside><h2>Structures</h2><p>'+study[3]+'</p><label>Find a structure<input type="search" data-part-search></label><div class="atlas-parts"></div><button data-solo disabled>Isolate selected</button><p role="status">Select a structure in the list or on the model.</p></aside></div>'+(isFemale?femaleCredits:isReference?referenceCredits:credits)
  return wireViewer(host,parts,wholeBody?systems:[],preview,study[1],initialHidden.get(id),loadSystem)
 }
 let fav=await store.load('anatomy-favourites')||[],topic='',saved=false,category='all'
 host.innerHTML='<div class="heading"><div><h1>Anatomy explorer</h1><p>Browse the human body by system.</p></div><a class="btn" href="#anatomy/whole-body">Open body layers</a><a class="btn" href="#anatomy/blender">Blender anatomy</a><a class="btn" href="#anatomy/motion">Muscle and joint motion</a><a class="btn" href="#anatomy/organs">Open offline organ atlas</a><button type="button" data-cache-anatomy>Save atlas offline</button></div><p data-cache-status role="status" hidden></p><div class="module-gallery"><aside class="module-categories"><h2>Explore models</h2><button data-category="all" aria-pressed="true">All models</button><button data-category="region" aria-pressed="false">Anatomy by region</button><button data-category="system" aria-pressed="false">Anatomy by system</button><button data-category="studies" aria-pressed="false">Classroom studies</button><button data-category="reference" aria-pressed="false">Detailed reference models</button></aside><section><div class="atlas-controls"><input type="search" aria-label="Search anatomy" placeholder="Search organs, bones or systems"><select aria-label="Body system"><option value="">All systems</option>'+[...new Set(library.map(s=>s[2]))].map(t=>'<option>'+t+'</option>').join('')+'</select><button data-saved aria-pressed="false">Saved studies</button><select aria-label="Sort models" data-sort><option value="default">Featured first</option><option value="name">Title A–Z</option></select></div><div class="atlas-grid"></div></section></div>'+credits
 const saveAtlas=host.querySelector('[data-cache-anatomy]')
 saveAtlas.onclick=async()=>{
  const status=host.querySelector('[data-cache-status]')
  status.hidden=false
  saveAtlas.disabled=true
  status.textContent='Saving anatomy models on this device…'
  try{
   const registration=await navigator.serviceWorker?.getRegistration()
   if(!registration?.active)throw Error('Reload OmniBoard once to enable offline saving.')
   const channel=new MessageChannel()
   const cacheName=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{
     channel.port1.close()
     reject(Error('Reload OmniBoard to update offline saving.'))
    },5000)
    channel.port1.onmessage=event=>{
     clearTimeout(timeout)
     channel.port1.close()
     resolve(event.data)
    }
    registration.active.postMessage('offline-cache-name',[channel.port2])
   })
   const cache=await caches.open(cacheName)
   const models=[...new Set(entries.flatMap(entry=>entry.sources))]
   const paths=['/anatomy-motion.js','/anatomy/systems-index.json','/anatomy/hra-sources.json',
    ...models.map(model=>'/anatomy/'+(model.startsWith('blender-')?model:'blender-atlas/'+model)+'.json'),
    ...entries.map(entry=>previewFor(entry.id)),
    ...anatomyMotions.flatMap(({id})=>['/anatomy/'+motionAsset(id)+'.json','/anatomy/'+motionAsset(id)+'.png'])]
   for(const [index,path] of paths.entries()){
    if(!await cache.match(path))await cache.add(path)
    status.textContent='Saved '+(index+1)+' of '+paths.length+' files.'
   }
   status.textContent='Anatomy atlas is ready offline on this device.'
  }catch(error){
   status.textContent='Could not finish saving the atlas. '+error.message
  }finally{
   saveAtlas.disabled=false
  }
 }
 const search=host.querySelector('[type=search]'),grid=host.querySelector('.atlas-grid')
 function render(){
  const group={all:library,region:regional,system:[body,...referenceModels,...collections],studies,reference:referenceModels}[category]
  const found=group.filter(s=>(!saved||fav.includes(s[0]))&&(!topic||s[2]===topic)&&s.join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
  if(host.querySelector("[data-sort]").value==="name")found.sort((a,b)=>a[1].localeCompare(b[1]))
  grid.innerHTML=found.map(([id,title,system])=>{
   return '<article><a href="#anatomy/'+id+'"><img loading="lazy" src="'+previewFor(id)+'" alt=""><small>'+system+'</small><h2>'+title+'</h2></a><button data-bookmark="'+id+'" aria-label="Save '+title+'" aria-pressed="'+fav.includes(id)+'">'+(fav.includes(id)?'Saved':'Save')+'</button></article>'
  }).join('')||'<p>No matching studies.</p>'
 }
 host.querySelectorAll('[data-category]').forEach(button=>button.onclick=()=>{
  category=button.dataset.category
  host.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  render()
 })
 host.querySelector('[data-sort]').onchange=render
 search.oninput=render;host.querySelector('select').onchange=e=>{topic=e.target.value;render()}
 host.querySelector('[data-saved]').onclick=e=>{saved=!saved;e.currentTarget.setAttribute('aria-pressed',String(saved));render()}
 let saves=Promise.resolve()
 grid.onclick=e=>{const id=e.target.closest('[data-bookmark]')?.dataset.bookmark;if(!id)return;fav=fav.includes(id)?fav.filter(k=>k!==id):[...fav,id];const snapshot=fav;saves=saves.catch(()=>{}).then(()=>store.save('anatomy-favourites',snapshot));saves.catch(()=>{host.querySelector('[data-saved]').title='Could not save changes on this device'});render()}
 render()
}

function wireViewer(host,parts,systems,preview,title,hiddenParts=[],loadSystem){
 const stage=host.querySelector('.atlas-stage')
 const canvas=stage.querySelector('canvas')
 const list=host.querySelector('.atlas-parts')
 const output=host.querySelector('[role=status]')
 let viewer,releaseControls
 const modelLabel=stage.querySelector('[data-model-label]')
 try{
  viewer=anatomyView(canvas,parts,select)
 }catch{
  const image=document.createElement('img')
  image.src='/anatomy/'+preview
  image.alt=title
  const message=document.createElement('p')
  message.textContent='3D drawing is unavailable on this device. Showing the model preview.'
  stage.replaceChildren(image,message)
 }

 const sidebar=list.parentElement
 const search=host.querySelector('[data-part-search]')
 const isolate=host.querySelector('[data-solo]')
 isolate.insertAdjacentHTML('beforebegin','<div class="atlas-actions"><button type="button" data-hide disabled>Hide selected</button><button type="button" data-restore disabled>Restore structures</button><button type="button" data-quiz>Identify a structure</button></div><div data-question hidden></div>')
 const hide=host.querySelector('[data-hide]')
 const restore=host.querySelector('[data-restore]')
 const quiz=host.querySelector('[data-quiz]')
 const question=host.querySelector('[data-question]')
 const hidden=new Set(parts.flatMap((part,index)=>hiddenParts.includes(part.id)||hiddenParts.includes(part.name)?[index]:[]))
 const visibleSystems=new Set(parts.length&&systems.length?[parts[0].system]:[])
 const loadedSystems=new Set(visibleSystems)
 let disposed=false
 let selected=-1,solo=false,quizTarget=-1,previousTarget=-1
 function makeStructureButton({name,color},index){
  const button=document.createElement('button')
  button.type='button'
  const swatch=document.createElement('i')
  swatch.style.background=color
  button.append(swatch,name)
  button.onclick=()=>select(index)
  list.append(button)
  return button
 }
 const structureButtons=parts.map(makeStructureButton)
 function visible(index){
  return !hidden.has(index)&&(!systems.length||visibleSystems.has(parts[index].system))
 }
 function refresh(){
  const term=search.value.trim().toLowerCase()
  const excluded=[]
  structureButtons.forEach((button,index)=>{
   if(!visible(index))excluded.push(index)
   button.hidden=!visible(index)||!parts[index].name.toLowerCase().includes(term)
   button.setAttribute('aria-pressed',String(index===selected))
  })
  viewer?.visibility(excluded)
  viewer?.select(selected,solo)
  isolate.disabled=!viewer||selected<0||quizTarget>=0
  hide.disabled=isolate.disabled
  restore.disabled=!viewer||hidden.size===0||quizTarget>=0
  quiz.disabled=!viewer||(question.hidden&&new Set(parts.filter((_,index)=>visible(index)).map(part=>part.name)).size<2)
  isolate.textContent=solo?'Show all structures':'Isolate selected'
  isolate.setAttribute('aria-pressed',String(solo))
 }
 function select(index){
  if(!question.hidden)return
  selected=index
  refresh()
  output.textContent=parts[index].name
  modelLabel.textContent=parts[index].name;modelLabel.hidden=false
 }
 function clearSelection(){
  selected=-1
  solo=false
  output.textContent='Select a structure in the list or on the model.'
  modelLabel.hidden=true
 }
 isolate.onclick=()=>{solo=!solo;refresh()}
 hide.onclick=()=>{hidden.add(selected);clearSelection();refresh()}
 restore.onclick=()=>{hidden.clear();refresh()}
 search.oninput=()=>{
  const term=search.value.trim().toLowerCase()
  structureButtons.forEach((button,index)=>{button.hidden=!visible(index)||!parts[index].name.toLowerCase().includes(term)})
 }
 if(viewer&&systems.length){
  const layers=document.createElement('details')
  layers.className='atlas-layers'
  layers.innerHTML='<summary>Body system layers</summary><div></div>'
  const choices=layers.lastElementChild
  for(const system of systems){
   const name=system.title
   const label=document.createElement('label')
   const toggle=document.createElement('input')
   toggle.type='checkbox'
   toggle.checked=visibleSystems.has(name)
   toggle.onchange=async()=>{
    if(toggle.checked&&!loadedSystems.has(name)){
     toggle.disabled=true
     output.textContent='Loading '+name.toLowerCase()+' layer…'
     try{
      const extra=await loadSystem(system)
      if(disposed||!host.isConnected)return
      const start=parts.length
      viewer.addParts(extra)
      for(const [offset,part] of extra.entries())structureButtons.push(makeStructureButton(part,start+offset))
      loadedSystems.add(name)
      output.textContent=name+' layer loaded.'
     }catch{
      toggle.checked=false
      output.textContent='Could not load '+name.toLowerCase()+'. Select it again to retry.'
     }finally{toggle.disabled=false}
    }
    if(toggle.checked)visibleSystems.add(name)
    else visibleSystems.delete(name)
    if(selected>=0&&!visible(selected))clearSelection()
    refresh()
   }
   label.append(toggle,name)
   choices.append(label)
  }
  sidebar.querySelector('h2').after(layers)
 }
 if(viewer){
  stage.insertAdjacentHTML('beforeend','<div class="atlas-camera atlas-section"><label>Section plane <select data-axis><option value="-1">Off</option><option value="0">Sagittal</option><option value="1">Coronal</option><option value="2">Transverse</option></select></label><label>Section depth <input data-depth type="range" min="1" max="100" value="50" disabled></label><button type="button" data-capture>Download PNG</button></div>')
  const axis=stage.querySelector('[data-axis]')
  const depth=stage.querySelector('[data-depth]')
  function slice(){
   const plane=Number(axis.value)
   depth.disabled=plane<0
   viewer.section(plane,Number(depth.value)/100)
  }
  axis.onchange=slice
  depth.oninput=slice
  stage.querySelector('[data-capture]').onclick=()=>canvas.toBlob(blob=>{
   if(blob)download(title+'.png',blob,'image/png')
  })
  releaseControls=bindAnatomyControls(stage,viewer)
 }
 function startQuestion(){
  const candidates=[...new Map(parts.flatMap((part,index)=>visible(index)?[[part.name,index]]:[])).values()]
  const targets=candidates.filter(index=>index!==previousTarget)
  quizTarget=targets[Math.floor(Math.random()*targets.length)]
  previousTarget=quizTarget
  selected=quizTarget
  solo=false
  const others=candidates.filter(index=>index!==quizTarget)
  const options=[quizTarget]
  while(options.length<4&&others.length){
   options.push(others.splice(Math.floor(Math.random()*others.length),1)[0])
  }
  for(let i=options.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   const option=options[i]
   options[i]=options[j]
   options[j]=option
  }
  question.replaceChildren()
  const prompt=document.createElement('p')
  prompt.textContent='Which structure is highlighted in gold?'
  question.append(prompt)
  const answer=quizTarget
  for(const index of options){
   const option=document.createElement('button')
   option.type='button'
   option.textContent=parts[index].name
   option.onclick=()=>{
    for(const button of question.querySelectorAll('button'))button.disabled=true
    output.textContent=index===answer?'Correct. '+parts[answer].name:'Answer: '+parts[answer].name
    const next=document.createElement('button')
    next.type='button'
    next.textContent='Next question'
    next.onclick=()=>{startQuestion();question.querySelector('button').focus()}
    question.append(next)
    next.focus()
   }
   question.append(option)
  }
  output.textContent=''
  refresh()
 }
 quiz.onclick=()=>{
  if(question.hidden){
   question.hidden=false
   list.hidden=true
   search.parentElement.hidden=true
   const layers=sidebar.querySelector('.atlas-layers')
   if(layers)layers.hidden=true
   const section=stage.querySelector('.atlas-section')
   section.hidden=true
   stage.querySelector('[data-axis]').value='-1'
   stage.querySelector('[data-axis]').onchange()
   viewer.adjust('reset')
   quiz.textContent='End quiz'
   startQuestion()
   question.querySelector('button').focus()
  }else{
   question.hidden=true
   list.hidden=false
   search.parentElement.hidden=false
   const layers=sidebar.querySelector('.atlas-layers')
   if(layers)layers.hidden=false
   stage.querySelector('.atlas-section').hidden=false
   quizTarget=-1
   clearSelection()
   quiz.textContent='Identify a structure'
   refresh()
  }
 }
 refresh()
 return ()=>{disposed=true;releaseControls?.();viewer?.dispose()}
}
