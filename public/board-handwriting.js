export const writingLanguages = {
  auto:'Auto detect',en:'English',hi:'हिन्दी · Hindi',ta:'தமிழ் · Tamil',
  bn:'বাংলা · Bengali',mr:'मराठी · Marathi',gu:'ગુજરાતી · Gujarati',pa:'ਪੰਜਾਬੀ · Punjabi',
  te:'తెలుగు · Telugu',kn:'ಕನ್ನಡ · Kannada',ml:'മലയാളം · Malayalam',or:'ଓଡ଼ିଆ · Odia',
  ur:'اردو · Urdu',ar:'العربية · Arabic',es:'Español',fr:'Français',de:'Deutsch',
  zh:'中文',ja:'日本語',ko:'한국어'
}
const sampleKey='omniboard-writing-samples-v1'
const maxSamples=100
const baseGlyphs={
  A:'0,2 1,0 2,2;0.5,1.3 1.5,1.3', H:'0,0 0,2;2,0 2,2;0,1 2,1',
  I:'0,0 2,0;1,0 1,2;0,2 2,2', L:'0,0 0,2 2,2', T:'0,0 2,0;1,0 1,2',
  V:'0,0 1,2 2,0', X:'0,0 2,2;2,0 0,2', Y:'0,0 1,1 2,0;1,1 1,2',
  Z:'0,0 2,0 0,2 2,2', '1':'0,0.5 1,0 1,2', '4':'1.6,0 0,1.4 2,1.4;1.6,0 1.6,2',
  '7':'0,0 2,0 0.8,2', '+':'0,1 2,1;1,0 1,2', '=':'0,0.6 2,0.6;0,1.4 2,1.4'
}

function sampleStroke(stroke){
  const step=Math.max(1,Math.ceil(stroke.length/128))
  const points=stroke.filter((_,i)=>i%step===0)
  if(points.at(-1)!==stroke.at(-1))points.push(stroke.at(-1))
  const distance=[0]
  for(let i=1;i<points.length;i++)distance.push(distance[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  if(!distance.at(-1))return [points[0]]
  let upper=1
  return Array.from({length:16},(_,i)=>{
    const at=distance.at(-1)*(i/15)
    while(upper<distance.length-1&&distance[upper]<at)upper++
    const a=points[upper-1],b=points[upper],t=(at-distance[upper-1])/(distance[upper]-distance[upper-1]||1)
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  })
}
function descriptor(strokes){
  const sampled=strokes.map(sampleStroke), points=sampled.flat()
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const x=Math.min(...xs), y=Math.min(...ys),size=Math.max(Math.max(...xs)-x,Math.max(...ys)-y,1)
  return sampled.map(stroke=>stroke.map(([a,b])=>[(a-x)/size,(b-y)/size]))
}
const glyphs=Object.entries(baseGlyphs).map(([value,coords])=>({value,language:'en',signature:descriptor(coords.split(';').map(stroke=>stroke.split(' ').map(point=>point.split(',').map(Number))))}))
function readSamples(){
  try{
    const samples=JSON.parse(localStorage.getItem(sampleKey)||'[]')
    return Array.isArray(samples)?samples.filter(sample=>typeof sample?.value==='string'&&sample.value.length<=100&&Array.isArray(sample.signature)).slice(-maxSamples):[]
  }catch{return []}
}
export function teachWriting(strokes,language,value){
  if(!strokes.length||!value.trim()||value.length>100)return false
  try{
    localStorage.setItem(sampleKey,JSON.stringify([...readSamples(),{value:value.trim(),language,signature:descriptor(strokes)}].slice(-maxSamples)))
    return true
  }catch{return false}
}
function matchWriting(strokes,language){
  const signature=descriptor(strokes)
  if(signature.flat().length<8)return ''
  const matches=new Map()
  for(const item of [...readSamples(),...glyphs]){
    if(language!=='auto'&&item.language!==language&&item.language!=='auto')continue
    if(item.signature.length!==signature.length)continue
    let cost=0, count=0
    for(const [i,stroke] of signature.entries()){
      const other=item.signature[i]
      if(!Array.isArray(other)||other.length!==stroke.length){cost=Infinity;break}
      const distance=reverse=>stroke.reduce((sum,[x,y],j)=>{
        const p=other[reverse?other.length-1-j:j]
        return sum+(Array.isArray(p)?Math.hypot(x-p[0],y-p[1]):Infinity)
      },0)
      cost+=Math.min(distance(false),distance(true))
      count+=stroke.length
    }
    const score=cost/count
    if(Number.isFinite(score)&&score<(matches.get(item.value)??Infinity))matches.set(item.value,score)
  }
  const [best,next]=[...matches].sort((a,b)=>a[1]-b[1])
  return best&&best[1]<.115&&(!next||next[1]-best[1]>.028)?best[0]:''
}
export function handwritingRecognizer(){
  const available=new Map()
  async function device(language){
    if(!available.has(language))available.set(language,
      Promise.resolve().then(()=>navigator.createHandwritingRecognizer?.({languages:[language]})).catch(()=>null))
    return available.get(language)
  }
  return {
    async recognize(strokes,language){
      if(!strokes.length||strokes.length>64)return ''
      const learned=matchWriting(strokes,language)
      if(learned)return learned
      const langs=language==='auto'?[...new Set([...navigator.languages.map(tag=>tag.split('-')[0]),'en','hi','ta'])].slice(0,6):[language]
      for(const lang of langs){
        const recognizer=await device(lang)
        if(!recognizer||!globalThis.HandwritingStroke)continue
        try{
          const drawing=recognizer.startDrawing({recognitionType:'text',textContext:''})
          strokes.forEach(points=>{
            const stroke=new HandwritingStroke()
            sampleStroke(points).forEach(([x,y])=>stroke.addPoint({x,y}))
            drawing.addStroke(stroke)
          })
          const [prediction]=await drawing.getPrediction()
          if(prediction?.text?.trim())return prediction.text.trim()
        }catch{}
      }
      return ''
    },
    close(){for(const pending of available.values())pending.then(r=>{try{r?.finish()}catch{}})}
  }
}
