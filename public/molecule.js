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
const bent = 104.5 * Math.PI / 360;
const molecules = [
  {name:'Water',formula:'H₂O',center:'O',outer:'H',sites:[[-Math.sin(bent),Math.cos(bent),0],[Math.sin(bent),Math.cos(bent),0]]},
  {name:'Methane',formula:'CH₄',center:'C',outer:'H',sites:[[1,1,1],[-1,-1,1],[1,-1,-1],[-1,1,-1]].map(p=>p.map(v=>v/Math.sqrt(3)))},
  {name:'Carbon dioxide',formula:'CO₂',center:'C',outer:'O',sites:[[-1,0,0],[1,0,0]],double:true},
  {name:'Ammonia',formula:'NH₃',center:'N',outer:'H',sites:[0,1,2].map(i=>[.94*Math.cos(i*2*Math.PI/3),-.34,.94*Math.sin(i*2*Math.PI/3)])}
];
const atomColors={C:'#46515b',H:'#f1f4f5',O:'#d75550',N:'#4268a7'};

export function mountMoleculeBuilder(host) {
  host.innerHTML=`<a href="#simulations">‹ Omni Lab</a><h1>Build a Molecule</h1>
    <section class="pane"><div class="row"><label>Mode <select data-mode><option>Single</option><option>Multiple</option><option>Playground</option></select></label>
    <label>Molecule <select data-molecule></select></label><button data-reset>Start again</button></div>
    <p data-goal></p><div class="row" data-kit aria-label="Atom kit"></div>
    <svg viewBox="0 0 400 240" class="omni-builder" aria-label="Molecule assembly and rotation area" role="group"></svg>
    <div class="row"><button data-left aria-label="Rotate left">↶</button><button data-right aria-label="Rotate right">↷</button>
    <button data-break>Break apart</button><button data-collect>Collect molecule</button></div>
    <p role="status"></p></section><a href="#simulations/build-a-molecule?edition=classic">Open full reference simulation</a>`;
  const q=s=>host.querySelector(s), svg=q('svg'), selector=q('[data-molecule]'), mode=q('[data-mode]');
  const status=q('[role=status]'),collection=new Map();
  molecules.forEach((m,i)=>selector.add(new Option(m.name+' · '+m.formula,i)));
  let filled=[],angle=0,tilt=0,selected='H',drag=null;
  const model=()=>molecules[Number(selector.value)];
  function sites(){
    return [[0,0,0],...model().sites].map(([x,y,z],i)=>{
      const dx=x*Math.cos(angle)+z*Math.sin(angle),dz=z*Math.cos(angle)-x*Math.sin(angle);
      return {i,x:200+94*dx,y:120-94*(y*Math.cos(tilt)-dz*Math.sin(tilt)),z:y*Math.sin(tilt)+dz*Math.cos(tilt)};
    });
  }
  function render(){
    const m=model(),points=sites(),all=filled.every(Boolean);
    q('[data-goal]').textContent=mode.value==='Playground'?'Explore bond geometry. Assemble a model and drag the background to rotate it.':
      'Build '+(mode.value==='Multiple'?'two molecules of ':'one molecule of ')+m.name.toLowerCase()+'. Select an atom and tap its matching site, or drag it from the kit.';
    q('[data-break]').disabled=!filled.some(Boolean);
    q('[data-collect]').hidden=mode.value==='Playground';
    q('[data-collect]').disabled=!all||(collection.get(m.name)||0)>=(mode.value==='Multiple'?2:1);
    for(const b of q('[data-kit]').children)b.setAttribute('aria-pressed',String(b.dataset.atom===selected));
    const bonds=points.slice(1).map(p=>{
      if(!filled[0]||!filled[p.i])return '';
      const dx=p.x-200,dy=p.y-120,len=Math.hypot(dx,dy)||1;
      return (m.double?[-3,3]:[0]).map(d=>`<line x1="${200-d*dy/len}" y1="${120+d*dx/len}" x2="${p.x-d*dy/len}" y2="${p.y+d*dx/len}" stroke="#758683" stroke-width="4"/>`).join('');
    }).join('');
    svg.innerHTML=bonds+points.sort((a,b)=>a.z-b.z).map(p=>{
      const atom=p.i?m.outer:m.center,r=p.i?18:24;
      return `<g data-site="${p.i}" transform="translate(${p.x} ${p.y})"><circle r="${r}" fill="${filled[p.i]?atomColors[atom]:'#fff'}" stroke="#536863" stroke-width="2" stroke-dasharray="${filled[p.i]?'none':'4 3'}"/><text text-anchor="middle" dy=".35em" fill="${filled[p.i]&&atom!=='H'?'white':'#243632'}">${atom}</text></g>`;
    }).join('');
  }
  function reset(){filled=Array(model().sites.length+1).fill(false);angle=.23;tilt=.18;status.textContent='';render();}
  function place(index,atom){
    const m=model();
    if(index==null||filled[index])return;
    if(atom!==(index?m.outer:m.center)){status.textContent='Choose '+(index?m.outer:m.center)+' for this site.';return;}
    filled[index]=true;render();
    status.textContent=filled.every(Boolean)?m.name+' complete · '+m.formula:'Atom placed.';
  }
  for(const atom of Object.keys(atomColors)){
    const b=document.createElement('button');b.type='button';b.textContent=atom;b.dataset.atom=atom;
    b.addEventListener('click',()=>{selected=atom;render();});
    b.addEventListener('pointerdown',e=>{selected=atom;b.setPointerCapture(e.pointerId);render();});
    b.addEventListener('pointerup',e=>{
      const site=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-site]');
      if(site&&svg.contains(site))place(Number(site.dataset.site),atom);
    });
    q('[data-kit]').append(b);
  }
  svg.onpointerdown=e=>{
    const site=e.target.closest('[data-site]');
    if(site&&!filled[Number(site.dataset.site)]){place(Number(site.dataset.site),selected);return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    angle+=(e.clientX-drag.x)*.012;tilt+=(e.clientY-drag.y)*.012;drag.x=e.clientX;drag.y=e.clientY;render();
  };
  svg.onlostpointercapture=()=>{drag=null;};
  q('[data-left]').onclick=()=>{angle-=.25;render();};q('[data-right]').onclick=()=>{angle+=.25;render();};
  q('[data-break]').onclick=reset;
  q('[data-collect]').onclick=()=>{
    const name=model().name,n=(collection.get(name)||0)+1;collection.set(name,n);reset();
    status.textContent=name+' collected · '+n+' / '+(mode.value==='Multiple'?2:1);
  };
  q('[data-reset]').onclick=()=>{collection.clear();reset();};
  mode.onchange=q('[data-reset]').onclick;selector.onchange=reset;reset();
}
