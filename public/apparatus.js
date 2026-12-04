import {drawChemistry} from './chemistry.js';
import {drawEngineering} from './engineering.js';
import {drawSchool} from './school.js';
// Small orthographic scene renderer. Geometry is specified in three world axes;
// the camera projects every vertex and depth-sorts surfaces before painting.
const tau = 2*Math.PI;
const metal='#9dabad', iron='#52676a', base='#364f51', brass='#c99c50', copper='#ac6847';
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=v=>v.map(x=>x/(Math.hypot(...v)||1));
const scale=(v,s)=>v.map(x=>x*s);
const tinted=(hex,f)=>'rgb('+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*f))).join(',')+')';

class Geometry {
  constructor(){this.items=[];}
  face(points,color,alpha=1){this.items.push({type:'face',points,color,alpha});}
  line(a,b,color,width=1){this.items.push({type:'line',points:[a,b],color,width});}
  ball(point,radius,color){this.items.push({type:'sphere',points:[point],radius,color});}
  tag(point,text){this.items.push({type:'label',points:[point],text});}
  block(x,y,z,w,h,d,color) {
    const vertices=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]]
      .map(([i,j,k])=>[x+(i-.5)*w,y+j*h,z+(k-.5)*d]);
    for(const face of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[7,6,2,3],[0,4,7,3],[1,2,6,5]])this.face(face.map(i=>vertices[i]),color);
  }
  tube(a,b,r,color,alpha=1,n=16) {
    const axis=unit(sub(b,a)), u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
    const offsets=Array.from({length:n},(_,i)=>add(scale(u,r*Math.cos(tau*i/n)),scale(v,r*Math.sin(tau*i/n))));
    const left=offsets.map(o=>add(a,o)),right=offsets.map(o=>add(b,o));
    for(let i=0;i<n;i++){const j=(i+1)%n;this.face([left[i],left[j],right[j],right[i]],color,alpha);}
    this.face([...left].reverse(),color,alpha); this.face(right,color,alpha);
  }
  ring(x,y,z,r,color,width=1) {
    for(let i=0;i<32;i++){const a=tau*i/32,b=tau*(i+1)/32;this.line([x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],color,width);}
  }
}

