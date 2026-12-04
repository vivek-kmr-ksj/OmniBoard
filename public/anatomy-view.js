// Anatomy coordinates are in millimetres. Preserve the relative positions of all parts.
export function anatomyView(canvas,parts,onSelect){
 const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true})
 if(!gl)throw Error('This device could not open the 3D view. The model preview and structure list are still available.')
 const program=gl.createProgram(),shaders=[]
 function shader(kind,source){
  const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Unable to prepare the anatomy view.')
  gl.attachShader(program,shader);shaders.push(shader)
 }
 shader(gl.VERTEX_SHADER,`attribute vec3 point,normal;uniform vec3 centre;uniform vec2 angles;uniform vec2 scale;uniform float radius;varying float light;
 vec3 rotate(vec3 p){float c=cos(angles.x),s=sin(angles.x),a=cos(angles.y),b=sin(angles.y);vec3 q=vec3(c*p.x+s*p.y,p.z,-s*p.x+c*p.y);return vec3(q.x,a*q.y-b*q.z,b*q.y+a*q.z);}
 void main(){vec3 v=rotate((point-centre)/radius);gl_Position=vec4(v.xy*scale,v.z*.35,1.);light=.55+.45*max(0.,dot(normalize(rotate(normal)),normalize(vec3(-.4,.45,-.8))));}`)
 shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec3 color;uniform bool picking;varying float light;void main(){gl_FragColor=vec4(color*(picking?1.:light),1.);}`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Unable to link the anatomy view.')
 gl.useProgram(program)
 const uniform=k=>gl.getUniformLocation(program,k),color=uniform('color'),pick=uniform('picking'),angle=uniform('angles'),scale=uniform('scale')
 const attr=['point','normal'].map(k=>gl.getAttribLocation(program,k));attr.forEach(k=>gl.enableVertexAttribArray(k))
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
 const meshes=parts.map(({v,f,color})=>{
  const normals=v.map(()=>[0,0,0]);for(const p of v)p.forEach((x,i)=>{low[i]=Math.min(low[i],x);high[i]=Math.max(high[i],x)})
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
 })
 function frame(min,max){gl.uniform3fv(uniform('centre'),max.map((x,i)=>(x+min[i])/2));gl.uniform1f(uniform('radius'),Math.max(...max.map((x,i)=>x-min[i]))*.58)}
 frame(low,high)
 gl.enable(gl.DEPTH_TEST)
 let yaw=.12,pitch=0,zoom=1,selected=-1,isolated=false,start=null,dragged=false
 function draw(picking=false){
  const ratio=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1i(pick,picking);gl.uniform2f(angle,yaw,pitch);gl.uniform2f(scale,zoom*Math.min(1,h/w),zoom*Math.min(1,w/h))
  meshes.forEach((m,i)=>{
   if(isolated&&selected!==i)return
   gl.bindBuffer(gl.ARRAY_BUFFER,m.vertices);attr.forEach((a,k)=>gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,12*k))
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.faces);gl.uniform3fv(color,picking?[(i+1)/255,0,0]:selected===i?[1,.77,.35]:m.rgb)
   gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0)
  })
 }
 function adjust(action){if(action==='reset'){yaw=.12;pitch=0;zoom=1}else if(action==='left')yaw-=.3;else if(action==='right')yaw+=.3;else zoom=Math.min(4,Math.max(.45,zoom*(action==='in'?1.2:1/1.2)));draw()}
 canvas.onpointerdown=e=>{if(e.button!==0)return;start=[e.clientX,e.clientY,yaw,pitch];dragged=false;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];if(Math.hypot(dx,dy)>3)dragged=true;if(dragged){yaw=start[2]+dx*.012;pitch=Math.max(-1.5,Math.min(1.5,start[3]+dy*.012));draw()}}
 canvas.onpointercancel=()=>{start=null}
 canvas.onpointerup=e=>{if(!start)return;start=null;if(dragged)return;draw(true);const r=canvas.getBoundingClientRect(),p=new Uint8Array(4);gl.readPixels(Math.floor((e.clientX-r.left)*canvas.width/r.width),canvas.height-1-Math.floor((e.clientY-r.top)*canvas.height/r.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);draw();if(p[0]>0&&p[0]<=parts.length)onSelect(p[0]-1)}
 canvas.onkeydown=e=>{const action={ArrowLeft:'left',ArrowRight:'right','+':'in','=':'in','-':'out',Home:'reset'}[e.key];if(action){e.preventDefault();adjust(action)}}
 const observer=new ResizeObserver(()=>draw());observer.observe(canvas);draw()
 return {adjust,select(i,solo){selected=i;isolated=solo;frame(solo?meshes[i].min:low,solo?meshes[i].max:high);draw()},dispose(){observer.disconnect();meshes.forEach(m=>{gl.deleteBuffer(m.vertices);gl.deleteBuffer(m.faces)});gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
