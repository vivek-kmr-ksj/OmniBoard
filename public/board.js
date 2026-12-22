import {loadOfflineViewer,offlineViewerSource,readOfflineModel,saveOfflineModel} from './offline-model.js';
import {offlinePageFile} from './board-offline-page.js'
import {createModelFrame,isModelId} from './model-embed.js'
import {boardModelSearch} from './model-search.js?board=2'
import {boardMathTools} from './board-math-tools.js'
import {subjects} from './subject-tools.js'
import {recognize} from './smart-ink.js'
import {geometryMasks} from './board-geometry-colors.js'
import {prepareOfflineInk,recognizeOfflineInk,supportsOfflineInk} from './board-offline-ink.js'
import {handwritingRecognizer,teachWriting,writingLanguages} from './board-handwriting.js'
import {diagramObjects} from './diagrams.js'
import {toolArt} from './tool-icons.js'
import {teachingTools} from './teaching-tools.js'
import {arrange} from './board-layout.js'
import {api,dialog,icon} from './ui.js'
import { bounds, copy, eraseInk, inkHit, resizeAnchor, resizeFactors, resizeObject, rotateObject, rotatePoint, newNotebook, newPage, pageColors, pens, shapes, uid, validNotebook, worldBounds } from './board-model.js'
import { instrument, pageSVG, paper, renderObject, updatePen, selectionOutline, svg, updateModelNode } from './board-render.js?model=2'

