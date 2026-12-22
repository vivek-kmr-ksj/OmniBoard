import {graphImage} from './graph-image.js'
import {mountStudio} from './studio-player.js'
import {mountMath} from './math.js'
import {calculators,mountCalculators} from './calculators.js'

export function boardMathTools(root,store,insertImage){
  const dialog=document.createElement('dialog')
  dialog.className='ob-math-tools'
  dialog.setAttribute('aria-label','OmniBoard maths tools')
  dialog.innerHTML='<div class="ob-math-workspace"><header><img src="/icon.svg" alt="" width="32" height="32"><strong>OmniBoard Maths</strong><select aria-label="Maths tool"></select><button type="button" data-insert>Insert geometry on board</button><button type="button" data-expand>Fullscreen</button><button type="button" data-close>Back to board</button></header><p data-export-feedback role="status" hidden></p></div>'
  const workspace=dialog.firstElementChild
  const select=dialog.querySelector('select'),panes=new Map(),cleanups=[]
  let disposed=false
  const choices=[['geometry','Geometry tools'],['graphing','2D graphing'],['graph3d','3D graphing'],['worksheet','Graph and matrix worksheet'],...calculators.filter(([id])=>id!=='graphing')]
  choices.forEach(([id,title])=>select.add(new Option(title,id)))
  const insert=dialog.querySelector('[data-insert]'),feedback=dialog.querySelector('[data-export-feedback]')
  insert.onclick=async()=>{
    feedback.hidden=true
    if(['graphing','graph3d'].includes(select.value)){
      try{
        const blob=await graphImage(panes.get(select.value))
        if(await insertImage(new File([blob],'Graph.png',{type:'image/png'}),false))dialog.close()
      }catch(e){feedback.hidden=false;feedback.textContent=e.message}
      return
    }
    panes.get('geometry')?.querySelector('iframe')?.contentWindow.postMessage({type:'omniGeometrySnapshot'},'*')}
  async function receive(event){
    const frame=panes.get('geometry')?.querySelector('iframe')
    if(!dialog.open||select.value!=='geometry'||!frame||event.source!==frame.contentWindow||event.origin!=='null'||!['omniGeometryPng','omniGeometryEmpty'].includes(event.data?.type))return
    if(event.data.type==='omniGeometryEmpty'){feedback.hidden=false;feedback.textContent='Draw something in Geometry tools before inserting it.';return}
    const blob=event.data.blob
    if(!(blob instanceof Blob)||blob.type!=='image/png')return
    if(await insertImage(new File([blob],'Geometry.png',{type:blob.type}))&&dialog.open)dialog.close()
  }
  window.addEventListener('message',receive)
  const expand=dialog.querySelector('[data-expand]')
  let ownsFullscreen=false
  async function toggleFullscreen(){
    const active=dialog.toggleAttribute('data-expanded')
    expand.textContent=active?'Exit fullscreen':'Fullscreen'
    if(active&&!document.fullscreenElement&&workspace.requestFullscreen){
      try{await workspace.requestFullscreen();ownsFullscreen=true}catch{}
    }else if(!active&&ownsFullscreen){
      ownsFullscreen=false
      await document.exitFullscreen().catch(()=>{})
    }
  }
  function syncFullscreen(){
    if(ownsFullscreen&&document.fullscreenElement!==workspace){
      ownsFullscreen=false;dialog.removeAttribute('data-expanded');expand.textContent='Fullscreen'
    }
  }
  expand.onclick=toggleFullscreen
  document.addEventListener('fullscreenchange',syncFullscreen)
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{
    if(dialog.open)return
    ownsFullscreen=false
    if(document.fullscreenElement===workspace)void document.exitFullscreen().catch(()=>{})
    dialog.removeAttribute('data-expanded');expand.textContent='Fullscreen'
  })
  async function show(){
    const id=select.value
    insert.hidden=!['geometry','graphing','graph3d'].includes(id)
    insert.textContent=id==='geometry'?'Insert geometry on board':'Insert graph on board'
    for(const [key,pane] of panes)pane.hidden=key!==id
    if(panes.has(id))return
    const pane=document.createElement('section')
    panes.set(id,pane);workspace.append(pane)
    try{
      if(id==='geometry'||id==='graphing'||id==='graph3d'){
        const stop=await mountStudio(pane,id,store)
        if(disposed)stop();else cleanups.push(stop)
      }else if(id==='worksheet')mountMath(pane)
      else{
        const stop=await mountCalculators(pane,id,store,{embedded:true})
        if(stop){if(disposed)stop();else cleanups.push(stop)}
      }
    }catch(error){pane.textContent='Could not open this tool. '+error.message;panes.delete(id);pane.onclick=()=>{pane.remove();show()}}
  }
  select.onchange=show
  return {
    open(){if(!dialog.isConnected)root.append(dialog);dialog.showModal();show()},
    dispose(){disposed=true;document.removeEventListener('fullscreenchange',syncFullscreen);window.removeEventListener('message',receive);for(const stop of cleanups)stop();dialog.remove()}
  }
}
