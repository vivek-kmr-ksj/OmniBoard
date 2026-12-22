import {esc} from './ui.js';
import {offlineViewerSource} from './offline-model.js';

function dataPayload(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result.slice(reader.result.indexOf(',')+1));
  reader.onerror=()=>reject(reader.error);
  reader.readAsDataURL(blob);
 });
}

const boot=`
 const decode=id=>Uint8Array.from(atob(document.getElementById(id).textContent),c=>c.charCodeAt(0));
 const runtime=URL.createObjectURL(new Blob([decode('viewer-source')],{type:'text/javascript'}));
 try{
  await import(runtime);
  const sources=new Map();
  for(const model of document.querySelectorAll('model-viewer')){
   const key=model.dataset.asset;
   if(!sources.has(key))sources.set(key,URL.createObjectURL(new Blob([decode(key)],{type:'model/gltf-binary'})));
   model.addEventListener('error',()=>{document.querySelector('[role=status]').textContent='A model could not be rendered on this device.';});
   model.setAttribute('src',sources.get(key));
  }
 }catch{document.querySelector('[role=status]').textContent='The offline viewer could not start in this browser.';}
 finally{URL.revokeObjectURL(runtime);}
`;

export async function offlinePageFile(page,output,assets){
 if(!assets.size)throw Error('Save a 3D model for offline use before downloading this page.');
 if([...assets.values()].reduce((total,file)=>total+file.size,0)>100*1024*1024){
  throw Error('This offline page exceeds 100 MB of model files. Export the models on separate pages.');
 }
 const ids=new Map([...assets.keys()].map((key,index)=>[key,'model-file-'+index]));
 const credits=new Set();
 for(const o of page.objects){
  if(o.kind!=='model'||!ids.has(o.modelId))continue;
  const group=output.querySelector('[data-object="'+CSS.escape(o.id)+'"]');
  const frame=document.createElementNS(output.namespaceURI,'foreignObject');
  frame.setAttribute('width',o.w);frame.setAttribute('height',o.h);
  const model=document.createElement('model-viewer');
  model.setAttribute('alt',o.title);model.setAttribute('camera-controls','');
  model.setAttribute('interaction-prompt','none');model.setAttribute('data-asset',ids.get(o.modelId));
  frame.append(model);group.replaceChildren(frame);
  if(o.creator)credits.add(o.title+' — '+o.creator+' (Sketchfab)');
 }
 const svg=new XMLSerializer().serializeToString(output);
 const parts=await Promise.all([...assets].map(async ([key,file])=>
  '<script type="application/octet-stream" id="'+ids.get(key)+'">'+await dataPayload(file)+'</script>'));
 const runtime=await dataPayload(await offlineViewerSource());
 const skipped=page.objects.some(o=>o.kind==='model'&&!assets.has(o.modelId));
 return new Blob(['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; style-src \'unsafe-inline\'; connect-src blob: data:; img-src blob: data:; worker-src blob:">',
  '<title>'+esc(page.name)+' · OmniBoard</title><style>body{margin:0;background:#eaf0e8;color:#20352c;font:16px system-ui}header,footer{padding:.75rem 1rem}h1,p{margin:.2rem 0}main>svg{display:block;width:100%;height:auto;max-height:80vh;pointer-events:none}main foreignObject,main model-viewer{pointer-events:auto}model-viewer{display:block;width:100%;height:100%;background:#192c37;touch-action:none}</style>',
  '<header><h1>'+esc(page.name)+'</h1><p>Drag to rotate. Scroll or pinch to zoom.</p><p role="status">'+(skipped?'Models without a saved GLB appear as labels.':'')+'</p></header><main>',
  svg,'</main>',credits.size?'<footer>'+[...credits].map(text=>'<p>'+esc(text)+'</p>').join('')+'</footer>':'',
  '<script type="application/octet-stream" id="viewer-source">'+runtime+'</script>',...parts,
  '<script type="module">'+boot+'</script></html>'],{type:'text/html'});
}
