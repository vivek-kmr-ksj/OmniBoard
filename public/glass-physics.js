// Interior radius by height (SVG units, y increases downward). Each horizontal slice
// is a circular disk. Integrating submerged disk segments conserves volume on tilt.
export const profiles={
 beaker:[[14,30],[20,29],[88,28],[93,26]],insulated:[[14,31],[90,30],[95,26]],
 flask:[[8,10],[34,10],[83,34],[92,34],[95,28]],
 round:[[7,8],[31,8],[36,18],[46,29],[59,35],[72,34],[84,26],[93,12],[95,3]],
 tube:[[8,10],[81,10],[89,8],[94,3]],cylinder:[[8,12],[84,12]],
 funnel:[[8,8],[16,8],[22,19],[31,27],[42,26],[56,17],[71,3],[91,3]],
 bottle:[[11,9],[25,9],[34,24],[92,24]],wide:[[13,20],[28,20],[34,27],[94,27]],
 volumetric:[[5,4],[50,4],[61,12],[71,26],[83,31],[93,25],[96,12]],
 burette:[[4,6],[70,6],[77,2],[96,1]],pipette:[[3,3],[34,3],[41,8],[49,9],[57,3],[81,3],[96,1]],
 wash:[[18,13],[30,13],[40,24],[94,24]],dish:[[62,44],[72,37],[83,27],[91,15],[94,4]]
}
const pivot=52,cache=new Map()
function slices(shape){
 if(cache.has(shape))return cache.get(shape)
 const profile=profiles[shape],disks=[]
 for(let j=1;j<profile.length;j++){
  const [y0,r0]=profile[j-1],[y1,r1]=profile[j],n=Math.ceil((y1-y0)/1.5),dy=(y1-y0)/n
  for(let i=0;i<n;i++){const f=(i+.5)/n,r=r0+(r1-r0)*f;disks.push([y0+(i+.5)*dy,r,r*r*dy])}
 }
 const value={disks,weight:disks.reduce((a,d)=>a+d[2],0)}
 cache.set(shape,value);return value
}
export function gravity(shape,degrees){
 const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),{disks,weight}=slices(shape)
 function fractionBelow(level){
  let v=0
  for(const [y,r,w] of disks){
   const vertical=pivot+(y-pivot)*c-level
   if(Math.abs(s)<1e-8){if(vertical>=0)v+=w;continue}
   const d=-vertical/(r*Math.abs(s))
   if(d<=-1)v+=w
   else if(d<1)v+=w*(Math.acos(d)-d*Math.sqrt(1-d*d))/Math.PI
  }
  return v/weight
 }
 const [y,r]=profiles[shape][0],side=s>=0?r:-r
 const lip={x:50+side*c-(y-pivot)*s,y:pivot+side*s+(y-pivot)*c}
 function surface(fraction){
  let low=-32,high=135
  for(let i=0;i<17;i++){const mid=(low+high)/2;if(fractionBelow(mid)>fraction)low=mid;else high=mid}
  return (low+high)/2
 }
 return {lip,retained:fractionBelow(lip.y),surface}
}
