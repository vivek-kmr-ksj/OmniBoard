import {esc} from './ui.js';
export async function mountStudio(host,route,store){
 const math=route==='math3d',id=math?'math':'geo',title=math?'3D graphing':'Geometry tools';
 const key='studio-storage-'+id;
 const saved=await store.load(key)||{};
 host.innerHTML='<div class="heading"><h1>'+esc(title)+'</h1><button data-expand>Expand workspace</button></div><iframe class="studio-frame" title="'+esc(title)+'" sandbox="allow-scripts allow-downloads allow-modals"></iframe>';
 const frame=host.querySelector('iframe'),expand=host.querySelector('button');
 frame.src='/simulations/studio-'+id+'.html#'+encodeURIComponent(JSON.stringify(saved));
 let pending,last;
 function changed(event){
  if(event.source!==frame.contentWindow||event.origin!=='null'||event.data?.type!=='omniStudio')return;
  const data=event.data.data;
  if(!data||Array.isArray(data)||typeof data!=='object'||JSON.stringify(data).length>1500000)return;
  last=data;clearTimeout(pending);pending=setTimeout(()=>{store.save(key,last);last=null;},120);
 }
 window.addEventListener('message',changed);
 expand.onclick=()=>{const large=host.classList.toggle('studio-expanded');expand.textContent=large?'Return to workspace':'Expand workspace';expand.setAttribute('aria-pressed',String(large));};
 return ()=>{window.removeEventListener('message',changed);clearTimeout(pending);if(last)store.save(key,last);};
}