function stand(g) {
  g.block(-.48,0,0,.92,.11,.62,base);
  g.tube([-.72,.10,0],[-.72,2.55,0],.042,metal);
  g.tube([-.83,2.47,0],[.45,2.47,0],.035,metal);
  g.block(-.72,2.38,0,.17,.18,.15,iron);
  g.tube([-.72,2.47,0],[-.72,2.47,.16],.032,brass);
}
function beaker(g,x,z,capacity,fraction,liquid) {
  const r=.47,h=1.28,level=.07+(h-.13)*fraction;
  g.tube([x,.04,z],[x,level,z],r-.025,liquid,.68,28);
  g.ring(x,level,z,r-.025,'#649590',1.3);
  g.ring(x,.03,z,r,'#91adae',2);
  g.ring(x,h,z,r,'#83a5a8',2);
  g.tube([x,.04,z],[x,h,z],r,'#b8d3d1',.09,28);
  for(let i=1;i<=8;i++){
    const y=.07+(h-.13)*i/8;
    g.line([x-.12,y,z+r*.96],[x+(i%2===0?.17:.05),y,z+r*.96],'#486669',1.4);
    if(i%4===0)g.tag([x+.28,y,z+r],String(capacity*i/8));
  }
}
function apparatus(id,p,r,t) {
  const g=new Geometry();
  if(drawChemistry(g,id,p,r,t))return g;
  if(drawEngineering(g,id,p,r,t))return g;
  if(drawSchool(g,id,p,r,t))return g;
  if(id==='pendulum'||id==='spring'){
    stand(g);
    const x=.30,y=2.43;
    if(id==='pendulum'){
      const angle=8*Math.PI/180*Math.cos(t*tau/r.period);
      const end=[x+1.55*p.length*Math.sin(angle),y-1.55*p.length*Math.cos(angle),0];
      g.line([x,y,0],end,'#394f4e',2);g.ball(end,.13,brass);
      g.tube([x,y-.04,0],[x,y+.02,0],.065,iron);
    }else{
      const height=.65+r.extension/1000*3;
      let prev=[x,y,0];
      for(let i=1;i<=180;i++){const a=i/180*tau*12;const next=[x+.09*Math.sin(a),y-height*i/180,.09*Math.cos(a)];g.line(prev,next,'#71898a',2.2);prev=next;}
      g.line(prev,[x,y-height-.12,0],iron,2);
      g.tube([x,y-height-.14-.1*p.mass/100,0],[x,y-height-.14,0],.15,brass);
    }
  }else if(id==='ohm'){
    g.block(-.95,0,-.30,1.15,.82,.63,base);
    g.block(-.96,.30,.027,.62,.28,.035,'#ccdfbb');g.tag([-.96,.45,.055],p.voltage.toFixed(1)+' V');
    for(const [x,c] of [[-1.22,copper],[-.70,iron]])g.tube([x,.14,.02],[x,.14,.16],.065,c);
    const path=(pts,color)=>pts.slice(1).forEach((b,i)=>g.tube(pts[i],b,.024,color,1,8));
    path([[-1.22,.14,.16],[-1.22,.045,.70],[-.18,.045,.70],[-.18,.25,.70]],'#b35f43');
    g.tube([-.18,.25,.7],[.45,.25,.7],.095,'#c6ab7e');
    for(let i=0;i<4;i++)g.tube([-.10+i*.13,.25,.7],[-.07+i*.13,.25,.7],.097,['#754936','#262e31','#a47b3a','#ba914a'][i]);
    path([[.45,.25,.70],[.61,.045,.70],[1.15,.045,.70],[1.15,.12,.0]],'#4c6661');
    g.block(.92,.04,-.28,.85,.59,.53,iron);g.block(.92,.28,.0,.69,.21,.03,'#cbdcbb');g.tag([.92,.385,.04],r.current.toFixed(1)+' mA');
    path([[.68,.12,0],[.52,.045,.12],[-.70,.045,.22],[-.70,.14,.16]],'#475755');
  }else if(id==='titration'||id==='dilution'){
    const isTitration=id==='titration';
    if(isTitration){
      stand(g);const x=.30;
      g.tube([x,1.63,0],[x,2.72,0],.069,'#a5c5c5',.35);
      if(p.base<50)g.tube([x,1.65,0],[x,1.66+1.04*(1-p.base/50),0],.059,'#b4d4d6',.72);
      g.tube([x,1.48,0],[x,1.64,0],.025,metal);g.block(x,1.56,0,.21,.046,.06,'#ac674e');
      for(let i=0;i<11;i++)g.line([x,1.66+i*.104,.069],[x+.044,1.66+i*.104,.061],iron,1);
    }
    const x=isTitration?.30:0;
    const dye='#'+[0,1,2].map((i)=>Math.round([203,225,229][i]+([27,100,151][i]-[203,225,229][i])*Math.sqrt((r.concentration||0)/10)).toString(16).padStart(2,'0')).join('');
    beaker(g,x,0,isTitration?100:200,r.volume/(isTitration?100:200),isTitration?'#afcfd0':dye);
    if(isTitration){
      g.tube([x+.26,.09,0],[x+.26,1.47,0],.037,'#6c8788');
      g.block(1.25,0,0,.62,.42,.40,iron);g.tag([1.25,.25,.21],r.ph.toFixed(2));
      g.line([x+.26,1.47,0],[1.25,.43,0],iron,2);
    }
  }else if(id==='beam'){
    const half=p.span*1.85,delta=r.deflection/1000*3.7*12;
    for(const x of [-half,half]){g.block(x,0,0,.35,.36,.50,base);g.tube([x,.38,-.23],[x,.38,.23],.065,metal);}
    let previous;
    for(let i=0;i<=32;i++){
      const x=(i/16-1)*half,s=Math.min(i/32,1-i/32);
      const point=[x,.50-delta*s*(3-4*s*s),0];
      if(previous){g.face([[previous[0],previous[1],-.13],[point[0],point[1],-.13],[point[0],point[1],.13],[previous[0],previous[1],.13]],metal);
        g.face([[previous[0],previous[1]-.04,.13],[point[0],point[1]-.04,.13],[point[0],point[1],.13],[previous[0],previous[1],.13]],iron);}
      previous=point;
    }
    if(p.load>0)g.tube([0,.50-delta,0],[0,.55-delta+p.load*.006,0],.19,brass);
  }else if(id==='gas'){
    const top=.20+1.65*p.volume/100;
    g.block(0,0,0,1.4,.15,1.12,base);
    g.tube([0,.16,0],[0,2,0],.43,'#c3d7d2',.10,28);
    g.ring(0,2,0,.43,'#779696',2);
    g.tube([0,top-.04,0],[0,top+.04,0],.422,iron);
    g.tube([0,top+.04,0],[0,top+.72,0],.055,metal);
    g.tube([0,top+.72,0],[0,top+.78,0],.22,base);
    for(let i=1;i<=10;i++)g.line([-.13,.20+1.65*i/10,.416],[i%2===0?.16:.02,.20+1.65*i/10,.416],iron,1.5);
    g.block(.89,0,0,.68,.5,.42,iron);g.tag([.89,.30,.22],r.pressure.toFixed(0)+' kPa');
    g.line([.37,.20,0],[.89,.20,0],copper,3);
  }else if(id==='lens'){
    const scale=.033,u=p.distance*scale,v=r.image*scale,axis=.86,tip=.24;
    g.block(0,0,0,4.15,.12,.30,iron);
    for(const x of [-u,0,v]){g.block(x,.12,0,.23,.10,.37,base);g.tube([x,.22,0],[x,.67,0],.032,metal);}
    // Two revolved spherical-cap approximations form a convex lens.
    for(let i=0;i<20;i++){
      const a=tau*i/20,b=tau*(i+1)/20;
      const aEdge=[0,axis+.39*Math.cos(a),.39*Math.sin(a)], bEdge=[0,axis+.39*Math.cos(b),.39*Math.sin(b)];
      for(const sign of [-1,1])g.face([[.095*sign,axis,0],aEdge,bEdge],'#9dbbc6',.5);
      g.line(aEdge,bEdge,iron,1.6);
    }
    g.block(v,axis-.42,0,.035,.89,.77,'#d6d9c9');
    const object=[-u,axis+tip,.012],image=[v,axis+tip*r.magnification,.035];
    g.line([-u,axis,0],object,copper,4);g.ball(object,.035,copper);
    g.line([v,axis,.035],image,copper,4);g.ball(image,.030,copper);
    for(const knot of [[0,axis+tip,0],[0,axis,0]]){g.line(object,knot,'#ac813d',1.6);g.line(knot,image,'#ac813d',1.6);}
  }else if(id==='cell'){
    const n=p.divisions,size=.042*p.edge/n,gap=.07,span=n*size+(n-1)*gap;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++){
      g.block(-span/2+size/2+i*(size+gap),j*(size+gap),-span/2+size/2+k*(size+gap),size,size,size,'#72a390');
    }
  }else if(id==='orbit'){
    const rad=p.radius*.86,a=r.angle*Math.PI/180,position=[rad*Math.cos(a),.5,-rad*Math.sin(a)];
    g.ring(0,.5,0,rad,'#748b83',1.6);g.line([0,.5,0],position,'#927649',1.4);
    g.ball([0,.5,0],.12,brass);g.ball(position,.065,'#538b93');
  }else if(id==='lever'){
    g.block(0,0,0,.8,.12,.64,base);g.block(0,.12,0,.16,.95,.24,iron);
    g.tube([0,1.08,-.21],[0,1.08,.21],.11,brass);g.block(0,1.11,0,3.6,.09,.20,'#b49b74');
    for(let i=-8;i<=8;i++)g.line([i*.20,1.203,-.04],[i*.20,1.203,.10],iron,1);
    for(const [x,f] of [[-1,r.counterforce],[p.distance*.04,p.force]]){
      g.line([x,1.15,0],[x,.79,0],iron,2);g.tube([x,.72-f*.015,0],[x,.78,0],.14,brass);
    }
  }
  return g;
}

