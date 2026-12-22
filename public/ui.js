export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 expand:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',move:'M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',arrowUp:'M12 19V5m-6 6 6-6 6 6',arrowDown:'M12 5v14m-6-6 6 6 6-6',minus:'M5 12h14',rotate:'M4 12a8 8 0 1 1 8 8M4 12V5m0 7h7',reset:'M4 12a8 8 0 1 1 8 8m-8-8V5m0 7h7',
 home:'M3 10l9-7 9 7v11h-6v-7H9v7H3z',board:'M3 4h18v13H3z M12 17v4m-4 1 4-3 4 3',
 lab:'M9 3h6m-5 0v6L3.7 19a1.2 1.2 0 0 0 1 2h14.6a1.2 1.2 0 0 0 1-2L14 9V3M7 15h10',
 cube:'m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5m-9 5v10',book:'M4 3h14a2 2 0 0 1 2 2v16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2z M7 3v18m4-13h5',
 class:'M2 4h20v12H11m-6 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-4 5c0-5 9-5 9 0m6-5v4m-3 1h6',
 tutor:'M4 4h16v13H9l-5 4z M8 8h8m-8 4h5',chart:'M3 3v18h18M7 16v-4m5 4V7m5 9v-6',
 layers:'m3 8 9-5 9 5-9 5z M3 12l9 5 9-5M3 16l9 5 9-5',settings:'M4 6h16M4 12h16M4 18h16m-12-15v6m8 0v6m-5 0v6',
 plus:'M12 4v16M4 12h16',search:'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',arrow:'M5 12h14m-6-6 6 6-6 6',
 chevron:'m9 5 7 7-7 7',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9-6v6l4 2',person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21c0-9 16-9 16 0z',
 menu:'M3 6h18M3 12h18M3 18h18',folder:'M3 6h7l2 2h9v12H3z',activity:'M2 13h5l3-8 4 14 3-6h5',grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM9 9c0-4 8-4 6 1-1 2-3 1-3 4m0 2v1',
 pencil:'m4 16 12-12 4 4L8 20l-5 1z M14 6l4 4',play:'m8 4 11 8-11 8z',check:'m4 12 5 5L20 6',
 science:'M3 20h18M8 20l2-6m3 6-1-4M7 5l4-3 6 9-4 3z M14 15c4 1 6-4 3-6',calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18',download:'M12 2v13m-6-6 6 6 6-6M3 17v4h18v-4',list:'M4 6h16M4 12h16M4 18h16'
};
export function icon(k,size=20){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[k]||paths.grid)+'"/></svg>';}
export async function api(path,method='GET',body,{timeout=150000}={}){
 const response=await fetch('/api/'+path,{
  method,headers:body?{'Content-Type':'application/json'}:{},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(timeout)
 });
 const data=await response.json().catch(error=>{
  if(response.ok)throw error;
  return {};
 });
 if(!response.ok)throw Object.assign(new Error(data.error||'OmniBoard could not complete the request. Try again.'),{status:response.status});
 return data;
}
let timer;
export function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),4200);}
export function dialog(title,content){const d=document.querySelector('#modal');d.innerHTML='<div class="dialog-head"><h2>'+esc(title)+'</h2><button class="iconbtn x" aria-label="Close">×</button></div>'+content;d.querySelector('.x').onclick=()=>d.close();if(!d.open)d.showModal();return d;}
export function formData(f){return Object.fromEntries(new FormData(f));}
export function bindForm(el,fn){el.onsubmit=async e=>{e.preventDefault();const button=e.submitter;if(button)button.disabled=true;try{await fn(formData(el));}catch(err){toast(err.message);}finally{if(button)button.disabled=false;}};}
export function download(name,data,type='application/json'){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
