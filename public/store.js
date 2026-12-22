import {api,toast} from './ui.js';
const opened=new Promise((resolve,reject)=>{const r=indexedDB.open('omniboard-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
async function op(mode,action){const db=await opened;return new Promise((resolve,reject)=>{const tx=db.transaction('records',mode),req=action(tx.objectStore('records'));tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
export function workspace(user){
 const prefix=(user?.id||'guest')+'/',rows=new Map(),loaded=new Set(),reading=new Map();let chain=Promise.resolve(),closed=false;
 const serial=fn=>{const t=chain.then(fn);chain=t.catch(()=>{});return t;};
 const put=async (k,r)=>{await op('readwrite',s=>s.put(r,prefix+k));rows.set(k,r);};
 async function pull(scope=''){
  if(!user||closed)return;
  let cursor='';
  do{
   const page=await api('records?'+new URLSearchParams({after:cursor,prefix:scope}));
   if(closed)return;
   for(const r of page.records){if(!rows.get(r.key)?.dirty)await put(r.key,{value:r.body,revision:r.revision});loaded.add(r.key);}
   cursor=page.next;
  }while(cursor!==null);
 }
 async function push(k){const r=rows.get(k);if(!user||closed||!r?.dirty)return;
 try{const res=await api('records/'+encodeURIComponent(k),'PUT',{value:r.value,revision:r.revision});await put(k,{value:r.value,revision:res.revision});}
 catch(e){if(e.status===409){const backup='recovered-'+Date.now()+'-'+k;await put(backup,{...r,revision:0,dirty:true});await put(k,{...r,dirty:false});await pull();toast('Conflicting edits saved as a recovery copy in Settings.');}else if(e.status)toast(e.message);}
 }
 async function read(key){
  if(!user||closed||loaded.has(key)||rows.get(key)?.dirty||!navigator.onLine)return;
  if(!reading.has(key))reading.set(key,(async()=>{
   try{
    const {record}=await api('records/'+encodeURIComponent(key),'GET',undefined,{timeout:8000});
    await serial(async()=>{
     if(closed)return;
     const cached=rows.get(key);
     if(!cached?.dirty&&record&&(!cached||record.revision>=cached.revision))await put(key,record);
     loaded.add(key);
    });
   }catch{}finally{reading.delete(key);}
  })());
  await reading.get(key);
 }
 const flush=async()=>{for(const [key,record] of rows)if(record.dirty)await serial(()=>push(key));};
 const sync=(scope='')=>serial(()=>pull(scope));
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

 },
 load:async (k,{local=false}={})=>{if(!local)await read(k);return structuredClone(rows.get(k)?.value??null);},
 save:async(k,value)=>{await read(k);await serial(()=>put(k,{value:structuredClone(value),revision:rows.get(k)?.revision||0,dirty:true}));if(user)serial(()=>push(k)).catch(e=>toast(e.message));},
 entries:(startsWith='')=>[...rows].filter(([key])=>key.startsWith(startsWith)).map(([k,r])=>[k,structuredClone(r.value) ]),sync,flush,close(){closed=true;},
 async clear(){await serial(async()=>{for(const k of rows.keys())await op('readwrite',s=>s.delete(prefix+k));rows.clear();});}
 };
}
