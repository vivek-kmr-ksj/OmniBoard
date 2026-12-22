import {gravity,profiles} from './glass-physics.js'
import {stations,stationReading,stationArt} from './chem-stations.js'
import {esc,icon,download} from './ui.js'
import {benchPhoto} from './bench-photo.js'
import {heatWater,bottomOutlet,modules,vessels,liquids,vessel,volume,dispense,addSalt,transfer,readings,cellVoltage,newExperiment} from './chem-bench-model.js'
import {glass} from './chem-glass.js'
const fmt=n=>Number(n.toFixed(2))
const button=(key,label)=>'<button type="button" data-action="'+key+'">'+label+'</button>'
const opt=(values,selected)=>values.map(v=>'<option '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('')
const cellArt=()=>'<svg viewBox="0 0 260 154" aria-label="Zinc–copper galvanic cell"><g fill="none" stroke="#cadbe4" stroke-width="3"><path d="M12 84v55h82V84m65 0v55h82V84"/><path d="M40 80V28h73m33 0h64v52"/><circle cx="130" cy="28" r="17"/></g><path d="M14 102h78v35H14zm147 0h78v35h-78z" fill="#61b4cc" opacity=".65"/><path d="M36 62h9v61h-9z" fill="#bec4c7"/><path d="M205 62h9v61h-9z" fill="#d69a6c"/><g fill="#eff7fa" font-size="13" font-family="system-ui"><text x="125" y="33">V</text><text x="49" y="77">Zn</text><text x="213" y="77">Cu</text></g></svg>'
export async function mountChemBench(region,store,id){
 if(!id)await store.sync?.('chembench-').catch(()=>{});
 const records=()=>store.entries('chembench-').map(([,v])=>v).filter(v=>v?.id)
 const go=s=>location.hash='chemstudio/'+s.id
 async function create(module){const s=newExperiment(module);await store.save('chembench-'+s.id,s);go(s)}
 region.className='chem-host'
 if(id==='nobook'){
  region.innerHTML='<section class="chem-library"><header><a href="#chemstudio">‹ Offline chemistry bench</a><h1>Omni Lab</h1><button data-reload>Reload editor</button><button type="button" data-fullscreen aria-pressed="false">Full screen</button></header><p role="status" hidden></p><div data-editor></div></section>'
  const status=region.querySelector('[role=status]'),player=region.querySelector('[data-editor]')
  const panel=player.parentElement
  const fullscreen=region.querySelector('[data-fullscreen]')
  function updateFullscreen(){
   const expanded=document.fullscreenElement===panel || panel.classList.contains('chem-expanded')
   fullscreen.textContent=expanded?'Exit full screen':'Full screen'
   fullscreen.setAttribute('aria-pressed',String(expanded))
  }
  panel.addEventListener('fullscreenchange',updateFullscreen)
  fullscreen.onclick=async()=>{
   if(document.fullscreenElement===panel) await document.exitFullscreen()
   else if(panel.classList.contains('chem-expanded')) panel.classList.remove('chem-expanded')
   else {
    try {await panel.requestFullscreen()}
    catch {panel.classList.add('chem-expanded')}
   }
   updateFullscreen()
  }
  panel.addEventListener('keydown',event=>{
   if(event.key==='Escape' && panel.classList.contains('chem-expanded')){
    panel.classList.remove('chem-expanded')
    updateFullscreen()
   }
  })
  function loadEditor(){
   if(!navigator.onLine){status.hidden=false;status.textContent='This NOBOOK editor needs internet. The offline chemistry bench is available above.';return}
   status.hidden=true;status.textContent=''
   const frame=document.createElement('iframe')
   frame.className='nobook-editor';frame.title='NOBOOK chemistry editor'
   frame.sandbox='allow-scripts allow-same-origin allow-forms allow-downloads'
   frame.allowFullscreen=true;frame.referrerPolicy='no-referrer'
   frame.src='https://chemistry-en.nobook.com/chemical/new?moduleId=9'
   player.replaceChildren(frame)
  }
  region.querySelector('[data-reload]').onclick=loadEditor;loadEditor();return
 }
 if(id==='library'){
  const response=await fetch('/simulations/library.json')
  if(!response.ok)throw Error('Could not open the local experiment catalogue.')
  const lessons=(await response.json()).filter(s=>s.format==='HTML5'&&s.subjects.includes('Chemistry'))
  region.innerHTML='<section class="chem-library"><header><a href="#chemstudio">‹ Chemistry bench</a><h1>Offline chemistry experiments</h1></header><p>Bundled PhET simulations</p><div class="expgrid">'+lessons.map(s=>'<a class="experiment" href="#simulations/'+esc(s.id)+'?edition=classic"><img loading="lazy" src="/simulations/'+esc(s.id)+'.png" alt=""><strong>'+esc(s.title)+'</strong></a>').join('')+'</div></section>'
  return
 }
 if(!id){
  region.innerHTML='<div class="chem-library"><header><a href="#labs">‹ Virtual labs</a><h1>Chemistry laboratory</h1><a class="btn" href="#chemstudio/library">Offline chemistry experiments</a><a href="#chemstudio/nobook">Omni Lab</a><a href="#structures">Molecular structures</a><a href="#assistant">Lab tutor</a></header><div class="chem-libtools"><h2>My experiments</h2><input type="search" aria-label="Search experiments" placeholder="Search experiments"></div><div class="chem-new"><select aria-label="Experiment module">'+opt(modules,modules[0])+'</select>'+button('new','＋ New experiment')+'</div><div class="chem-cards"></div></div>'
  const q=s=>region.querySelector(s)
  function list(){const term=q('input').value.trim().toLowerCase(),grid=q('.chem-cards');grid.replaceChildren()
   function card(title,caption,art,open){if(!(title+' '+caption).toLowerCase().includes(term))return;const b=document.createElement('button');b.innerHTML='<span class="chem-art">'+art+'</span><small>'+esc(caption)+'</small><strong>'+esc(title)+'</strong>';b.onclick=open;grid.append(b)}
   for(const s of records())card(s.title,s.module,s.station?stationArt(s.station):s.cell?cellArt():glass(s.items[0]?.type||'Beaker (100 mL)',s.items[0]),()=>go(s))
   if(!grid.children.length)grid.textContent=term?'No matching saved experiments.':'Create a blank experiment to set up your own bench.'
  }
  q('[data-action=new]').onclick=()=>create(q('select').value)
  q('input').oninput=list;list();return
 }
 const s=await store.load('chembench-'+id)
 if(!s){region.innerHTML='<p>Experiment not found on this device.</p><a href="#chemstudio">Open chemistry library</a>';return}
 let committed=structuredClone(s);const undo=[],redo=[]
 let selected=s.items[0]?.id,category='Glassware',search='',present=false,panel='',serial=0,chain=Promise.resolve()
 region.innerHTML='<section class="chem-studio"><header><a href="#chemstudio" aria-label="Back to experiments">‹</a>'+button('save','Save')+button('undo','Undo')+button('redo','Redo')+button('clear','Clear')+button('settings','Settings')+'<input aria-label="Experiment title" maxlength="100"><button data-action="demo">Teaching demo</button></header><div class="chem-work"><div class="chem-stage" aria-label="Experiment workbench"><div class="chem-plane"></div><div class="chem-inspector"></div></div><aside><input type="search" aria-label="Search apparatus and reagents" placeholder="Search shelf"><nav></nav><div class="chem-shelf"></div></aside></div><footer><a href="#chemstudio">'+esc(s.module)+'</a>'+button('minus','−')+'<output data-zoom></output>'+button('plus','＋')+button('pen','Annotate')+button('undoInk','Undo mark')+button('observations','Observations')+'<span role="status"></span></footer></section>'
 const root=region.firstElementChild,q=sel=>root.querySelector(sel),plane=q('.chem-plane'),inspector=q('.chem-inspector')
 const title=q('header input');title.value=s.title
 function status(t){q('[role=status]').textContent=t}
 function save(history=true){
  if(history&&JSON.stringify(committed)!==JSON.stringify(s)){undo.push(committed);if(undo.length>40)undo.shift();redo.length=0}
  committed=structuredClone(s);q('[data-action=undo]').disabled=!undo.length;q('[data-action=redo]').disabled=!redo.length
  const v=++serial,snapshot=structuredClone(s);chain=chain.catch(()=>{}).then(()=>store.save('chembench-'+id,snapshot));chain.then(()=>{if(v===serial)status('Saved')},()=>status('Save failed'));return chain}
 title.onchange=()=>{s.title=title.value.trim()||'Untitled experiment';title.value=s.title;save()}
 let pen=false,stroke=null,animation=0,busy=false,angle=75,heated=null,stopHeat=false
 const number=v=>Number(v.toFixed(2))
 const current=()=>s.items.find(v=>v.id===selected)
 const display=v=>v.type+' · '+(s.items.indexOf(v)+1)
 function reading(v){const r=readings(v);return [fmt(r.total)+' mL',v.temperature!=null?fmt(v.temperature)+' °C':'',r.pH!==null&&(v.temperature==null||Math.abs(v.temperature-25)<.01)?'pH '+r.pH.toFixed(2):'',r.water>0?'NaCl '+fmt(r.salt)+' g/L':'',r.oil>0?'Oil '+fmt(r.oil)+' mL':''].filter(Boolean).join(' · ')}
 function cellReading(){return s.bridge?cellVoltage(s.zinc,s.copper).toFixed(3)+' V':'Circuit open'}
 function renderPlane(){
  plane.replaceChildren();plane.style.transform='scale('+s.zoom/100+')';q('[data-zoom]').textContent=s.zoom+'%'
  if(s.cell){const b=document.createElement('button');b.className='chem-cell';b.innerHTML=cellArt()+'<b>'+cellReading()+'</b>';b.onclick=()=>{selected=null;panel='cell';inspect()};plane.append(b)}
  for(const v of s.items){
   const b=document.createElement('button');b.dataset.vessel=v.id;b.type='button';b.className='chem-glass';b.style.left=v.x+'%';b.style.top=v.y+'%';b.setAttribute('aria-label',display(v));b.setAttribute('aria-pressed',String(selected===v.id))
   b.innerHTML=glass(v.type,v)+(s.labels?'<span>'+esc(display(v))+'</span>':'')+'<small>'+fmt(volume(v))+' mL</small>'
   let start,lastX,dragged=false
   b.onpointerdown=e=>{if(busy||e.button!==0)return;if(s.locked)return;dragged=false;lastX=e.clientX;start=[e.clientX,e.clientY,v.x,v.y];b.setPointerCapture(e.pointerId)}
   b.onpointermove=e=>{if(!start)return;const r=plane.getBoundingClientRect();v.x=Math.max(6,Math.min(94,start[2]+(e.clientX-start[0])/r.width*100));v.y=Math.max(15,Math.min(86,start[3]+(e.clientY-start[1])/r.height*100));b.style.left=v.x+'%';b.style.top=v.y+'%'
    if(Math.abs(e.clientX-start[0])+Math.abs(e.clientY-start[1])>4)dragged=true
    const fluid=b.querySelector('[data-fluid]')
    if(fluid&&volume(v)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const amplitude=Math.max(-12,Math.min(12,(e.clientX-lastX)*.8))
     fluid.style.transformOrigin='50px '+fluid.dataset.level+'px'
     fluid.getAnimations().forEach(a=>a.cancel())
     fluid.animate([amplitude,-amplitude*.55,amplitude*.25,0].map(a=>({transform:'rotate('+a+'deg)'})),{duration:540,easing:'ease-out'})
    }
    lastX=e.clientX
   }
   b.onpointerup=b.onpointercancel=()=>{if(start&&(start[2]!==v.x||start[3]!==v.y))save();start=null}
   b.onclick=e=>{if(busy||(e.detail&&dragged))return;selected=v.id;panel='vessel';renderPlane();inspect()};plane.append(b)
  }
  if(s.station){const b=document.createElement('button');b.className='chem-cell chem-station';b.innerHTML=stationArt(s.station)+'<strong>'+esc(stations[s.station.key].title)+'</strong>';b.onclick=()=>{panel='station';inspect()};plane.append(b)}
  if(!s.station&&!s.items.length&&!s.cell&&!s.gas)plane.innerHTML='<p class="chem-empty">Choose glassware from the shelf to start your experiment.</p>'
  if(s.gas){
   const gas=document.createElement('button');gas.className='chem-gas';gas.textContent='Air syringe · '+s.gas+' mL · '+fmt(101.325*50/s.gas)+' kPa'
   gas.onclick=()=>{selected=null;panel='gas';inspect()};plane.append(gas)
  }
  const ns='http://www.w3.org/2000/svg',ink=document.createElementNS(ns,'svg')
  ink.setAttribute('viewBox','0 0 1000 600');ink.setAttribute('preserveAspectRatio','none');ink.classList.add('chem-ink');ink.style.pointerEvents=pen?'auto':'none'
  function path(points){const line=document.createElementNS(ns,'polyline');line.setAttribute('points',points.map(p=>p.join(',')).join(' '));ink.append(line);return line}
  for(const points of s.annotations||[])path(points)
  let line
  function point(e){const r=ink.getBoundingClientRect();return [Math.round((e.clientX-r.left)/r.width*1000),Math.round((e.clientY-r.top)/r.height*600)]}
  ink.onpointerdown=e=>{if(stroke||e.button!==0)return;stroke=[point(e)];line=path(stroke);ink.setPointerCapture(e.pointerId)}
  ink.onpointermove=e=>{if(stroke&&stroke.length<4000){stroke.push(point(e));line.setAttribute('points',stroke.map(p=>p.join(',')).join(' '))}}
  ink.onpointerup=ink.onpointercancel=()=>{if(stroke){s.annotations.push(stroke);stroke=null;save()}};plane.append(ink)

 }
 function add(type,x,y){if(s.items.length>=48){status('This bench holds 48 vessels.');return}const n=s.items.length,v=vessel(type,x??(26+(n%4)*15),y??(55+(Math.floor(n/4)%3)*10));s.items.push(v);selected=v.id;panel='vessel';renderPlane();inspect();save()}
 function shelf(){
  const cats=['Glassware','Instruments','Solids','Liquids','Gases'];q('aside nav').innerHTML=cats.map(c=>'<button data-cat="'+c+'" aria-pressed="'+(category===c)+'">'+icon(({Glassware:'lab',Instruments:'settings',Solids:'cube',Liquids:'science',Gases:'activity'})[c],18)+'<span>'+c+'</span></button>').join('')
  const grid=q('.chem-shelf');grid.replaceChildren()
  function tile(label,art,fn,drag){if(!label.toLowerCase().includes(search))return;const b=document.createElement('button');b.innerHTML=art+'<span>'+esc(label)+'</span>';b.onclick=fn;if(drag){b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/omni-vessel',drag)}grid.append(b)}
  if(category==='Glassware')for(const type of Object.keys(vessels))tile(type,glass(type),()=>add(type),type)
  if(category==='Liquids')for(const [key,[name,color]] of Object.entries(liquids))tile(name,'<i style="--liquid:'+color+'"></i>',()=>{if(!current()){status('Select a vessel first.');return}panel='vessel';inspect();q('[name=liquid]').value=key;q('[name=amount]').focus()})
  if(category==='Solids')tile('Sodium chloride crystals',icon('cube',42),()=>{if(!current()){status('Select a vessel containing water first.');return}panel='salt';inspect()})
  if(category==='Gases')tile('Air syringe',icon('activity',42),()=>{s.gas=s.gas||50;panel='gas';selected=null;renderPlane();inspect();save()})
  if(category==='Instruments'){tile('Pressure wave preview',icon('activity',42),()=>{panel='wave';inspect()});tile('Lab burner','<svg viewBox="0 0 90 84" aria-hidden="true"><defs><linearGradient id="burnerMetal"><stop stop-color="#536169"/><stop offset=".48" stop-color="#d2d8d2"/><stop offset="1" stop-color="#55656b"/></linearGradient></defs><path d="M39 41h12v29H39z" fill="url(#burnerMetal)"/><ellipse cx="45" cy="72" rx="20" ry="5" fill="#778891"/><path d="M45 5Q25 39 44 42Q60 39 45 5" fill="#6cbaff"/><path d="M44 25q-6 14 1 17q7-6-1-17" fill="#c9f5ff"/></svg>',()=>{if(!current()){status('Select a vessel with water first.');return}panel='heat';inspect()});for(const [key,st] of Object.entries(stations))tile(st.title,stationArt(makeStation(key)),()=>{if(s.station&&s.station.key!==key&&!confirm('Replace the current measurement station?'))return;if(s.station?.key!==key)s.station=makeStation(key);panel='station';renderPlane();inspect();save()});tile('pH meter',icon('activity',44),()=>{if(!current()){status('Select a vessel first.');return}panel='vessel';inspect();status(reading(current()))})
   tile('Zinc–copper cell',cellArt(),()=>{s.cell=true;panel='cell';selected=null;renderPlane();inspect();save()})}
  if(!grid.children.length)grid.textContent='No matching items.'
 }
 q('aside nav').onclick=e=>{const c=e.target.closest('[data-cat]')?.dataset.cat;if(c){category=c;shelf()}}
 q('aside input').oninput=e=>{search=e.target.value.toLowerCase();shelf()}
 plane.ondragover=e=>e.preventDefault();plane.ondrop=e=>{e.preventDefault();const type=e.dataTransfer.getData('text/omni-vessel');if(!Object.hasOwn(vessels,type))return;const r=plane.getBoundingClientRect();add(type,Math.max(6,Math.min(94,(e.clientX-r.left)/r.width*100)),Math.max(15,Math.min(86,(e.clientY-r.top)/r.height*100)))}
 function inspect(){
  const v=current();inspector.hidden=!panel;if(!panel)return
  const head=t=>'<div class="chem-inshead"><strong>'+esc(t)+'</strong>'+button('close','×')+'</div>'
  if(panel==='vessel'&&v){inspector.innerHTML=head(display(v))+'<p>'+reading(v)+'</p><label>Reagent<select name="liquid">'+Object.entries(liquids).map(([key,[n]])=>'<option value="'+key+'">'+esc(n)+'</option>').join('')+'</select></label><label>Volume (mL)<input name="amount" type="number" min=".01" step="any" value="10"></label>'+button('addLiquid','Add liquid')+'<label>Transfer to<select name="target">'+s.items.filter(a=>a!==v).map(a=>'<option value="'+a.id+'">'+esc(display(a))+'</option>').join('')+'</select></label>'+button('pour',bottomOutlet(v)?'Drain measured volume':'Pour measured volume')+'<label>Tilt angle (°)<input name="tiltAngle" type="range" min="0" max="110" step="1" value="'+angle+'"><output>'+angle+'°</output></label>'+button('tiltPour','Tilt and pour')+button('burner','Lab burner')+button('record','Record reading')+button('remove','Remove vessel');q('[data-action=pour]').disabled=q('[data-action=tiltPour]').disabled=s.items.length<2
   const control=q('[name=tiltAngle]');control.oninput=()=>{angle=Number(control.value);control.nextElementSibling.value=angle+'°'}
  }
  if(panel==='heat'&&v){inspector.innerHTML=head('Water heating')+'<p>Open vessel · 1 atm · 20× simulation speed</p><label>Heat delivered (W)<input name="power" type="number" min="50" max="500" value="350"></label><p data-thermal></p>'+button('heat',heated?'Stop heating':'Light burner');q('[data-thermal]').textContent=number(v.temperature??25)+' °C · '+number(volume(v))+' mL'}
  if(panel==='station'&&s.station){
   const st=stations[s.station.key];inspector.innerHTML=head(st.title)+'<p>'+esc(st.description)+'</p>'+st.fields.map(([name,label,min,max,step])=>'<label>'+esc(label)+'<input data-field="'+name+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s.station.values[name]+'"></label>').join('')+button('measure','Apply measurements')+'<p>'+esc(stationReading(s.station))+'</p>'+button('record','Record reading')
  }
  if(panel==='cell'){inspector.innerHTML=head('Zinc–copper cell')+'<p>Ideal open-circuit voltage at 25 °C</p><label>Zn²⁺ (mol/L)<input name="zinc" type="number" min=".001" max="2" step=".01" value="'+s.zinc+'"></label><label>Cu²⁺ (mol/L)<input name="copper" type="number" min=".001" max="2" step=".01" value="'+s.copper+'"></label>'+button('applyCell','Apply concentrations')+button('bridge',s.bridge?'Disconnect salt bridge':'Connect salt bridge')+'<p>'+cellReading()+'</p>'+button('record','Record reading')}
  if(panel==='salt'&&v)inspector.innerHTML=head('Dissolve sodium chloride')+'<p>'+esc(display(v))+' · dilute-solution approximation</p><label>Mass (g)<input name="mass" type="number" min=".001" step="any" value="0.1"></label>'+button('dissolve','Dissolve crystals')
  if(panel==='gas')inspector.innerHTML=head('Air syringe')+'<p>Sealed air, constant temperature. Initial volume 50 mL at 101.325 kPa.</p><label>Gas volume (mL)<input name="gasVolume" type="number" min="20" max="100" value="'+s.gas+'"></label>'+button('compress','Move plunger')+'<p>'+fmt(101.325*50/s.gas)+' kPa</p>'+button('record','Record reading')
  if(panel==='wave')inspector.innerHTML=head('Pressure wave preview')+'<p>Illustration of an expanding pressure front.</p>'+button('wave','Play burst')
  if(panel==='settings')inspector.innerHTML=head('Settings')+button('labels',s.labels?'Hide vessel labels':'Show vessel labels')+button('photo','Export bench photo (PNG)')+button('resetZoom','Reset zoom')+button('lock',s.locked?'Unlock glassware':'Lock glassware')
  if(panel==='observations')inspector.innerHTML=head('Observations')+(s.observations.length?s.observations.map(o=>'<p><strong>'+esc(o.label)+'</strong><br>'+esc(o.reading)+'</p>').join(''):'<p>Record a reading from a vessel or cell.</p>')+button('export','Export CSV')
 }
 function vesselButton(v){return plane.querySelector('[data-vessel="'+CSS.escape(v.id)+'"]')}
 function freeze(on){busy=on;root.classList.toggle('chem-running',on);q('aside').inert=on;root.querySelector('header').inert=on;root.querySelector('footer').inert=on}
 function repaint(v){const b=vesselButton(v);b.querySelector('svg').outerHTML=glass(v.type,v,heated===v&&v.temperature>=99.99?performance.now()/1000:null);b.querySelector('small').textContent=number(volume(v))+' mL'}
 function startPour(v,target){
  if(!target||target===v||!volume(v))throw Error('Select a filled vessel and a receiving vessel.')
  if(volume(target)>=vessels[target.type][1])throw Error('The receiving vessel is full.')
  const initial=volume(v),baseAngle=v.tilt||0,shape=vessels[v.type][0],direction=target.x>=v.x?1:-1
  const sourceNode=vesselButton(v),targetNode=vesselButton(target)
  const stream=document.createElement('div');stream.className='chem-stream';plane.append(stream)
  freeze(true);inspector.hidden=true
  const start=performance.now();let last=start
  function frame(now){
   if(!root.isConnected){v.tilt=baseAngle;save();return}
   const elapsed=now-start,dt=Math.min(.1,(now-last)/1000);last=now
   const approach=Math.min(1,elapsed/480),progress=Math.max(0,Math.min(1,(elapsed-480)/600)),back=Math.max(0,Math.min(1,(elapsed-2400)/600))
   v.tilt=direction*angle*progress*(1-back)
   const fluid=gravity(shape,v.tilt),excess=Math.max(0,volume(v)-fluid.retained*vessels[v.type][1])
   const ml=Math.min(volume(v),Math.max(0,vessels[target.type][1]-volume(target)),excess,dt*vessels[v.type][1]*.9)
   if(ml>1e-8)transfer(v,target,ml,true)
   repaint(v);repaint(target)
   // Work in screen coordinates so the stream meets the receiving rim at every zoom.
   sourceNode.style.translate=''
   const sourceSvg=sourceNode.querySelector('svg'),destSvg=targetNode.querySelector('svg')
   const lip=new DOMPoint(fluid.lip.x,fluid.lip.y).matrixTransform(sourceSvg.getScreenCTM())
   const rim=new DOMPoint(50,profiles[vessels[target.type][0]][0][0]).matrixTransform(destSvg.getScreenCTM())
   const zoom=s.zoom/100,p=approach*(1-back),lift=destSvg.getBoundingClientRect().height*.44
   sourceNode.style.translate=((rim.x-lip.x)*p/zoom)+'px '+((rim.y-lift-lip.y)*p/zoom)+'px'
   const rect=plane.getBoundingClientRect();stream.hidden=ml<=1e-8
   stream.style.left=(lip.x+(rim.x-lip.x)*p-rect.left)/zoom+'px';stream.style.top=(lip.y+(rim.y-lift-lip.y)*p-rect.top)/zoom+'px'
   stream.style.height=Math.max(0,(rim.y-lip.y-(rim.y-lift-lip.y)*p)/zoom)+'px'
   status(number(initial-volume(v))+' mL transferred')
   if(elapsed<3000){animation=requestAnimationFrame(frame);return}
   v.tilt=baseAngle;freeze(false);renderPlane();inspect();save();q('.chem-inspector p').textContent=reading(v)+' · Transferred '+number(initial-volume(v))+' mL'
  }
  animation=requestAnimationFrame(frame)
 }
 function startHeat(v){
  if(heated){stopHeat=true;return}
  const watts=q('[name=power]').valueAsNumber;if(!Number.isFinite(watts)||watts<50||watts>500)throw Error('Choose 50–500 W.')
  if(!['beaker','flask','round','tube'].includes(vessels[v.type][0]))throw Error('Choose an open beaker, flask or test tube for heating.')
  heatWater(v,0);heated=v;stopHeat=false;freeze(true);inspect();q('[name=power]').disabled=true
  const b=vesselButton(v);b.classList.add('chem-heating')
  const fx=document.createElement('div');fx.className='chem-burner-fx';fx.innerHTML='<i class="chem-flame"></i><i class="chem-flame core"></i><b></b>';b.append(fx)
  const vapor=document.createElement('div');vapor.className='chem-vapor';vapor.innerHTML='<i></i><i></i><i></i>';b.append(vapor)
  let last=performance.now(),evaporated=0
  function frame(now){
   const dt=Math.min(.2,(now-last)/1000)
   if(stopHeat||!root.isConnected||volume(v)<.001){
    heated=null;freeze(false);renderPlane();inspect();save();return
   }
   if(dt>=.06){
    last=now;evaporated+=heatWater(v,dt*watts*20);repaint(v)
    vapor.classList.toggle('visible',v.temperature>=99.99)
    b.classList.toggle('chem-boiling',v.temperature>=99.99)
    q('[data-thermal]').textContent=number(v.temperature)+' °C · '+number(volume(v))+' mL · '+number(evaporated)+' mL evaporated'
   }
   animation=requestAnimationFrame(frame)
  }
  animation=requestAnimationFrame(frame)
 }
 root.onclick=e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return
  const v=current();try{
   if(busy&&action!=='heat')return
   if(action==='tiltPour'){startPour(v,s.items.find(a=>a.id===q('[name=target]').value));return}
   if(action==='burner'){panel='heat';inspect();return}
   if(action==='heat'){startHeat(v);return}
   if(action==='wave'){
    plane.querySelector('.chem-wave')?.remove()
    const wave=document.createElement('div');wave.className='chem-wave';plane.append(wave)
    setTimeout(()=>wave.remove(),1200);return
   }
   if(action==='photo'){benchPhoto(structuredClone(s),cellArt(),cellReading()).then(()=>status('Bench photo exported'),e=>status(e.message));return}
   if(action==='undo'||action==='redo'){
    const from=action==='undo'?undo:redo,to=action==='undo'?redo:undo
    if(!from.length)return
    to.push(structuredClone(s));const previous=from.pop()
    for(const k of Object.keys(s))delete s[k]
    Object.assign(s,previous);selected=s.items[0]?.id;panel='';title.value=s.title;renderPlane();inspect();save(false);return
   }
   if(action==='save'){save();return}
   if(action==='demo'){present=!present;root.classList.toggle('chem-present',present);q('[data-action=demo]').textContent=present?'Exit demo':'Teaching demo';panel='';inspect();return}
   if(['settings','observations','close'].includes(action)){panel=action==='close'||panel===action?'':action;inspect();return}
   if(action==='clear'){if(!confirm('Clear all glassware and the cell from this bench?'))return;s.items=[];s.cell=false;s.gas=null;delete s.station;s.annotations=[];selected=null;panel=''}
   if(action==='pen'){pen=!pen;q('[data-action=pen]').setAttribute('aria-pressed',String(pen));panel=''}
   if(action==='undoInk')s.annotations.pop()
   if(action==='lock')s.locked=!s.locked
   if(action==='compress'){const amount=q('[name=gasVolume]');if(!amount.value||!amount.checkValidity())throw Error('Choose 20–100 mL.');s.gas=amount.valueAsNumber}
   if(action==='dissolve'){addSalt(v,q('[name=mass]').valueAsNumber);panel='vessel'}
   if(action==='labels')s.labels=!s.labels
   if(action==='minus'||action==='plus')s.zoom=Math.min(150,Math.max(50,s.zoom+(action==='plus'?10:-10)))
   if(action==='resetZoom')s.zoom=100
   if(action==='addLiquid')dispense(v,q('[name=liquid]').value,q('[name=amount]').valueAsNumber)
   if(action==='pour')transfer(v,s.items.find(a=>a.id===q('[name=target]').value),q('[name=amount]').valueAsNumber)
   if(action==='remove'){s.items=s.items.filter(a=>a!==v);selected=null;panel=''}
   if(action==='measure'){const values={};for(const input of inspector.querySelectorAll('[data-field]')){if(!input.value||!input.checkValidity())throw Error('Enter measurements within the displayed limits.');values[input.dataset.field]=input.valueAsNumber}s.station.values=values}
   if(action==='applyCell'){const z=q('[name=zinc]'),c=q('[name=copper]');if(![z,c].every(n=>n.value&&n.checkValidity()))throw Error('Use concentrations between 0.001 and 2 mol/L.');s.zinc=z.valueAsNumber;s.copper=c.valueAsNumber}
   if(action==='bridge')s.bridge=!s.bridge
   if(action==='record'){s.observations.push({label:panel==='station'?stations[s.station.key].title:panel==='cell'?'Zinc–copper cell':panel==='gas'?'Air syringe':display(v),reading:panel==='station'?stationReading(s.station):panel==='cell'?cellReading():panel==='gas'?s.gas+' mL · '+fmt(101.325*50/s.gas)+' kPa':reading(v),at:new Date().toISOString()});panel='observations'}
   if(action==='export'){download('chemistry-observations.csv',['Time,Apparatus,Reading',...s.observations.map(o=>[o.at,o.label,o.reading].map(t=>'"'+t.replaceAll('"','""')+'"').join(','))].join('\n'),'text/csv');return}
   renderPlane();inspect();save()
  }catch(error){status(error.message)}
 }
 q('[data-action=undo]').disabled=q('[data-action=redo]').disabled=true;renderPlane();shelf();inspect()
 return ()=>{if(busy){cancelAnimationFrame(animation);if(!heated&&current())current().tilt=0;save()}}
}
