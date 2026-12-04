import {dialog} from './ui.js';
import {getDocument,GlobalWorkerOptions} from './vendor/pdf/pdf.js';
GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf/worker.js',import.meta.url).href;
export async function openSyllabus(file,title){
 if(!/^\/(?:aktu|boards|cbse-2027)\/[a-f0-9]{16}\.pdf(?:#page=\d+)?$/.test(file))throw Error('Unavailable document.');
 const modal=dialog(title,'<div class="syllabus-controls"><button data-prev disabled>Previous</button><label>Page <input data-page type="number" min="1" value="1" disabled></label><span data-total></span><button data-next disabled>Next</button></div><div class="syllabus-paper"><canvas></canvas></div><p role="status">Opening document…</p>');
 modal.classList.add('reading-pdf');
 const task=getDocument({url:file.split('#')[0],isEvalSupported:false,useSystemFonts:true});
 let pdf,page=Number(file.split('#page=')[1])||1,painting,version=0,closed=false;
 const get=q=>modal.querySelector(q),input=get('[data-page]'),status=get('[role=status]'),canvas=get('canvas');
 modal.addEventListener('close',()=>{closed=true;version++;painting?.cancel();task.destroy().catch(()=>{});modal.classList.remove('reading-pdf');},{once:true});
 async function show(n){
  const epoch=++version;painting?.cancel();
  page=Math.max(1,Math.min(pdf.numPages,Math.round(n)||1));input.value=page;
  get('[data-prev]').disabled=page===1;get('[data-next]').disabled=page===pdf.numPages;
  try{
   const sheet=await pdf.getPage(page);if(closed||epoch!==version)return;
   const size=sheet.getViewport({scale:1}),viewport=sheet.getViewport({scale:Math.min(1600/size.width,2200/size.height)});
   canvas.width=viewport.width;canvas.height=viewport.height;
   painting=sheet.render({canvasContext:canvas.getContext('2d'),viewport});await painting.promise;
   if(epoch===version){status.textContent='Page '+page+' of '+pdf.numPages;get('.syllabus-paper').scrollTop=0;}
  }catch(error){if(!closed&&epoch===version)status.textContent='This page could not be displayed.';}
 }
 try{pdf=await task.promise;if(closed)return;input.disabled=false;input.max=pdf.numPages;
 get('[data-total]').textContent='of '+pdf.numPages;input.onchange=()=>show(input.valueAsNumber);
 get('[data-prev]').onclick=()=>show(page-1);get('[data-next]').onclick=()=>show(page+1);await show(page);
 }catch{if(!closed)status.textContent='This PDF could not be opened.';}
}
