import {compileExpression} from './math.js';
import {esc} from './ui.js';
export async function mountStudio(host,route,store){
 if(route==='math3d'||route==='graphing')return mountGraph(host,store);
 const id='geo',title='Geometry tools';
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

async function mountGraph(host,store){
 const key='studio-graphing-2d';
 const saved=await store.load(key);
 const expressions=Array.isArray(saved?.expressions)?saved.expressions.filter(v=>typeof v==='string'):['y = x^2'];
 const colors=['#2369bc','#b43841','#158151','#8b4aa6','#b06915'];
 let cx=saved?.cx??0,cy=saved?.cy??0,scale=saved?.scale??38,pending,dirty=false,drag=null;
 host.innerHTML='<div class="heading"><h1>2D graphing</h1><button data-expand>Expand workspace</button></div><div class="graph-work"><aside><h2>Expressions</h2><div data-rows></div><button data-add>+ Expression</button><small role="status"></small></aside><section><svg aria-label="Coordinate plane" role="img"></svg><div class="graph-zoom"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button>Reset view</button></div></section></div>';
 const q=s=>host.querySelector(s),plane=q('svg'),rows=q('[data-rows]'),ns='http://www.w3.org/2000/svg';
 const curves=[];
 function persist(){
   if(!dirty)return;dirty=false;
   store.save(key,{expressions:[...expressions],cx,cy,scale}).catch(()=>{q('[role=status]').textContent='Could not save this graph.';});
 }
 function changed(){dirty=true;clearTimeout(pending);pending=setTimeout(persist,200);}
 function compile(value){
   const s=value.toLowerCase().trim().replace(/^(?:y|f\s*\(x\))\s*=\s*/,'').replaceAll('π','pi').replaceAll('²','^2').replaceAll('³','^3').replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/').replace(/\blog\(/g,'log10(').replace(/(\d|\))\s*(?=x|pi|\(|sin|cos|tan)/g,'$1*').replace(/\bx\s*\(/g,'x*(');
   return s?compileExpression(s):null;
 }
 function draw(){
   const {width:w,height:h}=plane.getBoundingClientRect();if(w<1||h<1)return;
   const parts=document.createDocumentFragment();
   function shape(tag,attrs,text){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;parts.append(el);}
   const ox=w/2-cx*scale,oy=h/2+cy*scale;
   const rough=55/scale,base=10**Math.floor(Math.log10(rough)),step=base*([1,2,5,10].find(v=>v>=rough/base)??10);
   const startX=Math.ceil(-ox/(scale*step)),startY=Math.ceil((oy-h)/(scale*step));
   for(let n=0;n<w/(scale*step)+1;n++){
     const i=startX+n,x=ox+i*step*scale;
     shape('line',{x1:x,x2:x,y1:0,y2:h,stroke:i?'#e0e6e7':'#657275'});
     shape('text',{x:x+3,y:Math.max(14,Math.min(h-4,oy+14))},String(+(i*step).toPrecision(6)));
   }
   for(let n=0;n<h/(scale*step)+1;n++){
     const i=startY+n,y=oy-i*step*scale;
     shape('line',{x1:0,x2:w,y1:y,y2:y,stroke:i?'#e0e6e7':'#657275'});
     if(i)shape('text',{x:Math.max(3,Math.min(w-35,ox+4)),y:y-3},String(+(i*step).toPrecision(6)));
   }
   curves.forEach((fn,i)=>{
     if(!fn)return;let path='',last=null;
     for(let px=0;px<=w;px++){
       const y=oy-fn((px-ox)/scale)*scale;
       if(!Number.isFinite(y)||y < -h||y > 2*h){last=null;continue;}
       path+=(last===null||Math.abs(y-last)>h?'M':'L')+px+' '+y.toFixed(2);last=y;
     }
     shape('path',{d:path,fill:'none',stroke:colors[i%colors.length],'stroke-width':2.5,'aria-label':expressions[i]});
   });
   plane.replaceChildren(parts);
 }
 function buildRows(){
   rows.replaceChildren();curves.length=0;
   expressions.forEach((value,i)=>{
     const row=document.createElement('div'),input=document.createElement('input'),remove=document.createElement('button'),error=document.createElement('small');
     row.className='graph-row';input.setAttribute('aria-label','Expression '+(i+1));input.value=value;input.placeholder='y = sin(x)';input.spellcheck=false;input.maxLength=256;input.style.borderLeftColor=colors[i%colors.length];
     remove.textContent='×';remove.setAttribute('aria-label','Remove expression '+(i+1));remove.onclick=()=>{expressions.splice(i,1);buildRows();changed();};
     function update(){try{curves[i]=compile(input.value);error.textContent='';}catch(e){curves[i]=null;error.textContent=e.message;}input.setAttribute('aria-invalid',String(!!error.textContent));}
     input.oninput=()=>{expressions[i]=input.value;update();draw();changed();};
     input.onkeydown=e=>{if(e.key==='Enter')q('[data-add]').click();};
     update();row.append(input,remove,error);rows.append(row);
   });draw();
 }
 q('[data-add]').onclick=()=>{expressions.push('');buildRows();rows.lastChild.querySelector('input').focus();changed();};
 function zoom(f,x=0,y=0){const next=Math.max(3,Math.min(2500,scale*f));cx+=x*(1/scale-1/next);cy-=y*(1/scale-1/next);scale=next;draw();changed();}
 const [plus,minus,reset]=host.querySelectorAll('.graph-zoom button');plus.onclick=()=>zoom(1.4);minus.onclick=()=>zoom(1/1.4);reset.onclick=()=>{cx=cy=0;scale=38;draw();changed();};
 plane.onwheel=e=>{e.preventDefault();const r=plane.getBoundingClientRect();zoom(Math.exp(-Math.sign(e.deltaY)*.15),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);};
 plane.onpointerdown=e=>{if(drag)return;plane.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};};
 plane.onpointermove=e=>{if(drag?.id!==e.pointerId)return;cx-=(e.clientX-drag.x)/scale;cy+=(e.clientY-drag.y)/scale;drag.x=e.clientX;drag.y=e.clientY;draw();changed();};
 plane.onlostpointercapture=()=>drag=null;
 q('[data-expand]').onclick=e=>{const on=host.classList.toggle('studio-expanded');e.target.textContent=on?'Return to workspace':'Expand workspace';};
 const observer=new ResizeObserver(draw);observer.observe(plane);buildRows();window.addEventListener('pagehide',persist);
 return ()=>{observer.disconnect();window.removeEventListener('pagehide',persist);clearTimeout(pending);persist();};
}