const styles = new URL('./board.css',import.meta.url).href
if (!Array.from(document.styleSheets).some(s=>s.href===styles)) {
  const link=document.createElement('link')
  link.rel='stylesheet'; link.href=styles; document.head.append(link)
}
const icons={
  Previous:'M15 5l-7 7 7 7', Next:'M9 5l7 7-7 7', Add:'M12 4v16 M4 12h16',
  File:'M3 7h7l2 2h9v10H3z M3 7V5h7l2 2',
  Select:'M5 3l14 10-7 1-3 7z', Pen:'M4 20l4-1L20 7l-4-4L4 15z M13 6l4 4',
  Erase:'M3 14l9-10 9 8-8 9H9z M7 10l9 8', Shapes:'M3 3h12v12H3z M13 10a6 6 0 1 1-3 5',
  Text:'M3 6V4h18v2 M12 4v16 M8 20h8', Pan:'M6 13V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v7q0 7-6 7-4 0-7-5L3 13q0-3 3 0',
  'Handwriting Pen':'M3 19h18 M6 16l5-11 5 11 M8 12h6 M18 6v7m-3-3h6',
  'Magic Pen':'M3 20l3 1L18 9l-4-4L3 17z M17 2v4m-2-2h4m1 8v4m-2-2h4',
  Undo:'M8 5L3 10l5 5 M3 10h11q7 0 6 9', Redo:'M16 5l5 5-5 5 M21 10H10q-7 0-6 9',
  Geometry:'M2 18L18 2l5 5L7 23z M8 13l3 3 M12 9l3 3 M16 5l3 3',
  Media:'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8h1', More:'M4 12h2 M11 12h2 M18 12h2',
  Settings:'M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M10 15v6',
  Pages:'M7 3h13v15H7z M4 6v15h13', Zoom:'M4 4h6 M4 4v6 M20 4h-6 M20 4v6 M4 20h6 M4 20v-6 M20 20h-6 M20 20v-6',
  Inspect:'M4 4h16v16H4z M14 4v16 M7 8h4 M7 12h4', Laser:'M4 20L15 9l2 2L6 22z M18 5l1-3 M21 8l2-1 M14 4l-1-2'
}
function el(tag,attrs={},...children){
  const element=document.createElement(tag)
  for(const [name,value] of Object.entries(attrs)) {
    if(name==='class') element.className=value
    else if(name.startsWith('on')) element.addEventListener(name.slice(2),value)
    else element.setAttribute(name,value)
  }
  element.append(...children)
  return element
}
function button(title,action,icon,label=false){
  const b=el('button',{type:'button',title,'aria-label':title,onclick:action,class:icon?'ob-icon':''})
  const art=icon&&toolArt(icon)
  if(art)b.append(art)
  else if(icon) b.append(svg('svg',{viewBox:'0 0 24 24','aria-hidden':true,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linejoin':'round','stroke-linecap':'round'},[svg('path',{d:icons[icon]})]))
  if(!icon || label) b.append(title)
  return b
}
function field(label,control){
  control.setAttribute('aria-label',label)
  return el('label',{class:'ob-field'},el('span',{},label),control)
}
function select(items,value,update) {
  const input=el('select',{onchange:e=>update(e.target.value)})
  for(const item of items) input.append(el('option',{value:item},item))
  input.value=value
  return input
}
function number(value,min,max,update,step=1) {
  return el('input',{type:'number',value,min,max,step,onchange:e=>{
    const n=e.target.valueAsNumber
    if(Number.isFinite(n)&&n>=min&&n<=max) update(n)
    else e.target.value=value
  }})
}
function download(name,blob) {
  const url=URL.createObjectURL(blob), a=el('a',{href:url,download:name})
  a.click(); setTimeout(()=>URL.revokeObjectURL(url),20000)
}
const pending = new Map()
const mounted = new WeakMap()
export async function mountBoard(container,{key='board',save,load,initialModel,offlineOwner='guest'}) {
  mounted.get(container)?.()
  const root=el('section',{class:'ob-board','aria-label':'Notebook whiteboard'})
  container.replaceChildren(root)
  root.textContent='Opening notebook…'
  await pending.get(key)?.catch(()=>{})
  let doc
  try {
    const stored=await load(key)
    if(stored!=null && !validNotebook(stored)) throw new Error('This notebook uses an unsupported format. Its saved copy is intact.')
    doc=stored??newNotebook()
  } catch(error) { root.textContent=error.message || 'Could not open this notebook.'; return }
  if(!container.contains(root)) return
  root.replaceChildren()
  let selected=new Set(), clip=[], panelName='', tool='Pen', pen='Pen', shape='Rectangle', eraser='Precision', ink='#203d36', fill='none', dash='solid', width=4, opacity=1, eraserSize=18, snap=false
  let library=await load('board-tool-library')||[]
  if(!Array.isArray(library))library=[]
  let gesture=null, frame=0, box=[0,0,1200,720], guide=null, disposed=false, revision=0
  const handwriting=handwritingRecognizer()
  let writingLanguage='auto', writingTimer, writingRun=0, writingItems=[], writingVision=false, inkChoices=[]
  const readyWriting=new Set(), preparingWriting=new Map()
  let cleanView=false, ownsFullscreen=false
  root.dataset.dock='left'
  try{if(localStorage.getItem('omniboard-dock-side')==='right')root.dataset.dock='right'}catch{}
  const history=new Map(), future=new Map()
  const page=()=>doc.pages[doc.current]
  const toolbar=el('div',{class:'ob-toolbar','aria-label':'Drawing tools',role:'toolbar'})
  const top=el('div',{class:'ob-top'}), status=el('span',{class:'ob-status',role:'status'},'Ready')
  const stage=el('div',{class:'ob-stage'})
  const surface=svg('svg',{class:'ob-surface',tabindex:0,role:'application','aria-label':'Drawing surface. Choose a tool, then draw or tap. Use the Pages button to manage pages.',viewBox:box.join(' '),preserveAspectRatio:'xMidYMid meet'})
  const layers=[svg('g'),svg('g'),svg('g'),svg('g')], [back,objects,over,effects]=layers
  surface.append(...layers)
  const panel=el('div',{class:'ob-panel',hidden:''})
  const nameButton=button('Pages',()=>setPanel('Pages'),'Pages',true)
  const pageLabel=el('strong',{class:'ob-page-name'})
  const controls=el('div',{class:'ob-zoom'})
  const zoomLabel=el('output',{'aria-label':'Zoom'},'100%')
  const footer=el('div',{class:'ob-footer'},pageLabel,controls)
  stage.append(status)
  const swatch=el('input',{type:'color',value:ink,'aria-label':'Ink colour',title:'Ink colour',oninput:e=>{ink=e.target.value}})
  const edit=button('Properties',()=>setPanel('Properties'),'Inspect')
  let fileTab='File',collection='Classroom'
  const menu=button('File',()=>setPanel('File'),'File')
  const undoBtn=button('Undo',()=>restore(false),'Undo'), redoBtn=button('Redo',()=>restore(true),'Redo')
  const previous=button('Previous page',()=>switchPage(doc.current-1),'Previous')
  const next=button('Next page',()=>switchPage(doc.current+1),'Next')
  function appendPage(){
    if(doc.pages.length>=300) return
    doc.pages.push(newPage('Page '+(doc.pages.length+1)))
    switchPage(doc.pages.length-1)
  }
  const addPage=button('New page',appendPage,'Add')
  const navigation=el('div',{class:'ob-navigation','aria-label':'Page navigation',role:'group'},addPage,previous,nameButton,next)
  const kit=teachingTools({stage,surface,button,el,snapshot:boardSnapshot,insert:file=>insertImage(file,[box[0]+40,box[1]+40]),notify:message=>status.textContent=message})
  const pdfInput=el('input',{type:'file',accept:'application/pdf,.pdf',hidden:''})
  let importing=false,smartInk=false,multiWrite=false,palmErase=true,stamp='Star',brushImage='',pageFilter=''
  pdfInput.onchange=async()=>{
    const file=pdfInput.files[0];pdfInput.value=''
    if(!file||importing)return
    importing=true
    try{
      const {readPdf}=await import('./pdf-pages.js')
      const slides=await readPdf(file,300-doc.pages.length,7e6-JSON.stringify(doc).length,(i,n)=>status.textContent='Opening slide '+i+' of '+n)
      if(disposed)return
      if(doc.pages.length+slides.length>300 || JSON.stringify([doc,slides]).length>7e6)throw Error('This notebook is full.')
      const start=doc.pages.length;doc.pages.push(...slides);switchPage(start);setPanel('')
    }catch(e){alert('PDF import: '+e.message)}finally{importing=false}
  }
  const notebookView=!!container.closest('.teaching-view')
  root.dataset.mode=notebookView?'Presenting':'Preparation'
  const clock=el('time',{class:'ob-clock'})
  function updateClock(){clock.textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:false})}
  updateClock();const clockTick=setInterval(updateClock,15000)
  const thumb=button('Page overview',()=>setPanel(selected.size?'Properties':'Pages'));thumb.className='ob-tab';thumb.textContent='▤'
  const overview=el('a',{class:'ob-overview',href:'#overview',title:'Workspace overview'})
  overview.innerHTML=icon('home',17)+'<span>Overview</span>'
  top.append(overview,menu,button('Workspace',()=>setPanel('Workspace'),'Desktop'),button('Teaching tools',()=>setPanel('Teaching tools'),'Toolbox'),button('Resources',()=>setPanel('Resources'),'Library'),button('Encyclopedia',()=>setPanel('Encyclopedia'),'Search'))
  const mathTools=boardMathTools(root,{load,save},(file,geometry=true)=>insertImage(file,[box[0]+40,box[1]+40],geometry))
  let activeModel=null
  const offlineModels=new Map(),readingModels=new Map()
  const modelSearch=boardModelSearch(root,insertModel)
  const returnToDrawing=button('Return to drawing',()=>{
    activeModel=null;tool='Pen';selected.clear();setPanel('');refresh()
    surface.focus()
  },'Pen',true)
  returnToDrawing.className='ob-model-done'
  returnToDrawing.hidden=true
  const focusMode=button('Hide panels and present',()=>setCleanView(true),'Zoom')
  const side=el('nav',{class:'ob-side-dock','aria-label':'Presentation controls',hidden:''},
    button('Show board tools',()=>setCleanView(false),'More'),previous.cloneNode(true),next.cloneNode(true),
    button('Move controls to the other side',flipDock,'Pan'))
  const [,,sideNext]=side.querySelectorAll('button'),sidePrevious=side.children[1]
  sidePrevious.onclick=()=>switchPage(doc.current-1)
  sideNext.onclick=()=>switchPage(doc.current+1)
  function flipDock(){
    root.dataset.dock=root.dataset.dock==='left'?'right':'left'
    try{localStorage.setItem('omniboard-dock-side',root.dataset.dock)}catch{}
    if(panelName==='Workspace')drawPanel()
  }
  async function setCleanView(active,requestScreen=true){
    cleanView=active
    root.toggleAttribute('data-clean',active)
    side.hidden=!active
    setPanel('',true);decorate()
    if(active){
      side.firstElementChild.focus()
      if(requestScreen&&!document.fullscreenElement&&root.requestFullscreen){
        try{await root.requestFullscreen();ownsFullscreen=true}catch{}
      }
    }else{
      if(ownsFullscreen&&document.fullscreenElement===root)await document.exitFullscreen().catch(()=>{})
      ownsFullscreen=false
      focusMode.focus()
    }
  }
  function onFullscreenChange(){
    if(cleanView&&ownsFullscreen&&document.fullscreenElement!==root){ownsFullscreen=false;setCleanView(false,false)}
  }
  document.addEventListener('fullscreenchange',onFullscreenChange)
  top.append(focusMode)
  const browseModels=button('3D model search',modelSearch.open,'Cube')
  browseModels.innerHTML=icon('cube',20)
  top.append(button('Maths tools',mathTools.open,'Calculator'),browseModels)
  const tools=new Map()
  for(const title of ['Select','Pen','Magic Pen','Handwriting Pen','Erase','Shapes','Pan','Text','Laser']) {
    const b=button(title,()=>{
      if(tool==='Handwriting Pen'&&title!==tool)finishWriting()
      if(tool===title && ['Pen','Erase','Shapes','Handwriting Pen'].includes(title)) setPanel(title)
      else { tool=title; if(title==='Handwriting Pen')void prepareWriting(); setPanel(['Shapes','Erase','Handwriting Pen'].includes(title)?title:'',true); markTool() }
    },title)
    tools.set(title,b); if(title!=='Laser')toolbar.append(b)
  }
  toolbar.append(undoBtn,redoBtn)
  const imageInput=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:''})
  const restoreInput=el('input',{type:'file',accept:'.json,.omniboard',hidden:''})
  stage.append(surface,clock,thumb,top,toolbar,navigation,panel,side,returnToDrawing)
  root.append(stage,footer,imageInput,restoreInput,pdfInput)
  controls.append(button('−',()=>zoom(1/1.25)),zoomLabel,button('+',()=>zoom(1.25)),button('Fit content',()=>{box=worldBounds(page().objects); view()},'Zoom'))
  function markTool(){
    if(tool==='Select'&&selected.size)thumb.title='Selection properties'
    else thumb.title='Page overview'
    for(const [title,b] of tools) b.setAttribute('aria-pressed',String(title===tool))
    surface.dataset.tool=tool
    syncModelInteraction()
  }
  function view(){
    surface.setAttribute('viewBox',box.join(' '))
    // Fill letterboxed margins as well as the nominal viewport.
    const wide=[box[0]-box[2]*4,box[1]-box[3]*4,box[2]*9,box[3]*9]
    back.replaceChildren(paper(page(),wide,'paper-'+page().id))
    zoomLabel.value=Math.round(1200/box[2]*100)+'%'
  }
  function zoom(factor,point=[box[0]+box[2]/2,box[1]+box[3]/2]){
    const nw=Math.min(48000,Math.max(70,box[2]/factor)), ratio=nw/box[2]
    box=[point[0]+(box[0]-point[0])*ratio,point[1]+(box[1]-point[1])*ratio,nw,box[3]*ratio]
    view()
  }
  function refreshObjects(){
    const models=new Map(Array.from(objects.children).filter(node=>node.dataset.modelUid).map(node=>[node.dataset.object,node]))
    if(!models.size&&!page().objects.some(o=>o.kind==='model')){
      objects.replaceChildren(...page().objects.map(o=>renderObject(o)))
    }else{
      const next=page().objects.map(o=>{
        const previous=models.get(o.id)
        if(o.kind!=='model'||previous?.dataset.modelUid!==o.modelId)return renderObject(o,true)
        updateModelNode(previous,o)
        return previous
      })
      const keep=new Set(next)
      for(const node of Array.from(objects.children))if(!keep.has(node))node.remove()
      let before=objects.firstChild
      for(const node of next){
        if(node!==before){
          if(node.parentNode===objects&&objects.moveBefore)objects.moveBefore(node,before)
          else objects.insertBefore(node,before)
        }
        before=node.nextSibling
      }
    }
    for(const o of page().objects)if(o.kind==='model')updateModelContent(o)
    decorate()
  }
  function readModel(id){
    if(offlineModels.has(id))return Promise.resolve(offlineModels.get(id))
    if(!readingModels.has(id))readingModels.set(id,readOfflineModel(offlineOwner,id)
      .catch(()=>null).then(async blob=>{
        if(blob)await loadOfflineViewer()
        if(!disposed&&!offlineModels.has(id))offlineModels.set(id,blob?{blob,url:URL.createObjectURL(blob)}:null)
      }).catch(()=>{if(!disposed&&!offlineModels.has(id))offlineModels.set(id,null)})
      .finally(()=>readingModels.delete(id)))
    return readingModels.get(id)
  }
  function updateModelContent(o){
    const slot=objects.querySelector('[data-object="'+CSS.escape(o.id)+'"] .ob-model-viewer')
    if(!slot)return
    if(!offlineModels.has(o.modelId)){
      void readModel(o.modelId).then(()=>{
        if(slot.isConnected&&!disposed){updateModelContent(o);syncModelInteraction();if(panelName==='Properties'&&selected.has(o.id))drawPanel()}
      })
      return
    }
    const asset=offlineModels.get(o.modelId),source=asset?.url||'online'
    if(slot.dataset.source===source)return
    const view=asset?el('model-viewer',{alt:o.title,'camera-controls':'','interaction-prompt':'none',src:asset.url}):createModelFrame(o.modelId,o.title)
    if(asset)view.addEventListener('error',()=>status.textContent='This saved 3D file could not be rendered. Try another GLB.')
    view.tabIndex=-1
    slot.dataset.source=source
    slot.replaceChildren(view)
  }
  function playAnimation(o){
    const node=objects.querySelector('[data-object="'+CSS.escape(o.id)+'"]')
    if(!node||!o.animation||o.animation==='None')return
    const keyframes=o.animation==='Slide in'?[{translate:'-65px 0',opacity:0},{translate:'0 0',opacity:o.opacity}]:o.animation==='Pulse'?[{opacity:o.opacity},{opacity:.18},{opacity:o.opacity}]:[{opacity:0},{opacity:o.opacity}]
    node.animate(keyframes,{duration:650,easing:'ease-out'})
  }
  function syncModelInteraction(){
    if(tool!=='Select'||selected.size!==1||!selected.has(activeModel))activeModel=null
    for(const viewer of objects.querySelectorAll('.ob-model-viewer')){
      const interactive=viewer.parentNode.dataset.object===activeModel
      viewer.classList.toggle('interactive',interactive)
      if(viewer.firstElementChild)viewer.firstElementChild.tabIndex=interactive?0:-1
    }
    returnToDrawing.hidden=!activeModel
  }
  function decorate(){
    syncModelInteraction()
    const current=pickObjects(),unit=1/(surface.getScreenCTM()?.a||1)
    over.replaceChildren(...(cleanView?[]:current.map(o=>selectionOutline(o,tool==='Select'&&current.length===1,unit))))
    if(guide) over.append(instrument(guide))
  }
  function refresh(){
    previous.disabled=sidePrevious.disabled=doc.current===0
    next.disabled=sideNext.disabled=doc.current===doc.pages.length-1
    addPage.disabled=doc.pages.length>=300
    nameButton.lastChild.textContent=(doc.current+1)+' / '+doc.pages.length
    view(); refreshObjects(); markTool()
    pageLabel.textContent=page().name+' · '+(doc.current+1)+' / '+doc.pages.length
    undoBtn.disabled=!history.get(page().id)?.length
    redoBtn.disabled=!future.get(page().id)?.length
    edit.disabled=!selected.size
    thumb.textContent=selected.size?'⚙':'▤';thumb.title=selected.size?'Selection properties':'Page overview';thumb.setAttribute('aria-label',thumb.title)
    if(panelName||!panel.hidden) drawPanel()
  }
  function persist(){
    const snapshot=copy(doc), n=++revision
    status.textContent='Saving…'
    const previous=pending.get(key)??Promise.resolve()
    const task=previous.catch(()=>{}).then(()=>save(key,snapshot))
    pending.set(key,task)
    task.then(()=>{if(n===revision) status.textContent='Saved'},e=>{if(n===revision) status.textContent=e?.message||'Save failed. Download a backup.'}).finally(()=>{if(pending.get(key)===task) pending.delete(key)})
  }
  function checkpoint(){
    const stack=history.get(page().id)??[]
    stack.push(copy(page())); if(stack.length>50) stack.shift()
    history.set(page().id,stack); future.set(page().id,[])
  }
  function change(fn){
    checkpoint(); fn(); refresh(); persist()
  }
  function restore(redo){
    const from=(redo?future:history).get(page().id)
    if(!from?.length) return
    resetWriting()
    const to=redo?history:future, stack=to.get(page().id)??[]
    stack.push(copy(page())); to.set(page().id,stack)
    doc.pages[doc.current]=from.pop()
    selected.clear(); refresh(); persist()
  }
  function switchPage(i){
    if(!doc.pages[i])return
    resetWriting()
    doc.current=i; selected.clear(); guide=null; box=[0,0,1200,720]; refresh(); if(root.dataset.mode==='Presenting')page().objects.forEach(playAnimation);persist()
  }
  function setPanel(name,force=false){
    panelName=!force && name===panelName?'':name; drawPanel()
  }
  function pickObjects(){return page().objects.filter(o=>selected.has(o.id))}
  function removeSelected(){if(selected.size) change(()=>{page().objects=page().objects.filter(o=>!selected.has(o.id));selected.clear()})}
  function paste(){
    if(!clip.length) return
    change(()=>{
      selected.clear()
      const groups=new Map()
      for(const o of clip)if(o.group&&!groups.has(o.group))groups.set(o.group,uid())
      clip=clip.map(o=>({...copy(o),id:uid(),group:groups.get(o.group),x:o.x+16,y:o.y+16}))
      for(const o of clip) {page().objects.push(copy(o));selected.add(o.id)}
      tool='Select'
    })
  }
  function chooseColor(value,update){
    return el('input',{type:'color',value,onchange:e=>update(e.target.value)})
  }
  function tick(value,update){
    const input=el('input',{type:'checkbox',onchange:e=>update(e.target.checked)})
    input.checked=value;return input
  }
  function drawPanel(){
    panel.dataset.panel=panelName
    panel.hidden=!panelName
    if(!panelName) return
    const heading=el('div',{class:'ob-panel-head'},el('strong',{},panelName),button('Close',()=>setPanel('')))
    panel.replaceChildren(heading)
    const add=(...nodes)=>panel.append(...nodes)
    if(['Tool settings','Pen','Shapes','Erase'].includes(panelName)){
      const all=panelName==='Tool settings'
      if(all||panelName==='Pen'||panelName==='Shapes'){
        const colors=el('div',{class:'ob-palette'})
        for(const [name,color] of Object.entries({Black:'#17241c',White:'#ffffff',Red:'#bd3329',Blue:'#255ba0',Green:'#18683e',Gold:'#e5a024'})){
          const chip=button(name+' ink',()=>{ink=color;swatch.value=color;drawPanel()})
          chip.className='ob-chip';chip.textContent='';chip.style.background=color;chip.setAttribute('aria-pressed',String(ink===color));colors.append(chip)
        }
        colors.append(swatch);add(colors,field('Stroke width',number(width,1,60,v=>width=v)),field('Opacity',number(opacity,.05,1,v=>opacity=v,.05)))
      }
      if(all||panelName==='Pen')add(field('Recognize basic shapes',tick(smartInk,v=>smartInk=v)),field('Brush',select(pens,pen,v=>{pen=v;tool='Pen';markTool();drawPanel()})))
      if(all||panelName==='Pen'){
        add(field('Multi-touch writing',tick(multiWrite,v=>multiWrite=v)),field('Palm eraser',tick(palmErase,v=>palmErase=v)))
        if(pen==='Stamp pen')add(field('Stamp',select(['Star','Heart','Circle','Diamond','Square','Triangle','Hexagon','Pentagon'],stamp,v=>stamp=v)))
        if(pen==='Image pen'){
          const picker=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp'})
          picker.onchange=async()=>{const file=picker.files[0];if(!file||file.size>4e6){status.textContent='Choose an image under 4 MB';return}
            const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=c.height=64;const scale=64/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale;c.getContext('2d').drawImage(img,(64-w)/2,(64-h)/2,w,h);brushImage=c.toDataURL();status.textContent='Image brush ready'}catch{status.textContent='Could not read image'}finally{URL.revokeObjectURL(url)}}
          add(field('Brush image',picker))
        }
      }
      if(all||panelName==='Shapes')add(field('Shape',select(shapes,shape,v=>{shape=v;tool='Shapes';markTool()})),
        field('Outline',select(['solid','dashed','dotted'],dash,v=>dash=v)),field('Shape fill',chooseColor(fill==='none'?'#cde0d5':fill,v=>fill=v)),button('Clear fill',()=>fill='none'),field('Snap to grid',tick(snap,v=>snap=v)))
      if(all||panelName==='Erase')add(field('Eraser',select(['Precision','Whole object','Area'],eraser,v=>{eraser=v;tool='Erase';markTool()})),field('Eraser radius',number(eraserSize,2,100,v=>eraserSize=v)))
    }
    if(panelName==='Pages'){
      const groups=[...new Set(doc.pages.map(p=>p.section).filter(Boolean))]
      if(pageFilter&&!groups.includes(pageFilter))pageFilter=''
      if(groups.length)add(field('View group',select(['All pages',...groups],pageFilter||'All pages',v=>{pageFilter=v==='All pages'?'':v;drawPanel()})))
      for(const [i,p] of doc.pages.entries()){
        if(pageFilter&&p.section!==pageFilter)continue
        const preview=pageSVG(p,'mini-'+p.id), b=button(p.name,()=>switchPage(i))
        preview.setAttribute('aria-hidden','true')
        b.className='ob-thumb'; b.prepend(preview)
        if(i===doc.current) b.setAttribute('aria-current','page')
        add(b)
      }
      const title=el('input',{type:'text',maxlength:'120',value:page().name,onchange:e=>change(()=>page().name=e.target.value.trim().slice(0,120)||'Untitled page')})
      add(field('Page group',el('input',{value:page().section||'',maxlength:60,onchange:e=>change(()=>{page().section=e.target.value.trim();pageFilter=''})})))
      add(field('Page name',title),field('Paper',select(Object.keys(pageColors),page().background,v=>change(()=>page().background=v))),
        field('Grid spacing',number(page().spacing,8,100,v=>change(()=>page().spacing=v))),
        Object.assign(button('Add page',appendPage),{disabled:doc.pages.length>=300}),
        button('Duplicate page',()=>{if(doc.pages.length>=300)return;const clone=copy(page());clone.id=uid();clone.name=(clone.name+' copy').slice(0,120);doc.pages.splice(doc.current+1,0,clone);switchPage(doc.current+1)}))
      for(const [label,d] of [['Move page earlier',-1],['Move page later',1]]){
        const n=doc.current+d
        if(n>=0&&n<doc.pages.length) add(button(label,()=>{const p=doc.pages.splice(doc.current,1)[0]; doc.pages.splice(n,0,p);switchPage(n)}))
      }
      if(doc.pages.length>1) add(button('Delete page',()=>{if(confirm('Delete this page and its contents?')){history.delete(page().id);future.delete(page().id);doc.pages.splice(doc.current,1);switchPage(Math.min(doc.current,doc.pages.length-1))}}))
    }
    if(panelName==='Geometry'){
      const names=['Ruler','Protractor','Compass','45° set square','30/60° set square']
      add(field('Instrument',select(['Choose an instrument',...names],guide?.kind??'Choose an instrument',v=>{
        guide=names.includes(v)?{kind:v,x:box[0]+box[2]*.4,y:box[1]+box[3]*.54,angle:0}:null;decorate();drawPanel()
      })))
      if(guide) {
        add(el('p',{},'Drag the instrument on the page. One centimetre spans 40 board units.'),
          field('Angle (degrees)',number(guide.angle,-360,360,v=>{guide.angle=v;decorate()})))
        if(guide.kind==='Compass') add(field('Radius (cm)',number(guide.radius??2.5,.1,30,v=>guide.radius=v,.1)),
          button('Draw circle',()=>{const r=(guide.radius??2.5)*40;change(()=>page().objects.push({...base('shape',guide.x-r,guide.y-r),tool:'Circle',w:2*r,h:2*r,fill:'none',dash}))}))
        else add(field('Length (cm)',number(guide.length??5,.1,50,v=>guide.length=v,.1)),
          button('Draw along edge',()=>change(()=>page().objects.push({...base('shape',guide.x,guide.y),tool:'Line',w:(guide.length??5)*40,h:0,angle:guide.angle,fill:'none',dash}))))
        add(button('Put away',()=>{guide=null;decorate();drawPanel()}))
      }
    }
    if(panelName==='Handwriting Pen'){
      const languages=el('select',{onchange:e=>{writingLanguage=e.target.value;writingRun++;inkChoices=[];void prepareWriting();scheduleWriting();drawPanel()}})
      for(const [code,label] of Object.entries(writingLanguages))languages.append(el('option',{value:code},label))
      languages.value=writingLanguage
      const options=el('div',{class:'ob-ink-alternatives','aria-label':'Handwriting suggestions'})
      for(const choice of inkChoices)options.append(button(choice,()=>acceptWritingChoice(choice)))
      add(field('Writing language',languages),
        el('p',{role:'status'},readyWriting.has(writingLanguage)||readyWriting.has('auto')&&supportsOfflineInk(writingLanguage)
          ?'Offline handwriting is ready in this tab.'
          :supportsOfflineInk(writingLanguage)?'Preparing the handwriting model takes one download.':'This language uses device recognition when available.'),
        ...(supportsOfflineInk(writingLanguage)?[button('Prepare offline recognition',prepareWriting)]:[]),
        options,field('Use configured local vision for difficult handwriting',tick(writingVision,v=>{writingVision=v})),
        button('Convert now',()=>finishWriting()),button('Correct handwriting',editWriting),button('Start another word',()=>{resetWriting();drawPanel();status.textContent='Ready for the next word.'}),
        el('p',{},'Pause after a word or short line. Choose a suggestion when available. Low-confidence handwriting stays as ink.'))
    }
    if(panelName==='Properties'){
      const selectedObjects=pickObjects(), o=selectedObjects[0]
      const middle=box[0]+box[2]/2
      panel.dataset.side=o&&o.x<middle?'right':'left'
      if(!o) {add(el('p',{},'Choose Select, then tap an object.'));return}
      add(field('Lock position',tick(selectedObjects.every(o=>o.locked),v=>change(()=>selectedObjects.forEach(o=>o.locked=v)))))
      if(selectedObjects.length===1) {
        if(o.kind==='model'){
          const saved=offlineModels.get(o.modelId)
          add(el('p',{},o.title),button('Interact with model',()=>enterModel(o),'Cube',true),
            el('p',{},saved?'Saved on this device':'Attach a GLB that you own or have permission to download.'),
            button(saved?'Replace offline GLB':'Save for offline',()=>attachModel(o),'File',true))
          if(saved)add(button('Download offline page',downloadOfflinePage,'File',true))
        }
        const link=el('input',{type:'url',placeholder:'https://…',value:o.href||'',maxlength:2048})
        link.onchange=()=>{let href='';try{if(link.value){const u=new URL(link.value);if(!['https:','http:'].includes(u.protocol))throw Error();href=u.href}change(()=>o.href=href)}catch{status.textContent='Use a valid http or https web address';link.value=o.href||''}}
        add(field('Web link',link))
        const otherPages=doc.pages.filter(p=>p!==page()),dest=el('select')
        dest.append(el('option',{value:''},'No page link'),...otherPages.map(p=>el('option',{value:p.id},p.name)))
        dest.value=o.pageLink||'';dest.onchange=()=>change(()=>o.pageLink=dest.value)
        add(field('Link to page',dest))
        if(otherPages.some(p=>p.id===o.pageLink))add(button('Go to linked page',()=>{setPanel('');switchPage(doc.pages.findIndex(p=>p.id===o.pageLink))}))
        add(field('Animation',select(['None','Fade in','Slide in','Pulse'],o.animation||'None',v=>change(()=>o.animation=v))),button('Play animation',()=>playAnimation(o)))

        const update=(prop,v)=>change(()=>{o[prop]=v;if(o.kind==='text') textSize(o)})
        add(field('Left',number(o.x,-1e6,1e6,v=>update('x',v),.1)),field('Top',number(o.y,-1e6,1e6,v=>update('y',v),.1)),
          field('Rotation (°)',number(o.angle,-360,360,v=>update('angle',v))),field('Opacity',number(o.opacity,.05,1,v=>update('opacity',v),.05)))
        if(o.kind==='shape')add(field('Outline colour',chooseColor(o.color,v=>update('color',v))))
        if(o.kind==='image')add(field('Show border',tick(o.border,v=>update('border',v))),
          field('Border colour',chooseColor(o.color,v=>change(()=>{o.color=v;o.border=true}))),
          field('Border width',number(o.width,1,100,v=>change(()=>{o.width=v;o.border=true}))),
          field('Background colour',chooseColor(o.fill&&o.fill!=='none'?o.fill:'#fffefa',v=>update('fill',v))),
          button('Clear background',()=>update('fill','none')))
        if(o.inkMask)add(field('Geometry stroke colour',chooseColor(o.geometryInk||o.color,v=>update('geometryInk',v))),
          button('Restore original stroke',()=>update('geometryInk',undefined)))
        if(o.fillMask)add(field('Geometry inside colour',chooseColor(o.geometryFill||'#cde0d5',v=>update('geometryFill',v))),
          button('Restore original inside',()=>update('geometryFill',undefined)))
        if(o.kind==='ink'||o.kind==='text')add(field('Colour',chooseColor(o.color,v=>update('color',v))))
        if(!o.locked)add(field('Scale (%)',number(100,10,400,v=>change(()=>resizeObject(o,copy(o),v/100,bounds(o).slice(0,2))))))
        if(o.kind==='text'){
          const content=el('textarea',{maxlength:25000,onchange:e=>update('value',e.target.value)});content.value=o.value
          add(field('Text',content),field('Size',number(o.fontSize,6,256,v=>update('fontSize',v))),field('Typeface',select(['sans-serif','serif','monospace'],o.font,v=>update('font',v))))
          add(field('Line height',number(o.leading??1.25,.8,3,v=>update('leading',v),.05)),field('Letter spacing',number(o.tracking??0,0,20,v=>update('tracking',v),.5)),field('Alignment',select(['left','center','right'],o.align??'left',v=>update('align',v))))
          for(const property of ['bold','italic','underline','strikethrough']) add(field(property[0].toUpperCase()+property.slice(1),tick(o[property],v=>update(property,v))))
        } else if(o.kind==='model'){
          add(field('Width',number(o.w,1,1e6,v=>update('w',v),.1)),
            field('Height',number(o.h,1,1e6,v=>update('h',v),.1)))
        } else if(o.kind==='shape'||o.kind==='image'){
          add(field('Width',number(o.w,o.kind==='image'?1:-1e6,1e6,v=>update('w',v),.1)),field('Height',number(o.h,o.kind==='image'?1:-1e6,1e6,v=>update('h',v),.1)))
          if(o.kind==='shape') add(field('Fill',chooseColor(o.fill==='none'?'#cde0d5':o.fill,v=>update('fill',v))),button('Remove fill',()=>update('fill','none')),field('Stroke style',select(['solid','dashed','dotted'],o.dash,v=>update('dash',v))))
        }
        if(o.kind==='shape'||o.kind==='ink') add(field('Stroke width',number(o.width,1,100,v=>update('width',v))))
      }
      if(selectedObjects.length>1)add(button('Group selection',()=>change(()=>{const group=uid();for(const item of selectedObjects)item.group=group})))
      if(selectedObjects.some(item=>item.group))add(button('Ungroup',()=>change(()=>{for(const item of selectedObjects)delete item.group})))
      add(button('Save to resource library',async()=>{
        const title=prompt('Resource name');if(!title?.trim())return
        const entry={id:uid(),title:title.trim().slice(0,90),items:copy(selectedObjects)}
        const updated=[...library,entry]
        if(JSON.stringify(updated).length>6e6){status.textContent='Resource library is full';return}
        try{await save('board-tool-library',updated);library=updated;status.textContent='Resource saved'}catch(e){status.textContent=e.message}
      }))
      if(selectedObjects.length>1)for(const [axis,mode,label] of [['x','start','Align left'],['x','center','Center horizontally'],['x','end','Align right'],['y','start','Align tops'],['y','end','Align bottoms'],['x','space','Space horizontally'],['y','space','Space vertically']])add(button(label,()=>change(()=>arrange(selectedObjects,axis,mode))))
      add(button('Bring to front',()=>change(()=>page().objects=[...page().objects.filter(o=>!selected.has(o.id)),...selectedObjects])),
        button('Send to back',()=>change(()=>page().objects=[...selectedObjects,...page().objects.filter(o=>!selected.has(o.id))])),
        button('Duplicate selection',()=>{clip=copy(selectedObjects);paste()}),button('Delete selection',removeSelected))
    }
    if(['Mind map','Timeline'].includes(panelName)){
      const labels=el('textarea',{rows:5,maxlength:600,placeholder:panelName==='Mind map'?'Central idea, then one branch per line':'One event per line'})
      add(field(panelName==='Mind map'?'Topic and branches':'Events',labels),button('Insert diagram',()=>{
        const lines=labels.value.split(/\n/).map(t=>t.trim()).filter(Boolean)
        if(lines.length<2||lines.length>12||lines.some(t=>Array.from(t).length>45)){status.textContent='Enter 2–12 lines of up to 45 characters';return}
        const items=diagramObjects(panelName,lines,box[0]+180,box[1]+box[3]/2)
        change(()=>{page().objects.push(...items);selected=new Set(items.map(o=>o.id));tool='Select';box=worldBounds(page().objects);panelName=''})
      }))
    }
    if(panelName==='Board navigator'){
      const bounds=worldBounds(page().objects),preview=pageSVG(page(),'navigator',bounds)
      preview.classList.add('ob-nav-preview');preview.setAttribute('aria-label','Tap to centre the view')
      preview.onpointerdown=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(preview.getScreenCTM().inverse());box[0]=p.x-box[2]/2;box[1]=p.y-box[3]/2;view();drawPanel()}
      preview.append(svg('rect',{x:box[0],y:box[1],width:box[2],height:box[3],fill:'none',stroke:'#3787a4','stroke-width':4}))
      add(preview,button('Fit all objects',()=>{box=worldBounds(page().objects);view();drawPanel()}))
    }
    if(panelName==='Workspace'){
      add(button('Board navigator',()=>setPanel('Board navigator')),button(root.dataset.mode==='Presenting'?'Preparation mode':'Presenting mode',()=>{root.dataset.mode=root.dataset.mode==='Presenting'?'Preparation':'Presenting';setPanel('')}),
        button('Fullscreen',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch{status.textContent='Fullscreen unavailable'}}),
        button('Hide panels and present',()=>setCleanView(true)),button('Move side controls '+(root.dataset.dock==='left'?'right':'left'),flipDock),
        button('My notebooks',()=>location.hash='notebooks'),button('Virtual labs',()=>location.hash='labs'),button('Workspace overview',()=>location.hash='overview'))
    }
    if(panelName==='Resources'){
      for(const entry of library){
        if(!entry||!Array.isArray(entry.items))continue
        add(button('Insert '+entry.title,()=>{clip=copy(entry.items);const [x,y]=worldBounds(clip);for(const o of clip){o.x+=box[0]+40-x;o.y+=box[1]+40-y}paste();setPanel('')}))
      }
      add(button('Insert image',()=>imageInput.click()),button('Import PDF slides',()=>pdfInput.click()),button('Curriculum',()=>location.hash='curriculum'),button('My notebooks',()=>location.hash='notebooks'))
    }
    if(panelName==='Encyclopedia'){
      add(button('Search workspace',()=>document.querySelector('.searchbtn').click()),button('Open project tutor',()=>location.hash='assistant'))

    }
    if(panelName==='Teaching tools'){
      const shelf=el('select',{'aria-label':'Tool collection'})
      for(const title of ['Classroom',...Object.keys(subjects)])shelf.append(el('option',{},title))
      shelf.value=collection;shelf.onchange=()=>{collection=shelf.value;drawPanel()};add(field('Collection',shelf))
      const grid=el('div',{class:'ob-tilegrid'});add(grid)
      if(collection!=='Classroom'){
        if(collection==='Chemistry')grid.append(button('Chemistry workbench',()=>location.hash='chemstudio','Library',true))
        for(const title of subjects[collection])grid.append(button(title,()=>{
          if(title==='Geometry'){setPanel('Geometry');return}
          if(title==='Solid figures'){shape='Cube';tool='Shapes';markTool();setPanel('Shapes');return}
          if(title.endsWith('recognition')){setPanel('');explainPage(title);return}
          setPanel('');kit.open(title)
        },title==='Geometry'?'Geometry':collection==='Mathematics'?'Calculator':collection==='English'?'Pen':collection==='Physics'?'Laser':'Library',true))
        return
      }
      grid.append(button('Geometry',()=>setPanel('Geometry'),'Geometry',true),button('Laser',()=>{tool='Laser';markTool();setPanel('')},'Laser',true),button('Tool settings',()=>setPanel('Tool settings'),'Pen',true))
      for(const name of ['Mind map','Timeline'])grid.append(button(name,()=>setPanel(name),name==='Timeline'?'Calendar':'Shapes',true))
      const symbols={'Screen recorder':'Camera','Writing board':'Pen','Screenshot':'Camera','Workspace library':'Search','Screen curtain':'Curtain',Magnifier:'Search',Stopwatch:'Timer','Document camera':'Camera','Desktop snapshot':'Desktop'}

      for(const name of ['Writing board','Workspace library','Screenshot','Screen recorder','Spotlight','Screen curtain','Magnifier','Clock','Calendar','Timer','Stopwatch','Calculator','Document camera','Desktop snapshot']){
        grid.append(button(name,()=>{setPanel('');kit.open(name)},symbols[name]||name,true))
      }
    }
    if(panelName==='File'){
      const nav=el('nav',{'aria-label':'Menu sections'}),body=el('section'),layout=el('div',{class:'ob-file-menu'},nav,body)
      for(const tab of ['File','Import','Export','Print','Settings','Mode']){
        const item=button(tab+' menu',()=>{fileTab=tab;drawPanel()});item.textContent=tab;item.setAttribute('aria-pressed',String(tab===fileTab));nav.append(item)
      }
      add(layout)
      if(fileTab==='File')body.append(button('Save notebook',persist),button('Download editable backup',()=>download('notebook.omniboard',new Blob([JSON.stringify(doc)],{type:'application/json'}))),button('My notebooks',()=>location.hash='notebooks'))
      if(fileTab==='Import')body.append(button('Import notebook backup',()=>restoreInput.click()),button('Import PDF slides',()=>pdfInput.click()),button('Insert image',()=>imageInput.click()))
      if(fileTab==='Export')for(const format of ['SVG','PNG','JPEG'])body.append(button('Export '+format,()=>exportPage(format.toLowerCase())))
      if(fileTab==='Print')body.append(button('Print page / PDF',()=>printPages([page()])),button('Print notebook / PDF',()=>printPages(doc.pages)))
      if(fileTab==='Settings')body.append(button('Tool settings',()=>setPanel('Tool settings')),edit,button('Page settings',()=>setPanel('Pages')),button('Reset view',()=>{box=[0,0,1200,720];view()}),button('Clear page',()=>{if(confirm('Clear all objects from this page?'))change(()=>{page().objects=[];selected.clear()})}),button('Discuss page with tutor',()=>explainPage()))
      if(fileTab==='Mode')body.append(button('Display modes',()=>setPanel('Workspace')),button('Teaching tools',()=>setPanel('Teaching tools')))

    }
  }
  function base(kind,x,y){
    return {id:uid(),kind,x,y,angle:0,color:ink,width,opacity}
  }
  function attachModel(o){
    const input=el('input',{type:'file',accept:'.glb'})
    input.onchange=async()=>{
      const file=input.files[0]
      if(!file)return
      status.textContent='Saving 3D model…'
      try{
        // Prepare the export runtime while the device can reach the signed-in workspace.
        void offlineViewerSource().catch(()=>{})
        const blob=await saveOfflineModel(offlineOwner,o.modelId,file)
        if(disposed)return
        if(offlineModels.get(o.modelId))URL.revokeObjectURL(offlineModels.get(o.modelId).url)
        offlineModels.set(o.modelId,{blob,url:URL.createObjectURL(blob)})
        refreshObjects()
        if(panelName==='Properties')drawPanel()
        status.textContent='3D file saved for offline use.'
      }catch(error){status.textContent=error.message||'Could not save the offline model.'}
    }
    input.click()
  }
  async function downloadOfflinePage(){
    const snapshot=copy(page())
    try{
      const ids=new Set(snapshot.objects.filter(o=>o.kind==='model').map(o=>o.modelId))
      const assets=new Map()
      for(const id of ids){
        await readModel(id)
        if(offlineModels.get(id))assets.set(id,offlineModels.get(id).blob)
      }
      const file=await offlinePageFile(snapshot,pageSVG(snapshot,'offline-paper'),assets)
      download((snapshot.name.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'OmniBoard')+' - offline.html',file)
      status.textContent='Offline page downloaded.'
    }catch(error){status.textContent=error.message||'Could not download this offline page.'}
  }
  function enterModel(o){
    tool='Select';selected=new Set([o.id]);activeModel=o.id
    setPanel('');decorate()
    returnToDrawing.focus()
  }
  function insertModel(model){
    if(!isModelId(model.id))throw Error('This model is unavailable.')
    if(page().objects.length>=30000)throw Error('This page is full. Add another page to insert a model.')
    const w=box[2]*.56,h=box[3]*.65
    const o={...base('model',box[0]+(box[2]-w)/2,box[1]+(box[3]-h)/2),w,h,opacity:1,modelId:model.id,title:String(model.name||'3D model').slice(0,200),creator:String(model.creator||'').slice(0,100)}
    tool='Select'
    setPanel('')
    change(()=>{page().objects.unshift(o);selected=new Set([o.id])})
    setPanel('Properties',true)
  }
  function textSize(o){
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.font=`${o.italic?'italic ':''}${o.bold?'bold ':''}${o.fontSize}px ${o.font}`
    const lines=o.value.split('\n')
    o.w=Math.max(1,...lines.map(line=>(ctx.measureText(line).width+(o.tracking??0)*Math.max(0,Array.from(line).length-1))*(o.stretch??1)));o.h=lines.length*o.fontSize*(o.leading??1.25)
  }
  function position(e,grid=false) {
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(surface.getScreenCTM().inverse())
    const round=n=>grid&&snap?Math.round(n/page().spacing)*page().spacing:n
    return [round(p.x),round(p.y)]
  }
  let paintedPoints=0
  function frameObject(o){
    if(frame) return
    frame=requestAnimationFrame(()=>{
      frame=0
      if(disposed || !page().objects.includes(o)) return
      const node=objects.querySelector(`[data-object="${CSS.escape(o.id)}"]`)
      if(node&&o.kind==='ink'&&o.tool==='Pen'){updatePen(node,o,paintedPoints);paintedPoints=o.points.length}
      else if(node)node.replaceWith(renderObject(o));else objects.append(renderObject(o))
    })
  }
  function redrawSoon(){
    if(frame) return
    frame=requestAnimationFrame(()=>{frame=0;if(!disposed) refreshObjects()})
  }
  function measureErase(point){
    const [cx,cy]=point
    effects.replaceChildren(svg('circle',{cx,cy,r:eraserSize,fill:'none',stroke:'#8a5740','stroke-width':1.4,'pointer-events':'none'}))
  }
  function eraseAt(point,e){
    measureErase(point)
    if(eraser==='Whole object'){
      const item=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-object]')
      if(item && objects.contains(item)){
        const id=item.getAttribute('data-object')
        page().objects=page().objects.filter(o=>o.id!==id);selected.delete(id);item.remove()
      }
      return
    }
    const next=[]
    for(const o of page().objects) {
      if(o.kind!=='ink'){next.push(o);continue}
      next.push(...eraseInk(o,...point,eraserSize))
    }
    page().objects=next;redrawSoon()
  }
  const activeTouches=new Map(),writers=new Map()
  function newInk(x,y,pressure){
    if(tool==='Magic Pen'||tool==='Handwriting Pen')return {...base('ink',x,y),points:[[0,0,pressure||.5]],tool:'Pen'}
    return {...base('ink',x,y),points:[[0,0,pressure||.5]],tool:pen,stamp:pen==='Stamp pen'?stamp:undefined,brushImage:pen==='Image pen'?brushImage:undefined,width:width*({Highlighter:4,Marker:2,Pencil:.6,Calligraphy:1.8,Paintbrush:2}[pen]??1),opacity:opacity*(pen==='Highlighter'?.32:pen==='Pencil'?.8:1)}
  }
  function down(e){
    if(e.button!==0 && e.button!==1) return
    if(tool==='Pen'&&pen==='Image pen'&&!brushImage){setPanel('Pen',true);status.textContent='Choose a brush image';return}
    if(e.pointerType==='touch'&&gesture?.pointerType==='pen')return
    if(!gesture&&palmErase&&['Pen','Magic Pen','Handwriting Pen'].includes(tool)&&e.pointerType==='touch'&&Math.min(e.width,e.height)>45){
      const point=position(e);checkpoint();surface.setPointerCapture(e.pointerId);gesture={type:'palm',id:e.pointerId,drawing:true}
      page().objects=page().objects.flatMap(o=>o.kind==='ink'?eraseInk(o,...point,eraserSize*2):[o]);redrawSoon();return
    }
    if(multiWrite&&e.pointerType==='touch'&&tool==='Pen'&&!gesture){
      if(!writers.size)checkpoint()
      const o=newInk(...position(e),e.pressure);writers.set(e.pointerId,o);page().objects.push(o);surface.setPointerCapture(e.pointerId);setPanel('');redrawSoon();return
    }
    if(e.pointerType==='touch'){
      activeTouches.set(e.pointerId,[e.clientX,e.clientY])
      if(activeTouches.size===2){
        const [a,b]=[...activeTouches.values()]
        if(gesture?.drawing) {
          const last=history.get(page().id)?.pop()
          if(last) doc.pages[doc.current]=last
        }
        gesture={type:'pinch',dist:Math.hypot(a[0]-b[0],a[1]-b[1]),center:[(a[0]+b[0])/2,(a[1]+b[1])/2]}
        refresh();surface.setPointerCapture(e.pointerId);return
      }
    }
    if(gesture) return
    surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId)
    const point=position(e,!['Pen','Magic Pen','Handwriting Pen'].includes(tool)),[x,y]=point
    if(e.target.closest('[data-instrument]') && guide){
      gesture={type:'guide',start:point,origin:[guide.x,guide.y],id:e.pointerId};return
    }
    if(panelName && !['Geometry','Properties','Handwriting Pen'].includes(panelName)) setPanel('')
    if(e.button===1||tool==='Pan'||e.altKey) {
      gesture={type:'pan',start:[e.clientX,e.clientY],box:[...box],scale:surface.getScreenCTM().a,id:e.pointerId};return
    }
    if(tool==='Laser') {
      gesture={type:'laser',id:e.pointerId};move(e);return
    }
    if(tool==='Text') {
      const dialog=el('dialog',{class:'ob-text-dialog'})
      const input=el('textarea',{'aria-label':'Text to insert',rows:5,maxlength:25000,placeholder:'Write on this page…'})
      dialog.append(el('strong',{},'Insert text'),input,el('div',{},button('Cancel',()=>dialog.close()),button('Insert',()=>{
        if(!input.value.trim()) return
        change(()=>{const o={...base('text',x,y),value:input.value,fontSize:28,font:'sans-serif',bold:false,italic:false,underline:false};textSize(o);page().objects.push(o);selected=new Set([o.id]);tool='Select'})
        dialog.close()
      })))
      root.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();input.focus();return
    }
    if(tool==='Handwriting Pen'){clearTimeout(writingTimer);writingRun++}
    if(tool==='Select'){
      const control=e.target.closest('[data-transform]'),handle=control?.dataset.transform,o=pickObjects()[0]
      if(handle&&o&&!o.locked){
        const original=copy(o),[a,b,w,h]=bounds(o)
        const direction=control.dataset.edge
        const anchor=handle==='rotate'?[a+w/2,b+h/2]:resizeAnchor(o,direction)
        const [rx,ry]=rotatePoint(...anchor,o.angle),pivot=[o.x+rx,o.y+ry]
        gesture={type:handle,id:e.pointerId,o,original,anchor,pivot,start:position(e),direction}
        return
      }
      const permission=12/(surface.getScreenCTM()?.a||1)
      const target=e.target.closest('[data-object]')?.getAttribute('data-object')||
        page().objects.findLast(o=>o.kind==='ink'&&inkHit(o,x,y,permission))?.id
      if(!target){selected.clear();if(panelName==='Properties')setPanel('',true);refresh();return}
      if(e.shiftKey && selected.has(target)) selected.delete(target)
      else {if(!e.shiftKey&&!selected.has(target)) selected.clear();selected.add(target)}
      const group=page().objects.find(o=>o.id===target)?.group
      if(group){const enabled=selected.has(target);for(const o of page().objects.filter(o=>o.group===group)){if(enabled)selected.add(o.id);else selected.delete(o.id)}}
      const originals=pickObjects().filter(o=>!o.locked).map(o=>[o,o.x,o.y])
      gesture={type:'move',start:point,originals,moved:false,id:e.pointerId}
      if(selected.size)panelName='Properties'
      else if(panelName==='Properties')panelName=''
      refresh();return
    }
    checkpoint();selected.clear()
    gesture={type:tool,start:point,id:e.pointerId,pointerType:e.pointerType,drawing:true}
    if(tool==='Erase'){if(eraser!=='Area')eraseAt(point,e);return}
    const o=tool==='Shapes'?{...base('shape',x,y),w:0,h:0,tool:shape,dash,fill}:
      newInk(x,y,e.pressure)
    paintedPoints=0;page().objects.push(o);gesture.o=o;objects.append(renderObject(o))
  }
  function sampleInk(o,e){
      const matrix=surface.getScreenCTM().inverse(),coalesced=e.getCoalescedEvents?.()??[]
      const minDistance=.45*Math.hypot(matrix.a,matrix.b)
      for(const sample of [...coalesced,e]){
        const {x:px,y:py}=new DOMPoint(sample.clientX,sample.clientY).matrixTransform(matrix),prev=o.points.at(-1)
        if(Math.hypot(px-o.x-prev[0],py-o.y-prev[1])>minDistance && o.points.length<200000) o.points.push([px-o.x,py-o.y,sample.pressure||.5])
      }
  }
  function move(e){
    if(e.pointerType==='touch' && activeTouches.has(e.pointerId)) activeTouches.set(e.pointerId,[e.clientX,e.clientY])
    if(writers.has(e.pointerId)){sampleInk(writers.get(e.pointerId),e);redrawSoon();return}
    if(gesture?.drawing&&gesture.id===e.pointerId&&gesture.o?.kind==='ink'){
      sampleInk(gesture.o,e);frameObject(gesture.o);return
    }
    if(!gesture){if(tool==='Erase')measureErase(position(e));return}
    const point=position(e),[x,y]=point
    if(gesture?.type==='palm'&&gesture.id===e.pointerId){page().objects=page().objects.flatMap(o=>o.kind==='ink'?eraseInk(o,x,y,eraserSize*2):[o]);redrawSoon();return}
    if(gesture.type==='pinch'){
      if(activeTouches.size!==2) return
      const [a,b]=[...activeTouches.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1])
      const center=[(a[0]+b[0])/2,(a[1]+b[1])/2], scale=surface.getScreenCTM().a
      if(dist>0&&gesture.dist>0){
        box[0]+=(gesture.center[0]-center[0])/scale; box[1]+=(gesture.center[1]-center[1])/scale
        const anchor=position({clientX:center[0],clientY:center[1]});zoom(dist/gesture.dist,anchor)
      }
      gesture.dist=dist;gesture.center=center;return
    }
    if(gesture.id!==e.pointerId) return
    if(gesture.type==='pan'){
      box[0]=gesture.box[0]-(e.clientX-gesture.start[0])/gesture.scale;box[1]=gesture.box[1]-(e.clientY-gesture.start[1])/gesture.scale;view();return
    }
    if(gesture.type==='laser'){
      const trail=gesture.trail||(gesture.trail=svg('polyline',{fill:'none',stroke:'#e34839','stroke-width':5,'stroke-linecap':'round','stroke-linejoin':'round'}))
      if(!trail.isConnected)effects.append(trail)
      const p=surface.createSVGPoint();p.x=x;p.y=y;trail.points.appendItem(p);return
    }
    if(gesture.type==='guide'){
      guide.x=gesture.origin[0]+x-gesture.start[0];guide.y=gesture.origin[1]+y-gesture.start[1];decorate();return
    }
    const [sx,sy]=position(e,true), dx=sx-gesture.start[0],dy=sy-gesture.start[1]
    if(gesture.type==='resize'||gesture.type==='rotate'){
      const {o,original,anchor,pivot,start}=gesture
      if(!gesture.moved){
        if(Math.hypot(x-start[0],y-start[1])<1)return
        checkpoint();gesture.moved=true
      }
      const vx=start[0]-pivot[0],vy=start[1]-pivot[1],px=x-pivot[0],py=y-pivot[1]
      if(gesture.type==='resize'){
        const [scaleX,scaleY]=resizeFactors(gesture.direction,start,[x,y],pivot,original.angle,e.shiftKey)
        resizeObject(o,original,scaleX,anchor,scaleY)
      }else{
        const angle=original.angle+(Math.atan2(py,px)-Math.atan2(vy,vx))*180/Math.PI
        rotateObject(o,original,e.shiftKey?Math.round(angle/15)*15:angle,anchor)
      }
      redrawSoon();return
    }
    if(gesture.type==='move'){
      if(!gesture.originals.length||!gesture.moved && Math.hypot(dx,dy)<1) return
      if(!gesture.moved){checkpoint();gesture.moved=true}
      for(const [o,ox,oy] of gesture.originals){o.x=ox+dx;o.y=oy+dy}
      redrawSoon();return
    }
    if(gesture.type==='Erase'&&eraser==='Area'){
      const [x0,y0]=gesture.start
      effects.replaceChildren(svg('rect',{x:Math.min(x0,x),y:Math.min(y0,y),width:Math.abs(x-x0),height:Math.abs(y-y0),fill:'#b6523922',stroke:'#95402d','stroke-dasharray':'6 4'}));return
    }
    if(gesture.type==='Erase'){
      const last=gesture.last??gesture.start, dx=x-last[0],dy=y-last[1], n=Math.min(250,Math.ceil(Math.hypot(dx,dy)/Math.max(eraserSize,1)))
      for(let i=1;i<=n;i++) eraseAt([last[0]+i*dx/n,last[1]+i*dy/n],e)
      gesture.last=point;return
    }
    const o=gesture.o
    if(o.kind==='shape'){
      o.w=dx;o.h=dy
      if(['Square','Circle'].includes(o.tool)||e.shiftKey){const size=Math.max(Math.abs(dx),Math.abs(dy));o.w=(Math.sign(dx)||1)*size;o.h=(Math.sign(dy)||1)*size}
    }
    frameObject(o)
  }
  function up(e){
    if(writers.has(e.pointerId)){
      if(e.type==='pointerup')sampleInk(writers.get(e.pointerId),e)
      writers.delete(e.pointerId);refresh();persist();return
    }
    activeTouches.delete(e.pointerId)
    if(!gesture || gesture.type!=='pinch' && gesture.id!==e.pointerId) return
    if(gesture.type==='Shapes'||(['Magic Pen','Pen','Handwriting Pen','rotate','resize'].includes(gesture.type)&&e.type==='pointerup')) move(e)
    if(e.type==='pointerup'&&gesture.type==='Erase'&&eraser==='Area'){
      const [a,b]=gesture.start,[x,y]=position(e)
      page().objects=page().objects.filter(o=>{
        const [left,top,w,h]=worldBounds([o])
        return left+24<Math.min(a,x)||top+24<Math.min(b,y)||left+w-24>Math.max(a,x)||top+h-24>Math.max(b,y)
      })
    }
    if(e.type==='pointerup'&&(gesture.type==='Magic Pen'||gesture.type==='Pen'&&smartInk)&&gesture.o&&!['Stamp pen','Image pen'].includes(gesture.o.tool)){
      const o=gesture.o,r=recognize(o.points)
      if(r){Object.assign(o,{kind:'shape',tool:r.tool,angle:r.angle??0,w:r.w,h:r.h,x:o.x+r.x,y:o.y+r.y,fill:'none',dash});delete o.points}
    }
    if(gesture.type==='Handwriting Pen'&&e.type==='pointerup'&&gesture.o){
      writingItems.push(gesture.o)
      if(writingItems.length>64)writingItems.shift()
      scheduleWriting()
    }
    const completedInk=['Magic Pen','Pen'].includes(gesture.type)&&!panelName?gesture.o:null
    const changed=gesture.drawing||gesture.moved
    const trail=gesture.trail
    if(trail){surface.append(trail);trail.style.pointerEvents='none';trail.animate([{opacity:1},{opacity:0}],{duration:850}).finished.then(()=>trail.remove(),()=>trail.remove())}
    gesture=null; effects.replaceChildren()
    if(frame){cancelAnimationFrame(frame);frame=0}
    if(completedInk){
      const node=objects.querySelector('[data-object="'+CSS.escape(completedInk.id)+'"]')
      if(node&&completedInk.kind==='ink'&&completedInk.tool==='Pen')updatePen(node,completedInk,paintedPoints)
      else if(node)node.replaceWith(renderObject(completedInk))
      else objects.append(renderObject(completedInk))
      decorate();undoBtn.disabled=false;redoBtn.disabled=true;edit.disabled=true
      thumb.textContent='▤';thumb.title='Page overview';thumb.setAttribute('aria-label',thumb.title)
      persist()
    }else if(changed){refresh();persist()}
  }
  surface.addEventListener('dblclick',e=>{
    if(tool!=='Select')return
    const id=e.target.closest('[data-object]')?.getAttribute('data-object'),o=page().objects.find(v=>v.id===id)
    if(!o)return
    const destination=o.pageLink&&doc.pages.findIndex(p=>p.id===o.pageLink)
    if(typeof destination==='number'&&destination>=0)switchPage(destination)
    else if(o.kind==='model')enterModel(o)
    else playAnimation(o)
  })
  surface.addEventListener('pointerdown',down)
  surface.addEventListener('pointermove',move)
  if (new URLSearchParams(location.search).has('touch-test')) {
    const meter = el('output', {class:'ob-touch-test'})
    meter.textContent = 'Draw one continuous stroke to measure input-to-frame delay.'
    root.append(meter)
    let times = [], pendingFrame = 0, activePointer = null
    surface.addEventListener('pointerdown', event => {
      cancelAnimationFrame(pendingFrame)
      pendingFrame = 0
      activePointer = event.pointerId
      times = []
    })
    surface.addEventListener('pointermove', event => {
      if (event.pointerId !== activePointer || pendingFrame) return
      const start = event.timeStamp
      pendingFrame = requestAnimationFrame(() => {
        pendingFrame = 0
        const elapsed = performance.now() - start
        if (elapsed >= 0 && Number.isFinite(elapsed)) times.push(elapsed)
      })
    })
    function finish(event) {
      if (event.pointerId !== activePointer) return
      activePointer = null
      cancelAnimationFrame(pendingFrame)
      pendingFrame = 0
      if (!times.length) return
      times.sort((a,b) => a-b)
      const percentile = p => Math.round(times[Math.ceil(p * times.length)-1])
      meter.textContent = event.pointerType + ' · Median ' + percentile(.5) + ' ms · P95 ' + percentile(.95) + ' ms · ' + times.length + ' frames'
    }
    surface.addEventListener('pointerup',finish)
    surface.addEventListener('pointercancel',finish)
  }
  surface.addEventListener('pointerup',up)
  surface.addEventListener('pointercancel',up)
  surface.addEventListener('pointerleave',()=>{if(!gesture) effects.replaceChildren()})
  surface.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.max(-200,Math.min(200,e.deltaY))*.002),position(e))},{passive:false})
  root.addEventListener('keydown',e=>{
    if(e.target.closest('input,textarea,select,dialog')) return
    const cmd=e.ctrlKey||e.metaKey, k=e.key.toLowerCase()
    if(cmd&&k==='z'){e.preventDefault();restore(e.shiftKey)}
    else if(cmd&&k==='y'){e.preventDefault();restore(true)}
    else if(cmd&&k==='s'){e.preventDefault();persist()}
    else if(cmd&&k==='a'){e.preventDefault();selected=new Set(page().objects.map(o=>o.id));tool='Select';refresh()}
    else if(cmd&&['c','x','d'].includes(k)&&selected.size){e.preventDefault();clip=copy(pickObjects());if(k==='x') removeSelected();if(k==='d') paste()}
    else if(cmd&&k==='v'&&clip.length){e.preventDefault();paste()}
    else if(k==='delete'||k==='backspace'){e.preventDefault();removeSelected()}
    else if(k==='escape'){if(cleanView){setCleanView(false);return}selected.clear();setPanel('');decorate();edit.disabled=true}
    else if(['v','p','m','e','h','t'].includes(k)&&!cmd){tool=({v:'Select',p:'Pen',m:'Magic Pen',e:'Erase',h:'Pan',t:'Text'})[k];markTool()}
    else if(['pageup','pagedown'].includes(k)){e.preventDefault();switchPage(Math.max(0,Math.min(doc.pages.length-1,doc.current+(k==='pagedown'?1:-1))))}
    else if(selected.size && ['arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
      e.preventDefault();const step=e.shiftKey?10:1;change(()=>pickObjects().filter(o=>!o.locked).forEach(o=>{o.x+=step*((k==='arrowright')-(k==='arrowleft'));o.y+=step*((k==='arrowdown')-(k==='arrowup'))}))
    }
  })
  function resetWriting(){
    clearTimeout(writingTimer)
    writingRun++
    writingItems=[]
    inkChoices=[]
  }
  function scheduleWriting(){
    clearTimeout(writingTimer)
    writingTimer=setTimeout(()=>{if(!gesture)void finishWriting()},1400)
  }
  function writingBatch(){
    const items=writingItems.filter(item=>page().objects.includes(item))
    return {items,strokes:items.map(item=>item.points.map(([x,y])=>[x+item.x,y+item.y]))}
  }
  function replaceWriting(items,value){
    const [x,y,,h]=worldBounds(items)
    const first=items[0],fontSize=Math.max(14,Math.min(160,(h-48)*.9))
    const text={...base('text',x+24,y+24-fontSize*.22),color:first.color,value,fontSize,font:'sans-serif'}
    textSize(text)
    change(()=>{
      const start=page().objects.indexOf(first),inkSet=new Set(items)
      page().objects=page().objects.filter(item=>!inkSet.has(item))
      page().objects.splice(start,0,text)
    })
  }
  async function prepareWriting(){
    const language=writingLanguage
    if(!supportsOfflineInk(language)||readyWriting.has('auto')||readyWriting.has(language))return
    if(!preparingWriting.has(language)){
      status.textContent='Downloading offline handwriting recognition…'
      preparingWriting.set(language,prepareOfflineInk(language).then(()=>{
        readyWriting.add(language)
        if(!disposed&&language===writingLanguage){
          status.textContent='Offline handwriting is ready.'
          if(panelName==='Handwriting Pen')drawPanel()
        }
      }).catch(error=>{
        if(!disposed&&language===writingLanguage)status.textContent=error.message
      }).finally(()=>preparingWriting.delete(language)))
    }
    await preparingWriting.get(language)
  }
  function writingCanvas(items,strokes){
    const [x,y,w,h]=worldBounds(items),canvas=el('canvas')
    const scale=Math.min(3,740/Math.max(w,h))
    canvas.width=Math.max(1,Math.ceil(w*scale));canvas.height=Math.max(1,Math.ceil(h*scale))
    const context=canvas.getContext('2d')
    context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height)
    context.scale(scale,scale)
    context.strokeStyle='#111111';context.fillStyle='#111111';context.lineCap='round';context.lineJoin='round'
    for(const stroke of strokes){
      context.lineWidth=Math.max(3,2/scale)
      context.beginPath()
      if(stroke.length===1){context.arc(stroke[0][0]-x,stroke[0][1]-y,2,0,Math.PI*2);context.fill();continue}
      stroke.forEach(([a,b],index)=>index?context.lineTo(a-x,b-y):context.moveTo(a-x,b-y))
      context.stroke()
    }
    // Remove the general notebook export margin so small words remain legible.
    const pad=Math.min(18,Math.max(1,(Math.min(w,h)-48)*.1))
    const cropped=el('canvas')
    cropped.width=Math.max(1,Math.ceil((w-48+2*pad)*scale))
    cropped.height=Math.max(1,Math.ceil((h-48+2*pad)*scale))
    const crop=cropped.getContext('2d')
    crop.fillStyle='#fff';crop.fillRect(0,0,cropped.width,cropped.height)
    crop.drawImage(canvas,-(24-pad)*scale,-(24-pad)*scale)
    return cropped
  }
  function acceptWritingChoice(value){
    const {items}=writingBatch()
    if(items.length){resetWriting();replaceWriting(items,value)}
  }
  async function finishWriting(){
    clearTimeout(writingTimer)
    const {items,strokes}=writingBatch()
    if(!items.length)return
    const language=writingLanguage,run=++writingRun
    let value='',choices=[],canvas
    if(supportsOfflineInk(language)){
      try{
        await prepareWriting()
        if(run!==writingRun||disposed)return
        if(readyWriting.has(language)||readyWriting.has('auto')){
          canvas=writingCanvas(items,strokes)
          const result=await recognizeOfflineInk(canvas,language)
          value=result.text;choices=result.choices
        }
      }catch(error){if(run===writingRun)status.textContent=error.message}
    }
    if(run!==writingRun||disposed)return
    if(!value&&writingVision){
      try{
        canvas??=writingCanvas(items,strokes)
        const result=await api('board-study','POST',{image:canvas.toDataURL('image/png').split(',')[1],task:'Read a pen sample',language},{timeout:35000})
        value=result.answer?.trim()||''
      }catch(error){if(run===writingRun)status.textContent=error.message}
    }
    if(!value&&!choices.length)value=await handwriting.recognize(strokes,language)
    if(run!==writingRun||disposed||!items.every(item=>page().objects.includes(item)))return
    if(value&&value.length<=100){
      resetWriting();replaceWriting(items,value)
    }else{
      inkChoices=choices
      status.textContent=choices.length?'Choose a transcription or keep the original ink.':'Could not confidently read this handwriting. Ink kept.'
      if(panelName==='Handwriting Pen')drawPanel()
    }
  }
  function editWriting(){
    const {items,strokes}=writingBatch()
    if(!items.length){status.textContent='Write a word with Handwriting Pen first.';return}
    clearTimeout(writingTimer);writingRun++
    const box=el('dialog',{class:'ob-text-dialog','aria-label':'Correct handwriting'})
    const input=el('input',{type:'text',maxlength:100,placeholder:'Type the intended word',dir:'auto'})
    const remember=tick(false,()=>{})
    const form=el('form',{},el('strong',{},'Correct handwriting'),field('Recognized text',input),
      field('Learn this example on this device',remember))
    form.append(el('div',{},button('Cancel',()=>box.close()),el('button',{type:'submit'},'Insert text')))
    form.onsubmit=event=>{
      event.preventDefault()
      const value=input.value.trim()
      if(!value||!items.every(item=>page().objects.includes(item)))return
      const taught=!remember.checked||teachWriting(strokes,writingLanguage,value)
      resetWriting();replaceWriting(items,value);box.close()
      if(!taught)status.textContent='Text inserted. This device could not save the handwriting example.'
    }
    box.append(form);root.append(box);box.addEventListener('close',()=>box.remove(),{once:true});box.showModal();input.focus()
  }
  async function boardSnapshot(){
    const r=surface.getBoundingClientRect(),matrix=surface.getScreenCTM().inverse()
    const a=new DOMPoint(r.left,r.top).matrixTransform(matrix),b=new DOMPoint(r.right,r.bottom).matrixTransform(matrix)
    const svg=pageSVG(page(),'snapshot',[a.x,a.y,b.x-a.x,b.y-a.y])
    const ratio=Math.min(1,1600/r.width,1200/r.height)
    svg.setAttribute('width',Math.max(1,Math.round(r.width*ratio)));svg.setAttribute('height',Math.max(1,Math.round(r.height*ratio)))
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
    try{const image=new Image();image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
  }
  async function insertImage(file,point,geometry=false){
    if(!file) return
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>4e6) throw new Error('Choose a PNG, JPEG or WebP image under 4 MB.')
      const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})
      const img=new Image();img.src=src;await img.decode()
      if(!root.isConnected) return
      const size=Math.min(1,box[2]*.6/img.naturalWidth,box[3]*.6/img.naturalHeight)
      const x=geometry?box[0]+(box[2]-img.naturalWidth*size)/2:point[0]
      const y=geometry?box[1]+(box[3]-img.naturalHeight*size)/2:point[1]
      const colours=geometry?geometryMasks(img):{}
      change(()=>{const o={...base('image',x,y),w:img.naturalWidth*size,h:img.naturalHeight*size,src,...colours};page().objects.push(o);selected=new Set([o.id]);tool='Select';if(geometry)panelName='Properties'})
      return true
    }catch(e){status.textContent=e.message||'Could not read this image.'}
  }
  imageInput.addEventListener('change',async()=>{const file=imageInput.files[0];imageInput.value='';await insertImage(file,[box[0]+box[2]*.2,box[1]+box[3]*.2])})
  surface.addEventListener('dragover',e=>e.preventDefault())
  surface.addEventListener('drop',e=>{e.preventDefault();insertImage(e.dataTransfer.files[0],position(e))})
  root.addEventListener('paste',e=>{
    if(e.target.closest('textarea,input')) return
    const item=Array.from(e.clipboardData?.items??[]).find(i=>i.type.startsWith('image/'))
    if(item){e.preventDefault();insertImage(item.getAsFile(),[box[0]+40,box[1]+40])}
  })
  restoreInput.addEventListener('change',async()=>{
    const file=restoreInput.files[0];restoreInput.value=''
    if(!file) return
    try {
      if(file.size>16e6) throw new Error('Choose a notebook under 16 MB.')
      const imported=JSON.parse(await file.text())
      if(!validNotebook(imported)) throw new Error('This file is not a supported OmniBoard notebook.')
      if(doc.pages.some(p=>p.objects.length)&&!confirm('Replace this notebook with the imported pages?')) return
      doc=imported;history.clear();future.clear();switchPage(doc.current)
    }catch(e){status.textContent=e.message||'Could not import the notebook.'}
  })
  async function explainPage(requestedTask){
    const d=dialog('Discuss this whiteboard page','<p>Send a snapshot of this page to your configured Ollama vision model.</p><form><label class="field">Task<select name="task"><option>Transcribe the handwriting</option><option>Explain the diagram</option><option>Check the equations</option><option>Transcribe the formula</option><option>Generate revision notes</option><option>Create a practice quiz</option></select></label><label class="field">Language<select name="language"><option>English</option><option>Hindi</option><option>Hinglish</option></select></label><button>Send page</button></form><p role="status" class="message"></p>');
    if(requestedTask)d.querySelector('[name="task"]').value=requestedTask==='Formula recognition'?'Transcribe the formula':'Transcribe the handwriting'
    d.querySelector('form').onsubmit=async e=>{
      e.preventDefault();const form=e.target,out=d.querySelector('.message'),btn=form.querySelector('button');btn.disabled=true;out.textContent='Reading the page…';
      const xml=new XMLSerializer().serializeToString(pageSVG(page(),'tutor-page'));
      const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));
      try{
        const img=new Image();img.src=url;await img.decode();
        const [, ,w,h]=worldBounds(page().objects),scale=Math.min(1,1400/Math.max(w,h)),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.ceil(w*scale));canvas.height=Math.max(1,Math.ceil(h*scale));
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        const r=await api('board-study','POST',{image:canvas.toDataURL('image/png').split(',')[1],task:form.elements.task.value,language:form.elements.language.value});out.textContent=r.answer;
      }catch(error){out.textContent=error.message;}finally{URL.revokeObjectURL(url);btn.disabled=false;}
    };
  }
  async function exportPage(format){
    try{
      const out=pageSVG(page(),'export-paper-'+uid())
      const xml=new XMLSerializer().serializeToString(out)
      const blob=new Blob([xml],{type:'image/svg+xml;charset=utf-8'})
      if(format==='svg'){download(page().name+'.svg',blob);return}
      const url=URL.createObjectURL(blob)
      try{
        const img=new Image();img.src=url;await img.decode()
        const [, ,w,h]=worldBounds(page().objects),ratio=Math.min(2,4096/Math.max(w,h))
        const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.ceil(w*ratio));canvas.height=Math.max(1,Math.ceil(h*ratio))
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
        const raster=await new Promise(resolve=>canvas.toBlob(resolve,'image/'+format,.94))
        if(!raster) throw new Error('Image export failed.')
        download(page().name+'.'+format,raster)
      }finally{URL.revokeObjectURL(url)}
    }catch(e){status.textContent=e.message||'Could not export this page.'}
  }
  function printPages(pages){
    const frame=el('iframe',{class:'ob-print-frame',title:'Notebook print preview'})
    root.append(frame)
    const d=frame.contentDocument
    d.title='OmniBoard notebook'
    const style=d.createElement('style')
    style.textContent='@page {size:landscape;margin:10mm} body{margin:0;font:14px system-ui} article{break-after:page} article:last-child{break-after:auto} h2{margin:0 0 2mm;font-size:14px} svg{width:100%;height:165mm}'
    d.head.append(style)
    for(const p of pages) d.body.append(el('article',{},el('h2',{},p.name),pageSVG(p,'print-'+p.id)))
    frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true})
    requestAnimationFrame(()=>frame.contentWindow?.print())
  }
  function cleanup(){for(const asset of offlineModels.values())if(asset)URL.revokeObjectURL(asset.url);offlineModels.clear();resetWriting();handwriting.close();document.removeEventListener('fullscreenchange',onFullscreenChange);mathTools.dispose();modelSearch.dispose();clearInterval(clockTick);kit.close();disposed=true;cancelAnimationFrame(frame);if(gesture?.drawing || gesture?.moved || writers.size) persist();observer.disconnect()}
  const observer=new MutationObserver(()=>{if(!root.isConnected) cleanup()})
  observer.observe(document.documentElement,{subtree:true,childList:true})
  mounted.set(container,cleanup)
  refresh()
  if(initialModel){try{insertModel(initialModel)}catch(error){status.textContent=error.message}}
  return cleanup
}