export function scene(canvas,id,getValues) {
  const ctx=canvas.getContext('2d');
  let panX=0,panY=0,panMode=false;
  let yaw=-.45,pitch=.24,zoom=1,elapsed=0,last=0,loop=0,playing=false,disposed=false;
  const center=['beam','lever','ohm','dilution','orbit','lens','cell'].includes(id)?.55:1.26;
  const draw=()=>{
    if(disposed||!ctx)return;
    const box=canvas.getBoundingClientRect(),w=box.width,h=box.height;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const size=Math.min(w/4.8,h/3.5)*zoom;
    const view=p=>{const x=p[0],y=p[1]-center,z=p[2],side=x*Math.cos(yaw)-z*Math.sin(yaw),depth=x*Math.sin(yaw)+z*Math.cos(yaw);
      return [w/2+panX+size*side,h*.5+panY-size*(y*Math.cos(pitch)-depth*Math.sin(pitch)),depth*Math.cos(pitch)+y*Math.sin(pitch)];};
    const {params,readings}=getValues(),geom=apparatus(id,params,readings,elapsed);
    // Draw the bench first so that ground-plane lines cannot occlude equipment.
    ctx.lineWidth=1;ctx.strokeStyle='#cbd7d2';
    for(let i=-12;i<=12;i++){for(const points of [[[i/3,0,-4],[i/3,0,4]],[[-4,0,i/3],[4,0,i/3]]]){
      const [a,b]=points.map(view);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}}
    const items=geom.items.map(item=>{
      const pts=item.points.map(view);return {...item,pts,depth:pts.reduce((sum,p)=>sum+p[2],0)/pts.length+(item.type==='label'?.08:0)};
    }).sort((a,b)=>a.depth-b.depth);
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const item of items){
      const [a,b]=item.pts;
      if(item.type==='label'){
        ctx.fillStyle='#173631';ctx.font='600 '+Math.max(10,Math.min(16,size*.115))+'px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(item.text,a[0],a[1]);
      }else if(item.type==='sphere'){
        const radius=item.radius*size,grad=ctx.createRadialGradient(a[0]-.36*radius,a[1]-.4*radius,0,a[0],a[1],radius);
        grad.addColorStop(0,'#ffedbd');grad.addColorStop(.32,item.color);grad.addColorStop(1,tinted(item.color,.43));
        ctx.fillStyle=grad;ctx.beginPath();ctx.arc(a[0],a[1],radius,0,tau);ctx.fill();
      }else if(item.type==='line'){
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=item.color;ctx.lineWidth=item.width;ctx.stroke();
      }else{
        const [u,v,k]=item.points,n=unit(cross(sub(v,u),sub(k,v)));
        ctx.fillStyle=tinted(item.color,.75+.32*dot(n,[-.38,.80,.46]));ctx.globalAlpha=item.alpha;
        ctx.beginPath();ctx.moveTo(a[0],a[1]);item.pts.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.globalAlpha=1;
      }
    }
  };
  function tick(now){if(disposed||!canvas.isConnected){stop();return;}elapsed+=last?(now-last)/1000:0;last=now;draw();loop=requestAnimationFrame(tick);}
  function stop(){playing=false;last=0;cancelAnimationFrame(loop);}
  let drag=null;
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(!drag)return;if(panMode||e.shiftKey){panX+=e.clientX-drag[0];panY+=e.clientY-drag[1];drag=[e.clientX,e.clientY];draw();return;}yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(.04,Math.min(1.15,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];draw();};
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  const adjust=(amount)=>{zoom=Math.max(.60,Math.min(1.70,zoom+amount));draw();};
  canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')||['+','=','-'].includes(e.key)){
    e.preventDefault();if(e.key==='ArrowLeft')yaw-=.16;if(e.key==='ArrowRight')yaw+=.16;if(e.key==='ArrowUp')pitch=Math.min(1.15,pitch+.10);if(e.key==='ArrowDown')pitch=Math.max(.04,pitch-.10);if(e.key==='='||e.key==='+')adjust(.1);if(e.key==='-')adjust(-.1);draw();}};
  const observer=new ResizeObserver(draw);observer.observe(canvas);draw();
  return {draw,setPan(value){panMode=value;},zoom:adjust,turn(){yaw+=Math.PI/6;draw();},reset(){panX=0;panY=0;yaw=-.45;pitch=.24;zoom=1;draw();},play(){if(!playing){playing=true;last=0;loop=requestAnimationFrame(tick);}},stop,
    dispose(){disposed=true;stop();observer.disconnect();}};
}
