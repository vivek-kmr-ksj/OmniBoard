import * as ort from './ink-models/ort.wasm.min.mjs'
import {decodeInk,inkTensor,rankInk} from './board-ink-decoder.js'

const languages=['en','hi','ta']
const directory=new URL('./ink-models/',import.meta.url)
const sessionCache=new Map()
const cacheName='omni-ink-ppocr5-ort122-v1'
const runtime=async()=>{
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths={mjs:new URL('ort-wasm-simd-threaded.mjs',directory).href}
  ort.env.wasm.wasmBinary=await asset('ort-wasm-simd-threaded.wasm')
}
let runtimeReady

async function asset(name){
  const url=new URL(name,directory)
  const cache=await caches.open(cacheName).catch(()=>null)
  const saved=await cache?.match(url.href)
  if(saved)return saved.arrayBuffer()
  const response=await fetch(url,{signal:AbortSignal.timeout(120000)})
  if(!response.ok)throw Error('The offline language pack could not be downloaded. Try again while connected.')
  const data=await response.arrayBuffer()
  if(cache)await cache.put(url.href,new Response(data,{headers:{'Content-Type':'application/octet-stream'}})).catch(()=>{})
  return data
}
async function loadModel(language){
  if(!languages.includes(language))throw Error('Unsupported handwriting language.')
  if(!sessionCache.has(language)){
    runtimeReady??=runtime().catch(error=>{runtimeReady=null;throw error})
    const model=Promise.all([runtimeReady,asset(language+'.onnx'),asset(language+'.txt')]).then(async([,model,dictionary])=>{
      const characters=new TextDecoder().decode(dictionary).replace(/\r/g,'').split('\n')
      characters[characters.length-1]||=' '
      const session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all'})
      return {session,characters}
    }).catch(error=>{sessionCache.delete(language);throw error})
    sessionCache.set(language,model)
  }
  return sessionCache.get(language)
}

let work=Promise.resolve()
self.onmessage=({data})=>{
  const {id,type,language}=data
  work=work.then(async()=>{
    try{
      const requested=language==='auto'?languages:[language]
      const models=await Promise.all(requested.map(loadModel))
      if(type==='prepare'){self.postMessage({id,ready:true});return}
      const {pixels,width,height}=data
      const {data:values,dimensions}=inkTensor(pixels,width,height)
      const tensor=new ort.Tensor('float32',values,dimensions)
      const results=[]
      try{
        for(const [index,{session,characters}] of models.entries()){
          const outputs=await session.run({[session.inputNames[0]]:tensor})
          const output=outputs[session.outputNames[0]]
          results.push({...decodeInk(output.data,output.dims,characters),model:requested[index]})
          for(const value of Object.values(outputs))value.dispose()
        }
      }finally{tensor.dispose()}
      self.postMessage({id,...rankInk(results,language)})
    }catch(error){self.postMessage({id,error:error.message})}
  })
}
