import {mountStudio} from './studio-player.js'
import {mountMath} from './math.js'
import {calculators} from './calculators.js'

export function boardMathTools(root,store,insertImage){
  const dialog=document.createElement('dialog')
  dialog.className='ob-math-tools'
  dialog.setAttribute('aria-label','OmniBoard maths tools')
  dialog.innerHTML='<header><img src="/icon.svg" alt="" width="32" height="32"><strong>OmniBoard Maths</strong><select aria-label="Maths tool"></select><button type="button" data-insert>Insert geometry on board</button><button type="button" data-close>Back to board</button></header>'
  const select=dialog.querySelector('select'),panes=new Map(),cleanups=[]
  let disposed=false
  const choices=[['geometry','Geometry tools'],['graphing','2D graphing'],['graph3d','3D graphing'],['worksheet','Graph and matrix worksheet'],...calculators.filter(([id])=>id!=='graphing')]
  choices.forEach(([id,title])=>select.add(new Option(title,id)))
  const insert=dialog.querySelector('[data-insert]')
  insert.onclick=()=>panes.get('geometry')?.querySelector('iframe')?.contentWindow.postMessage({type:'omniGeometrySnapshot'},'*')
  async function receive(event){
    const frame=panes.get('geometry')?.querySelector('iframe')
    if(!dialog.open||select.value!=='geometry'||!frame||event.source!==frame.contentWindow||event.origin!=='null'||event.data?.type!=='omniGeometryPng')return
    const blob=event.data.blob
    if(!(blob instanceof Blob)||blob.type!=='image/png')return
    await insertImage(new File([blob],'Geometry.png',{type:blob.type}))
    if(dialog.open)dialog.close()
  }
  window.addEventListener('message',receive)
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  async function show(){
    const id=select.value
    insert.hidden=id!=='geometry'
    for(const [key,pane] of panes)pane.hidden=key!==id
    if(panes.has(id))return
    const pane=document.createElement('section')
    panes.set(id,pane);dialog.append(pane)
    try{
      if(id==='geometry'||id==='graphing'||id==='graph3d'){
        const stop=await mountStudio(pane,id,store)
        if(disposed)stop();else cleanups.push(stop)
      }else if(id==='worksheet')mountMath(pane)
      else{
        const frame=document.createElement('iframe')
        frame.title=select.selectedOptions[0].text
        frame.setAttribute('sandbox','allow-scripts')
        frame.src='/simulations/calc-'+id+'.html'
        pane.append(frame)
      }
    }catch(error){pane.textContent='Could not open this tool. '+error.message;panes.delete(id);pane.onclick=()=>{pane.remove();show()}}
  }
  select.onchange=show
  return {
    open(){if(!dialog.isConnected)root.append(dialog);dialog.showModal();show()},
    dispose(){disposed=true;window.removeEventListener('message',receive);for(const stop of cleanups)stop();dialog.remove()}
  }
}
