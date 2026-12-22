const viewerPath='./vendor/models/viewer.js';
let database,viewer;
const limit=40*1024*1024;

function open(){
 return database??=new Promise((resolve,reject)=>{
  const request=indexedDB.open('omniboard-offline-models',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('files');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>{database=null;reject(request.error);};
 });
}

async function files(mode,action){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('files',mode),request=action(transaction.objectStore('files'));
  transaction.oncomplete=()=>resolve(request?.result);
  transaction.onabort=()=>reject(transaction.error||Error('Could not save the offline model.'));
 });
}

export async function validateGLB(file){
 if(!file||file.size<20||file.size>limit)throw Error('Choose a GLB file under 40 MB.');
 const header=new DataView(await file.slice(0,20).arrayBuffer());
 const length=header.getUint32(12,true);
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||
    header.getUint32(8,true)!==file.size||header.getUint32(16,true)!==0x4e4f534a||
    !length||length>8*1024*1024||length>file.size-20||length%4!==0){
  throw Error('Choose a valid glTF 2.0 binary model (.glb).');
 }
 let scene;
 try{scene=JSON.parse(await file.slice(20,20+length).text());}catch{throw Error('This GLB contains invalid model data.');}
 if(scene?.asset?.version!=='2.0'||!Array.isArray(scene.meshes)||!scene.meshes.length)throw Error('This GLB has no 3D mesh.');
 for(const list of [scene.buffers,scene.images]){
  if(list===undefined)continue;
  if(!Array.isArray(list)||list.some(item=>!item||item.uri!==undefined&&
      (typeof item.uri!=='string'||!/^data:(?:application\/(?:octet-stream|gltf-buffer)|image\/(?:png|jpeg|webp));base64,/i.test(item.uri)))){
   throw Error('Export the GLB with all geometry and textures embedded.');
  }
 }
 const uses=[scene.extensionsUsed,scene.extensionsRequired];
 if(uses.some(list=>list!==undefined&&(!Array.isArray(list)||list.some(name=>
   ['KHR_draco_mesh_compression','KHR_texture_basisu','EXT_meshopt_compression','EXT_texture_avif'].includes(name))))){
  throw Error('Export an uncompressed GLB with PNG, JPEG or WebP textures for offline use.');
 }
 return new Blob([file],{type:'model/gltf-binary'});
}

export function loadOfflineViewer(){
 return viewer??=import('./vendor/models/viewer.js').catch(error=>{viewer=null;throw error;});
}

export function readOfflineModel(owner,modelId){
 return files('readonly',store=>store.get([owner,modelId]));
}

export async function saveOfflineModel(owner,modelId,file){
 const blob=await validateGLB(file);
 await loadOfflineViewer();
 await files('readwrite',store=>store.put(blob,[owner,modelId]));
 return blob;
}

export async function offlineViewerSource(){
 const key=['runtime',viewerPath];
 const saved=await files('readonly',store=>store.get(key));
 if(saved)return saved;
 const response=await fetch(new URL(viewerPath,import.meta.url));
 if(!response.ok)throw Error('Connect once to prepare the offline viewer.');
 const source=await response.blob();
 await files('readwrite',store=>store.put(source,key));
 return source;
}
