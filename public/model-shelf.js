import { workspaceId } from './workspace-id.js';

export async function mountModelShelf(host,user){
 const owner=user?.id||'guest';
 const db=await new Promise((resolve,reject)=>{
  const open=indexedDB.open('omni-educational-models',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('models',{keyPath:'id'}).createIndex('owner','owner');
  open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
 });
 function records(){
  return new Promise((resolve,reject)=>{const request=db.transaction('models').objectStore('models').index('owner').getAll(owner);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
 }
 host.innerHTML='<section class="pane"><h2>3D model library</h2><form class="tools"><label class="field">Subject<select name="subject">'+['Physics','Chemistry','Biology','Mathematics','Earth science','Engineering'].map(v=>'<option>'+v+'</option>').join('')+'</select></label><label class="field">Model file<input name="model" type="file" accept=".glb" required></label><button>Import GLB</button></form><p role="status"></p><div data-list></div><div data-view></div></section>';
 const form=host.querySelector('form'),status=host.querySelector('[role=status]'),view=host.querySelector('[data-view]');
 let activeURL,token=0,disposed=false;
 async function list(){
  const rows=[
   {subject:'Biology',title:'T4 bacteriophage',src:'/models/t4-bacteriophage.glb'},
   ...[1,2,3,4,5].map(style=>({
    subject:'Biology',title:'Phospholipid bilayer · style '+style,src:'/models/bilayer-'+style+'.glb'
   })),
   {subject:'Computer graphics',title:'Stanford Bunny · surface scan',src:'/models/stanford-bunny.glb'},
   {subject:'Mathematics',title:'Planar triangle mesh',src:'/models/planar-mesh.glb'},
   ...await records()
  ];if(disposed)return;
  const list=host.querySelector('[data-list]');list.replaceChildren();
  for(const subject of [...new Set(rows.map(r=>r.subject))].sort()){
   const heading=document.createElement('h3');heading.textContent=subject;list.append(heading);
   for(const r of rows.filter(r=>r.subject===subject)){
    const button=document.createElement('button');button.textContent=r.title;list.append(button);
    button.onclick=async()=>{
     const seq=++token;await import('./vendor/models/viewer.js');if(disposed||seq!==token)return;
     view.replaceChildren();if(activeURL)URL.revokeObjectURL(activeURL);activeURL=r.blob ? URL.createObjectURL(r.blob) : undefined;
     const model=document.createElement('model-viewer');model.setAttribute('camera-controls','');model.setAttribute('loading','eager');model.addEventListener('load',()=>{if(!disposed&&seq===token)status.textContent=r.title+' loaded.'});model.setAttribute('alt',r.title);model.style.cssText='width:100%;height:55vh;background:#eef3ee';model.addEventListener('error',()=>{status.textContent='The model could not be rendered.'});model.src=r.src || activeURL;view.append(model);model.scrollIntoView({block:"nearest"});
    };
   }
  }
 }
 form.onsubmit=async event=>{
  event.preventDefault();const file=form.elements.model.files[0];if(!file)return;
  try{
   const data=await file.arrayBuffer(),header=new DataView(data);
   if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==file.size||header.getUint32(16,true)!==0x4e4f534a)throw Error('Choose a glTF 2.0 binary model (.glb).');
   const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,header.getUint32(12,true))));
   if([...(gltf.buffers||[]),...(gltf.images||[])].some(r=>r.uri&&!r.uri.startsWith('data:')))throw Error('Export a GLB with all textures and geometry embedded.');
   if((gltf.extensionsUsed||[]).some(k=>['KHR_draco_mesh_compression','KHR_texture_basisu','EXT_meshopt_compression'].includes(k)))throw Error('Export an uncompressed GLB for this offline viewer.');
   const record={id:workspaceId(),owner,subject:form.elements.subject.value,title:file.name.replace(/\.glb$/i,''),blob:file};
   await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
   status.textContent='Saved on this device.';form.elements.model.value='';await list();
  }catch(error){status.textContent=error.message;}
 };
 await list();
 return ()=>{disposed=true;token++;view.replaceChildren();db.close();if(activeURL)URL.revokeObjectURL(activeURL);};
}
