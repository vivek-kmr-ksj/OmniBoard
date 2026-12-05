import {api,toast} from './ui.js';
const opened=new Promise((resolve,reject)=>{const r=indexedDB.open('omniboard-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
async function op(mode,action){const db=await opened;return new Promise((resolve,reject)=>{const tx=db.transaction('records',mode),req=action(tx.objectStore('records'));tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
export function workspace(user){
 const prefix=(user?.id||'guest')+'/',rows=new Map();let chain=Promise.resolve();
 const serial=fn=>{const t=chain.then(fn);chain=t.catch(()=>{});return t;};
 const put=async (k,r)=>{await op('readwrite',s=>s.put(r,prefix+k));rows.set(k,r);};
 async function pull(){if(!user)return;const remote=await api('records');for(const r of remote){if(!rows.get(r.key)?.dirty)await put(r.key,{value:r.body,revision:r.revision});}}
 async function push(k){const r=rows.get(k);if(!user||!r?.dirty||!navigator.onLine)return;
 try{const res=await api('records/'+encodeURIComponent(k),'PUT',{value:r.value,revision:r.revision});await put(k,{value:r.value,revision:res.revision});}
 catch(e){if(e.status===409){const backup='recovered-'+Date.now()+'-'+k;await put(backup,{...r,revision:0,dirty:true});await put(k,{...r,dirty:false});await pull();toast('Conflicting edits saved as a recovery copy in Settings.');}else if(e.status)toast(e.message);}
 }
 const sync=()=>serial(async()=>{await pull();for(const k of rows.keys())await push(k);});
 return {async init(){
   // All workspace keys begin with the account ID followed by '/'.
   const range=IDBKeyRange.bound(prefix,prefix.slice(0,-1)+'0',false,true);
   await op('readonly',store=>{
     const request=store.openCursor(range);
     request.onsuccess=()=>{
       const cursor=request.result;
       if(!cursor)return;
       rows.set(cursor.key.slice(prefix.length),cursor.value);
       cursor.continue();
     };
     return request;
   });
   if(user)await sync().catch(()=>{});
 },
 load:async k=>structuredClone(rows.get(k)?.value??null),
 save:(k,value)=>serial(async()=>{await put(k,{value:structuredClone(value),revision:rows.get(k)?.revision||0,dirty:true});}).then(()=>{if(user)serial(()=>push(k)).catch(e=>toast(e.message));}),
 entries:(startsWith='')=>[...rows].filter(([key])=>key.startsWith(startsWith)).map(([k,r])=>[k,structuredClone(r.value)]),sync,
 async clear(){await serial(async()=>{for(const k of rows.keys())await op('readwrite',s=>s.delete(prefix+k));rows.clear();});}
 };
}
