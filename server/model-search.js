import {fail} from './core.js';

const searchURL='https://api.sketchfab.com/v3/search';
const cursorPattern=/^[A-Za-z0-9_+=/-]{1,160}$/;
const text=(value,length)=>typeof value==='string'?value.trim().slice(0,length):'';

function thumbnail(images){
 const available=(Array.isArray(images)?images:[]).filter(image=>{
  try{
   const url=new URL(image.url);
   return url.origin==='https://media.sketchfab.com'&&!url.username&&!url.password&&Number.isFinite(image.width);
  }catch{return false;}
 });
 return available.sort((a,b)=>Math.abs(a.width-300)-Math.abs(b.width-300))[0]?.url||'';
}

export async function searchModels(params,fetchSearch=fetch){
 const query=(params.get('q')||'').trim().replace(/\s+/g,' ');
 const cursor=params.get('cursor')||'';
 if(!query||query.length>120)fail(400,'Enter a model name or topic up to 120 characters.');
 if(cursor&&!cursorPattern.test(cursor))fail(400,'This results page is invalid. Run the search again.');
 const url=new URL(searchURL);
 url.search=new URLSearchParams({type:'models',q:query,count:'18',source:'omniboard'});
 if(cursor)url.searchParams.set('cursor',cursor);

 let result;
 try{
  const response=await fetchSearch(url,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('Search provider returned an error.');
  result=await response.json();
  if(!Array.isArray(result?.results))throw Error('Unexpected search response.');
 }catch{
  fail(503,'The 3D model catalog is temporarily unavailable. Try again in a moment.');
 }
 const models=result.results.slice(0,18).flatMap(model=>{
  if(!model||typeof model.uid!=='string'||!/^[a-f0-9]{32}$/.test(model.uid))return [];
  const name=text(model.name,140);
  if(!name)return [];
  return [{id:model.uid,name,creator:text(model.user?.displayName,100)||text(model.user?.username,100),
   thumbnail:thumbnail(model.thumbnails?.images)}];
 });
 const next=result.cursors?.next;
 return {models,next:typeof next==='string'&&cursorPattern.test(next)&&next!==cursor?next:null};
}
