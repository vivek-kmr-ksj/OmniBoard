import { workspaceId } from './workspace-id.js';
import {api,esc,icon,dialog,bindForm,toast} from './ui.js';
import {workspace} from './store.js';
import {auth,field,settings,accountToken,applyAppearance,accountPage,profilePhoto} from './account.js';
import {mountFeedback,supportEmail} from './feedback.js';
function keepNavigationLocal(event){
 const a=event.target.closest?.('a[href]');if(!a)return;
 const url=new URL(a.getAttribute('href'),location.href);
 if(a.hasAttribute('data-feedback-email')&&url.protocol==='mailto:'&&url.pathname===supportEmail)return;
 if(url.origin!==location.origin && !(a.hasAttribute('download')&&['blob:','data:'].includes(url.protocol))){
  event.preventDefault();event.stopImmediatePropagation();toast('This resource is outside the offline workspace.');
 }
}
for(const type of ['click','auxclick'])document.addEventListener(type,keepNavigationLocal,true);
const pages=[
 ['overview','Overview','home'],['board','Whiteboard','board'],['labs','Virtual labs','lab'],['math','Maths teaching tools','chart'],['notebooks','My notebooks','book'],['curriculum','Curriculum','layers'],['assistant','Teaching assistant','tutor'],['progress','Teaching history','activity'],['feedback','Feedback and support','tutor'],['settings','Settings','settings']
];
const studios=[['graphing','2D graphing','chart'],['graph3d','3D graphing','cube'],['geometry','Geometry tools','pencil'],['calculators','Calculators','grid'],['simulations','Omni Physics Lab','activity'],['chemstudio','Chemistry bench','lab'],['anatomy','Anatomy explorer','science'],['model-search','3D model search','cube']];
let user=null,store,cleanup,serial=0,online=true,mail=false,previousPage='',sessionExpiresAt=0;
let requireLogin=location.hostname.endsWith('.embarko.app');
const authPages=new Set(['login','register','forgot','verify','reset']);
window.addEventListener('unhandledrejection',e=>{toast(e.reason?.message||'This operation could not be completed.');});
try{
 const state=await api('me','GET',undefined,{timeout:8000});
 ({user,mail,sessionExpiresAt}=state);
 requireLogin ||= state.requireLogin;
 if(user&&!requireLogin)sessionStorage.setItem('offline-user',JSON.stringify(user));
 else sessionStorage.removeItem('offline-user');
}catch{
 online=false;
 if(!requireLogin)user=JSON.parse(sessionStorage.getItem('offline-user')||'null');
 if(user?.role==='student'){user=null;sessionStorage.removeItem('offline-user');}
}
function intendedPage(){
 const saved=sessionStorage.getItem('after-login')||'';
 return /^[a-z0-9-]+(?:\/[a-z0-9_.-]+)?(?:\?[^#]*)?$/i.test(saved)&&!authPages.has(saved.split(/[/?]/)[0])?saved:'overview';
}
function goToLogin(){
 const route=location.hash.slice(1);
 if(route&&!authPages.has(route.split(/[/?]/)[0]))sessionStorage.setItem('after-login',route);
 history.replaceState(null,'','#login');
}
store=workspace(user);await store.init().catch(()=>{});applyAppearance(await store.load('appearance',{local:true}));
const adminNav=['admin','Admin dashboard','settings'];
const hasAdmin=user&&['admin','institution_admin'].includes(user.role);
const nav=([id,name,symbol])=>'<a class="navlink" title="'+esc(name)+'" data-page="'+id+'" href="#'+id+'">'+icon(symbol,18)+esc(name)+'</a>';
document.querySelector('#shell').innerHTML='<aside class="rail" id="navigation" aria-label="Workspace navigation"><a class="brand" href="#overview"><img src="/icon.svg" alt="">OmniBoard</a><div class="navcap">Workspace</div>'+pages.slice(0,4).map(nav).join('')+'<div class="navcap">Studios</div>'+studios.map(nav).join('')+'<div class="navdivider"></div><div class="navcap">Teaching</div>'+pages.slice(4,-1).map(nav).join('')+'<div class="rail-foot">'+(hasAdmin?nav(adminNav):'')+nav(pages.at(-1))+'<div class="rail-user"><span class="avatar">'+(profilePhoto(user)||(user?esc(user.name[0].toUpperCase()):icon('person',17)))+'</span><div><strong>'+esc(user?.name||'Teacher workspace')+'</strong><small>'+esc(user?.role||'On this device')+'</small></div></div></div></aside><div class="shell-main"><header class="topbar"><div class="crumb"><button class="iconbtn menu-toggle" aria-label="Open navigation">'+icon('menu')+'</button><span class="base">Workspace</span><span class="base">/</span><b id="crumb"></b></div><div class="top-actions"><small id="net"></small><button class="searchbtn">'+icon('search',15)+'<span>Search workspace</span><kbd>⌘ K</kbd></button><button class="iconbtn account" aria-label="Account">'+(profilePhoto(user)||icon('person',19))+'</button></div></header><main id="main" tabindex="-1"></main></div>';
const shell=document.querySelector('#shell'),rail=shell.querySelector('.rail');
function net(){shell.querySelector('#net').textContent=!online||!navigator.onLine?'Offline':'';}
net();window.addEventListener('online',()=>{online=true;net();store.flush().catch(e=>toast(e.message));});window.addEventListener('offline',net);
shell.querySelector('.account').onclick=()=>user?location.hash='settings':auth();
const menu=shell.querySelector('.menu-toggle');
const mobile=matchMedia('(max-width:820px)');
menu.setAttribute('aria-controls','navigation');
function syncMenu(){
 const expanded=mobile.matches?rail.classList.contains('open'):!shell.classList.contains('compact');
 menu.setAttribute('aria-expanded',String(expanded));
 menu.setAttribute('aria-label',expanded?'Collapse navigation':'Open navigation');
 rail.inert=mobile.matches&&!expanded;
}
function closeNav(){
 rail.classList.remove('open');
 shell.querySelector('.navshade')?.remove();
 syncMenu();
}
try{shell.classList.toggle('compact',localStorage.getItem('compact-navigation')==='yes');}catch{}
menu.onclick=()=>{
 if(mobile.matches){
  if(rail.classList.contains('open'))return closeNav();
  rail.classList.add('open');
  const bg=document.createElement('div');bg.className='navshade';shell.append(bg);bg.onclick=closeNav;
  syncMenu();rail.querySelector('.active, a').focus();
 }else{
  const compact=shell.classList.toggle('compact');
  try{localStorage.setItem('compact-navigation',compact?'yes':'no');}catch{}
  syncMenu();
 }
};
mobile.addEventListener('change',closeNav);syncMenu();
function heading(title,subtitle,extra=''){return '<div class="heading"><div><h1>'+esc(title)+'</h1>'+(subtitle?'<p>'+esc(subtitle)+'</p>':'')+'</div>'+extra+'</div>';}
function sect(title,html,link='',label=''){return '<section class="section"><div class="sectionhead"><h2>'+esc(title)+'</h2>'+(link?'<a class="textlink" href="#'+link+'">'+esc(label)+icon('chevron',14)+'</a>':'')+'</div>'+html+'</section>';}
const quick=[['calculators','Calculators','Open a calculator','grid'],['simulations','Omni Physics Lab','Explore simulations','activity'],['chemstudio','Chemistry bench','Set up apparatus','lab'],['anatomy','Anatomy explorer','Inspect body systems','science'],['board','Whiteboard','Open a canvas','board'],['labs','Virtual labs','Run an experiment','lab'],['notebooks','My notebooks','Organize your work','book'],['assistant','Teaching assistant','Ask a question','tutor']];
const art={ohm:'circuit',pendulum:'pendulum',spring:'spring',lens:'lens'};
function tile(e){return '<a class="experiment" href="#labs/'+esc(e.id)+'">'+(art[e.id]?'<img src="/art/'+art[e.id]+'.svg" alt="">':'<div class="plate">'+icon(e.subject?.includes('Chem')?'lab':'science',45)+'</div>')+'<div class="expinfo"><div class="eyebrow">'+esc(e.subject)+'</div><h3>'+esc(e.title)+'</h3><p>'+esc(e.description||'Explore the experiment')+'</p></div></a>';}
const recent=async()=>await store.load('activity')||[];
async function track(title,href,type){const log=await recent();await store.save('activity',[{title,href,type,time:Date.now()},...log.filter(x=>x.href!==href)].slice(0,80));}
const sources=async()=>await import('./science.js');
async function listLabs(){const m=await sources();return m.experiments||(await import('./labs.js')).experiments;}
let pendingBoardModel
const noteList=async()=>await store.load('notebooks')||[];
async function overview(body){
 const selected=[
  {id:'build-a-molecule',topic:'Chemistry',title:'Build a Molecule',format:'HTML5'},
  {id:'circuit-construction-kit-dc',topic:'Electricity, Magnets & Circuits',title:'Circuit Construction Kit: DC',format:'HTML5'},
  {id:'wave-interference',topic:'Waves',title:'Wave Interference',format:'HTML5'}
 ];
 body.innerHTML=heading(user?'Welcome back, '+user.name.split(' ')[0]:'Workspace overview',user?.profile?.goals||'Prepare a lesson, open a demonstration or write on the classroom board.','<span class="date">'+icon('calendar',16)+esc(new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}))+'</span>')+
 '<section class="feature molecule-feature"><div class="feature-copy"><div class="eyebrow">3D molecule study</div><h2>Methane · CH₄</h2><p>Rotate the model to inspect the four hydrogen atoms around its carbon centre.</p><a class="btn" href="#simulations/build-a-molecule">'+icon('play',14)+' Build a molecule</a></div><div class="molecule-stage"><canvas tabindex="0" aria-label="Tetrahedral methane molecule. Drag or use arrow keys to rotate."></canvas><button data-reset-model>Reset view</button></div></section>'+
 sect('Workspace tools','<div class="quickgrid">'+quick.map(([id,name,sub,k])=>'<a class="quick" href="#'+id+'"><span class="quickicon">'+icon(k,20)+'</span><span><strong>'+name+'</strong><small>'+sub+'</small></span></a>').join('')+'</div>')+
 sect('Experiment library','<div class="expgrid">'+selected.map(simulationTile).join('')+'</div>','labs','Browse all labs')+
 sect('Recent activity','<div class="pane" data-recent><div class="empty">Loading recent activity…</div></div>','progress','View teaching history');
 void recent().then(history=>{if(body.isConnected)body.querySelector('[data-recent]').innerHTML=history.slice(0,4).map(activityRow).join('')||'<div class="empty">Open a notebook or experiment to start your activity history.</div>';}).catch(()=>{});
 return (await import('./molecule.js')).mountMolecule(body);
}
function simulationTile(sim){
 return '<a class="experiment" href="#simulations/'+esc(sim.id)+'"><img loading="lazy" src="/simulations/'+esc(sim.id)+'.png" alt=""><div class="expinfo"><div class="eyebrow">'+esc(sim.topic)+'</div><h3>'+esc(sim.title)+'</h3><p>'+esc(sim.format)+'</p></div></a>';
}
function activityRow(x){return '<a class="listrow" href="#'+esc(x.href)+'"><span><strong>'+esc(x.title)+'</strong><small>'+esc(x.type)+'</small></span><span class="meta">'+esc(new Date(x.time).toLocaleDateString())+'</span></a>';}
async function notebooks(body){
 const notes=await noteList();body.innerHTML=heading('My notebooks','Keep your diagrams, class notes and whiteboard pages together.','<button class="primary" id="new">'+icon('plus',16)+'New notebook</button>')+'<div class="pane"><h2>Notebooks</h2><label class="field">Find a notebook<input id="find" placeholder="Search by title"></label><div id="noteList"></div></div>';
 const draw=q=>{body.querySelector('#noteList').innerHTML=notes.filter(n=>n.title.toLowerCase().includes(q.toLowerCase())).map(n=>'<div class="listrow"><a href="#board/'+esc(n.id)+'"><strong>'+esc(n.title)+'</strong><small>Open notebook</small></a><button data-edit="'+esc(n.id)+'">Manage</button></div>').join('')||'<p class="empty">No matching notebooks. Create one to start writing.</p>';};draw('');body.querySelector('#find').oninput=e=>draw(e.target.value);
 body.querySelector('#new').onclick=()=>newNote();
 body.querySelector('#noteList').onclick=e=>{const id=e.target.closest('[data-edit]')?.dataset.edit;if(!id)return;const n=notes.find(v=>v.id===id),d=dialog('Manage notebook','<form>'+field('Notebook title','title','text',n.title,'required maxlength="90"')+'<button>Rename</button></form><div class="row section"><button id="copy">Duplicate</button><button id="remove">Delete notebook</button></div>');bindForm(d.querySelector('form'),async b=>{n.title=b.title.trim();await store.save('notebooks',notes);d.close();render();});d.querySelector('#copy').onclick=async()=>{const copy=workspaceId();await store.save('board-'+copy,await store.load('board-'+id));await store.save('notebooks',[...notes,{id:copy,title:n.title+' (copy)'}]);d.close();render();};d.querySelector('#remove').onclick=()=>{const confirm=dialog('Delete '+n.title+'?','<p>All pages in this notebook will be removed.</p><button id="yes">Delete notebook</button>');confirm.querySelector('#yes').onclick=async()=>{await store.save('notebooks',notes.filter(v=>v.id!==id));await store.save('board-'+id,null);confirm.close();render();};};};
}
function newNote(){const d=dialog('New notebook','<form>'+field('Notebook title','title','text','','required maxlength="90" autofocus')+'<button class="primary">Create notebook</button></form>');bindForm(d.querySelector('form'),async b=>{const id=workspaceId();await store.save('notebooks',[...await noteList(),{id,title:b.title.trim()}]);d.close();location.hash='board/'+id;});}
async function search(){
 const d=dialog('Search workspace','<label class="field">Find a tool, experiment or notebook<input id="query" type="search" placeholder="Try circuits, anatomy or a notebook title" autofocus></label><div id="results"></div>');
 const input=d.querySelector('#query'),results=d.querySelector('#results');
 const items=[...pages,...studios].map(([id,title,symbol])=>({id,title,symbol,group:'Workspace'}));
 const show=()=>{
  const tokens=input.value.trim().toLowerCase().split(/\s+/);
  const matches=items.filter(r=>tokens.every(t=>(r.title+' '+(r.tags||'')).toLowerCase().includes(t))).slice(0,18);
  results.innerHTML=matches.map(r=>'<a class="search-result" href="#'+esc(r.id)+'">'+icon(r.symbol,18)+'<span><strong>'+esc(r.title)+'</strong><small>'+esc(r.group)+'</small></span>'+icon('arrow',15)+'</a>').join('')||'<p class="empty">No matches. Try a subject or tool name.</p>';
 };
 input.oninput=show;results.onclick=e=>{if(e.target.closest('a'))d.close();};
 const key=e=>{
  const links=[...results.querySelectorAll('a')],i=links.indexOf(document.activeElement);
  if(e.key==='Enter'&&document.activeElement===input&&links.length){e.preventDefault();links[0].click();}
  if(['ArrowDown','ArrowUp'].includes(e.key)&&links.length){
   e.preventDefault();(e.key==='ArrowDown'?links[(i+1)%links.length]:i<=0?input:links[i-1]).focus();
  }
 };
 d.addEventListener('keydown',key);d.addEventListener('close',()=>d.removeEventListener('keydown',key),{once:true});
 show();input.focus();
 const [notes,library]=await Promise.all([noteList(),fetch('/simulations/library.json').then(r=>r.json()).catch(()=>[])]);
 items.push(
 ...notes.map(n=>({id:'board/'+n.id,title:n.title,symbol:'book',group:'Notebook'})),
 ...library.map(e=>({id:'simulations/'+e.id,title:e.title,symbol:'activity',group:'Omni Physics Lab',tags:e.subjects.join(' ')})));
 show();
}
shell.querySelector('.searchbtn').onclick=search;
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();search();}
 if(e.key==='Escape'&&rail.classList.contains('open')){closeNav();menu.focus();}
});
async function tutor(body){
 const [{projectAnswer},library]=await Promise.all([import('./project-tutor.js'),fetch('/simulations/library.json').then(r=>r.json())]);
 body.innerHTML='<section class="pane"><h2>OmniBoard tutor</h2><p>Ask about a tool, a lab or a syllabus in your workspace.</p><div class="row" data-prompts></div><div data-history aria-live="polite"></div><form><label class="field">Your question<input required maxlength="1000" placeholder="How do I measure an angle?"></label><button class="primary">Ask tutor</button></form></section>';
 const form=body.querySelector('form'),history=body.querySelector('[data-history]');
 async function answer(question){
  let r=projectAnswer(question,library);
  if(!r.route)try{const ranked=await api('project-guide','POST',{question});if(ranked.route)r=projectAnswer(ranked.title,library);}catch{}
  const entry=document.createElement('article');entry.className='section';
  entry.innerHTML='<strong>'+esc(question)+'</strong><p class="message">'+esc(r.answer)+'</p>'+(r.route?'<a class="textlink" href="#'+esc(r.route)+'">Open '+esc(r.title)+'</a>':'');history.append(entry);form.reset();
 }
 form.onsubmit=e=>{e.preventDefault();const question=form.querySelector('input').value.trim();if(question)answer(question);};
 for(const prompt of ['How do I pour a liquid?','Where is the AKTU syllabus?','How do I graph a function?']){
  const btn=document.createElement('button');btn.textContent=prompt;btn.onclick=()=>answer(prompt);body.querySelector('[data-prompts]').append(btn);
 }
}
async function curriculum(body,id='cbse'){
 const sections={cbse:['CBSE · 2026–27','curriculum'],aktu:['AKTU','aktu'],up:['UP Board','up-board'],boards:['Other school boards','institutions'],universities:['Other universities','institutions']};
 const [name,source]=sections[id]||sections.cbse;
 const data=await (await fetch('/'+source+'.json')).json();
 if(id==='aktu'){
  const available=new Set(data.map(r=>r.file).filter(Boolean));
  const subjects=await (await fetch('/aktu-subjects.json')).json();
  data.push(...subjects.filter(r=>available.has(r.file.split('#')[0])));
 }
 const kind=id==='boards'?'Boards':id==='universities'?'Universities':null;
 const rows=kind?data.filter(r=>r.kind===kind):data;
 const tabs=Object.entries(sections).map(([key,[label]])=>'<a class="btn" '+(key===id?'aria-current="page"':'')+' href="#curriculum/'+key+'">'+esc(label)+'</a>').join('');
 body.innerHTML='<nav class="curriculum-tabs" aria-label="Curriculum collections">'+tabs+'</nav><section class="pane"><h2>'+esc(name)+'</h2><div class="tools section"><label class="field">'+(kind?'Institution':id==='aktu'?'Academic session':'Class')+'<select id="level"><option value="">All</option></select></label><label class="field">Section<select id="group"><option value="">All sections</option></select></label><label class="field">Find a subject<input type="search" placeholder="Subject or document"></label></div><div id="matches"></div></section>';
 const level=body.querySelector('#level'),group=body.querySelector('#group'),query=body.querySelector('input');
 for(const value of new Set(rows.map(r=>r.level)))level.add(new Option(value,value));
 function show(){
  const text=query.value.trim().toLowerCase();
  const found=rows.filter(r=>(!level.value||r.level===level.value)&&(!group.value||r.subject===group.value)&&(r.title+' '+r.subject+' '+r.level).toLowerCase().includes(text));
  body.querySelector('#matches').innerHTML='<p class="meta" role="status">'+found.length+' entries</p>'+found.map(r=>'<div class="listrow"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.level)+' · '+esc(r.subject)+'</small></div>'+(r.file?'<button data-pdf="'+esc(r.file)+'">Open PDF</button>':'<small>Offline file unavailable</small>')+'</div>').join('');
 }
 function updateGroups(){
  const old=group.value;group.length=1;
  for(const value of new Set(rows.filter(r=>!level.value||r.level===level.value).map(r=>r.subject)))group.add(new Option(value,value));
  group.value=old;if(group.selectedIndex<0)group.selectedIndex=0;show();
 }
 body.querySelector('#matches').onclick=async e=>{const button=e.target.closest('[data-pdf]');if(button)(await import('./syllabus-reader.js')).openSyllabus(button.dataset.pdf,button.parentElement.querySelector('strong').textContent);};
 level.onchange=updateGroups;group.onchange=show;query.oninput=show;updateGroups();
}
async function progress(body){await Promise.all(['lab-','chembench-'].map(scope=>store.sync(scope).catch(()=>{})));const history=await recent(),notes=await noteList(),labs=[...store.entries('lab-'),...store.entries('chembench-')].filter(([,value])=>value);body.innerHTML='<div class="quickgrid">'+[[notes.length,'Notebooks'],[labs.length,'Saved lab setups'],[history.filter(e=>e.type==='Experiment').length,'Experiments opened']].map(([n,t])=>'<div class="pane"><div class="stats">'+n+'</div><span class="meta">'+t+'</span></div>').join('')+'</div>'+sect('Activity history','<div class="pane">'+(history.map(activityRow).join('')||'<p class="empty">Your saved activity appears here as you work.</p>')+'</div>');}
async function leaveSession(preserveDestination=false){
 if(!user)return;
 store.close();user=null;sessionExpiresAt=0;
 sessionStorage.removeItem('offline-user');
 if(preserveDestination)goToLogin();
 else{
  sessionStorage.removeItem('after-login');
  history.replaceState(null,'','#login');
 }
 store=workspace(null);
 await store.init().catch(()=>{});
 applyAppearance(await store.load('appearance',{local:true}));
 await render();
}
async function render(){
 const seq=++serial;
 if(typeof cleanup==='function'){cleanup();cleanup=null;}
 closeNav();
 const requested=location.hash.slice(1).split(/[/?]/)[0];
 if(requireLogin&&!user&&!authPages.has(requested))goToLogin();
 if(requireLogin&&user&&authPages.has(requested)&&['login','register'].includes(requested))
  history.replaceState(null,'','#'+intendedPage());
 const hash=location.hash.slice(1)||(user||!online||localStorage.getItem('omniboard-guest')==='yes'?'overview':'login'),[path,query]=hash.split('?'),[rawPage,id]=path.split('/'),page=rawPage==='math3d'?'graph3d':rawPage,label=[...pages,...studios,adminNav].find(p=>p[0]===page)?.[1]||'Account';
 shell.classList.toggle('auth-route',authPages.has(page));
 shell.querySelectorAll('.navlink').forEach(el=>{el.classList.toggle('active',el.dataset.page===page);if(el.dataset.page===page)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 shell.querySelector('#crumb').textContent=label;document.title=label+' · OmniBoard';const main=shell.querySelector('main');const region=document.createElement('div');main.replaceChildren(region);window.scrollTo(0,0);const sub=(msg='')=>{region.innerHTML=heading(label,msg);const c=document.createElement('div');region.append(c);return c;};
 let result;
 try{switch(page){
 case 'overview':result=await overview(region);break;
 case 'notebooks':await notebooks(region);break;
 case 'board':{let notes=await noteList(),n=id?notes.find(x=>x.id===id):notes[0];if(id&&!n)throw Error('Notebook not found.');if(!n){n={id:workspaceId(),title:'Untitled notebook'};await store.save('notebooks',[n]);}if(!id){location.replace('#board/'+n.id);return;}
 region.className='teaching-view';region.innerHTML='<header class="lesson-heading"><a href="#overview" aria-label="Back to workspace"><img src="/icon.svg" alt="">OmniBoard</a><span>'+esc(n.title)+'</span><a href="#notebooks">My notebooks</a></header>';const boardSearch=document.createElement('button');boardSearch.className='board-search';boardSearch.setAttribute('aria-label','Search workspace');boardSearch.innerHTML=icon('search',16);boardSearch.onclick=search;region.querySelector('.lesson-heading').append(boardSearch);const canvas=document.createElement('div');region.append(canvas);await track(n.title,'board/'+n.id,'Notebook');const initialModel=pendingBoardModel?.board===n.id?pendingBoardModel.model:null;if(initialModel)pendingBoardModel=null;result=await (await import('./board.js?model=2')).mountBoard(canvas,{key:'board-'+n.id,save:store.save,load:store.load,initialModel,offlineOwner:user?.id||'guest'});break;}
 case 'simulations':document.title='Omni Physics Lab · OmniBoard';shell.querySelector('#crumb').textContent='Omni Physics Lab';await (await import('./phet-library.js')).mountSimLibrary(region,id,store);break;
 case 'customize':document.title='Customize simulations · OmniBoard';shell.querySelector('#crumb').textContent='Customize simulations';result=await (await import('./simulation-studio.js')).simulationStudio(region,id,store);break;
 case 'model-search':result=(await import('./model-search.js?board=2')).mountModelSearch(region,{insertModel:async model=>{
  const notes=await noteList();
  if(!region.isConnected)return;
  let board=notes.find(n=>'board/'+n.id===previousPage)||notes[0];
  if(!board){board={id:workspaceId(),title:'3D models'};await store.save('notebooks',[board]);}
  if(!region.isConnected)return;
  pendingBoardModel={board:board.id,model};location.hash='board/'+board.id;
 }});break;
 case 'anatomy':document.title='Anatomy explorer · OmniBoard';shell.querySelector('#crumb').textContent='Anatomy explorer';result=await (await import('./anatomy.js')).mountAnatomy(region,id,store);break;
 case 'structures':document.title='Molecular structures · OmniBoard';shell.querySelector('#crumb').textContent='Molecular structures';(await import('./structure-viewer.js')).mountStructures(region);break;
 case 'chemstudio':document.title='Chemistry laboratory · OmniBoard';shell.querySelector('#crumb').textContent='Chemistry laboratory';result=await (await import('./chem-bench.js')).mountChemBench(region,store,id);break;
 case 'labs':{if(id){const experiments=await listLabs();const ex=experiments.find(x=>x.id===id);if(!ex)throw Error('Experiment not found.');await track(ex.title,'labs/'+id,'Experiment');region.innerHTML='<a class="textlink" href="#labs">‹ Experiment library</a>';const c=document.createElement('div');region.append(c);result=await (await import('./labs.js')).mountLab(c,{id,save:store.save,load:store.load});}
 else{
  region.innerHTML=heading('Virtual laboratories','Choose a subject to find an experiment.','<div class="row"><a class="btn" href="#anatomy">3D anatomy</a><a class="btn primary" href="#chemstudio">Chemistry bench</a></div>')+'<div class="pills"></div><div class="expgrid"></div>';
  const catalog=await (await fetch('/simulations/library.json')).json();
  const pills=region.querySelector('.pills'),grid=region.querySelector('.expgrid');
  for(const subject of ['All subjects','Physics','Chemistry','Biology','Math & Statistics','Earth & Space']){
   const button=document.createElement('button');button.textContent=subject;pills.append(button);
   button.onclick=()=>{for(const el of pills.children)el.setAttribute('aria-pressed',String(el===button));grid.innerHTML=catalog.filter(sim=>subject==='All subjects'||sim.subjects.includes(subject)).map(simulationTile).join('');};
  }
  pills.firstChild.click();
 }break;}
 case 'models':location.replace('#labs');return;
 case 'graph3d':result=await (await import('./studio-player.js')).mountStudio(region,page,store,{graphEngine:['desmos','math3d'].includes(id)?id:'omni'});break;
 case 'graphing':case 'geometry':result=await (await import('./studio-player.js')).mountStudio(region,page,store,{graphEngine:['desmos','math3d'].includes(id)?id:'omni'});break;
 case 'calculators':result=await (await import('./calculators.js')).mountCalculators(region,id,store);break;
 case 'math':(await import('./math-teaching.js')).mountMathTeaching(region);break;
 case 'classrooms':location.replace('#notebooks');return;
 case 'assistant':await tutor(sub());break;
 case 'login':case 'register':case 'forgot':accountPage(region,page,mail,{requireLogin,destination:intendedPage()});break;
 case 'feedback':await mountFeedback(region,user,previousPage);break;
 case 'settings':await settings(sub(),{user,store,mail,signOut:leaveSession});break;
 case 'admin':
  if(!user||!hasAdmin)throw Error('This page is available to OmniBoard administrators.');
  await (await import('./admin.js')).adminPanel(sub('Review accounts and manage institution access.'),user);
  break;
 case 'progress':await progress(sub());break;
 case 'curriculum':await curriculum(sub(),id);break;
 case 'reset':case 'verify':accountToken(sub(),page,new URLSearchParams(query).get('token'));break;
 default:throw Error('Page not found.');
 }if(seq===serial)cleanup=result;else if(typeof result==='function')result();
 }catch(e){region.innerHTML='<section class="pane"><h2>Unable to open this workspace</h2><p>'+esc(e.message)+'</p><a href="#overview" class="btn">Back to overview</a></section>';console.error(e);}
}
window.addEventListener('hashchange',event=>{
 const previous=new URL(event.oldURL).hash.slice(1).split('?')[0];
 if(previous&&!['feedback','login','register','forgot','reset','verify'].includes(previous.split('/')[0]))previousPage=previous;
 render();
});
if(!location.hash&&online&&!user&&localStorage.getItem('omniboard-guest')!=='yes')history.replaceState(null,'','#login');
await render();
if(user){
 const activeStore=store;
 void activeStore.load('appearance').then(prefs=>{if(store===activeStore)applyAppearance(prefs);});
 void activeStore.flush().catch(()=>{});
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
if(requireLogin&&user){
 let confirming=false;
 async function confirmSession(){
  if(confirming||!user)return;
  confirming=true;
  try{
   const state=await api('me','GET',undefined,{timeout:8000});
   if(!user)return;
   if(state.user?.id===user.id){sessionExpiresAt=state.sessionExpiresAt;return;}
  }catch{if(Date.now()<sessionExpiresAt)return;}
  finally{confirming=false;}
  await leaveSession(true);
 }
 window.addEventListener('pageshow',event=>{if(event.persisted)confirmSession();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)confirmSession();});
 window.setInterval(()=>{if(!document.hidden)confirmSession();},60000);
}
const tiltMotion=matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');
shell.addEventListener('pointermove',event=>{
 if(!tiltMotion.matches)return;
 const card=event.target.closest('.experiment,.quick,.sim-results>a');
 if(!card)return;
 const box=card.getBoundingClientRect();
 card.style.setProperty('--tilt-y',(5*((event.clientX-box.left)/box.width-.5))+'deg');
 card.style.setProperty('--tilt-x',(5*(.5-(event.clientY-box.top)/box.height))+'deg');
});
