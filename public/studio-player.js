import {graphImage} from './graph-image.js';
import {compileExpression} from './math.js';
import {esc} from './ui.js';
function addGraphCopy(host){
 const button=document.createElement('button'),status=document.createElement('small');
 button.type='button';button.textContent='Copy graph for whiteboard';status.setAttribute('role','status');
 host.querySelector('.heading').append(button,status);
 button.onclick=async()=>{
  try{
   await navigator.clipboard.write([new ClipboardItem({'image/png':graphImage(host)})]);
   status.textContent='Copied. Open the whiteboard and paste.';
  }catch{status.textContent='Open this graph in Whiteboard → Maths and choose Insert graph on board.';}
 };
}
export async function mountStudio(host,route,store,{graphEngine='omni'}={}){
 if(route==='math3d'||route==='graphing'){const close=await mountGraph(host,store);addGraphCopy(host);return close;}
 if(route==='graph3d')return mountGraphEngines(host,store,graphEngine);
 return mountEmbeddedStudio(host,store);
}
async function mountEmbeddedStudio(host,store){
 const key='studio-storage-geo',title='Geometry tools';
 const saved=await store.load(key)||{};
 host.innerHTML='<div class="heading"><h1>'+esc(title)+'</h1><button data-expand>Expand workspace</button></div><iframe class="studio-frame" title="'+esc(title)+'" sandbox="allow-scripts allow-downloads allow-modals"></iframe>';
 const frame=host.querySelector('iframe'),expand=host.querySelector('button');
 frame.src='/simulations/studio-geometry.html'+(Object.keys(saved).length?'#'+encodeURIComponent(JSON.stringify(saved)):'');
 let pending,last;
 function persist(){if(last){store.save(key,last).catch(()=>{status.textContent='Could not save this workspace.';});last=null;}}
 const status=document.createElement('small');
 status.setAttribute('role','status');
 host.append(status);
 function changed(event){
  if(event.source!==frame.contentWindow||event.origin!=='null'||event.data?.type!=='omniStudio')return;
  const data=event.data.data;
  if(!data||Array.isArray(data)||typeof data!=='object'||JSON.stringify(data).length>1500000)return;
  last=data;clearTimeout(pending);pending=setTimeout(persist,120);
 }
 window.addEventListener('message',changed);
 expand.onclick=()=>{const large=host.classList.toggle('studio-expanded');expand.textContent=large?'Return to workspace':'Expand workspace';expand.setAttribute('aria-pressed',String(large));};
 return ()=>{window.removeEventListener('message',changed);clearTimeout(pending);persist();};
}

export function mountOnlineTool(host,title,url){
 const heading=document.createElement('div');
 heading.className='heading';
 const name=document.createElement('h1');
 name.textContent=title;
 const expand=document.createElement('button');
 expand.type='button';
 expand.textContent='Expand workspace';
 expand.setAttribute('aria-pressed','false');
 const note=document.createElement('p');
 note.className='meta';
 note.textContent='Loads the original website. Internet required.';
 const frame=document.createElement('iframe');
 frame.className='studio-frame';
 frame.title=title;
 frame.referrerPolicy='no-referrer';
 frame.setAttribute('sandbox','allow-scripts allow-same-origin');
 frame.src=url;
 expand.onclick=()=>{
  const expanded=host.classList.toggle('studio-expanded');
  expand.textContent=expanded?'Return to workspace':'Expand workspace';
  expand.setAttribute('aria-pressed',String(expanded));
 };
 heading.append(name,expand);
 host.replaceChildren(heading,note,frame);
 return ()=>{host.classList.remove('studio-expanded');frame.remove();};
}

