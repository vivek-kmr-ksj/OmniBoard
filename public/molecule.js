// Perspective projection of a tetrahedral methane molecule (C at the origin).
export function mountMolecule(host) {
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
 const atoms=[[0,0,0],[1,1,1],[-1,-1,1],[1,-1,-1],[-1,1,-1]];
 let yaw=.55,pitch=.28,drag=null;
 function draw(){
  const {width,height}=canvas.getBoundingClientRect();
  if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,2);
  const w=Math.round(width*scale),h=Math.round(height*scale);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(scale,0,0,scale,0,0);
  const points=atoms.map(([x,y,z],index)=>{
   const rx=x*Math.cos(yaw)+z*Math.sin(yaw),rz=z*Math.cos(yaw)-x*Math.sin(yaw);
   const ry=y*Math.cos(pitch)-rz*Math.sin(pitch),depth=y*Math.sin(pitch)+rz*Math.cos(pitch);
   const zoom=Math.min(width,height)*.20*6/(6-depth);
   return {x:width/2+rx*zoom,y:height/2+ry*zoom,z:depth,r:(index?.34:.52)*zoom,index};
  });
  const center=points[0];
  function sphere(p){
   const {x,y,r}=p;
   const g=ctx.createRadialGradient(x-r*.36,y-r*.5,0,x,y,r);
   g.addColorStop(0,p.index?'#ffffff':'#c5dcb8');g.addColorStop(.52,p.index?'#d2dfd8':'#749a81');g.addColorStop(1,p.index?'#799487':'#203e35');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  const sorted=points.slice(1).sort((a,b)=>a.z-b.z);
  function bond(p){ctx.lineCap='round';ctx.lineWidth=Math.max(4,center.r*.32);ctx.strokeStyle='#8eae9c';ctx.beginPath();ctx.moveTo(center.x,center.y);ctx.lineTo(p.x,p.y);ctx.stroke();}
  for(const p of sorted.filter(p=>p.z<0)){bond(p);sphere(p);}
  sphere(center);
  for(const p of sorted.filter(p=>p.z>=0)){bond(p);sphere(p);}
 }
 let frame=0;
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
 canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;pitch+=(e.clientY-drag[1])*.012;drag=[e.clientX,e.clientY];schedule();};
 canvas.onlostpointercapture=()=>{drag=null;};
 canvas.onkeydown=e=>{
  const step={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]}[e.key];
  if(!step)return;e.preventDefault();yaw+=step[0];pitch+=step[1];draw();
 };
 host.querySelector('[data-reset-model]').onclick=()=>{yaw=.55;pitch=.28;draw();};
 const observer=new ResizeObserver(draw);observer.observe(canvas);draw();
 return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
}

// Ball-and-stick coordinates use idealized classroom geometries.
