export async function graphImage(pane){
  const plot=pane.querySelector('svg[aria-label="Coordinate plane"],canvas')
  if(!plot||!plot.getBoundingClientRect().width)throw Error('Open the OmniBoard graph to insert its current view.')
  let canvas=plot
  if(plot.tagName.toLowerCase()==='svg'){
    const rect=plot.getBoundingClientRect(),copy=plot.cloneNode(true)
    copy.setAttribute('width',Math.ceil(rect.width));copy.setAttribute('height',Math.ceil(rect.height))
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}))
    try{
      const image=new Image();image.src=url;await image.decode()
      canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0)
    }finally{URL.revokeObjectURL(url)}
  }
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('Could not capture this graph.')
  return blob
}
