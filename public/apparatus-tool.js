const vessels={
 'Test tube':'M-30 -100 L-30 70 Q-30 110 0 110 Q30 110 30 70 V-100',
 Beaker:'M-88 -82 L-72 -64 L-68 95 Q0 110 68 95 L72 -82',
 'Conical flask':'M-20 -105 V-42 L-77 80 Q-85 96 -68 98 H68 Q85 96 77 80 L20 -42 V-105',
 'Round flask':'M-18 -105 V-42 C-115 4 -75 106 0 106 C75 106 115 4 18 -42 V-105',
 'Distilling flask':'M-18 -110 V-35 C-85 0 -84 103 0 103 C78 103 84 0 18 -35 V-62 L87 -96 L89 -106 L18 -76 V-110',
 'Water trough':'M-115 -30 L-101 69 H101 L115 -30',
 'Gas jar':'M-48 -95 H-57 V92 H57 V-95 H48',
 'Separatory funnel':'M-22 -95 C-83 -74 -37 -8 -8 35 V85 H8 V35 C37 -8 83 -74 22 -95',
 'U-tube':'M-65 -98 V52 Q-65 96 0 96 Q65 96 65 52 V-98 H45 V52 Q45 75 0 75 Q-45 75 -45 52 V-98',
 'Acid burette':'M-17 -118 V85 L-4 97 V120 H4 V97 L17 85 V-118',
 'Base burette':'M-14 -118 V55 Q-16 80 -4 90 V120 H4 V90 Q16 80 14 55 V-118',
 'Kipp apparatus':'M-14 -112 C-81 -109 -66 -59 -14 -46 V-26 C-62 -22 -62 20 -13 32 C-86 48 -82 97 0 101 C82 97 86 48 13 32 C62 20 62 -22 14 -26 V-46 C66 -59 81 -109 14 -112',
 'Thermometer':'M-6 -118 V66 C-37 82 -19 110 0 110 C19 110 37 82 6 66 V-118',
 'Drying tube':'M-80 -65 L-59 -45 Q-71 -12 -24 16 L48 78 L62 62 L-10 0 Q-42 -46 -51 -50 L-69 -73',
 'Funnel':'M-90 -73 L-9 26 V102 H9 V26 L90 -73',
 'Spherical funnel':'M-18 -109 C-94 -88 -55 -19 -9 1 V104 H9 V1 C55 -19 94 -88 18 -109',
 'Condenser':'M-100 -65 L-83 -49 L-94 -38 L59 79 L71 65 L98 86 L105 78 L80 57 L92 44 L-61 -73 L-72 -60 L-91 -77',
 'Glass pipe':'M-107 -52 L-16 -52 Q6 -52 17 -28 L63 62 H105 V74 H56 L5 -23 Q-1 -40 -18 -40 H-107',
 'Horn tube':'M-96 -55 L-73 -69 L-8 -17 Q16 2 33 37 L65 85 L55 92 L18 49 Q1 17 -19 0 Z',
 'Rubber hose':'M-115 -9 Q-74 -84 -16 -8 T108 -1 L100 10 Q54 75 -20 5 T-105 4'
}
const misc=['Test tube rack','Beaker stand','Alcohol lamp','Tripod','Balance','Wood block','Weight']
const electric=['Ammeter','Voltmeter','Bulb','Power supply','Switch','Slide rheostat']
export function apparatusPanel(name,{select,input,ctx,text,line,ring,dot,out}){
 const chemistry=name==='Chemistry instruments'
 const item=select('Apparatus',chemistry?[...Object.keys(vessels),...misc]:electric)
 const level=input('Level / adjustment (%)',50,'range',{min:0,max:100})
 const angle=input('Angle (°)',0,'range',{min:-90,max:90})
 const color=input('Liquid colour','#50a5c0','color')
 const state=select('State',['Open / off','Closed / on'])
 return ()=>{
  const n=item.value,p=Number(level.value)/100,on=state.selectedIndex===1
  const vessel=!!vessels[n],fluid=vessel&&!['Condenser','Glass pipe','Horn tube','Rubber hose','Drying tube','Funnel','Spherical funnel'].includes(n)
  color.parentElement.hidden=!fluid
  ctx.save();ctx.translate(365,238);ctx.rotate(Number(angle.value)*Math.PI/180);ctx.lineWidth=3
  if(vessel){
    const outline=new Path2D(vessels[n]);ctx.save();ctx.clip(outline);ctx.fillStyle='#dbecea';ctx.fillRect(-140,-130,280,260)
    if(fluid){ctx.fillStyle=color.value;ctx.fillRect(-140,110-p*214,280,240)}
    ctx.restore();ctx.strokeStyle='#466066';ctx.stroke(outline)
    if(on&&fluid&&['Gas jar','Test tube','Conical flask','Round flask'].includes(n)){ctx.fillStyle='#917b60';ctx.fillRect(-23,-105,46,12)}
    if(['Acid burette','Base burette','Thermometer'].includes(n))for(let i=0;i<11;i++)line(-10,-98+i*15,0,-98+i*15)
  }else if(n==='Alcohol lamp'){
    const body=new Path2D('M-15 -32 H15 L20 -12 Q80 5 70 68 Q0 92 -70 68 Q-80 5 -20 -12 Z');ctx.fillStyle='#b8d7d9';ctx.fill(body);ctx.stroke(body);line(0,-32,0,-45)
    if(on){const flame=new Path2D('M0 -38 Q-27 -54 0 -97 Q21 -61 0 -38');ctx.fillStyle='#ed9934';ctx.fill(flame)}
  }else if(n==='Tripod'||n==='Test tube rack'||n==='Beaker stand'){
    const span=65+p*55,h=28-p*80
    if(n==='Tripod'){ctx.beginPath();ctx.ellipse(0,-42,78,18,0,0,Math.PI*2);ctx.stroke();for(const x of [-60,0,60])line(x,-40,x*1.4,87)}
    else if(n==='Beaker stand'){line(-70,92,70,92);line(-48,90,-48,-105);line(-48,h,55,h);ring(62,h,19,'#5d7372')}
    else{line(-span,-32,span,-32);line(-span,52,span,52);for(const x of [-span,span])line(x,-32,x,66);for(let i=-2;i<=2;i++)ring(i*span/3,-32,9,'#3b5554')}
  }else if(n==='Balance'){
    line(0,75,0,-45);line(-55,75,55,75);const d=(p-.5)*45;line(-95,-36+d,95,-36-d)
    for(const [x,y] of [[-95,-36+d],[95,-36-d]]){line(x,y,x-27,y+63);line(x,y,x+27,y+63);line(x-28,y+63,x+28,y+63)}
  }else if(n==='Wood block'||n==='Weight'){
    ctx.fillStyle=n==='Wood block'?'#b89a6c':'#808b90';ctx.fillRect(-60,-32,120,92);if(n==='Weight')ring(0,-44,14,'#47535a')
  }else if(n==='Ammeter'||n==='Voltmeter'){
    ring(0,0,78,'#354f58');for(let i=0;i<=10;i++){const a=Math.PI*(1+i/10);line(62*Math.cos(a),62*Math.sin(a),72*Math.cos(a),72*Math.sin(a))}
    const a=Math.PI*(1+p);line(0,0,60*Math.cos(a),60*Math.sin(a),'#be573a');text(n==='Ammeter'?'A':'V',-11,39,30)
  }else if(n==='Bulb'){dot(0,-18,49,on?'#ffcf62':'#dce6e4');ring(0,-18,49,'#6f7974');line(-23,38,23,38);line(-19,48,19,48)}
  else if(n==='Power supply'){ctx.strokeRect(-90,-55,180,110);text((p*24).toFixed(1)+' V',-34,0,26);dot(-45,30,8,'#b74c3d');dot(44,30,8,'#3a4540')}
  else if(n==='Switch'){dot(-70,8,8,'#44544b');dot(70,8,8,'#44544b');line(-70,8,68,on?8:-50,'#7f6551')}
  else{ctx.strokeRect(-100,-23,200,46);for(let i=-90;i<100;i+=8)line(i,-22,i+5,22);const x=-90+p*180;line(x,-67,x,-24,'#ae5433')}
  ctx.restore();text(n,20,40,28);out.value=n+(fluid?' · fill '+level.value+'%':'')
 }
}