async function mountGraphEngines(host,store,engine){
 host.innerHTML='<div class="spatial-tabs" aria-label="3D graphing tools"><button type="button" data-engine="desmos">Desmos 3D · Online</button><button type="button" data-engine="math3d">Math3D · Online</button><button type="button" data-engine="omni">OmniBoard 3D</button></div><div data-graph-engine></div>';
 const content=host.querySelector('[data-graph-engine]');
 const buttons=[...host.querySelectorAll('[data-engine]')];
 let current,cleanup,closed=false;
 async function show(next){
  if(current===next)return;
  current=next;
  cleanup?.();
  cleanup=null;
  const pane=document.createElement('div');
  content.replaceChildren(pane);
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.engine===next));
  try{
   const dispose=next==='desmos'
    ?mountOnlineTool(pane,'Desmos 3D','https://www.desmos.com/3d?lang=en&embed')
    :next==='math3d'?mountOnlineTool(pane,'Math3D','https://www.math3d.org/'):await mountSpatialGraph(pane,store);
   if(next==='omni')addGraphCopy(pane);
   if(closed||!content.contains(pane)){dispose();return;}
   cleanup=dispose;
  }catch(error){
   pane.textContent='Could not open this graphing tool. '+error.message;
   if(content.contains(pane))current=null;
  }
 }
 for(const button of buttons)button.onclick=()=>show(button.dataset.engine);
 await show(engine);
 return ()=>{closed=true;cleanup?.();};
}

export async function mountGraph(host,store,{key='studio-graphing-2d',title='OmniBoard 2D graphing'}={}){
 const saved=await store.load(key);
 const expressions=Array.isArray(saved?.expressions)?saved.expressions.filter(v=>typeof v==='string'):['y = x^2'];
 const colors=['#2369bc','#b43841','#158151','#8b4aa6','#b06915'];
 let cx=saved?.cx??0,cy=saved?.cy??0,scale=saved?.scale??38,pending,dirty=false,drag=null;
 host.innerHTML='<div class="heading"><h1>'+esc(title)+'</h1><button data-expand>Expand workspace</button></div><div class="graph-work"><aside><h2>Expressions</h2><div data-rows></div><button data-add>+ Expression</button><small role="status"></small></aside><section><svg aria-label="Coordinate plane" role="img"></svg><div class="graph-zoom"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button>Reset view</button></div></section></div>';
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

const spatialColors=['#256bb2','#b84749','#238660','#884c9d','#b26918'];

function spatialRelation(text){
 const pieces=text.trim().toLowerCase().replaceAll('²','^2').replaceAll('³','^3').replaceAll('π','pi').replaceAll('−','-').replaceAll('≤','<=').replaceAll('≥','>=').split(/(<=|>=|=|<|>)/);
 if(pieces.length!==3)throw Error('Enter an equation or inequality, e.g. z = x² + y².');
 const compile=side=>compileExpression(side.replace(/(\d|\))\s*(?=[xyza(])/g,'$1*'),['x','y','z','a']);
 const lhs=compile(pieces[0]),rhs=compile(pieces[2]),op=pieces[1];
 return {value:p=>lhs(p)-rhs(p),inside:v=>op==='<'?v<0:op==='<='?v<=0:op==='>'?v>0:op==='>='?v>=0:false};
}

// Draw level contours on three perpendicular families of slices.
function sampleSpatial(relation,a,extent,cut=null){
 const lines=[],dots=[],n=22,side=n+1,step=2*extent/n,values=new Float64Array(side**3);
 const index=(i,j,k)=>(i*side+j)*side+k,coord=i=>i*step-extent;
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)for(let k=0;k<=(cut===null?n:0);k++){
   const p=[coord(i),coord(j),cut??coord(k)],v=relation.value({x:p[0],y:p[1],z:p[2],a});
   values[index(i,j,k)]=v;
   if(i%2===0&&j%2===0&&k%2===0&&Number.isFinite(v)&&relation.inside(v))dots.push(p);
 }
 const offsets=[[0,0],[1,0],[1,1],[0,1]];
 for(let axis=cut===null?0:2;axis<3;axis++)for(let slice=0;slice<=(cut===null?n:0);slice+=2){
   for(let u=0;u<n;u++)for(let v=0;v<n;v++){
     const corners=offsets.map(([du,dv])=>axis===0?[slice,u+du,v+dv]:axis===1?[u+du,slice,v+dv]:[u+du,v+dv,slice]);
     const heights=corners.map(p=>values[index(...p)]);
     if(!heights.every(Number.isFinite))continue;
     const hits=[];
     for(let e=0;e<4;e++){
       const h=heights[e],next=(e+1)%4,t=heights[next];
       if((h<0)===(t<0))continue;
       const frac=h/(h-t);
       const p=corners[e].map((x,d)=>d===2&&cut!==null?cut:coord(x+frac*(corners[next][d]-x)));
       hits.push(p);
     }
     for(let h=1;h<hits.length;h+=2)lines.push([hits[h-1],hits[h]]);
   }
 }
 return {lines,dots};
}

