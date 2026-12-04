import {elements} from './elements.js'
import {compileExpression} from './math.js'
import {apparatusPanel} from './apparatus-tool.js'

export const subjects={
 Mathematics:['Function graph','Coordinate axes','Calculator','Geometry','Solid figures','Formula recognition'],
 English:['Letter practice','Handwriting recognition'],
 Physics:['Resultant force','Electric circuit','Physics instruments'],
 Chemistry:['Periodic table','Atomic structure','Chemical formula','Chemistry instruments']
}

export function subjectPanel({name,el,button,contents,insert,notify,close}){
  const canvas=el('canvas',{width:720,height:480,'aria-label':name+' diagram'}),ctx=canvas.getContext('2d')
  canvas.className='ob-subject-canvas'
  const out=el('output',{'aria-live':'polite'}),controls=el('div',{class:'ob-subject-fields'})
  const redraw=()=>{ctx.fillStyle='#fffef9';ctx.fillRect(0,0,720,480);ctx.lineWidth=2;ctx.font='18px system-ui';ctx.fillStyle='#253d35';draw()}
  function input(label,value,type='text',extra={}){
    const n=el('input',{type,value,'aria-label':label,...extra});n.oninput=redraw;controls.append(el('label',{},label,n));return n
  }
  function select(label,values){
    const n=el('select',{'aria-label':label});for(const v of values)n.append(el('option',{},v))
    n.onchange=redraw;controls.append(el('label',{},label,n));return n
  }
  function line(x,y,a,b,color='#87958c'){ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
  function text(t,x,y,size=18,color='#20372a'){ctx.fillStyle=color;ctx.font=size+'px system-ui';ctx.fillText(t,x,y)}
  function ring(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.strokeStyle=color;ctx.stroke()}
  function dot(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()}
  let draw,grid
  if(name==='Periodic table'||name==='Atomic structure'){
    const atom=select('Element',elements.map((e,i)=>(i+1)+' · '+e[1]));atom.selectedIndex=19
    if(name==='Periodic table'){
      grid=el('div',{class:'ob-periodic','aria-label':'Periodic table'})
      const periods=['H . . . . . . . . . . . . . . . . He','Li Be . . . . . . . . . . B C N O F Ne','Na Mg . . . . . . . . . . Al Si P S Cl Ar','K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr','Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe','Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn','Fr Ra Ac Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og','. . . Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu','. . . Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr']
      periods.forEach((period,row)=>period.split(' ').forEach((sym,col)=>{if(sym==='.')return
        const idx=elements.findIndex(e=>e[0]===sym),b=button(elements[idx][1],()=>{atom.selectedIndex=idx;redraw()});b.textContent=sym;b.style.gridRow=String(row+1);b.style.gridColumn=String(col+1);grid.append(b)
      }))
    }
    draw=()=>{
      const z=atom.selectedIndex+1,[symbol,title,mass,config,shells,family]=elements[z-1],n=shells.filter(Boolean).length
      text(title+' · '+symbol,22,38,28);text('Atomic number '+z+'   •   Atomic weight '+mass,22,70)
      text(family,22,101);text(config,22,131,14);text('Electrons per shell: '+shells.filter(Boolean).join(', '),22,160,16)
      const cx=477,cy=264;dot(cx,cy,25,'#d7ae72');text(symbol,cx-13,cy+6)
      shells.forEach((count,i)=>{if(!count)return;const r=32+(i+1)*142/n;ring(cx,cy,r,'#adbbb2');for(let j=0;j<count;j++){const a=j*2*Math.PI/count+i*.21;dot(cx+r*Math.cos(a),cy+r*Math.sin(a),4,'#356b92')}})
      out.value=title+' · neutral atom'
      if(grid)for(const b of grid.children)b.setAttribute('aria-pressed',String(b.textContent===symbol))
    }
  }else if(name==='Function graph'||name==='Coordinate axes'){
    const expr=name==='Function graph'?input('y =','sin(x)'):null,range=input('Axis limit',5,'number',{min:1,max:100})
    draw=()=>{
      const limit=Math.min(100,Math.max(1,Number(range.value)||5)),scale=204/limit
      const cx=360,cy=240,step=Math.max(1,Math.ceil(limit/10))
      for(let v=-limit;v<=limit;v+=step){line(cx+v*scale,36,cx+v*scale,444,'#dce4de');line(cx-204,cy-v*scale,cx+204,cy-v*scale,'#dce4de')}
      line(145,cy,575,cy,'#344c40');line(cx,28,cx,452,'#344c40');text('x',580,cy);text('y',cx+6,26);text(String(limit),cx+199,cy+20,14);text(String(limit),cx+7,41,14)
      if(!expr){out.value='Equal scales on both axes';return}
      try{const fn=compileExpression(expr.value);ctx.strokeStyle='#286b94';ctx.lineWidth=3;ctx.beginPath();let last=null
        for(let i=-204;i<=204;i++){const y=fn(i/scale)*scale;if(!Number.isFinite(y)||Math.abs(y)>205){last=null;continue}if(last===null||Math.abs(y-last)>105)ctx.moveTo(cx+i,cy-y);else ctx.lineTo(cx+i,cy-y);last=y}
        ctx.stroke();out.value='y = '+expr.value
      }catch(e){out.value=e.message}
    }
  }else if(name==='Resultant force'){
    const vectors=input('Fx, Fy per force (N)','3, 0; 0, 4')
    draw=()=>{
      const pairs=vectors.value.split(';').map(p=>p.split(',').map(v=>v.trim()?Number(v):NaN))
      if(!pairs.length||pairs.some(p=>p.length!==2||p.some(v=>!Number.isFinite(v)))){out.value='Enter pairs, e.g. 3,0; 0,4';return}
      const total=pairs.reduce(([x,y],[a,b])=>[x+a,y+b],[0,0]);let x=0,y=0;const points=[[0,0]]
      for(const [a,b] of pairs){x+=a;y+=b;points.push([x,y])}
      const scale=190/Math.max(1,...points.flat().map(Math.abs))
      function arrow(x1,y1,x2,y2,color){const a=Math.atan2(y2-y1,x2-x1);line(x1,y1,x2,y2,color);for(const offset of [-.45,.45])line(x2,y2,x2-12*Math.cos(a+offset),y2-12*Math.sin(a+offset),color)}
      points.slice(1).forEach(([a,b],i)=>arrow(340+points[i][0]*scale,245-points[i][1]*scale,340+a*scale,245-b*scale,'#337ea0'))
      arrow(340,245,340+x*scale,245-y*scale,'#ba4e36')
      out.value='Resultant ('+total.join(', ')+') N · '+Number(Math.hypot(x,y).toFixed(3))+' N';text(out.value,20,36,22)
    }
  }else if(name==='Electric circuit'){
    const v=input('Supply voltage (V)',6,'number',{min:0,max:48,step:.5}),load=input('Lamp resistance (Ω)',10,'number',{min:1,max:1000}),r=input('Rheostat (Ω)',10,'range',{min:0,max:100}),sw=select('Switch',['Closed','Open'])
    draw=()=>{
      const volts=Math.max(0,Number(v.value)),lamp=Math.max(1,Number(load.value)),rh=Number(r.value),amps=sw.value==='Closed'?volts/(rh+lamp):0
      line(100,120,310,120);line(sw.value==='Closed'?310:335,sw.value==='Closed'?120:82,365,120);line(365,120,610,120);line(610,120,610,360);line(610,360,110,360);line(110,360,110,120)
      dot(310,120,5,'#4f655a');dot(365,120,5,'#4f655a');dot(610,235,32,amps>0?'#f4c45a':'#d6dad5');text('×',598,247,34);ctx.fillStyle='#e4c997';ctx.fillRect(300,345,105,30);text('R',343,367)
      ctx.fillStyle='#fffef9';ctx.fillRect(90,217,40,25);line(88,218,132,218,'#303d37');line(98,238,122,238,'#303d37')
      text(volts+' V',35,203);text(rh+' Ω',325,405);text('Lamp',574,305);out.value='Ammeter '+amps.toFixed(3)+' A · Lamp voltmeter '+(amps*lamp).toFixed(2)+' V';text(out.value,40,46,23)
    }
  }else if(name==='Physics instruments'||name==='Chemistry instruments'){
    draw=apparatusPanel(name,{select,input,ctx,text,line,ring,dot,out})
  }else if(name==='Letter practice'||name==='Chemical formula'){
    const phrase=input(name==='Letter practice'?'Letters or words':'Formula',name==='Letter practice'?'OmniBoard':'Ca(OH)2')
    draw=()=>{const str=phrase.value.slice(0,80)
      if(name==='Letter practice'){for(const y of [160,205,250,295])line(20,y,700,y,'#9dbac1');text(str,32,250,Math.min(72,1000/Math.max(str.length,1)));out.value=str}
      else{const formatted=str.replace(/[0-9]/g,n=>'₀₁₂₃₄₅₆₇₈₉'[Number(n)]);text(formatted,32,245,Math.min(75,920/Math.max(str.length,1)));out.value=formatted}
    }
    if(name==='Letter practice')controls.append(button('Read aloud',()=>{if(!window.speechSynthesis){notify('Speech is unavailable in this browser');return}const speech=new SpeechSynthesisUtterance(phrase.value);speech.lang='en';window.speechSynthesis.speak(speech)}))
  }
  contents.append(controls);if(grid)contents.append(grid);contents.append(canvas,out,button('Insert on board',async()=>{const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(blob&&contents.isConnected){await insert(blob);close()}}))
  redraw()
}
