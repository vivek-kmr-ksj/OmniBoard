import {icon} from './ui.js'

export function fullscreenControl(container,button){
 let expanded=false
 const update=()=>{const active=expanded||document.fullscreenElement===container;button.setAttribute('aria-pressed',String(active));button.lastElementChild.textContent=active?'Exit full screen':'Full screen'}
 const exit=()=>{expanded=false;container.classList.remove('viewer-expanded');update()}
 const escape=e=>{if(e.key==='Escape'&&expanded)exit()}
 button.onclick=async()=>{
  if(expanded){exit();return}
  if(document.fullscreenElement===container){await document.exitFullscreen();return}
  try{
   if(!container.requestFullscreen)throw Error()
   await container.requestFullscreen()
  }catch{expanded=true;container.classList.add('viewer-expanded')}
  update()
 }
 document.addEventListener('fullscreenchange',update)
 document.addEventListener('keydown',escape)
 return ()=>{exit();if(document.fullscreenElement===container)document.exitFullscreen().catch(()=>{});document.removeEventListener('fullscreenchange',update);document.removeEventListener('keydown',escape)}
}

export const fullscreenButton='<button type="button" data-view-fullscreen aria-pressed="false">'+icon('expand',17)+'<span>Full screen</span></button>'

const buttons=[['left','Rotate left','rotate'],['right','Rotate right','rotate'],['up','View from above','arrowUp'],['down','View from below','arrowDown'],['out','Zoom out','minus'],['in','Zoom in','plus'],['reset','Reset view','reset']]
export const anatomyControls='<div class="atlas-camera view-tools" role="group" aria-label="3D view controls">'+
 '<button type="button" data-view-pan aria-pressed="false">'+icon('move',17)+'<span>Pan</span></button>'+
 buttons.map(([action,label,symbol])=>'<button type="button" data-view-action="'+action+'">'+icon(symbol,17)+'<span>'+label+'</span></button>').join('')+fullscreenButton+
 '<small data-view-hint>Drag to rotate. Use Pan to move a zoomed model.</small></div>'

export function bindAnatomyControls(stage,viewer){
 const pan=stage.querySelector('[data-view-pan]')
 const hint=stage.querySelector('[data-view-hint]')
 pan.onclick=()=>{
  const active=pan.getAttribute('aria-pressed')!=='true'
  pan.setAttribute('aria-pressed',String(active))
  viewer.setPan(active)
  hint.textContent=active?'Drag or use arrow keys to pan.':'Drag to rotate. Use Pan to move a zoomed model.'
 }
 for(const button of stage.querySelectorAll('[data-view-action]'))button.onclick=()=>{
  viewer.adjust(button.dataset.viewAction)
  if(button.dataset.viewAction==='reset'&&pan.getAttribute('aria-pressed')==='true')pan.click()
 }
 return fullscreenControl(stage.closest('.atlas-layout'),stage.querySelector('[data-view-fullscreen]'))
}
