// Classify only strokes close to simple geometry. Leave ambiguous handwriting intact.
function aligned(points){
  if(points.length<2)return null
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(let i=0;i<xs.length;i++){left=Math.min(left,xs[i]);right=Math.max(right,xs[i]);top=Math.min(top,ys[i]);bottom=Math.max(bottom,ys[i])}
  const w=right-left,h=bottom-top,diag=Math.hypot(w,h),first=points[0],last=points.at(-1)
  if(diag<12)return null
  const dx=last[0]-first[0],dy=last[1]-first[1],chord=Math.hypot(dx,dy)
  let length=0
  for(let i=1;i<points.length;i++)length+=Math.hypot(xs[i]-xs[i-1],ys[i]-ys[i-1])
  if(chord>.85*diag&&length<1.12*chord&&points.every(([x,y])=>Math.abs((x-first[0])*dy-(y-first[1])*dx)/chord<.065*diag))
    return {tool:'Line',x:first[0],y:first[1],w:dx,h:dy}
  if(chord>.27*diag||Math.min(w,h)<8||length<1.72*diag||length>3.65*diag)return null
  function regularShape(tool,regular){
    if(Math.min(w,h)/Math.max(w,h)<.92)return {tool,x:left,y:top,w,h}
    const size=(w+h)/2
    return {tool:regular,x:left+(w-size)/2,y:top+(h-size)/2,w:size,h:size}
  }
  const norm=points.map(([x,y])=>[(x-left)/w,(y-top)/h])
  const corners=[[0,0],[1,0],[1,1],[0,1]]
  if(corners.every(([cx,cy])=>norm.some(([x,y])=>Math.hypot(x-cx,y-cy)<.13))&&norm.every(([x,y])=>Math.min(x,1-x,y,1-y)<.12))
    return regularShape('Rectangle','Square')
  for(const [tool,vertices] of [
    ['Triangle',[[.5,0],[1,1],[0,1]]],
    ['Right triangle',[[0,0],[0,1],[1,1]]],
    ['Diamond',[[.5,0],[1,.5],[.5,1],[0,.5]]]
  ]){
    const nearCorners=vertices.every(([cx,cy])=>norm.some(([x,y])=>Math.hypot(x-cx,y-cy)<.12))
    if(!nearCorners)continue
    const onEdges=norm.every(([x,y])=>vertices.some(([ax,ay],i)=>{
      const [bx,by]=vertices[(i+1)%vertices.length],dx=bx-ax,dy=by-ay
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
      return Math.hypot(x-ax-t*dx,y-ay-t*dy)<.075
    }))
    if(onEdges)return {tool,x:left,y:top,w,h}
  }
  if(norm.every(([x,y])=>Math.abs(Math.hypot(x-.5,y-.5)-.5)<.11))
    return regularShape('Ellipse','Circle')
  return null
}

// Sample by distance so a pause at a corner and a fast mouse flick have equal weight.
export function recognize(raw){
  if(raw.length<2)return null
  const lengths=[0]
  for(let i=1;i<raw.length;i++)lengths.push(lengths[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]))
  const length=lengths.at(-1)
  if(length<12)return null
  const points=[]
  for(let i=0,j=1;i<=80;i++){
    const distance=i*length/80
    while(j<raw.length-1&&lengths[j]<distance)j++
    const f=(distance-lengths[j-1])/(lengths[j]-lengths[j-1]||1)
    points.push([0,1].map(k=>raw[j-1][k]+f*(raw[j][k]-raw[j-1][k])))
  }
  const upright=aligned(points)
  if(upright)return upright
  const first=points[0],last=points.at(-1)
  if(Math.hypot(first[0]-last[0],first[1]-last[1])>.11*length)return null
  // Try the directions of the user's edges before fitting a rotated outline.
  const angles=new Set()
  for(let i=0;i<70;i+=5){
    const a=points[i],b=points[i+10]
    angles.add(Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI/3)*3)
  }
  for(const angle of angles){
    const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
    const fit=aligned(points.map(([x,y])=>[c*x+s*y,-s*x+c*y]))
    if(fit&&fit.tool!=='Line')return {...fit,x:c*fit.x-s*fit.y,y:s*fit.x+c*fit.y,angle}
  }
  return null
}
