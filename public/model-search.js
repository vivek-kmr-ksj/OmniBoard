import {api,esc,icon} from './ui.js';
import {createModelFrame} from './model-embed.js';

const examples=['CNC machine','Industrial robot','Lathe','Jet engine'];

export function mountModelSearch(host,{backToBoard,insertModel}={}){
 host.className='model-search';
 host.innerHTML='<header class="heading"><div><h1>3D model search</h1><p>Find public models and open them inside OmniBoard.</p></div>'+(backToBoard?'<button type="button" data-board-back>Back to whiteboard</button>':'')+'</header>'+
  '<form class="pane model-search-form"><label class="field">Search 3D models<input type="search" name="query" required maxlength="120" placeholder="e.g. CNC machine, human heart, solar system"></label>'+
  '<button class="primary">'+icon('search',17)+'Search</button></form>'+
  '<div class="row model-search-examples" aria-label="Example searches">'+examples.map(value=>'<button type="button" data-example="'+value+'">'+value+'</button>').join('')+'</div>'+
  '<p class="meta">Public catalog provided by Sketchfab · Internet required</p><p role="status" class="model-search-status"></p>'+
  '<div class="model-search-grid" aria-label="Model results"></div><button type="button" data-more hidden>Load more models</button>'+
  '<dialog class="model-viewer" aria-labelledby="model-view-title"><div class="model-viewer-workspace"><header><div><h2 id="model-view-title"></h2><p class="meta"></p></div><div class="model-viewer-actions">'+(insertModel?'<button class="primary" type="button" data-insert-model>Insert on Whiteboard</button>':'')+'<button type="button" data-fullscreen>Fullscreen</button><button type="button" data-close>Back to results</button></div><p role="status" data-insert-status hidden></p></header><div data-frame></div></div></dialog>';

 const form=host.querySelector('form'),input=form.elements.query,grid=host.querySelector('.model-search-grid');
 const status=host.querySelector('[role=status]'),more=host.querySelector('[data-more]');
 const viewer=host.querySelector('dialog'),frame=viewer.querySelector('[data-frame]');
 const workspace=viewer.firstElementChild,fullscreen=viewer.querySelector('[data-fullscreen]');
 if(backToBoard)host.querySelector('[data-board-back]').onclick=backToBoard;
 function expanded(active){
  viewer.toggleAttribute('data-expanded',active);
  fullscreen.textContent=active?'Exit fullscreen':'Fullscreen';
  fullscreen.setAttribute('aria-pressed',String(active));
 }
 expanded(false);
 async function exitFullscreen(){
  if(document.fullscreenElement===workspace)await document.exitFullscreen().catch(()=>{});
  ownsFullscreen=false;expanded(false);
 }
 function fullscreenChanged(){
  if(viewer.hasAttribute('data-expanded')&&ownsFullscreen&&document.fullscreenElement!==workspace){
   ownsFullscreen=false;expanded(false);
  }
 }
 let ownsFullscreen=false;
 document.addEventListener('fullscreenchange',fullscreenChanged);
 fullscreen.onclick=async()=>{
  if(viewer.hasAttribute('data-expanded')){await exitFullscreen();return;}
  expanded(true);
  if(document.fullscreenElement||!workspace.requestFullscreen)return;
  try{
   await workspace.requestFullscreen();
   ownsFullscreen=true;
   if(!viewer.open)await exitFullscreen();
  }catch{}
 };
 let revision=0,query='',cursor=null,disposed=false,loading=false;
 const shown=new Set();

 function draw(model){
  if(shown.has(model.id))return;
  shown.add(model.id);
  const card=document.createElement('button');
  card.type='button';card.className='model-search-card';
  const title=document.createElement('span');
  title.innerHTML='<strong>'+esc(model.name)+'</strong>'+(model.creator?'<small>By '+esc(model.creator)+'</small>':'');
  const media=document.createElement('span');media.className='model-search-cover';media.innerHTML=icon('cube',32);
  if(model.thumbnail){
   const picture=document.createElement('img');picture.src=model.thumbnail;picture.alt='';picture.loading='lazy';
   picture.referrerPolicy='no-referrer';picture.onerror=()=>picture.remove();media.append(picture);
  }
  card.append(media,title);card.onclick=()=>{card.focus();openModel(model);};grid.append(card);
 }

 function openModel(model){
  viewer.querySelector('h2').textContent=model.name;
  viewer.querySelector('p').textContent=model.creator?'By '+model.creator+' · Sketchfab':'Sketchfab';
  frame.replaceChildren(createModelFrame(model.id,model.name));
  const insert=viewer.querySelector('[data-insert-model]'),result=viewer.querySelector('[data-insert-status]');
  result.hidden=true;
  if(insert){
   insert.disabled=false;
   insert.onclick=async()=>{
    insert.disabled=true;
    try{
     await insertModel(model);
     if(viewer.open)viewer.close();
    }catch(error){
     result.textContent=error.message||'Could not insert this model.';
     result.hidden=false;
     insert.disabled=false;
    }
   };
  }
  viewer.showModal();
 }
 viewer.querySelector('[data-close]').onclick=()=>viewer.close();
 viewer.onclose=()=>{void exitFullscreen();frame.replaceChildren();};

 async function search(append=false){
  const value=input.value.trim();
  if(append?(!cursor||loading):!value)return;
  const seq=++revision;
  if(!append){query=value;cursor=null;shown.clear();grid.replaceChildren();}
  loading=true;more.disabled=true;grid.setAttribute('aria-busy','true');
  status.textContent=append?'Loading more models…':'Searching public 3D models…';
  try{
   const params=new URLSearchParams({q:query});
   if(append)params.set('cursor',cursor);
   const result=await api('model-search?'+params,'GET',undefined,{timeout:13000});
   if(disposed||seq!==revision)return;
   result.models.forEach(draw);
   cursor=result.next;
   status.textContent=shown.size?shown.size+' models shown for “'+query+'”.':'No models found for “'+query+'”. Try a different search.';
  }catch(error){
   if(!disposed&&seq===revision)status.textContent=!navigator.onLine?'Connect to the internet to search for 3D models.':
    (error.status===503?error.message:'Search is unavailable right now. Try again.');
  }finally{
   if(!disposed&&seq===revision){loading=false;more.disabled=false;more.hidden=!cursor;grid.removeAttribute('aria-busy');}
  }
 }
 form.onsubmit=event=>{event.preventDefault();void search();};
 more.onclick=()=>void search(true);
 for(const example of host.querySelectorAll('[data-example]'))example.onclick=()=>{input.value=example.dataset.example;void search();};
 return ()=>{
  disposed=true;revision++;
  document.removeEventListener('fullscreenchange',fullscreenChanged);
  if(viewer.open)viewer.close();
  void exitFullscreen();
  frame.replaceChildren();
 };
}


export function boardModelSearch(root,insertModel){
 let browser,unmount;
 return {
  open(){
   if(!browser){
    browser=document.createElement('dialog');
    browser.className='board-model-search';
    browser.setAttribute('aria-label','3D model search on whiteboard');
    const host=document.createElement('div');
    browser.append(host);
    root.append(browser);
    unmount=mountModelSearch(host,{backToBoard:()=>browser.close(),insertModel:model=>{insertModel(model);browser.close();}});
   }
   if(!browser.open)browser.showModal();
   browser.querySelector('input[type=search]').focus();
  },
  dispose(){unmount?.();if(browser?.open)browser.close();browser?.remove();}
 };
}
