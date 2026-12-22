// Split a transparent geometry snapshot into its outline and paintable interior.
export function geometryMasks(image){
  const factor=Math.min(1,740/Math.max(image.naturalWidth,image.naturalHeight))
  const canvas=document.createElement('canvas')
  const w=canvas.width=Math.max(1,Math.ceil(image.naturalWidth*factor))
  const h=canvas.height=Math.max(1,Math.ceil(image.naturalHeight*factor))
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,w,h)
  const source=ctx.getImageData(0,0,w,h).data, count=w*h
  const outside=new Uint8Array(count),queue=new Uint32Array(count)
  let head=0,tail=0
  function visit(p){
    if(outside[p]||source[p*4+3]>40)return
    outside[p]=1;queue[tail++]=p
  }
  for(let x=0;x<w;x++){visit(x);visit(count-w+x)}
  for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
  while(head<tail){
    const p=queue[head++],x=p%w
    if(x)visit(p-1)
    if(x<w-1)visit(p+1)
    if(p>=w)visit(p-w)
    if(p<count-w)visit(p+w)
  }
  const ink=ctx.createImageData(w,h),fill=ctx.createImageData(w,h)
  let hasFill=false,hasInk=false
  for(let p=0;p<count;p++){
    const i=p*4,a=source[i+3],x=p%w
    const distance=2
    const edge=x<distance||x>=w-distance||p<w*distance||p>=count-w*distance||
      source[(p-distance)*4+3]<80||source[(p+distance)*4+3]<80||
      source[(p-w*distance)*4+3]<80||source[(p+w*distance)*4+3]<80
    const dark=(source[i]+source[i+1]+source[i+2])/3<108
    if(a>0&&(edge||dark)){ink.data.set([255,255,255,a],i);hasInk=true}
    else if(a||!outside[p]){fill.data.set([255,255,255,a||255],i);hasFill=true}
  }
  const png=(data,exists)=>{
    if(!exists)return undefined
    ctx.putImageData(data,0,0)
    return canvas.toDataURL('image/png')
  }
  return {inkMask:png(ink,hasInk),fillMask:png(fill,hasFill)}
}
