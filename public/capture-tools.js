export function captureTools({name,contents,el,button,insert,close,notify,snapshot}){
  const writing=name==='Writing board'
  const canvas=el('canvas',{'aria-label':writing?'Writing pad':'Select screenshot area',width:960,height:540})
  canvas.className='ob-capture-canvas'
  const ctx=canvas.getContext('2d'),source=document.createElement('canvas'),points=[]
  let active=null,mode=writing?'Pen':'Entire board',closed=false
  function reset(){ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);if(!writing&&source.width)ctx.drawImage(source,0,0)}
  const selector=el('select',{'aria-label':writing?'Writing tool':'Capture area'})
  for(const option of writing?['Pen','Eraser']:['Entire board','Rectangle','Freehand'])selector.append(el('option',{},option))
  selector.onchange=()=>{mode=selector.value;points.length=0;if(!writing)reset()}
  function pos(e){const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))]}
  function selection(context){
    context.beginPath();if(!points.length)return
    if(mode==='Rectangle'){const [x,y]=points[0],[a,b]=points.at(-1);context.rect(x,y,a-x,b-y)}
    else{context.moveTo(...points[0]);for(const p of points.slice(1))context.lineTo(...p);context.closePath()}
  }
  canvas.onpointerdown=e=>{
    if(active!==null||(!writing&&mode==='Entire board'))return
    active=e.pointerId;canvas.setPointerCapture(active);points.length=0;points.push(pos(e))
    if(writing){ctx.strokeStyle=mode==='Eraser'?'white':'#26372c';ctx.lineWidth=mode==='Eraser'?26:4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...points[0]);ctx.lineTo(points[0][0]+.1,points[0][1]);ctx.stroke()}
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==active)return
    const prev=points.at(-1);points.push(pos(e))
    if(writing){ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(...points.at(-1));ctx.stroke()}
    else{reset();selection(ctx);ctx.strokeStyle='#1479c0';ctx.lineWidth=3;ctx.stroke()}
  }
  canvas.onpointerup=canvas.onpointercancel=()=>{active=null}
  function result(){
    if(writing)return canvas
    if(mode==='Entire board')return source
    if(points.length<2)throw Error('Drag an area on the preview first.')
    const bounds=points.reduce(([l,t,r,b],[x,y])=>[Math.min(l,x),Math.min(t,y),Math.max(r,x),Math.max(b,y)],[Infinity,Infinity,-Infinity,-Infinity])
    const [x,y,r,b]=bounds
    if(r-x<2||b-y<2)throw Error('Select a larger area.')
    const output=document.createElement('canvas');output.width=Math.ceil(r-x);output.height=Math.ceil(b-y)
    const c=output.getContext('2d');c.translate(-x,-y);selection(c);c.clip();c.drawImage(source,0,0);return output
  }
  async function write(download){
    try{const out=result(),blob=await new Promise(r=>out.toBlob(r,'image/png'));if(!blob||closed)return
      if(download){const url=URL.createObjectURL(blob),anchor=el('a',{href:url,download:writing?'writing-board.png':'board-screenshot.png'});anchor.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
      else{await insert(blob);close()}
    }catch(e){notify(e.message)}
  }
  const attach=button('Insert on board',()=>write(false)),exportPng=button('Save PNG',()=>write(true))
  contents.append(selector,canvas,attach,exportPng);reset()
  if(!writing){
    attach.disabled=exportPng.disabled=true
    snapshot().then(img=>{if(closed)return;canvas.width=source.width=img.naturalWidth;canvas.height=source.height=img.naturalHeight;source.getContext('2d').drawImage(img,0,0);reset();attach.disabled=exportPng.disabled=false}).catch(e=>notify(e.message))
  }
  return ()=>{closed=true}
}
