import {newPage,uid} from './board-model.js'
import {getDocument,GlobalWorkerOptions} from './vendor/pdf/pdf.js'
GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf/worker.js',import.meta.url).href
export async function readPdf(file,capacity,byteBudget,onProgress){
  if(file.size>40e6)throw Error('Choose a PDF smaller than 40 MB.')
  const loading=getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true})
  try{
    const pdf=await loading.promise
    if(pdf.numPages>capacity)throw Error('There are too many slides for this notebook. Split the PDF and try again.')
    const pages=[]
    for(let i=1;i<=pdf.numPages;i++){
      onProgress(i,pdf.numPages)
      const slide=await pdf.getPage(i),original=slide.getViewport({scale:1})
      const viewport=slide.getViewport({scale:Math.min(1400/original.width,1200/original.height)})
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
      await slide.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise
      const src=canvas.toDataURL('image/jpeg',.78);byteBudget-=src.length+1024
      if(byteBudget<0)throw Error('These slides exceed notebook storage capacity. Import a shorter PDF.')
      const scale=Math.min(1200/viewport.width,720/viewport.height)
      const p=newPage((file.name.replace(/\.pdf$/i,'').slice(0,100)||'Slide')+' · '+i)
      p.background='Paper'
      const w=viewport.width*scale,h=viewport.height*scale
      p.objects.push({kind:'image',id:uid(),x:(1200-w)/2,y:(720-h)/2,w,h,angle:0,width:1,opacity:1,color:'#000000',src})
      pages.push(p);canvas.width=canvas.height=0;slide.cleanup()
    }
    return pages
  }finally{await loading.destroy()}
}
