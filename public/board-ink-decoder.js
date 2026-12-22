const scripts={hi:/\p{Script=Devanagari}/u,ta:/\p{Script=Tamil}/u,en:/[a-z]/i}

export function inkTensor(pixels,width,height){
  // The recognizers expect a white, 48px-high RGB image in planar [-1, 1] form.
  // Keep its aspect ratio and use the model's standard 320px minimum width.
  const resizedWidth=Math.max(1,Math.min(960,Math.round(width*48/height)))
  const columns=Math.max(320,Math.ceil(resizedWidth/8)*8),plane=columns*48
  const data=new Float32Array(plane*3)
  for(let y=0;y<48;y++)for(let x=0;x<resizedWidth;x++){
    const source=(Math.min(height-1,Math.floor((y+.5)*height/48))*width+Math.min(width-1,Math.floor((x+.5)*width/resizedWidth)))*4
    const value=(pixels[source]+pixels[source+1]+pixels[source+2])/382.5-1
    const dest=y*columns+x
    data[dest]=data[dest+plane]=data[dest+plane*2]=value
  }
  return {data,dimensions:[1,3,48,columns]}
}

export function decodeInk(data,dimensions,dictionary){
  const [,steps,classes]=dimensions
  if(dictionary.length!==classes||data.length!==steps*classes)throw Error('Handwriting model vocabulary is incompatible.')
  let last=0, value='',logScore=0,count=0
  for(let step=0;step<steps;step++){
    let best=0
    for(let c=1;c<classes;c++)if(data[step*classes+c]>data[step*classes+best])best=c
    if(best&&best!==last){
      value+=dictionary[best]
      logScore+=Math.log(Math.max(.00001,data[step*classes+best]))
      count++
    }
    last=best
  }
  return {text:value.trim().normalize('NFC'),confidence:count?Math.exp(logScore/count):0}
}

export function rankInk(results,language){
  const unique=new Map()
  for(const {text,confidence,model} of results){
    if(!text||text.length>100||confidence<.42)continue
    const alphabet=scripts[model]
    if(!alphabet.test(text)&&!/^[-+.,:=%/()\d\s]+$/.test(text)&&model!=='en')continue
    const key=text.toLocaleLowerCase()
    if(confidence>(unique.get(key)?.confidence??0))unique.set(key,{text,confidence})
  }
  const [best,next,...rest]=[...unique.values()].sort((a,b)=>b.confidence-a.confidence)
  const threshold=language==='auto'?.89:.83
  const automatic=best&&best.confidence>=threshold&&(!next||best.confidence-next.confidence>=.055)
  return {text:automatic?best.text:'',choices:[best,next,...rest].filter(Boolean).slice(0,3).map(row=>row.text)}
}
