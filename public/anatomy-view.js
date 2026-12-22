// Anatomy coordinates are in millimetres. Preserve the relative positions of all parts.
export function anatomyView(canvas,parts,onSelect,{motion=false,initialYaw=.12,bounds,baked}={}){
 const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true})
 if(!gl)throw Error('This device could not open the 3D view. The model preview and structure list are still available.')
 const program=gl.createProgram(),shaders=[]
 function shader(kind,source){
  const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Unable to prepare the anatomy view.')
  gl.attachShader(program,shader);shaders.push(shader)
 }
 shader(gl.VERTEX_SHADER,`attribute vec3 point,normal;uniform vec3 centre;uniform vec2 angles;uniform vec2 scale,pan;uniform float radius;uniform mat4 pose;varying float light;varying vec3 modelPoint;
 vec3 rotate(vec3 p){float c=cos(angles.x),s=sin(angles.x),a=cos(angles.y),b=sin(angles.y);vec3 q=vec3(c*p.x+s*p.y,p.z,-s*p.x+c*p.y);return vec3(q.x,a*q.y-b*q.z,b*q.y+a*q.z);}
 vec3 posedNormal(vec3 n){
  mat3 basis=mat3(pose);
  return basis*(n/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
 }
 void main(){modelPoint=(pose*vec4(point,1.)).xyz;vec3 v=rotate((modelPoint-centre)/radius);gl_Position=vec4(v.xy*scale+pan,v.z*.35,1.);light=.55+.45*max(0.,dot(normalize(rotate(posedNormal(normal))),normalize(vec3(-.4,.45,-.8))));}`)
 shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec3 color;uniform bool picking;uniform vec3 sectionAxis;uniform float sectionLimit;varying float light;varying vec3 modelPoint;void main(){if(dot(modelPoint,sectionAxis)>sectionLimit)discard;gl_FragColor=vec4(color*(picking?1.:light),1.);}`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Unable to link the anatomy view.')
 gl.useProgram(program)
 const uniform=k=>gl.getUniformLocation(program,k),color=uniform('color'),pick=uniform('picking'),angle=uniform('angles'),scale=uniform('scale')
 const poseUniform=uniform('pose'), panUniform=uniform('pan')
 const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
 let poses=[]
 gl.uniformMatrix4fv(poseUniform,false,identity)
 const sectionAxis=uniform('sectionAxis'),sectionLimit=uniform('sectionLimit')
 gl.uniform1f(sectionLimit,1)
 const attr=['point','normal'].map(k=>gl.getAttribLocation(program,k));attr.forEach(k=>gl.enableVertexAttribArray(k))
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
 if(!parts.length)throw Error('This study has no model geometry.')
 function meshFor({v,f,color,schematic}){
  const normals=v.map(()=>[0,0,0]);if(!schematic)for(const p of v)p.forEach((x,i)=>{low[i]=Math.min(low[i],x);high[i]=Math.max(high[i],x)})
  for(const [i,j,k] of f){
   const u=v[j].map((x,a)=>x-v[i][a]),w=v[k].map((x,a)=>x-v[i][a])
   const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
   for(const l of [i,j,k])for(let a=0;a<3;a++)normals[l][a]+=n[a]
  }
  const data=new Float32Array(v.length*6)
  v.forEach((p,i)=>{data.set(p,i*6);const n=normals[i],l=Math.hypot(...n)||1;data.set(n.map(x=>x/l),i*6+3)})
  const vertices=gl.createBuffer(),faces=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(f.flat()),gl.STATIC_DRAW)
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of v)for(let a=0;a<3;a++){min[a]=Math.min(min[a],p[a]);max[a]=Math.max(max[a],p[a])}
  return {min,max,vertices,faces,count:f.length*3,rgb:color.slice(1).match(/../g).map(c=>parseInt(c,16)/255)}
 }
 const meshes=parts.map(meshFor)
 const tracks=baked?.tracks.map((track,index)=>{
  if(!track)return null
  const values=new Float32Array(parts[index].v.length*6)
  const frames=track.map(encoded=>{
   const bytes=Uint8Array.from(atob(encoded),byte=>byte.charCodeAt(0))
   if(bytes.length!==values.length*2)throw Error('Invalid baked motion frame.')
   return new DataView(bytes.buffer)
  })
  return {frames,values,buffer:meshes[index].vertices}
 })
 let previousFrame=-1
 function setFrame(fraction){
  if(!tracks||fraction===previousFrame)return
  previousFrame=fraction
  const position=Math.max(0,Math.min(1,fraction))*(baked.frameCount-1)
  const first=Math.floor(position),last=Math.ceil(position),mix=position-first
  for(const track of tracks){
   if(!track)continue
   const {frames,values,buffer}=track
   for(let index=0;index<values.length;index++){
    const a=frames[first].getInt16(index*2,true),b=frames[last].getInt16(index*2,true)
    const value=a+(b-a)*mix
    const component=index%6
    values[index]=component<3?baked.origin[component]+value/10:value/32767
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW)
  }
  draw()
 }
 function frame(min,max){gl.uniform3fv(uniform('centre'),max.map((x,i)=>(x+min[i])/2));gl.uniform1f(uniform('radius'),Math.max(...max.map((x,i)=>x-min[i]))*.58)}
 const [minView,maxView]=bounds||[low,high]
 frame(minView,maxView)
 gl.enable(gl.DEPTH_TEST)
 const hidden=new Set()
 let yaw=initialYaw,pitch=0,zoom=1,panX=0,panY=0,panMode=false,selected=-1,isolated=false,start=null,dragged=false
 const pointers=new Map()
 function draw(picking=false){
  const ratio=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1i(pick,picking);gl.uniform2f(angle,yaw,pitch);gl.uniform2f(scale,zoom*Math.min(1,h/w),zoom*Math.min(1,w/h));gl.uniform2f(panUniform,panX,panY)
  meshes.forEach((m,i)=>{
   if(hidden.has(i)||(isolated&&selected!==i))return
   if(motion)gl.uniformMatrix4fv(poseUniform,false,poses[i]||identity)
   gl.bindBuffer(gl.ARRAY_BUFFER,m.vertices);attr.forEach((a,k)=>gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,12*k))
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.faces);gl.uniform3fv(color,picking?[ ((i+1)&255)/255, ((i+1)>>8&255)/255, ((i+1)>>16&255)/255 ]:selected===i?[1,.77,.35]:m.rgb)
   gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0)
  })
 }
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
 const tilt=value=>{pitch=clamp(value,-Math.PI/2,Math.PI/2)}
 function pan(dx,dy){panX=clamp(panX+dx,-zoom,zoom);panY=clamp(panY+dy,-zoom,zoom)}
 function zoomAt(factor,x=0,y=0){
  const next=clamp(zoom*factor,.45,8),ratio=next/zoom
  zoom=next
  pan((panX-x)*(ratio-1),(panY-y)*(ratio-1))
 }
 function adjust(action){
  switch(action){
   case 'reset':yaw=initialYaw;pitch=0;zoom=1;panX=panY=0;break
   case 'left':yaw-=.3;break
   case 'right':yaw+=.3;break
   case 'up':tilt(pitch+.25);break
   case 'down':tilt(pitch-.25);break
   case 'pan-left':pan(-.18,0);break
   case 'pan-right':pan(.18,0);break
   case 'pan-up':pan(0,.18);break
   case 'pan-down':pan(0,-.18);break
   case 'in':zoomAt(1.25);break
   case 'out':zoomAt(.8);break
  }
  draw()
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 canvas.onpointerdown=e=>{
  if(![0,1].includes(e.button)||pointers.size>=2)return
  if(!pointers.size){start={x:e.clientX,y:e.clientY};dragged=e.button===1}
  else dragged=true
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  const previous=pointers.get(e.pointerId)
  if(!previous)return
  const next={x:e.clientX,y:e.clientY}
  if(!dragged&&distance(start,next)<4)return
  dragged=true
  pointers.set(e.pointerId,next)
  const dx=next.x-previous.x,dy=next.y-previous.y
  const {left,top,width,height}=canvas.getBoundingClientRect()
  const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1]
  if(other){
   zoomAt(distance(other,next)/Math.max(distance(other,previous),1),(next.x+other.x-2*left)/width-1,1-(next.y+other.y-2*top)/height)
   pan(dx/width,-dy/height)
  }else if(panMode||e.shiftKey||(e.buttons&4))pan(2*dx/width,-2*dy/height)
  else{yaw+=dx*.012;tilt(pitch+dy*.012)}
  draw()
 }
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId)}
 canvas.onpointerup=e=>{if(!pointers.delete(e.pointerId)||dragged||pointers.size)return;draw(true);const r=canvas.getBoundingClientRect(),p=new Uint8Array(4);gl.readPixels(Math.floor((e.clientX-r.left)*canvas.width/r.width),canvas.height-1-Math.floor((e.clientY-r.top)*canvas.height/r.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);draw();const id=p[0]+256*p[1]+65536*p[2];if(id>0&&id<=parts.length)onSelect(id-1)}
 canvas.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=canvas.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.005),2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);draw()}
 canvas.onkeydown=e=>{let action={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','=':'in','-':'out',Home:'reset'}[e.key];if(action){e.preventDefault();if(e.key.startsWith('Arrow')&&(panMode||e.shiftKey))action='pan-'+action;adjust(action)}}
 const observer=new ResizeObserver(()=>draw());observer.observe(canvas);draw()
 function section(axis,fraction=1){
  const vector=[0,0,0]
  if(axis>=0)vector[axis]=1
  gl.uniform3fv(sectionAxis,vector)
  gl.uniform1f(sectionLimit,axis<0?1:low[axis]+(high[axis]-low[axis])*fraction+.001)
  draw()
 }
 return {addParts(extra){for(const part of extra){meshes.push(meshFor(part));parts.push(part)}},adjust,section,setFrame,setPan(value){panMode=value;canvas.dataset.pan=String(value)},setPose(next){poses=next;draw()},visibility(indices){hidden.clear();for(const index of indices)hidden.add(index);draw()},select(i,solo){if(solo!==isolated){panX=panY=0;zoom=1}selected=i;isolated=solo;frame(solo?meshes[i].min:minView,solo?meshes[i].max:maxView);draw()},dispose(){observer.disconnect();meshes.forEach(m=>{gl.deleteBuffer(m.vertices);gl.deleteBuffer(m.faces)});gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