async function mountSpatialGraph(host,store){
 const key='studio-graphing-3d',saved=await store.load(key)||{};
 const expressions=Array.isArray(saved.expressions)?saved.expressions.filter(x=>typeof x==='string'):['x^2 + y^2 + z^2 = a^2'];
 let a=Number.isFinite(saved.a)?saved.a:2,yaw=saved.yaw??.65,tilt=saved.tilt??.42,extent=saved.extent??4,axes=saved.axes!==false;
 let slicing=saved.slicing===true,cut=Number.isFinite(saved.cut)?saved.cut:0;
 let panX=Number.isFinite(saved.panX)?saved.panX:0,panY=Number.isFinite(saved.panY)?saved.panY:0;
 let panning=false;
 const objects=Array.isArray(saved.objects)?saved.objects.filter(o=>['point','segment','vector','curve','surface'].includes(o?.kind)).slice(0,25):[];
 const shapes={
  point:['Point','x, y, z',['1','1','2']],
  segment:['Segment','Start x, y, z; end x, y, z',['0','0','0','2','1','2']],
  vector:['Vector','Tail x, y, z; tip x, y, z',['0','0','0','1','2','3']],
  curve:['Parametric curve','Coordinates as functions of t',['cos(t)','sin(t)','t/4','0','2*pi']],
  surface:['Parametric surface','Coordinates as functions of u and v',['cos(u)*sin(v)','sin(u)*sin(v)','cos(v)','0','2*pi','0','pi']]
 };
 let meshes=[],construction=[],drag=null,renderFrame=0,saveTimer,editTimer,dirty=false,animation;
 host.innerHTML='<div class="heading"><h1>OmniBoard 3D graphing</h1><button data-expand>Expand workspace</button></div><div class="spatial-tabs"><button data-basic aria-pressed="true">Equations</button><button data-advanced aria-pressed="false">Advanced tools</button><button type="button" data-pan aria-pressed="false">Pan view</button></div><div class="graph-work" data-spatial><aside><h2>Expressions</h2><div data-rows></div><button data-add>+ Expression</button><label class="field">Parameter a <output></output><input type="range" min="-5" max="5" step=".1" aria-label="Parameter a"></label><button data-play>Play slider</button><label class="check"><input type="checkbox" data-axes> Show axes</label><label class="check"><input type="checkbox" data-slice> Cross section at z</label><label class="field" data-cut hidden>Slice height <input type="number" step=".1" aria-label="Slice height"></label><label class="field">Example<select><option value="">Choose an example</option><option>Sphere</option><option>Saddle</option><option>Solid ball</option><option>Plane</option><option>Paraboloid</option><option>Wave</option></select></label><small role="status"></small></aside><section><canvas tabindex="0" aria-label="3D coordinate space. Drag or use arrow keys to rotate. Enable Pan view to move the graph."></canvas><div class="graph-zoom"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button>Reset view</button></div></section></div><aside data-extras hidden><h2>3D construction tools</h2><div class="row"><select aria-label="Construction type">'+Object.entries(shapes).map(([key,[label]])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select><button type="button" data-object>Add object</button></div><p class="sub">Add points, segments, vectors, curves or surfaces. Drag the graph to rotate.</p><div data-objects></div></aside>';
 const q=s=>host.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),slider=q('[type=range]'),axisCheck=q('[data-axes]');
 slider.value=a;axisCheck.checked=axes;
 const cutField=q('[data-cut] input');cutField.value=cut;q('[data-slice]').checked=slicing;q('[data-cut]').hidden=!slicing;
 q('[data-slice]').onchange=e=>{slicing=e.target.checked;q('[data-cut]').hidden=!slicing;sample();changed();};
 cutField.oninput=()=>{if(Number.isFinite(cutField.valueAsNumber)){cut=cutField.valueAsNumber;sample();changed();}};
 function persist(){if(!dirty)return;dirty=false;store.save(key,{expressions:[...expressions],a,yaw,tilt,extent,axes,slicing,cut,objects,panX,panY,advanced}).catch(()=>{q('[role=status]').textContent='Could not save this graph.';});}
 function changed(){dirty=true;clearTimeout(saveTimer);saveTimer=setTimeout(persist,220);}
 function draw(){
   const {width:w,height:h}=canvas.getBoundingClientRect();if(!w||!h)return;
   const dpr=Math.min(window.devicePixelRatio||1,2),width=Math.round(w*dpr),height=Math.round(h*dpr);
   if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const s=Math.min(w,h)*.34/extent,cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
   function project([x,y,z]){return [w/2+panX+s*(cy*x-sy*y),h/2+panY+s*((sy*x+cy*y)*st-z*ct)];}
   function line(p,r){ctx.moveTo(...project(p));ctx.lineTo(...project(r));}
   if(axes){
     ctx.beginPath();ctx.strokeStyle='#dae1e1';ctx.lineWidth=.8;
     for(let i=-4;i<=4;i++){const x=i*extent/4;line([x,-extent,0],[x,extent,0]);line([-extent,x,0],[extent,x,0]);}ctx.stroke();
     for(let i=0;i<3;i++){const end=[0,0,0];end[i]=extent;ctx.beginPath();ctx.strokeStyle='#617376';line(end.map(v=>-v),end);ctx.stroke();ctx.fillStyle='#334648';ctx.fillText('xyz'[i],...project(end));}
   }
   meshes.forEach((mesh,i)=>{
     if(!mesh)return;ctx.strokeStyle=ctx.fillStyle=spatialColors[i%spatialColors.length];ctx.lineWidth=1.4;
     ctx.globalAlpha=.28;for(const p of mesh.dots){const [x,y]=project(p);ctx.fillRect(x-1,y-1,2,2);}
     ctx.globalAlpha=1;ctx.beginPath();for(const [p,r] of mesh.lines)line(p,r);ctx.stroke();
   });
   for(const {kind,points,label,color} of construction){
    ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=2;
    let previous=null;
    ctx.beginPath();
    for(const point of points){
     if(!point){previous=null;continue;}
     const current=project(point);
     if(previous)ctx.lineTo(...current);else ctx.moveTo(...current);
     previous=current;
    }
    ctx.stroke();
    if(kind==='surface'){const anchor=points.find(Boolean);if(label&&anchor)ctx.fillText(label,...project(anchor));continue;}
    if(!previous)continue;
    if(kind==='point'){ctx.beginPath();ctx.arc(...previous,5,0,2*Math.PI);ctx.fill();}
    if(kind==='vector'){
     const [x,y]=previous,start=project(points[0]),angle=Math.atan2(y-start[1],x-start[0]);
     ctx.beginPath();ctx.moveTo(x,y);
     for(const side of [.46,-.46])ctx.lineTo(x-11*Math.cos(angle+side),y-11*Math.sin(angle+side));
     ctx.closePath();ctx.fill();
    }
    if(label)ctx.fillText(label,previous[0]+7,previous[1]-7);
   }
 }
 function schedule(){if(!renderFrame)renderFrame=requestAnimationFrame(()=>{renderFrame=0;draw();});}
 function sample(){
   clearTimeout(editTimer);q('output').textContent=String(a);
   meshes=expressions.map((text,i)=>{
     const error=q('[data-rows]').children[i].querySelector('small');error.textContent='';
     try{return text.trim()?sampleSpatial(spatialRelation(text),a,extent,slicing?cut:null):null;}
     catch(e){error.textContent=e.message;return null;}
   });schedule();
 }
 function rows(){
   const list=q('[data-rows]');list.replaceChildren();
   expressions.forEach((v,i)=>{
     const row=document.createElement('div'),field=document.createElement('input'),del=document.createElement('button'),err=document.createElement('small');
     row.className='graph-row';field.value=v;field.placeholder='z = sin(x) + a';field.setAttribute('aria-label','3D expression '+(i+1));field.maxLength=256;field.style.borderLeftColor=spatialColors[i%spatialColors.length];
     field.oninput=()=>{expressions[i]=field.value;clearTimeout(editTimer);editTimer=setTimeout(sample,100);changed();};
     del.textContent='×';del.setAttribute('aria-label','Remove 3D expression '+(i+1));del.onclick=()=>{expressions.splice(i,1);rows();changed();};
     row.append(field,del,err);list.append(row);
   });sample();
 }
 q('[data-add]').onclick=()=>{expressions.push('');rows();q('[data-rows]').lastChild.querySelector('input').focus();changed();};
 q('select').onchange=e=>{const value={Sphere:'x^2+y^2+z^2=a^2',Saddle:'z=(x^2-y^2)/3','Solid ball':'x^2+y^2+z^2<=a^2',Plane:'z=x+y+a',Paraboloid:'z=(x^2+y^2)/3',Wave:'z=sin(x)*cos(y)'}[e.target.value];if(value){expressions.push(value);rows();changed();e.target.value='';}};
 axisCheck.onchange=()=>{axes=axisCheck.checked;schedule();changed();};
 slider.oninput=()=>{a=Number(slider.value);sample();changed();};
 function stop(){clearInterval(animation);animation=null;q('[data-play]').textContent='Play slider';}
 q('[data-play]').onclick=()=>{if(animation){stop();return;}q('[data-play]').textContent='Pause slider';animation=setInterval(()=>{slider.value=a>=5?-5:(a+.1).toFixed(1);slider.oninput();},180);};
 function orbit(dx,dy){yaw+=dx;tilt=Math.max(-1.5,Math.min(1.5,tilt+dy));schedule();changed();}
 function pan(dx,dy){panX+=dx;panY+=dy;schedule();changed();}
 q('[data-pan]').onclick=e=>{
  panning=!panning;
  e.currentTarget.setAttribute('aria-pressed',String(panning));
  canvas.classList.toggle('is-panning',panning);
 };
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.pointerId,e.clientX,e.clientY];};
 canvas.onpointermove=e=>{
  if(drag?.[0]!==e.pointerId)return;
  const dx=e.clientX-drag[1],dy=e.clientY-drag[2];
  if(panning||e.shiftKey)pan(dx,dy);else orbit(dx*.009,dy*.009);
  drag=[e.pointerId,e.clientX,e.clientY];
 };
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{const dir={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(dir){e.preventDefault();if(panning||e.shiftKey)pan(dir[0]*180,dir[1]*180);else orbit(...dir);}};
 const zoom=f=>{extent=Math.min(50,Math.max(.25,extent*f));sample();changed();};
 const [plus,minus,reset]=host.querySelectorAll('.graph-zoom button');plus.onclick=()=>zoom(.8);minus.onclick=()=>zoom(1.25);reset.onclick=()=>{yaw=.65;tilt=.42;extent=4;panX=panY=0;sample();changed();};
 canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.1:1/1.1);};
 q('[data-expand]').onclick=e=>{e.target.textContent=host.classList.toggle('studio-expanded')?'Return to workspace':'Expand workspace';};
 function updateObjects(){
  construction=objects.flatMap((obj,i)=>{
   const status=q('[data-objects]').children[i].querySelector('[role=status]');
   status.textContent='';
   try{
    if(obj.hidden)return [];
    if(obj.kind==='surface'){
     const coordinate=obj.fields.slice(0,3).map(text=>compileExpression(text,['u','v']));
     const [uMin,uMax,vMin,vMax]=obj.fields.slice(3).map(text=>compileExpression(text)(0));
     if(![uMin,uMax,vMin,vMax].every(Number.isFinite)||!(uMin<uMax&&vMin<vMax))throw Error('Enter increasing, finite u and v ranges.');
     const point=(u,v)=>{
      const result=coordinate.map(fn=>fn({u,v}));
      return result.every(Number.isFinite)?result:null;
     };
     const points=[];
     const divisions=18;
     for(let i=0;i<=divisions;i++){
      const u=uMin+(uMax-uMin)*i/divisions,v=vMin+(vMax-vMin)*i/divisions;
      for(let j=0;j<=divisions;j++)points.push(point(u,vMin+(vMax-vMin)*j/divisions));
      points.push(null);
      for(let j=0;j<=divisions;j++)points.push(point(uMin+(uMax-uMin)*j/divisions,v));
      points.push(null);
     }
     return [{kind:obj.kind,points,label:obj.label,color:spatialColors[i%spatialColors.length]}];
    }
    const fn=obj.fields.map(text=>compileExpression(String(text),['t']));
    let points;
    if(obj.kind==='curve'){
     const min=fn[3]({t:0}),max=fn[4]({t:0});
     if(!Number.isFinite(min)||!Number.isFinite(max)||max<=min)throw Error('Enter an increasing finite t interval.');
     points=Array.from({length:161},(_,step)=>{
      const p=fn.slice(0,3).map(value=>value({t:min+(max-min)*step/160}));
      return p.every(Number.isFinite)?p:null;
     });
    }else{
     const values=fn.map(value=>value({t:0}));
     if(!values.every(Number.isFinite))throw Error('Enter finite coordinates.');
     points=[values.slice(0,3)];
     if(values.length===6)points.push(values.slice(3));
    }
    return [{kind:obj.kind,points,label:obj.label,color:spatialColors[i%spatialColors.length]}];
   }catch(error){status.textContent=error.message;return [];}
  });
  schedule();
 }
 function objectRows(){
  const list=q('[data-objects]');
  list.innerHTML=objects.map((obj,i)=>{
   const [label,hint,defaults]=shapes[obj.kind];
   const names=(obj.kind==='surface'?['x(u,v)','y(u,v)','z(u,v)','u minimum','u maximum','v minimum','v maximum']:obj.kind==='curve'?['x(t)','y(t)','z(t)','t minimum','t maximum']:defaults.length===3?['x','y','z']:['Start x','Start y','Start z','End x','End y','End z']);
   obj.fields=defaults.map((value,j)=>String(obj.fields?.[j]??value).slice(0,256));
   return '<section class="construction-object"><div class="row"><strong>'+label+' '+(i+1)+'</strong><button type="button" data-delete>Remove</button></div><small>'+esc(hint)+'</small><div class="construction-fields">'+obj.fields.map((value,j)=>'<label>'+esc(names[j])+'<input data-coordinate="'+j+'" maxlength="256" value="'+esc(value)+'"></label>').join('')+'</div><label>Label <input data-label maxlength="28" value="'+esc(obj.label||'')+'"></label><label class="check"><input type="checkbox" data-hide '+(obj.hidden?'checked':'')+'> Hide object</label><small role="status"></small></section>';
  }).join('');
  [...list.children].forEach((row,i)=>{
   const obj=objects[i];
   row.querySelector('[data-delete]').onclick=()=>{objects.splice(i,1);objectRows();changed();};
   row.oninput=e=>{
    const field=e.target;
    if(field.hasAttribute('data-coordinate'))obj.fields[Number(field.dataset.coordinate)]=field.value;
    if(field.hasAttribute('data-label'))obj.label=field.value;
    if(field.hasAttribute('data-hide'))obj.hidden=field.checked;
    updateObjects();changed();
   };
  });
  q('[data-object]').disabled=objects.length>=25;
  updateObjects();
 }
 const expressionPanel=q('[data-rows]').closest('aside'),constructionPanel=q('[data-extras]');
 q('[data-spatial]').prepend(constructionPanel);
 let advanced=saved.advanced===true;
 function tab(showAdvanced){
  advanced=showAdvanced;
  stop();expressionPanel.hidden=advanced;constructionPanel.hidden=!advanced;
  q('[data-advanced]').setAttribute('aria-pressed',String(advanced));
  q('[data-basic]').setAttribute('aria-pressed',String(!advanced));
  changed();
 }
 q('[data-object]').onclick=()=>{
  if(objects.length>=25)return;
  const kind=constructionPanel.querySelector('select').value;
  objects.push({kind,fields:[...shapes[kind][2]],label:''});
  objectRows();changed();
 };
 q('[data-basic]').onclick=()=>tab(false);
 q('[data-advanced]').onclick=()=>tab(true);
 objectRows();
 if(advanced)tab(true);
 const observer=new ResizeObserver(schedule);observer.observe(canvas);rows();window.addEventListener('pagehide',persist);
 return ()=>{stop();clearTimeout(editTimer);clearTimeout(saveTimer);cancelAnimationFrame(renderFrame);observer.disconnect();window.removeEventListener('pagehide',persist);persist();};
}
